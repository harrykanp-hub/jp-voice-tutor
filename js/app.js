/* ============================================================
 * APP — 화면 · 상태 · 저장
 * ============================================================ */
(function () {
  'use strict';

  const V = window.VOCAB;
  const $ = function (id) { return document.getElementById(id); };
  const esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  const nl2br = function (s) { return esc(s).replace(/\n/g, '<br>'); };

  const LS = {
    settings: 'jvt.settings.v1',
    stats: 'jvt.stats.v1',
    added: 'jvt.added.v1',
    words: 'jvt.words.v1'
  };

  function load(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      const v = JSON.parse(raw);
      return v == null ? fallback : v;
    } catch (e) { return fallback; }
  }
  function save(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {}
  }
  function today() {
    const d = new Date();
    const p = function (n) { return String(n).padStart(2, '0'); };
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  }
  function yesterday() {
    const d = new Date(Date.now() - 86400000);
    const p = function (n) { return String(n).padStart(2, '0'); };
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  }

  /* ---------------- 상태 ---------------- */
  let settings = Object.assign({
    key: '', model: 'gemini-4-hydrogen', rate: 1, autoplay: true, theme: 'auto'
  }, load(LS.settings, {}));

  let stats = Object.assign({
    day: today(), n: 0, ok: 0, total: 0, totalOk: 0, lastDay: '', streak: 0, history: {}
  }, load(LS.stats, {}));

  let added = load(LS.added, []);
  if (!Array.isArray(added)) added = [];
  let words = load(LS.words, {});
  if (!words || typeof words !== 'object') words = {};

  const ui = {
    tab: 'quiz',
    mode: 'ja-ja',
    filter: 'all',
    search: '',
    q: null,
    phase: 'ask',
    busy: false,
    loading: false,
    showText: false,
    result: null,
    transcript: '',
    recording: false,
    recSecs: 0,
    recent: [],
    qCount: 0,
    aiFail: false
  };

  /* 모델 목록 — Gemini API에서 무료 티어로 쓰는 모델 (2026-11 기준) */
  const MODELS = ['gemini-4-hydrogen', 'gemini-3.8-flash', 'gemini-3.6-flash', 'gemini-3.5-flash-lite'];
  if (MODELS.indexOf(settings.model) < 0) {
    settings.model = MODELS[0];
    save(LS.settings, settings);
  }

  const MODES = {
    'ja-ja': {
      label: '일어 → 일어',
      guide: '일본어 질문을 듣고, 일본어로 대답해요',
      speakField: 'qJa',
      speakLang: 'ja-JP',
      revealField: 'qJaSpaced',
      revealLang: 'ja',
      answerLang: 'ja-JP',
      inputHint: '일본어로 답하기 · 한글 발음으로 써도 채점돼요'
    },
    'ko-ja': {
      label: '한 → 일',
      guide: '한국어 뜻을 듣고, 그 문장을 일본어로 말해요',
      speakField: 'aMe',
      speakLang: 'ko-KR',
      revealField: 'aMe',
      revealLang: 'ko',
      answerLang: 'ja-JP',
      inputHint: '일본어로 답하기 · 한글 발음으로 써도 채점돼요'
    },
    'ja-ko': {
      label: '일어 → 한',
      guide: '일본어 문장을 듣고, 한국어 뜻으로 답해요',
      speakField: 'aJa',
      speakLang: 'ja-JP',
      revealField: 'aJaSpaced',
      revealLang: 'ja',
      answerLang: 'ko-KR',
      inputHint: '한국어 뜻으로 답하기'
    }
  };

  /* ---------------- 어휘 ---------------- */
  function allItems() { return V.items.concat(added); }
  function findItem(id) {
    for (let i = 0; i < V.items.length; i++) if (V.items[i].id === id) return V.items[i];
    for (let i = 0; i < added.length; i++) if (added[i].id === id) return added[i];
    return null;
  }

  function priorityList() {
    const pool = allItems().slice();
    pool.sort(function (a, b) {
      const sa = (words[a.id] && words[a.id].wrong ? words[a.id].wrong * 2 : 0) + (a.added === '11-26' ? 3 : a.added === '11-23' ? 2 : a.added === '11-18' ? 1 : 0);
      const sb = (words[b.id] && words[b.id].wrong ? words[b.id].wrong * 2 : 0) + (b.added === '11-26' ? 3 : b.added === '11-23' ? 2 : b.added === '11-18' ? 1 : 0);
      return sb - sa;
    });
    return pool.slice(0, 28).map(function (x) { return x.id + '(' + x.ko + ')'; });
  }

  /* ---------------- 토스트 ---------------- */
  let toastTimer = null;
  function toast(msg, ms) {
    const t = $('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, ms || 2600);
  }

  /* ---------------- 테마 ---------------- */
  function applyTheme() {
    document.documentElement.setAttribute('data-theme', settings.theme || 'auto');
    const dark = settings.theme === 'dark' || (settings.theme === 'auto' && !window.matchMedia('(prefers-color-scheme: light)').matches);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', dark ? '#0a0c11' : '#f4f6fb');
  }

  /* ---------------- 탭 ---------------- */
  function setTab(name) {
    ui.tab = name;
    ['quiz', 'vocab', 'star', 'settings'].forEach(function (k) {
      $('view-' + k).classList.toggle('hidden', k !== name);
    });
    document.querySelectorAll('.tab').forEach(function (b) {
      b.classList.toggle('is-on', b.dataset.tab === name);
    });
    if (name === 'vocab') renderVocab();
    if (name === 'star') renderStar();
    if (name === 'settings') renderSettings();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* ---------------- 퀴즈: 문제 만들기 ---------------- */
  async function newQuestion() {
    ui.loading = true;
    ui.phase = 'ask';
    ui.result = null;
    ui.showText = false;
    ui.transcript = '';
    ui.q = null;
    renderQuiz();

    let q = null, aiErr = null;
    ui.aiFail = false;
    if (settings.key) {
      try {
        q = await window.GEMINI.makeQuiz({
          key: settings.key,
          model: settings.model,
          mode: ui.mode,
          items: V.items,
          extra: added,
          priority: priorityList(),
          avoid: ui.recent.slice(-5)
        });
      } catch (e) {
        aiErr = e;
      }
    }
    if (!q) {
      q = window.QUIZ.make();
      q.source = q.source || 'local';
      if (settings.key) ui.aiFail = true;
    } else if (q.model && q.model !== settings.model && MODELS.indexOf(q.model) >= 0) {
      /* 선택한 모델이 안 되면 실제로 응답한 모델로 바꿔 둔다 */
      settings.model = q.model;
      save(LS.settings, settings);
    }
    QUIZ.setWordStats(words);
    ui.q = q;
    ui.loading = false;
    ui.qCount += 1;
    if (q.aJa) {
      ui.recent.push(q.aJa);
      if (ui.recent.length > 12) ui.recent.shift();
    }
    renderQuiz();
    renderChips();

    if (aiErr) toast('AI 문제를 못 받아와 기본 문제로 냈어요 · ' + (aiErr.message || ''), 4200);

    if (settings.autoplay) setTimeout(function () { playPrompt(true); }, 160);
  }

  function speakOptions(field) {
    const q = ui.q;
    if (!q) return null;
    const m = MODES[ui.mode];
    const key = field || m.speakField;
    let text = q[key];
    let lang = m.speakLang;
    if (key === 'aMe' || key === 'qMe') lang = 'ko-KR';
    if (key === 'aJa' || key === 'qJa' || key === 'qJaSpaced') lang = 'ja-JP';
    return { text: text, lang: lang };
  }

  function playPrompt(silent) {
    const opt = speakOptions();
    if (!opt || !opt.text) return;
    const btn = document.querySelector('.listen-btn');
    if (btn) btn.classList.add('playing');
    SPEECH.speak(opt.text, opt.lang, settings.rate, {
      onend: function () { const b = document.querySelector('.listen-btn'); if (b) b.classList.remove('playing'); },
      onerror: function (err) {
        const b = document.querySelector('.listen-btn'); if (b) b.classList.remove('playing');
        if (!silent && (err === 'not-allowed' || err === 'synthesis-failed' || err === 'exception' || err === 'unsupported')) {
          toast('소리가 안 나면 아이폰 무음 모드를 확인하거나, 다시 듣기를 한 번 더 눌러 주세요.', 3200);
        }
      }
    });
  }

  function playAnswer() {
    const q = ui.q;
    if (!q) return;
    SPEECH.speak(q.aJa, 'ja-JP', settings.rate * 0.95);
  }

  /* ---------------- 퀴즈: 화면 ---------------- */
  function renderChips() {
    const el = $('quiz-chips');
    const parts = [];
    parts.push('<span class="chip">오늘 ' + stats.n + '문제 · 정답 ' + stats.ok + '</span>');
    parts.push('<span class="chip">' + (settings.key ? (ui.aiFail ? '🤖 AI 연결 실패' : '🤖 AI 출제') : '📦 기본 문형') + '</span>');
    if (stats.streak > 1) parts.push('<span class="chip">연속 ' + stats.streak + '일</span>');
    el.innerHTML = parts.join('');
    $('key-banner').classList.toggle('hidden', !!settings.key);
    $('subtitle').textContent = '단어장 ' + allItems().length + '개 · ' +
      (settings.key ? (ui.aiFail ? 'AI 연결 실패' : 'AI 출제') : '기본 문형');
  }

  function renderQuiz() {
    const card = $('quiz-card');
    if (ui.loading) {
      card.innerHTML = '<div class="skeleton"></div>' +
        '<p class="hint" style="margin-top:14px">문장을 만드는 중…</p>';
      return;
    }
    const q = ui.q;
    if (!q) {
      card.innerHTML = '<p class="hint">문제를 준비하고 있어요.</p>';
      return;
    }
    const m = MODES[ui.mode];
    const srcBadge = q.source === 'ai'
      ? '<span class="badge ai">AI ' + esc(q.model || '') + '</span>'
      : '<span class="badge">' + (settings.key ? '기본 문형 · AI 실패' : '기본 문형') + '</span>';

    const revealText = q[m.revealField] || q.qJaSpaced || '';
    /* 일본어가 보이는 자리에는 한글 발음도 함께 (AI 값이 없거나 가나가 섞였으면 자동 변환) */
    let revealKo = '';
    if (revealText && !/[가-힣]/.test(revealText)) {
      const koSrc = (m.revealField === 'aJaSpaced' || m.revealField === 'aJa') ? q.aKo : q.qKo;
      revealKo = QUIZ.reading(revealText, koSrc);
    }

    let html = '';
    html += '<div class="q-top"><span class="q-num">문제 ' + ui.qCount + ' · ' + esc(m.label) + '</span>' + srcBadge + '</div>';

    /* 듣기 */
    html += '<div class="listen-wrap">';
    html += '<button class="listen-btn" type="button" data-act="listen">' +
      '<span class="ico">🔊</span>' +
      '<span class="lbl">' + (m.speakField === 'aMe' ? '한국어로 듣기' : '일본어로 듣기') + '</span>' +
      '<span class="sub">' + esc(m.guide) + ' · ' + (settings.rate < 1 ? '0.8x' : '1.0x') + '</span>' +
      '</button>';
    html += '<div class="q-reveal" style="width:100%">' +
      '<button class="wide-btn" type="button" data-act="slow">🐢 느리게 듣기</button>' +
      '<button class="wide-btn" type="button" data-act="toggle-text">' + (ui.showText ? '글자 숨기기' : '글자로 보기') + '</button>' +
      '</div>';
    if (ui.showText && revealText) {
      html += '<div class="q-text">' +
        '<div class="ja">' + esc(revealText) + '</div>' +
        (revealKo ? '<div class="ko">' + esc(revealKo) + '</div>' : '') +
        '</div>';
    }
    html += '</div>';

    /* 답 */
    if (ui.phase === 'ask') {
      html += '<div class="answer-block">';
      html += '<div class="answer-label"><span>' + esc(m.inputHint) + '</span><span id="rec-state"></span></div>';
      html += '<div class="mic-row">' +
        '<button class="mic-btn' + (ui.recording ? ' rec' : '') + '" type="button" data-act="mic" aria-label="말하기">' + (ui.recording ? '■' : '🎙') + '</button>' +
        '<div class="mic-hint" id="mic-hint">' + micHintHtml() + '</div>' +
        '</div>';
      html += '<textarea class="answer" id="answer-input" placeholder="' + (m.answerLang === 'ko-KR' ? '한국어 뜻을 적어 주세요' : '일본어 또는 한글 발음(예: 슈마츠니 코엔데 하시리마스)') + '">' + esc(ui.transcript) + '</textarea>';
      html += '<div class="row">' +
        '<button class="primary-btn" type="button" data-act="submit"' + (ui.busy ? ' disabled' : '') + '>' +
        (ui.busy ? '<span class="spinner"></span>채점 중' : '제출하고 채점') + '</button>' +
        '</div>';
      html += '</div>';
    } else {
      html += renderResult(q);
    }

    card.innerHTML = html;
  }

  function micHintHtml() {
    if (ui.recording) return '<b>' + (ui.recSecs ? ui.recSecs + '초 녹음 중' : '녹음 중') + '</b><br>다시 누르면 멈춰요';
    if (SPEECH.sttSupported()) return '<b>마이크를 누르고 답하기</b><br>말이 끝나면 자동으로 글이 됩니다';
    if (SPEECH.recorderSupported() && settings.key) return '<b>마이크를 눌러 녹음</b><br>누른 뒤 다시 눌러 멈추면 AI가 글로 옮겨요';
    if (SPEECH.recorderSupported()) return '<b>마이크는 AI 키가 있어야 해요</b><br>지금은 아래에 직접 입력해 주세요';
    return '<b>이 브라우저는 마이크를 지원하지 않아요</b><br>아래에 직접 입력해 주세요';
  }

  function renderResult(q) {
    const r = ui.result || {};
    const score = Number(r.score) || 0;
    const cls = score >= 85 ? 'good' : score >= 60 ? 'mid' : 'bad';
    let html = '<div class="result">';
    html += '<div class="score-row">' +
      '<div class="score-ring ' + cls + '">' + score + '</div>' +
      '<div><div class="verdict">' + esc(r.verdict || '') + '</div>' +
      '<div class="summary">' + nl2br(r.summary || '') + '</div></div>' +
      '</div>';

    const answerJa = q.aJaSpaced || q.aJa || '';
    const answerKo = QUIZ.reading(answerJa, q.aKo);
    html += '<div class="answer-box">' +
      '<div class="ja">' + esc(answerJa) + '</div>' +
      (answerKo ? '<div class="ko">' + esc(answerKo) + '</div>' : '') +
      '<div class="me">' + esc(q.aMe || '') + '</div>' +
      '</div>';

    if (r.tips && r.tips.length) {
      html += '<ul class="tips">' + r.tips.map(function (t) { return '<li>' + nl2br(t) + '</li>'; }).join('') + '</ul>';
    }

    if (q.words && q.words.length) {
      html += '<div class="words"><h3>단어 풀이</h3>';
      q.words.forEach(function (w) {
        html += '<div class="word-row"><span class="w-ja">' + esc(w.ja) + '</span>' +
          '<span class="w-ko">' + esc(w.ko || '') + '</span>' +
          '<span class="w-me">' + esc(w.me || '') + '</span></div>';
      });
      html += '</div>';
    }

    html += '<div class="row">' +
      '<button class="ghost-btn" type="button" data-act="play-answer">정답 듣기</button>' +
      '<button class="primary-btn" type="button" data-act="next">다음 문제 →</button>' +
      '</div>';
    html += '</div>';
    return html;
  }

  /* ---------------- 퀴즈: 입력 ---------------- */
  function setTranscript(text) {
    ui.transcript = text == null ? '' : text;
    const ta = $('answer-input');
    if (ta && ta.value !== ui.transcript) ta.value = ui.transcript;
  }

  function micError(err) {
    const map = {
      'not-allowed': '마이크 권한이 꺼져 있어요. 사파리 주소창 왼쪽 “Aa” → 웹사이트 설정에서 마이크를 허용해 주세요.',
      'denied': '마이크 권한이 꺼져 있어요. 설정에서 마이크를 허용해 주세요.',
      'service-not-allowed': '마이크 사용이 막혀 있어요. 아래에 직접 입력해 주세요.',
      'no-speech': '아무 말도 안 들렸어요. 다시 한 번 말해 주세요.',
      'audio-capture': '마이크를 찾지 못했어요. 이어폰 없이 다시 시도해 주세요.',
      'network': '음성 인식 서버에 연결하지 못했어요. 직접 입력해 주세요.',
      'unsupported': '이 브라우저는 음성 인식을 지원하지 않아요. 직접 입력해 주세요.',
      'unavailable': '마이크를 켤 수 없어요. 직접 입력해 주세요.',
      'recorder': '녹음을 시작하지 못했어요. 직접 입력해 주세요.'
    };
    toast(map[err] || ('음성 인식 오류: ' + err), 3800);
  }

  let recWatchdog = null;

  function clearWatchdog() {
    if (recWatchdog) { clearTimeout(recWatchdog); recWatchdog = null; }
  }

  async function toggleMic() {
    if (ui.recording) { stopInput(); return; }

    if (SPEECH.sttSupported()) {
      ui.recording = true;
      renderQuiz();
      const lang = MODES[ui.mode].answerLang;
      let got = false;
      clearWatchdog();
      recWatchdog = setTimeout(function () {
        if (!ui.recording) return;
        SPEECH.stopRecognition();
        ui.recording = false;
        renderQuiz();
        toast('음성 인식이 응답하지 않아 멈췄어요. 마이크를 다시 눌러 보세요.', 3200);
      }, 15000);
      SPEECH.startRecognition(lang, {
        oninterim: function (txt) { got = true; setTranscript(txt); },
        onresult: function (txt) { if (txt) got = true; setTranscript(txt); },
        onerror: function (err) {
          clearWatchdog();
          ui.recording = false;
          renderQuiz();
          if ((err === 'service-not-allowed' || err === 'not-allowed' || err === 'network') && settings.key && SPEECH.recorderSupported()) {
            toast('브라우저 음성 인식이 막혀 있어 녹음 방식으로 바꿀게요.', 3000);
            startRecorderFlow();
            return;
          }
          micError(err);
        },
        onend: function () {
          clearWatchdog();
          ui.recording = false;
          renderQuiz();
          if (!got && settings.key && SPEECH.recorderSupported()) { /* 조용히 끝난 경우는 그대로 둔다 */ }
        }
      });
      return;
    }

    startRecorderFlow();
  }

  async function startRecorderFlow() {
    if (!SPEECH.recorderSupported()) { micError('unsupported'); return; }
    if (!settings.key) { toast('말해서 채점하려면 설정에서 Gemini 키를 먼저 넣어 주세요. 지금은 아래에 직접 입력할 수 있어요.'); return; }

    ui.recording = true;
    ui.recSecs = 0;
    renderQuiz();
    const ok = await SPEECH.startRecording({
      onstart: function () {},
      ontick: function (s) { ui.recSecs = s; const h = $('mic-hint'); if (h) h.innerHTML = micHintHtml(); },
      onerror: function (err) { ui.recording = false; renderQuiz(); micError(err); },
      onstop: async function (blob, type) {
        ui.recording = false;
        ui.recSecs = 0;
        renderQuiz();
        if (!blob || !blob.size) { toast('녹음이 비어 있어요. 다시 시도해 주세요.'); return; }
        setTranscript('… 음성을 글로 옮기는 중');
        try {
          const b64 = await SPEECH.blobToBase64(blob);
          const text = await window.GEMINI.transcribe({
            key: settings.key,
            model: settings.model,
            base64: b64,
            mimeType: (type || 'audio/mp4').split(';')[0],
            lang: MODES[ui.mode].answerLang
          });
          setTranscript(text.replace(/^["'「]+|["'」]+$/g, '').trim());
        } catch (e) {
          setTranscript('');
          toast('음성을 글로 옮기지 못했어요 · ' + (e.message || '') , 4000);
        }
      }
    });
    if (!ok) { ui.recording = false; renderQuiz(); }
  }

  function stopInput() {
    clearWatchdog();
    if (SPEECH.sttSupported()) SPEECH.stopRecognition();
    if (SPEECH.isRecording()) SPEECH.stopRecording();
    ui.recording = false;
    renderQuiz();
  }

  /* ---------------- 채점 ---------------- */
  async function submitAnswer() {
    if (ui.busy) return;
    const ta = $('answer-input');
    const text = ((ta && ta.value) || ui.transcript || '').trim();
    if (!text) { toast('먼저 답을 말하거나 입력해 주세요.'); return; }
    if (/^…/.test(text)) { toast('음성을 글로 옮기는 중이에요. 잠시만요.'); return; }

    ui.busy = true;
    ui.transcript = text;
    renderQuiz();

    let res = null, err = null;
    if (settings.key) {
      try {
        res = await window.GEMINI.grade({
          key: settings.key, model: settings.model, quiz: ui.q, answer: text, mode: ui.mode
        });
      } catch (e) { err = e; }
    }
    if (!res) res = window.QUIZ.gradeOffline(ui.q, text, ui.mode);

    ui.result = res;
    ui.phase = 'graded';
    ui.busy = false;
    updateStats(res);
    renderQuiz();
    renderChips();

    if (err) toast('AI 채점을 못 받아 기본 채점으로 알려 드렸어요 · ' + (err.message || ''), 4200);

    const box = document.querySelector('.result');
    if (box) box.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  function updateStats(res) {
    const t = today();
    if (stats.day !== t) {
      stats.day = t;
      stats.n = 0;
      stats.ok = 0;
      stats.streak = (stats.lastDay === yesterday()) ? (stats.streak || 0) + 1 : 1;
      stats.lastDay = t;
    }
    stats.n += 1;
    stats.total += 1;
    if ((res.score || 0) >= 78) { stats.ok += 1; stats.totalOk += 1; }
    stats.history[t] = { n: stats.n, ok: stats.ok };
    stats.lastDay = t;
    save(LS.stats, stats);

    QUIZ.setWordStats(words);
    (ui.q && ui.q.words ? ui.q.words : []).forEach(function (w) {
      if (!w.id) return;
      const cur = words[w.id] || { seen: 0, wrong: 0, right: 0 };
      cur.seen += 1;
      if ((res.score || 0) >= 78) cur.right += 1; else cur.wrong += 1;
      words[w.id] = cur;
    });
    save(LS.words, words);
  }

  /* ---------------- 단어장 ---------------- */
  function renderVocab() {
    const list = $('vocab-list');
    const q = (ui.search || '').trim().toLowerCase();
    let items = allItems().slice();
    if (ui.filter === 'new') items = items.filter(function (x) { return x.added === '11-26' || x.added === '11-23' || x.added === '11-18'; });
    if (ui.filter === 'mine') items = items.filter(function (x) { return String(x.id).indexOf('u-') === 0; });
    if (q) {
      items = items.filter(function (x) {
        return (x.ko || '').toLowerCase().indexOf(q) >= 0 ||
          (x.ja || '').toLowerCase().indexOf(q) >= 0 ||
          (x.me || '').toLowerCase().indexOf(q) >= 0 ||
          (x.kanji || '').indexOf(q) >= 0;
      });
    }
    $('vocab-count').textContent = allItems().length + '개';
    if (!items.length) {
      list.innerHTML = '<p class="hint">찾는 단어가 없어요.</p>';
      return;
    }
    list.innerHTML = items.map(function (x) {
      const tag = String(x.id).indexOf('u-') === 0 ? '내가 추가'
        : x.added === '11-26' ? '11/26' : x.added === '11-23' ? '11/23' : x.added === '11-18' ? '11/18' : '';
      const st = words[x.id];
      const mark = st && st.wrong ? '<span class="v-tag">틀림 ' + st.wrong + '</span>' : '';
      return '<div class="vocab-item" data-ja="' + esc(x.ja) + '">' +
        '<div class="v-play">▶</div>' +
        '<div class="v-main">' +
        '<div><span class="v-ja">' + esc(x.kanji || x.ja) + '</span><span class="v-ko">' + esc(x.ko) + '</span></div>' +
        '<div class="v-me">' + esc(x.ja) + ' · ' + esc(x.me) + '</div>' +
        '</div>' + (tag ? '<span class="v-tag">' + tag + '</span>' : '') + mark +
        '</div>';
    }).join('');
  }

  function addWord() {
    const ko = $('add-ko').value.trim();
    const ja = $('add-ja').value.trim();
    const me = $('add-me').value.trim();
    if (!ko || !ja || !me) { toast('한글 발음·일본어·뜻을 모두 채워 주세요.'); return; }
    if (!/[\u3040-\u30ff]/.test(ja)) { toast('일본어 칸에는 히라가나/가타카나로 적어 주세요. 예: かいだん'); return; }
    const dup = allItems().some(function (x) { return x.ja === ja; });
    if (dup) { toast('이미 단어장에 있는 단어예요.'); return; }
    added.push({
      id: 'u-' + Date.now(),
      ko: ko, ja: ja, me: me, kanji: '', type: 'n', added: 'mine', note: ''
    });
    save(LS.added, added);
    $('add-ko').value = '';
    $('add-ja').value = '';
    $('add-me').value = '';
    renderVocab();
    toast('단어장에 추가했어요. AI 키가 있으면 문제에도 나옵니다.');
  }

  /* ---------------- 별표 ---------------- */
  function renderStar() {
    $('star-list').innerHTML = V.starSentences.map(function (s) {
      return '<div class="star-card" data-starspeak="' + esc(s.ja) + '">' +
        '<div class="lbl">' + esc(s.label) + '</div>' +
        '<div class="ja">' + esc(s.ja) + '</div>' +
        '<div class="ko">' + esc(s.ko) + '</div>' +
        '<div class="me">' + esc(s.me) + '</div>' +
        '</div>';
    }).join('');

    $('kosoado').innerHTML = V.kosoado.groups.map(function (g) {
      return '<div class="ks-group"><h3>' + esc(g.name) + '</h3><p>' + esc(g.note) + '</p>' +
        '<div class="ks-grid">' + g.rows.map(function (r) {
          return '<div class="ks-cell" data-starspeak="' + esc(r.ja) + '"><div class="ja">' + esc(r.ja) + '</div><div class="ko">' + esc(r.ko) + '</div><div class="me">' + esc(r.me) + '</div></div>';
        }).join('') + '</div></div>';
    }).join('');

    $('focus-list').innerHTML = V.focusPoints.map(function (f) {
      return '<div class="focus-item"><h3>' + esc(f.title) + '</h3><p>' + esc(f.body) + '</p>' +
        f.examples.map(function (e) {
          return '<div class="ex" data-starspeak="' + esc(e.ja) + '">' + esc(e.ja) +
            '<div class="ko">' + esc(e.ko) + '</div><div class="me">' + esc(e.me) + '</div></div>';
        }).join('') + '</div>';
    }).join('');
  }

  /* ---------------- 설정 ---------------- */
  function renderSettings() {
    $('key-input').value = settings.key || '';
    $('key-state').textContent = settings.key ? '연결됨' : '없음';
    $('model-select').value = settings.model;
    $('auto-play').checked = !!settings.autoplay;
    document.querySelectorAll('#seg-rate button').forEach(function (b) {
      b.classList.toggle('is-on', Number(b.dataset.rate) === Number(settings.rate));
    });
    document.querySelectorAll('#seg-theme button').forEach(function (b) {
      b.classList.toggle('is-on', b.dataset.theme === (settings.theme || 'auto'));
    });

    const jv = SPEECH.voiceNames('ja-JP');
    const kv = SPEECH.voiceNames('ko-KR');
    $('voice-info').innerHTML =
      '일본어 음성: ' + (jv.length ? esc(jv.join(', ')) : '없음 (아이폰 설정 → 손쉬운 사용 → 콘텐츠 말하기에서 음성 내려받기)') + '<br>' +
      '한국어 음성: ' + (kv.length ? esc(kv.slice(0, 3).join(', ')) : '기본 음성 사용');

    $('data-summary').innerHTML = '누적 ' + stats.total + '문제 · 정답 ' + stats.totalOk + ' · 내가 추가한 단어 ' + added.length + '개';
    $('about-vocab').textContent = allItems().length;
    $('about-version').textContent = 'v1.1.0 · 단어장 기준 ' + V.version;
  }

  async function testKey() {
    const key = $('key-input').value.trim();
    const out = $('key-result');
    if (!key) { out.className = 'key-result bad'; out.textContent = '키를 먼저 입력해 주세요.'; return; }
    out.className = 'key-result';
    out.innerHTML = '<span class="spinner"></span>확인 중…';
    try {
      const r = await window.GEMINI.test(key, $('model-select').value);
      out.className = 'key-result ok';
      out.textContent = '연결 성공 · 사용 모델 ' + r.model;
    } catch (e) {
      out.className = 'key-result bad';
      out.textContent = '연결 실패 · ' + (e.message || '');
    }
  }

  /* ---------------- 이벤트 ---------------- */
  function wire() {
    document.querySelectorAll('.mode-btn').forEach(function (b) {
      b.addEventListener('click', function () {
        if (ui.mode === b.dataset.mode) return;
        ui.mode = b.dataset.mode;
        document.querySelectorAll('.mode-btn').forEach(function (x) { x.classList.toggle('is-on', x === b); });
        newQuestion();
      });
    });

    document.querySelectorAll('.tab').forEach(function (b) {
      b.addEventListener('click', function () { setTab(b.dataset.tab); });
    });

    $('btn-theme').addEventListener('click', function () {
      const order = ['auto', 'dark', 'light'];
      settings.theme = order[(order.indexOf(settings.theme || 'auto') + 1) % 3];
      save(LS.settings, settings);
      applyTheme();
      toast('테마: ' + ({ auto: '자동', dark: '다크', light: '라이트' })[settings.theme]);
    });

    $('key-banner').addEventListener('click', function (e) {
      if (e.target.closest('[data-act="goto-settings"]')) setTab('settings');
    });

    /* 퀴즈 카드: 위임 */
    const card = $('quiz-card');
    card.addEventListener('click', function (e) {
      const t = e.target.closest('[data-act]');
      if (!t) return;
      const act = t.dataset.act;
      if (act === 'listen') { SPEECH.unlock(); playPrompt(); }
      else if (act === 'slow') {
        SPEECH.unlock();
        const opt = speakOptions() || {};
        SPEECH.speak(opt.text, opt.lang, 0.7);
      }
      else if (act === 'toggle-text') { ui.showText = !ui.showText; renderQuiz(); }
      else if (act === 'mic') { SPEECH.unlock(); toggleMic(); }
      else if (act === 'submit') submitAnswer();
      else if (act === 'next') newQuestion();
      else if (act === 'play-answer') playAnswer();
    });
    card.addEventListener('input', function (e) {
      if (e.target && e.target.id === 'answer-input') ui.transcript = e.target.value;
    });

    /* 단어장 */
    $('vocab-search').addEventListener('input', function (e) {
      ui.search = e.target.value;
      renderVocab();
    });
    document.querySelectorAll('#vocab-chips .chip').forEach(function (c) {
      c.addEventListener('click', function () {
        ui.filter = c.dataset.filter;
        document.querySelectorAll('#vocab-chips .chip').forEach(function (x) { x.classList.toggle('is-on', x === c); });
        renderVocab();
      });
    });
    $('vocab-list').addEventListener('click', function (e) {
      const row = e.target.closest('[data-ja]');
      if (!row) return;
      SPEECH.speak(row.dataset.ja, 'ja-JP', settings.rate);
    });
    $('btn-add-word').addEventListener('click', addWord);
    $('btn-toggle-add').addEventListener('click', function () {
      const box = $('add-form');
      const open = box.classList.toggle('hidden');
      $('btn-toggle-add').textContent = open ? '＋ 추가' : '닫기';
      if (!open) setTimeout(function () { const f = $('add-ko'); if (f) f.focus(); }, 80);
    });

    /* 별표 */
    ['star-list', 'kosoado', 'focus-list'].forEach(function (id) {
      $(id).addEventListener('click', function (e) {
        const row = e.target.closest('[data-starspeak]');
        if (!row) return;
        SPEECH.speak(row.dataset.starspeak, 'ja-JP', settings.rate);
      });
    });

    /* 설정 */
    $('btn-save-key').addEventListener('click', function () {
      const key = $('key-input').value.trim();
      settings.key = key;
      save(LS.settings, settings);
      $('key-state').textContent = key ? '연결됨' : '없음';
      renderChips();
      renderQuiz();
      toast(key ? 'API 키를 저장했어요. 이제 AI가 문제를 만들어요.' : 'API 키를 지웠어요.');
      if (key) newQuestion();
    });
    $('btn-test-key').addEventListener('click', testKey);
    $('btn-del-key').addEventListener('click', function () {
      settings.key = '';
      save(LS.settings, settings);
      $('key-input').value = '';
      $('key-state').textContent = '없음';
      $('key-result').textContent = '';
      renderChips();
      renderQuiz();
      toast('API 키를 삭제했어요. 기본 문형으로 계속 연습할 수 있어요.');
    });
    $('model-select').addEventListener('change', function (e) {
      settings.model = e.target.value;
      save(LS.settings, settings);
      toast('모델: ' + settings.model);
    });
    document.querySelectorAll('#seg-rate button').forEach(function (b) {
      b.addEventListener('click', function () {
        settings.rate = Number(b.dataset.rate);
        save(LS.settings, settings);
        renderSettings();
        playPrompt();
      });
    });
    document.querySelectorAll('#seg-theme button').forEach(function (b) {
      b.addEventListener('click', function () {
        settings.theme = b.dataset.theme;
        save(LS.settings, settings);
        applyTheme();
        renderSettings();
      });
    });
    $('auto-play').addEventListener('change', function (e) {
      settings.autoplay = e.target.checked;
      save(LS.settings, settings);
    });
    $('btn-copy-added').addEventListener('click', async function () {
      const txt = JSON.stringify(added.map(function (x) { return { ko: x.ko, ja: x.ja, me: x.me }; }), null, 1);
      if (!added.length) { toast('아직 직접 추가한 단어가 없어요.'); return; }
      try {
        await navigator.clipboard.writeText(txt);
        toast('복사했어요. 채팅에 붙여넣으면 단어장에 합쳐 드릴게요.');
      } catch (e) {
        toast('복사가 막혀 있어요. 길게 눌러 선택해 복사해 주세요.', 3200);
      }
    });
    $('btn-reset').addEventListener('click', function () {
      if (!confirm('학습 기록과 오답 통계를 지울까요? (단어장은 그대로예요)')) return;
      stats = { day: today(), n: 0, ok: 0, total: 0, totalOk: 0, lastDay: '', streak: 0, history: {} };
      words = {};
      save(LS.stats, stats);
      save(LS.words, words);
      renderChips();
      renderSettings();
      toast('학습 기록을 초기화했어요.');
    });

    /* 아이폰 오디오 잠금 해제 */
    document.addEventListener('touchstart', function once() {
      SPEECH.unlock();
      document.removeEventListener('touchstart', once);
    }, { passive: true });
  }

  /* ---------------- 시작 ---------------- */
  function init() {
    applyTheme();
    window.matchMedia('(prefers-color-scheme: light)').addEventListener('change', applyTheme);
    QUIZ.setWordStats(words);

    if (stats.day !== today()) {
      stats.day = today();
      stats.n = 0;
      stats.ok = 0;
      if (stats.lastDay !== yesterday()) stats.streak = 0;
      save(LS.stats, stats);
    }

    $('subtitle').textContent = '단어장 ' + allItems().length + '개 · ' + (settings.key ? 'AI 출제' : '기본 문형');
    wire();
    renderChips();
    newQuestion();

    if ('serviceWorker' in navigator) {
      window.addEventListener('load', function () {
        navigator.serviceWorker.register('./sw.js').catch(function () {});
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
