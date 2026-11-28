/* ============================================================
 * GEMINI — Google Gemini API (브라우저에서 직접 호출)
 * 키는 이 기기의 localStorage에만 저장됩니다.
 * ============================================================ */
window.GEMINI = (function () {
  const ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/models/';
  const FALLBACK_MODELS = ['gemini-4-hydrogen', 'gemini-3.8-flash', 'gemini-3.6-flash', 'gemini-3.5-flash-lite', 'gemini-flash-latest'];

  function errText(code, raw) {
    let detail = '';
    try {
      const j = JSON.parse(raw);
      detail = (j.error && j.error.message) || '';
    } catch (e) { detail = String(raw || '').slice(0, 200); }
    if (code === 400) return '요청을 이해하지 못했어요 (400). ' + detail;
    if (code === 401 || code === 403) return 'API 키가 올바르지 않거나 권한이 없어요 (' + code + '). 설정에서 키를 다시 확인해 주세요.';
    if (code === 404) return '모델을 찾을 수 없어요 (404). 설정에서 모델을 다른 것으로 바꿔 주세요.';
    if (code === 429) return '오늘 무료 사용량을 다 썼어요 (429). 잠시 후나 내일 다시 시도해 주세요.';
    if (code >= 500) return '구글 서버가 잠시 불안정해요 (' + code + '). 잠시 후 다시 시도해 주세요.';
    return '요청 실패 (' + code + '). ' + detail;
  }

  function extractJSON(text) {
    if (!text) throw new Error('empty');
    let t = String(text).trim();
    t = t.replace(/^```(?:json)?/i, '').replace(/```$/,'').trim();
    try { return JSON.parse(t); } catch (e) {}
    const s = t.indexOf('{');
    const e2 = t.lastIndexOf('}');
    if (s >= 0 && e2 > s) {
      const body = t.slice(s, e2 + 1);
      try { return JSON.parse(body); } catch (e) {}
      try { return JSON.parse(body.replace(/,\s*([}\]])/g, '$1')); } catch (e) {}
    }
    throw new Error('JSON 형식이 아니에요');
  }

  function collectText(data) {
    const cands = (data && data.candidates) || [];
    for (let i = 0; i < cands.length; i++) {
      const parts = (cands[i].content && cands[i].content.parts) || [];
      const txt = parts.map(function (p) { return p.text || ''; }).join('');
      if (cands[i].finishReason === 'MAX_TOKENS') {
        const err = new Error('응답이 잘렸어요 (출력 한도)');
        err.truncated = true;
        throw err;
      }
      if (txt.trim()) return txt;
    }
    const b = data && data.promptFeedback && data.promptFeedback.blockReason;
    if (b) throw new Error('응답이 차단되었습니다 (' + b + ')');
    throw new Error('빈 응답');
  }

  async function callOnce(key, model, body, timeoutMs) {
    const ctrl = new AbortController();
    const timer = setTimeout(function () { ctrl.abort(); }, timeoutMs || 30000);
    try {
      const res = await fetch(ENDPOINT + encodeURIComponent(model) + ':generateContent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
        body: JSON.stringify(body),
        signal: ctrl.signal
      });
      const raw = await res.text();
      if (!res.ok) {
        const err = new Error(errText(res.status, raw));
        err.status = res.status;
        err.raw = raw;
        throw err;
      }
      return JSON.parse(raw);
    } finally {
      clearTimeout(timer);
    }
  }

  function buildBody(o, v, tokens) {
    const cfg = { maxOutputTokens: tokens };
    if (v.thinking) cfg.thinkingConfig = { thinkingLevel: v.level || 'LOW' };
    if (v.temp) cfg.temperature = o.temperature == null ? 0.9 : o.temperature;
    if (v.json) cfg.responseMimeType = 'application/json';
    const body = {
      contents: [{ role: 'user', parts: [{ text: o.prompt }] }],
      generationConfig: cfg
    };
    if (o.system) body.systemInstruction = { parts: [{ text: o.system }] };
    return body;
  }

  async function generate(key, model, opts) {
    const o = opts || {};
    const models = [model].concat(FALLBACK_MODELS.filter(function (m) { return m !== model; }));
    let lastErr = null;
    let tokens = o.maxTokens || 2048;

    /* 모델·API 버전에 따라 안 받는 설정(JSON 모드·thinking·temperature)이 있으므로
     * 400이 나면 설정을 하나씩 덜어 내며 다시 시도한다. */
    const variants = [];
    if (o.jsonMode !== false) variants.push({ json: true, thinking: true, temp: true });
    variants.push({ json: false, thinking: true, temp: true });
    variants.push({ json: true, thinking: false, temp: true });
    variants.push({ json: false, thinking: false, temp: false });

    for (let mi = 0; mi < models.length; mi++) {
      const m = models[mi];
      let skipModel = false;
      for (let vi = 0; vi < variants.length && !skipModel; vi++) {
        const v = variants[vi];
        let netRetry = 0;
        for (;;) {
          try {
            const data = await callOnce(key, m, buildBody(o, v, tokens), o.timeoutMs);
            return { text: collectText(data), model: m };
          } catch (e) {
            lastErr = e;
            const rawMsg = String(e.message || '') + ' ' + String(e.raw || '');
            if (e.truncated) {
              if (tokens < 8192) { tokens *= 2; continue; }
              skipModel = true; break;
            }
            /* 키 자체가 틀린 경우는 설정을 바꿔도 같으니 바로 알린다 */
            if (e.status === 400 && /API key not valid|API_KEY_INVALID|key expired|API key expired/i.test(rawMsg)) throw e;
            if (e.status === 400) break;          // 다음 variant(설정을 줄임)
            if (e.status === 404) { skipModel = true; break; }
            if (e.status === 429 || e.status === 403 || e.status === 401) throw e;
            if (netRetry >= 1) { skipModel = true; break; }   // 네트워크 실패는 한 번 더
            netRetry = 1;
          }
        }
      }
    }
    throw lastErr || new Error('요청 실패');
  }

  /* ---------------- 키 확인 ---------------- */
  async function test(key, model) {
    const r = await generate(key, model || FALLBACK_MODELS[0], {
      prompt: '연결 테스트입니다. {"ok":true} 라고만 답하세요.',
      temperature: 0,
      maxTokens: 512,
      timeoutMs: 20000
    });
    return r;
  }

  /* ---------------- 문제 생성 ---------------- */
  function vocabLines(items, extraItems) {
    const all = items.concat(extraItems || []);
    return all.map(function (it) {
      return it.id + '|' + it.ko + '|' + it.ja + '|' + String(it.me).replace(/\|/g, '/');
    }).join('\n');
  }

  const SYSTEM = [
    '너는 한국인 학습자 곽태호 님의 일본어 회화 개인 과외 선생님이다.',
    '학습자는 한자·철자보다 한글 발음 표기(예: 슈마츠니)로 일본어를 익힌다.',
    '항상 정중체(です・ます)를 쓰고, 실제 일상 회화에서 쓰는 자연스러운 문장만 만든다.',
    '조사 사용(は/が, に/で, を, と)을 특히 정확히 지킨다.',
    '한글 발음 표기는 한글만 쓴다(가나·한자·로마자 금지). 조사는 소리대로: は→와, へ→에, を→오.'
  ].join('\n');

  async function makeQuiz(cfg) {
    const modeText = {
      'ja-ja': '일본어 질문을 듣고 일본어로 대답하는 회화 연습',
      'ko-ja': '한국어 뜻을 듣고 일본어로 말하는 연습',
      'ja-ko': '일본어 문장을 듣고 한국어 뜻으로 답하는 연습'
    }[cfg.mode] || '일본어 회화 연습';

    const prompt = [
      '[학습 유형] ' + modeText,
      '[단어장] (형식: id|한글표기|일본어|한국어뜻)',
      vocabLines(cfg.items, cfg.extra),
      '',
      '[우선 출제 어휘] ' + (cfg.priority || []).join(', '),
      '[집중 교정] 조사 데/니, 오/가, 와/토, 카이마스/츠쿠리마스, 순데이마스/카이마스',
      cfg.avoid && cfg.avoid.length ? '[최근에 낸 문장 — 같은 문장·같은 조합 금지] ' + cfg.avoid.join(' / ') : '',
      '',
      '위 단어장의 단어(와 그 활용형)만 사용해 문제 1개를 만들어라.',
      '조건: 6~10어절, 정중체, 일상에서 쓸 법한 문장, 조사 정확.',
      '한글 발음은 실제 들리는 소리대로 적는다. 예: スケジュールはどうですか。→ 스케주루와 도우데스카',
      '출력은 아래 JSON 하나만. 다른 설명 금지.',
      '{',
      '  "questionJa": "질문(일본어, 가나)",',
      '  "questionKo": "질문의 한글 발음 표기(한글만)",',
      '  "questionMe": "질문의 한국어 뜻",',
      '  "answerJa": "정답 문장(일본어, 가나)",',
      '  "answerKo": "정답의 한글 발음 표기(한글만)",',
      '  "answerMe": "정답의 한국어 뜻",',
      '  "hint": "정답 첫 두 어절 힌트(한글 표기)",',
      '  "focus": ["니","데"],',
      '  "words": [{"ja":"しゅうまつに","ko":"슈마츠니","me":"주말에"}]',
      '}'
    ].filter(Boolean).join('\n');

    const r = await generate(cfg.key, cfg.model, { prompt: prompt, system: SYSTEM, temperature: 0.95, maxTokens: 3072 });
    const j = extractJSON(r.text);
    if (!j.answerJa) throw new Error('정답 문장이 비어 있어요');
    return {
      id: 'ai-' + Date.now(),
      source: 'ai',
      model: r.model,
      qJa: j.questionJa || j.answerJa,
      qJaSpaced: j.questionJa || j.answerJa,
      qKo: j.questionKo || '',
      qMe: j.questionMe || '',
      aJa: j.answerJa,
      aJaSpaced: j.answerJa,
      aKo: j.answerKo || '',
      aMe: j.answerMe || '',
      hint: j.hint || '',
      words: Array.isArray(j.words) ? j.words.filter(function (x) { return x && x.ja; }) : [],
      focus: Array.isArray(j.focus) ? j.focus : []
    };
  }

  /* ---------------- 채점 ---------------- */
  async function grade(cfg) {
    const quiz = cfg.quiz;
    const answer = cfg.answer;
    const modeLabel = { 'ja-ja': '일본어로 말하기', 'ko-ja': '한국어→일본어', 'ja-ko': '일본어→한국어' }[cfg.mode] || '';
    const prompt = [
      '[유형] ' + modeLabel,
      '[문제] ' + (quiz.qJaSpaced || quiz.qJa),
      '[기대 정답(일본어)] ' + (quiz.aJaSpaced || quiz.aJa),
      '[기대 정답(한국어 뜻)] ' + (quiz.aMe || ''),
      '[학습자 답] ' + answer,
      '',
      '위 학습자 답을 채점하라. 음성 인식 오류로 글자가 조금 틀린 것은 감점하지 말고, 의미·문법·조사가 맞았는지를 본다.',
      '조사 오류(に/で, を/が, は/と)는 반드시 짚어 주고, 어떻게 고치면 되는지 한 줄로 알려 준다.',
      '말투는 밝고 유쾌한 존댓말. 이모지는 1개까지.',
      '출력은 아래 JSON 하나만.',
      '{',
      '  "score": 0에서 100 사이 정수,',
      '  "verdict": "완벽" | "거의 정답" | "아쉬움" | "다시",',
      '  "summary": "한두 문장 피드백",',
      '  "tips": ["고칠 점 한 줄"],',
      '  "correctedJa": "가장 자연스러운 정답 문장",',
      '  "correctedKo": "그 문장의 한국어 뜻"',
      '}'
    ].join('\n');

    const r = await generate(cfg.key, cfg.model, { prompt: prompt, system: SYSTEM, temperature: 0.4, maxTokens: 2048 });
    const j = extractJSON(r.text);
    const score = Math.max(0, Math.min(100, Number(j.score) || 0));
    return {
      score: score,
      verdict: j.verdict || (score >= 90 ? '완벽' : score >= 75 ? '거의 정답' : score >= 55 ? '아쉬움' : '다시'),
      summary: j.summary || '',
      tips: Array.isArray(j.tips) ? j.tips.slice(0, 3) : [],
      correctedJa: j.correctedJa || quiz.aJaSpaced || quiz.aJa,
      correctedKo: j.correctedKo || quiz.aMe || ''
    };
  }

  /* ---------------- 음성 전사 (녹음 → 글자) ---------------- */
  async function transcribe(cfg) {
    const prompt = [
      '이 녹음은 한국인 학습자가 말한 ' + (cfg.lang === 'ko-KR' ? '한국어' : '일본어') + '입니다.',
      '들린 말을 그대로 받아쓰기만 하세요. 설명·번역·따옴표 없이 말한 내용만 출력하세요.',
      '알아듣기 어려우면 들린 대로 최대한 적으세요.'
    ].join('\n');
    const base = [
      { inlineData: { mimeType: cfg.mimeType || 'audio/mp4', data: cfg.base64 } },
      { text: prompt }
    ];
    const bodies = [
      { contents: [{ role: 'user', parts: base }], generationConfig: { maxOutputTokens: 1024, thinkingConfig: { thinkingLevel: 'LOW' } } },
      { contents: [{ role: 'user', parts: base }], generationConfig: { maxOutputTokens: 1536 } }
    ];
    const models = [cfg.model].concat(FALLBACK_MODELS.filter(function (m) { return m !== cfg.model; }));
    let lastErr = null;
    for (let i = 0; i < models.length; i++) {
      for (let b = 0; b < bodies.length; b++) {
        try {
          const data = await callOnce(cfg.key, models[i], bodies[b], 45000);
          return String(collectText(data)).trim();
        } catch (e) {
          lastErr = e;
          if (e.status === 429 || e.status === 403 || e.status === 401) throw e;
          if (e.status === 400 && /API key not valid|API_KEY_INVALID|key expired/i.test(String(e.message || '') + String(e.raw || ''))) throw e;
          if (e.status === 404) break;
          if (e.status === 400) continue;
        }
      }
    }
    throw lastErr || new Error('음성 인식 실패');
  }

  return { test: test, makeQuiz: makeQuiz, grade: grade, transcribe: transcribe, FALLBACK_MODELS: FALLBACK_MODELS };
})();
