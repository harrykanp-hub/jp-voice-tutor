/* ============================================================
 * QUIZ — 문장 생성기 · 채점기 · 한글→가나 변환
 * AI 키가 없어도 동작하는 '오프라인 기본 엔진'
 * ============================================================ */
window.QUIZ = (function () {
  const V = window.VOCAB;
  const byId = {};
  V.items.forEach(function (it) { byId[it.id] = it; });

  const wordStats = {}; // {id: {seen, wrong}}  앱에서 주입

  /* ---------------- 기본 도우미 ---------------- */
  const P = {
    ni:   { ja: 'に',   ko: '니',   me: '에' },
    de:   { ja: 'で',   ko: '데',   me: '에서' },
    wo:   { ja: 'を',   ko: '오',   me: '을' },
    ga:   { ja: 'が',   ko: '가',   me: '이' },
    wa:   { ja: 'は',   ko: '와',   me: '은' },
    to:   { ja: 'と',   ko: '토',   me: '와 함께' },
    no:   { ja: 'の',   ko: '노',   me: '의' },
    mo:   { ja: 'も',   ko: '모',   me: '도' },
    kara: { ja: 'から', ko: '카라', me: '부터' },
    made: { ja: 'まで', ko: '마데', me: '까지' }
  };

  function item(id) {
    const it = byId[id];
    if (!it) throw new Error('unknown vocab id: ' + id);
    return it;
  }

  /** 뜻에서 괄호·부가설명을 걷어낸 '문장용' 뜻 */
  function mt(it) {
    return String(it.me || '').replace(/\(.*?\)/g, '').split(',')[0].replace(/\s+/g, ' ').trim();
  }

  function w(it, opt) {
    const o = {
      id: it.id,
      ja: it.ja,
      ko: it.ko,
      me: (opt && opt.me) || mt(it)
    };
    return o;
  }

  /** 명사 + 조사 (조사는 붙여 씀) */
  function wp(it, p) {
    const o = w(it);
    o.ja = it.ja + p.ja;
    o.ko = it.ko + p.ko;
    o.me = mt(it) + p.me;
    o.particle = p.ja;
    o.stemJa = it.ja;
    o.stemKo = it.ko;
    o.stemMe = mt(it);
    return o;
  }

  /** 고정 표현 조각 */
  function fx(ja, ko, me, extra) {
    return Object.assign({ ja: ja, ko: ko, me: me, fixed: true }, extra || {});
  }

  /* ---------------- 문장 조립 ---------------- */
  function buildSentence(parts) {
    const words = parts.filter(Boolean);
    return {
      ja: words.map(function (x) { return x.ja; }).join(' ').replace(/\s+/g, ' ').trim(),
      speakJa: words.map(function (x) { return x.ja; }).join('').replace(/\s+/g, ''),
      ko: words.map(function (x) { return x.ko; }).join(' ').replace(/\s+/g, ' ').trim(),
      me: words.map(function (x) { return x.me; }).join(' ').replace(/\s+/g, ' ').trim(),
      words: words,
      used: words.map(function (x) { return x.id; }).filter(Boolean)
    };
  }

  /* ---------------- 고르기 (신규·오답 가중) ---------------- */
  function weightOf(id) {
    const it = byId[id];
    if (!it) return 1;
    let v = 1;
    if (it.added === '11-26') v = 3.2;
    else if (it.added === '11-23') v = 2.5;
    else if (it.added === '11-18') v = 1.9;
    const st = wordStats[id];
    if (st) {
      if (st.wrong) v *= 1 + 0.55 * Math.min(st.wrong, 4);
      if (st.seen) v *= 0.8;
    }
    return v;
  }

  function pickFrom(list) {
    let total = 0;
    const ws = list.map(function (x) { return weightOf(x); });
    ws.forEach(function (x) { total += x; });
    let r = Math.random() * total;
    for (let i = 0; i < list.length; i++) {
      r -= ws[i];
      if (r <= 0) return list[i];
    }
    return list[list.length - 1];
  }

  function pick(list) { return list[Math.floor(Math.random() * list.length)]; }

  /* ---------------- 시간 보조 표현 (단어장엔 없는 조립용) ---------------- */
  const CLOCK = [
    ['いちじ', '이치지', '1시'], ['にじ', '니지', '2시'], ['さんじ', '산지', '3시'],
    ['よじ', '요지', '4시'], ['ごじ', '고지', '5시'], ['ろくじ', '로쿠지', '6시'],
    ['しちじ', '시치지', '7시'], ['はちじ', '하치지', '8시'], ['くじ', '쿠지', '9시'],
    ['じゅうじ', '쥬지', '10시'], ['じゅういちじ', '쥬이치지', '11시'], ['じゅうにじ', '쥬니지', '12시']
  ];

  function clockW(idx, p) {
    const c = CLOCK[idx];
    const ww = { ja: c[0], ko: c[1], me: c[2] };
    if (p) {
      ww.ja += p.ja; ww.ko += p.ko; ww.me += p.me;
      ww.particle = p.ja; ww.stemJa = c[0]; ww.stemKo = c[1];
    }
    return ww;
  }

  const MINUTES = [
    { ja: 'はん', ko: '한', me: '30분' },
    { ja: 'さんじゅっぷん', ko: '산쥬뿐', me: '30분' },
    { ja: 'じゅうごふん', ko: '쥬고훈', me: '15분' },
    { ja: 'ごふん', ko: '고훈', me: '5분' },
    { ja: 'にじゅっぷん', ko: '니쥬뿐', me: '20분' }
  ];

  /* ---------------- 어휘 묶음 ---------------- */
  const TIMES = ['shuumatsu', 'ashita', 'doyoubi', 'nichiyoubi', 'raishuu'];
  const FOODS = ['onigiri', 'tenpura', 'udon', 'soba', 'teishoku', 'hirugohan', 'bangohan', 'asagohan', 'aisukuriimu'];
  const BUYABLES = ['fuku', 'saifu', 'kutsu', 'onigiri', 'aisukuriimu'];
  const PEOPLE = ['kazoku', 'kanojo', 'kareshi', 'haha', 'chichi', 'ani', 'ane'];
  const ADJ_NOUN = [['akai', 'fuku'], ['ookii', 'saifu'], ['chiisai', 'kutsu'], ['takai', 'saifu'], ['yasui', 'kutsu'], ['akarui', 'fuku']];
  const COUNTERS = ['hitotsu', 'futatsu', 'mittsu', 'yottsu'];

  /* ---------------- 문형 (템플릿) ---------------- */
  const TEMPLATES = [
    /* 1. 주말에 공원에서 달립니다 */
    function () {
      const t = item(pickFrom(TIMES));
      const p = item(pickFrom(['koen', 'umi']));
      const v = item(pick(['hashirimasu', 'asobimasu']));
      const a = buildSentence([wp(t, P.ni), wp(p, P.de), w(v)]);
      const q = buildSentence([wp(t, P.ni), fx('どこで', '도코데', '어디에서'), w(v), fx('か', '카', '?', { q: true })]);
      return { q: q, a: a, focus: ['장소 데', '시간 니'] };
    },
    /* 2. 내일 온천에 갑니다 */
    function () {
      const t = item(pickFrom(TIMES));
      const a = buildSentence([wp(t, P.ni), wp(item('onsen'), P.ni), w(item('ikimasu'))]);
      const q = buildSentence([wp(t, P.ni), fx('どこに', '도코니', '어디에'), w(item('ikimasu')), fx('か', '카', '?', { q: true })]);
      return { q: q, a: a, focus: ['방향 니'] };
    },
    /* 3. 내일 주먹밥을 먹습니다 */
    function () {
      const t = item(pickFrom(['ashita', 'doyoubi', 'nichiyoubi']));
      const f = item(pickFrom(FOODS));
      const a = buildSentence([wp(t, P.ni), wp(f, P.wo), w(item('tabemasu'))]);
      const q = buildSentence([wp(t, P.ni), fx('なにを', '나니오', '무엇을'), w(item('tabemasu')), fx('か', '카', '?', { q: true })]);
      return { q: q, a: a, focus: ['목적어 오', '시간 니'] };
    },
    /* 4. 가게에서 빨간 지갑을 삽니다 */
    function () {
      const t = item(pickFrom(TIMES));
      const pair = pick(ADJ_NOUN);
      const adj = item(pair[0]);
      const noun = item(pair[1]);
      const a = buildSentence([wp(t, P.ni), wp(item('mise'), P.de), w(adj), wp(noun, P.wo), w(item('kaimasu'))]);
      const q = buildSentence([wp(t, P.ni), wp(item('mise'), P.de), fx('なにを', '나니오', '무엇을'), w(item('kaimasu')), fx('か', '카', '?', { q: true })]);
      return { q: q, a: a, focus: ['장소 데', '목적어 오'] };
    },
    /* 5. 주말에 가족과 점심을 만듭니다 */
    function () {
      const t = item(pickFrom(TIMES));
      const person = item(pickFrom(PEOPLE));
      const dish = item(pickFrom(['hirugohan', 'bangohan', 'misoshiru', 'onigiri', 'udon', 'soba']));
      const a = buildSentence([wp(t, P.ni), wp(person, P.to), wp(dish, P.wo), w(item('tsukurimasu'))]);
      const q = buildSentence([wp(t, P.ni), fx('なにを', '나니오', '무엇을'), w(item('tsukurimasu')), fx('か', '카', '?', { q: true })]);
      return { q: q, a: a, focus: ['함께 토', '목적어 오'] };
    },
    /* 6. 내일 혼자서 코코아를 만듭니다 */
    function () {
      const t = item(pickFrom(TIMES));
      const dish = item(pickFrom(['hirugohan', 'bangohan', 'misoshiru', 'kokoa']));
      const a = buildSentence([wp(t, P.ni), w(item('hitoride')), wp(dish, P.wo), w(item('tsukurimasu'))]);
      const q = buildSentence([wp(t, P.ni), fx('なにを', '나니오', '무엇을'), w(item('tsukurimasu')), fx('か', '카', '?', { q: true })]);
      return { q: q, a: a, focus: ['목적어 오'] };
    },
    /* 7. 주말에 동영상을 봅니다 */
    function () {
      const t = item(pickFrom(TIMES));
      const a = buildSentence([wp(t, P.ni), wp(item('douga'), P.wo), w(item('mimasu'))]);
      const q = buildSentence([wp(t, P.ni), fx('なにを', '나니오', '무엇을'), w(item('mimasu')), fx('か', '카', '?', { q: true })]);
      return { q: q, a: a, focus: ['목적어 오'] };
    },
    /* 8. 몇 시에 자요? — 10시에 잡니다 */
    function () {
      const idx = Math.floor(Math.random() * 8) + 4; // 5시~12시
      const v = item(pick(['nemasu', 'okimasu']));
      const a = buildSentence([clockW(idx, P.ni), w(v)]);
      const q = buildSentence([fx('なんじに', '난지니', '몇 시에'), w(v), fx('か', '카', '?', { q: true })]);
      return { q: q, a: a, focus: ['시간 니', '난지'] };
    },
    /* 9. 하루 일정 (소레카라) */
    function () {
      const f1 = item(pickFrom(['asagohan', 'onigiri', 'tenpura']));
      const p2 = item(pickFrom(['koen', 'mise', 'onsen']));
      const f3 = item(pickFrom(['bangohan', 'misoshiru', 'soba', 'udon']));
      const a = buildSentence([
        clockW(6, P.ni), wp(f1, P.wo), w(item('tabemasu')),
        clockW(9, P.ni), wp(p2, P.ni), w(item('ikimasu')),
        fx('それから', '소레카라', '그리고'),
        clockW(11, P.ni), wp(f3, P.wo), w(item('tsukurimasu'))
      ]);
      const q = buildSentence([fx('スケジュールは', '스케주루와', '일정은'), fx('どうですか', '도우데스카', '어떻습니까?', { q: true })]);
      return { q: q, a: a, focus: ['시간 니', '소레카라'] };
    },
    /* 10. 9시부터 11시까지 공원에서 놉니다 */
    function () {
      const p = item(pick(['koen', 'puuru']));
      const v = item(p.id === 'puuru' ? 'oyogimasu' : pick(['asobimasu', 'hashirimasu']));
      const a = buildSentence([
        clockW(8, P.kara), clockW(10, P.made), wp(p, P.de), w(v)
      ]);
      const q = buildSentence([fx('なんじから', '난지카라', '몇 시부터'), fx('なんじまで', '난지마데', '몇 시까지'), w(v), fx('か', '카', '?', { q: true })]);
      return { q: q, a: a, focus: ['카라 마데', '장소 데'] };
    },
    /* 11. 빨간 지갑이 갖고 싶습니다 (が) */
    function () {
      const pair = pick(ADJ_NOUN);
      const adj = item(pair[0]);
      const noun = item(pair[1]);
      const a = buildSentence([w(adj), wp(noun, P.ga), fx('ほしいです', '호시이데스', '갖고 싶습니다')]);
      const q = buildSentence([fx('なにが', '나니가', '무엇이'), fx('ほしいですか', '호시이데스카', '갖고 싶습니까?', { q: true })]);
      return { q: q, a: a, focus: ['호시이 앞은 가'] };
    },
    /* 12. 주먹밥을 두 개 먹습니다 */
    function () {
      const f = item(pickFrom(['onigiri', 'tenpura', 'aisukuriimu', 'udon']));
      const c = item(pickFrom(COUNTERS));
      const a = buildSentence([wp(f, P.wo), w(c), w(item('tabemasu'))]);
      const q = buildSentence([wp(f, P.wo), fx('いくつ', '이쿠츠', '몇 개'), w(item('tabemasu')), fx('か', '카', '?', { q: true })]);
      return { q: q, a: a, focus: ['수량 히토츠~요츠'] };
    },
    /* 13. 주문하기 */
    function () {
      const f = item(pickFrom(['onigiri', 'udon', 'soba', 'teishoku', 'misoshiru']));
      const c = item(pickFrom(['hitotsu', 'futatsu']));
      const a = buildSentence([fx('すみません、', '스미마센,', '저기요,'), wp(f, P.wo), w(c), fx('ください', '구다사이', '주세요')]);
      const q = buildSentence([fx('レストランで', '레스토랑데', '레스토랑에서'), fx('なんと言いますか', '난토 이이마스카', '뭐라고 합니까?', { q: true })]);
      return { q: q, a: a, focus: ['주문 표현'] };
    },
    /* 14. 여기 근처에 삽니다 */
    function () {
      const a = buildSentence([fx('ここから', '코코카라', '여기서'), w(item('chikaku')), fx('に', '니', '에'), w(item('sundeimasu'))]);
      const q = buildSentence([fx('どこに', '도코니', '어디에'), w(item('sundeimasu')), fx('か', '카', '?', { q: true })]);
      return { q: q, a: a, focus: ['거주 순데이마스', '방향 니'] };
    },
    /* 15. 겨울은 춥습니다 */
    function () {
      const s = item(pickFrom(['haru', 'natsu', 'aki', 'fuyu']));
      const map = {
        haru: ['あたたかいです', '아타타카이데스', '따뜻합니다'],
        natsu: ['あついです', '아츠이데스', '덥습니다'],
        aki: ['たのしみです', '타노시미데스', '기대됩니다'],
        fuyu: ['さむいです', '사무이데스', '춥습니다']
      };
      const p = map[s.id];
      const a = buildSentence([wp(s, P.wa), fx(p[0], p[1], p[2])]);
      const q = buildSentence([wp(s, P.wa), fx('どうですか', '도우데스카', '어떻습니까?', { q: true })]);
      return { q: q, a: a, focus: ['주제 와'] };
    },
    /* 16. 다음 주 콘서트가 기대됩니다 */
    function () {
      const t = item(pickFrom(['raishuu', 'shuumatsu', 'ashita']));
      const ev = item(pickFrom(['konsaato', 'hanabi', 'yasumi']));
      const a = buildSentence([wp(t, P.no), wp(ev, P.wa), w(item('tanoshimi')), fx('です', '데스', '입니다')]);
      const q = buildSentence([fx('なにが', '나니가', '무엇이'), fx('たのしみですか', '타노시미데스카', '기대됩니까?', { q: true })]);
      return { q: q, a: a, focus: ['주제 와', '노'] };
    },
    /* 17. 여기서 종점까지 전철로 30분 걸립니다 */
    function () {
      const mins = pick(MINUTES);
      const a = buildSentence([
        fx('ここから', '코코카라', '여기서'), wp(item('shuuten'), P.made),
        fx('でんしゃで', '덴샤데', '전철로'), w(item('ikimasu')),
        fx('。', '', ''),
        fx(mins.ja, mins.ko, mins.me), w(item('kurai')), fx('かかります', '카카리마스', '걸립니다')
      ]);
      a.me = '여기서 종점까지 전철로 갑니다. ' + mins.me + ' 정도 걸립니다';
      const q = buildSentence([wp(item('shuuten'), P.made), fx('なんぷん', '난푼', '몇 분'), fx('かかりますか', '카카리마스카', '걸립니까?', { q: true })]);
      return { q: q, a: a, focus: ['카라 마데', '구라이'] };
    },
    /* 18. 이미 먹었어요? */
    function () {
      const f = item(pickFrom(FOODS));
      const a = buildSentence([wp(f, P.wa), fx('もう', '모오', '벌써'), fx('たべました', '타베마시타', '먹었습니다')]);
      const q = buildSentence([wp(f, P.wa), fx('もう', '모오', '벌써'), fx('たべましたか', '타베마시타카', '먹었습니까?', { q: true })]);
      return { q: q, a: a, focus: ['과거형 마시타'] };
    },
    /* 19. 곧 여자친구가 이쪽으로 옵니다 */
    function () {
      const person = item(pickFrom(['kanojo', 'kareshi', 'kazoku', 'haha']));
      const a = buildSentence([w(item('moosugu')), wp(person, P.ga), wp(item('kochira'), P.ni), w(item('kimasu'))]);
      const q = buildSentence([w(item('moosugu')), fx('だれが', '다레가', '누가'), wp(item('kochira'), P.ni), w(item('kimasu')), fx('か', '카', '?', { q: true })]);
      return { q: q, a: a, focus: ['조사 가', '방향 니'] };
    },
    /* 20. 계단은 어디예요? (코·소·아·도) */
    function () {
      const thing = item(pick(['kaidan', 'mise', 'shuuten']));
      const spot = pick([
        { ja: 'ここ', ko: '코코', me: '여기' },
        { ja: 'そこ', ko: '소코', me: '거기' },
        { ja: 'あそこ', ko: '아소코', me: '저기' }
      ]);
      const q = buildSentence([fx('すみません、', '스미마센,', '저기요,'), wp(thing, P.wa), fx('どこですか', '도코데스카', '어디입니까?', { q: true })]);
      const a = buildSentence([wp(thing, P.wa), fx(spot.ja + 'です', spot.ko + '데스', spot.me + '입니다')]);
      return { q: q, a: a, focus: ['코소아도', '주제 와'] };
    },
    /* 21. 일정이 이미 짜였습니다 */
    function () {
      const a = buildSentence([wp(item('sukejuuru'), P.wa), w(item('mou')), fx('できました', '데키마시타', '되었습니다')]);
      const q = buildSentence([wp(item('sukejuuru'), P.wa), fx('どうですか', '도우데스카', '어떻습니까?', { q: true })]);
      return { q: q, a: a, focus: ['과거형', '주제 와'] };
    },
    /* 22. 토요일엔 뭘 해요? → 공원에 갑니다 */
    function () {
      const t = item(pickFrom(['doyoubi', 'nichiyoubi', 'shuumatsu']));
      const p = item(pickFrom(['koen', 'umi', 'onsen', 'mise']));
      const v = item(pick(['ikimasu', 'dekakemasu']));
      const a = buildSentence([wp(t, P.ni), wp(p, P.ni), w(v)]);
      const q = buildSentence([wp(t, P.ni), fx('なにを', '나니오', '무엇을'), fx('しますか', '시마스카', '합니까?', { q: true })]);
      return { q: q, a: a, focus: ['시간 니', '방향 니'] };
    },
    /* 23. 몇 년 전부터 시작했습니다 */
    function () {
      const a = buildSentence([fx('にねんまえから', '니넨마에카라', '2년 전부터'), wp(item('renai'), P.wo), fx('しています', '시테이마스', '하고 있습니다')]);
      const q = buildSentence([fx('いつから', '이츠카라', '언제부터'), fx('していますか', '시테이마스카', '하고 있습니까?', { q: true })]);
      return { q: q, a: a, focus: ['카라', '목적어 오'] };
    }
  ];

  /* ---------------- 문제 만들기 (오프라인) ---------------- */
  function make() {
    const tries = 14;
    let best = null;
    for (let i = 0; i < tries; i++) {
      const t = pick(TEMPLATES);
      let r;
      try { r = t(); } catch (e) { continue; }
      if (!r || !r.a || !r.a.ja) continue;
      r.score = r.a.used.reduce(function (s, id) { return s + weightOf(id); }, 0) + Math.random();
      if (!best || r.score > best.score) best = r;
    }
    if (!best) {
      best = {
        q: buildSentence([fx('なにを', '나니오', '무엇을'), fx('たべますか', '타베마스카', '먹습니까?', { q: true })]),
        a: buildSentence([wp(item('onigiri'), P.wo), w(item('tabemasu'))]),
        focus: ['목적어 오']
      };
    }
    const clean = function (s) { return String(s || '').replace(/\s*。\s*/g, '。').trim(); };
    return {
      id: 'local-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
      source: 'local',
      qJa: clean(best.q.speakJa || best.q.ja.replace(/\s+/g, '')),
      qJaSpaced: clean(best.q.ja),
      qKo: clean(best.q.ko),
      qMe: clean(best.q.me),
      aJa: clean(best.a.speakJa || best.a.ja.replace(/\s+/g, '')),
      aJaSpaced: clean(best.a.ja),
      aKo: clean(best.a.ko),
      aMe: clean(best.a.me),
      words: best.a.words,
      focus: best.focus || []
    };
  }

  /* ---------------- 한글 발음 → 가나 (채점 보조) ---------------- */
  const CHO = ['g', 'kk', 'n', 'd', 'tt', 'r', 'm', 'b', 'pp', 's', 'ss', '', 'j', 'jj', 'ch', 'k', 't', 'p', 'h'];
  const JUNG = ['a', 'e', 'ya', 'ye', 'o', 'e', 'yo', 'ye', 'o', 'wa', 'we', 'we', 'yo', 'u', 'wo', 'we', 'wi', 'yu', 'u', 'i', 'i'];
  const JONG = ['', 'k', 'k', 'k', 'n', 'n', 'n', 't', 'l', 'lk', 'lm', 'lb', 'ls', 'lt', 'lp', 'l', 'm', 'p', 'ps', 't', 't', 'ng', 't', 't', 'k', 't', 'p', 't'];

  const CV = {
    a: 'あ', i: 'い', u: 'う', e: 'え', o: 'お',
    ka: 'か', ki: 'き', ku: 'く', ke: 'け', ko: 'こ',
    ga: 'が', gi: 'ぎ', gu: 'ぐ', ge: 'げ', go: 'ご',
    sa: 'さ', shi: 'し', su: 'す', se: 'せ', so: 'そ',
    za: 'ざ', ji: 'じ', zu: 'ず', ze: 'ぜ', zo: 'ぞ',
    ta: 'た', chi: 'ち', tsu: 'つ', te: 'て', to: 'と',
    da: 'だ', di: 'ぢ', du: 'づ', de: 'で', do: 'ど',
    na: 'な', ni: 'に', nu: 'ぬ', ne: 'ね', no: 'の',
    ha: 'は', hi: 'ひ', fu: 'ふ', he: 'へ', ho: 'ほ',
    ba: 'ば', bi: 'び', bu: 'ぶ', be: 'べ', bo: 'ぼ',
    pa: 'ぱ', pi: 'ぴ', pu: 'ぷ', pe: 'ぺ', po: 'ぽ',
    ma: 'ま', mi: 'み', mu: 'む', me: 'め', mo: 'も',
    ya: 'や', yu: 'ゆ', yo: 'よ',
    ra: 'ら', ri: 'り', ru: 'る', re: 'れ', ro: 'ろ',
    wa: 'わ', wo: 'を', n: 'ん',
    kya: 'きゃ', kyu: 'きゅ', kyo: 'きょ',
    gya: 'ぎゃ', gyu: 'ぎゅ', gyo: 'ぎょ',
    sha: 'しゃ', shu: 'しゅ', sho: 'しょ', sya: 'しゃ', syu: 'しゅ', syo: 'しょ',
    ja: 'じゃ', ju: 'じゅ', jo: 'じょ', jya: 'じゃ', jyu: 'じゅ', jyo: 'じょ',
    cha: 'ちゃ', chu: 'ちゅ', cho: 'ちょ',
    nya: 'にゃ', nyu: 'にゅ', nyo: 'にょ',
    hya: 'ひゃ', hyu: 'ひゅ', hyo: 'ひょ',
    bya: 'びゃ', byu: 'びゅ', byo: 'びょ',
    pya: 'ぴゃ', pyu: 'ぴゅ', pyo: 'ぴょ',
    mya: 'みゃ', myu: 'みゅ', myo: 'みょ',
    rya: 'りゃ', ryu: 'りゅ', ryo: 'りょ'
  };

  function hangeulToKana(text) {
    const out = [];
    const chars = Array.from(String(text || ''));
    for (let i = 0; i < chars.length; i++) {
      const ch = chars[i];
      const code = ch.charCodeAt(0);
      if (code < 0xac00 || code > 0xd7a3) continue;
      const idx = code - 0xac00;
      let c = CHO[Math.floor(idx / 588)];
      const v = JUNG[Math.floor((idx % 588) / 28)];
      const j = JONG[idx % 28];

      if (c === 'kk') c = 'k';
      else if (c === 'tt') c = 't';
      else if (c === 'pp') c = 'p';
      else if (c === 'ss') c = 's';
      else if (c === 'jj') c = 'j';

      let rom;
      if (c === 'ch' && v === 'u') rom = 'tsu';
      else if (c === 'ch' && v === 'i') rom = 'chi';
      else if (c === 's' && v === 'i') rom = 'shi';
      else if (c === 'j' && v === 'i') rom = 'ji';
      else if (c === 'j' && v === 'u') rom = 'ju';
      else rom = c + v;

      const kana = CV[rom];
      if (kana) out.push(kana);

      if (j) {
        if (j === 'n' || j === 'ng' || j === 'm') out.push('ん');
        else if (j === 'l') out.push('る');
        else if (j === 'p' || j === 'b') out.push('ぶ');
        else out.push('っ');
      }
    }
    return out.join('');
  }

  /* ---------------- 정규화 ---------------- */
  const KATA = 'ァアィイゥウェエォオカガキギクグケゲコゴサザシジスズセゼソゾタダチヂッツヅテデトドナニヌネノハバパヒビピフブプヘベペホボポマミムメモャヤュユョヨラリルレロワヲン';
  const HIRA = 'ぁあぃいぅうぇえぉおかがきぎくぐけげこごさざしじすずせぜそぞただちぢっつづてでとどなにぬねのはばぱひびぴふぶぷへべぺほぼぽまみむめもゃやゅゆょよらりるれろわをん';

  function kataToHira(s) {
    return Array.from(String(s || '')).map(function (ch) {
      const i = KATA.indexOf(ch);
      return i >= 0 ? HIRA[i] : ch;
    }).join('');
  }

  function normalizeJa(s) {
    let t = kataToHira(s || '');
    t = t.replace(/[\s\u3000]/g, '');
    t = t.replace(/[、。,.!?！？「」『』・~〜…·'"()\[\]{}]/g, '');
    return t;
  }

  function normalizeKo(s) {
    return String(s || '')
      .replace(/[\s\u3000]/g, '')
      .replace(/[、。,.!?！？~〜…·'"()\[\]{}]/g, '');
  }

  function levenshtein(a, b) {
    if (a === b) return 0;
    const al = a.length, bl = b.length;
    if (!al) return bl;
    if (!bl) return al;
    let prev = new Array(bl + 1);
    let cur = new Array(bl + 1);
    for (let j = 0; j <= bl; j++) prev[j] = j;
    for (let i = 1; i <= al; i++) {
      cur[0] = i;
      const ca = a.charCodeAt(i - 1);
      for (let j = 1; j <= bl; j++) {
        const cost = ca === b.charCodeAt(j - 1) ? 0 : 1;
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      }
      const tmp = prev; prev = cur; cur = tmp;
    }
    return prev[bl];
  }

  function similarity(a, b) {
    if (!a && !b) return 1;
    const m = Math.max(a.length, b.length);
    if (!m) return 1;
    return Math.max(0, 1 - levenshtein(a, b) / m);
  }

  /* ---------------- 조사 교정 ---------------- */
  const PARTICLE_NAMES = { 'に': 1, 'で': 1, 'を': 1, 'が': 1, 'は': 1, 'と': 1, 'も': 1, 'の': 1, 'へ': 1 };

  function particleHint(p) {
    if (p === 'に') return '(시간·방향에는 니, 그 장소에서 하는 행동은 데)';
    if (p === 'で') return '(그 장소에서 하는 행동에는 데)';
    if (p === 'を') return '(먹다·사다·만들다 앞의 목적어는 오)';
    if (p === 'が') return '(호시이·키마스 앞의 주어는 가)';
    if (p === 'は') return '(주제를 말할 때는 와)';
    if (p === 'と') return '(함께 하는 사람은 토)';
    return '';
  }

  function particleTips(answerJa, words) {
    const tips = [];
    const ans = normalizeJa(answerJa);
    if (!ans) return tips;
    (words || []).forEach(function (wd) {
      if (!wd.particle || !wd.stemJa) return;
      const stem = normalizeJa(wd.stemJa);
      if (ans.indexOf(stem + wd.particle) >= 0) return;
      const at = ans.indexOf(stem);
      if (at < 0) return;
      const after = ans.charAt(at + stem.length);
      if (after && PARTICLE_NAMES[after] && after !== wd.particle) {
        tips.push('「' + wd.stemJa + '」 뒤에는 「' + wd.particle + '」를 써야 해요. 지금은 「' + after + '」가 들어갔어요. ' + particleHint(wd.particle));
      } else if (!after) {
        tips.push('「' + wd.stemJa + '」 뒤에 조사 「' + wd.particle + '」가 빠졌어요. ' + particleHint(wd.particle));
      }
    });
    return tips.slice(0, 2);
  }

  /* ---------------- 채점 (오프라인) ---------------- */
  function gradeOffline(quiz, raw, mode) {
    const input = String(raw || '').trim();
    if (!input) {
      return {
        score: 0, verdict: '다시', summary: '답을 못 들었어요. 다시 한 번 말해 주세요.',
        tips: [], correctedJa: quiz.aJaSpaced || quiz.aJa, correctedKo: quiz.aMe
      };
    }

    let sim;
    let tips = [];

    if (mode === 'ja-ko') {
      const a = normalizeKo(input);
      sim = Math.max(similarity(a, normalizeKo(quiz.aMe)), similarity(a, normalizeKo(quiz.aKo)));
      if (sim < 0.8) tips.push('뜻을 우리말로 옮겨 보세요: 「' + quiz.aMe + '」');
    } else {
      const hasHangeul = /[가-힣]/.test(input);
      const asJa = hasHangeul ? hangeulToKana(input) : input;
      const a = normalizeJa(asJa);
      const b = normalizeJa(quiz.aJa);
      sim = similarity(a, b);
      const stems = (quiz.words || []).map(function (x) { return x.stemJa || x.ja; }).filter(Boolean);
      if (stems.length) {
        let hit = 0;
        stems.forEach(function (s) {
          const n = normalizeJa(s);
          if (!n) return;
          const probe = n.slice(0, Math.max(2, Math.ceil(n.length * 0.7)));
          if (a.indexOf(probe) >= 0) hit++;
        });
        const ratio = hit / stems.length;
        sim = Math.max(sim, sim * 0.45 + ratio * 0.55);
      }
      tips = particleTips(asJa, quiz.words);
    }

    let verdict, summary;
    if (sim >= 0.92) { verdict = '완벽'; summary = '완벽해요! 조사까지 정확합니다 👏'; }
    else if (sim >= 0.78) { verdict = '거의 정답'; summary = '거의 다 왔어요! 한 군데만 다듬으면 완벽합니다.'; }
    else if (sim >= 0.55) { verdict = '아쉬움'; summary = '좋아요, 절반은 맞았어요. 아래 정답과 비교해 보세요.'; }
    else { verdict = '다시'; summary = '이번엔 조금 어려웠죠? 정답을 보고 한 번 더 말해 봐요.'; }

    return {
      score: Math.round(Math.max(0.05, Math.min(1, sim)) * 100),
      verdict: verdict,
      summary: summary,
      tips: tips,
      correctedJa: quiz.aJaSpaced || quiz.aJa,
      correctedKo: quiz.aMe
    };
  }

  /* ---------------- 자체 점검 (개발용) ---------------- */
  function selfTest(n) {
    const errors = [];
    for (let i = 0; i < (n || 300); i++) {
      let q;
      try { q = make(); } catch (e) { errors.push('make(): ' + e.message); continue; }
      ['qJa', 'aJa', 'aKo', 'aMe'].forEach(function (k) {
        if (!q[k]) errors.push(k + ' empty in template');
      });
      if (/[가-힣]/.test(q.aJa)) errors.push('aJa has hangeul: ' + q.aJa);
      if (/[ぁ-ん]/.test(q.aKo)) errors.push('aKo has kana: ' + q.aKo);
      if (/\s{2,}|。\s+。/.test(q.aJaSpaced)) errors.push('spacing: ' + q.aJaSpaced);
    }
    return { ok: errors.length === 0, errors: errors.slice(0, 10) };
  }

  return {
    item: item,
    make: make,
    gradeOffline: gradeOffline,
    hangeulToKana: hangeulToKana,
    normalizeJa: normalizeJa,
    normalizeKo: normalizeKo,
    similarity: similarity,
    templates: TEMPLATES,
    selfTest: selfTest,
    setWordStats: function (s) { Object.assign(wordStats, s || {}); }
  };
})();
