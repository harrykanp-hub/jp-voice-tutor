/* ============================================================
 * QUIZ — 문장 생성기 · 채점기 · 한글→가나 변환
 * AI 키가 없어도 동작하는 '오프라인 기본 엔진'
 * ============================================================ */
window.QUIZ = (function () {
  const V = window.VOCAB;
  const byId = {};
  V.items.forEach(function (it) { byId[it.id] = it; });

  const wordStats = {}; // {id: {seen, wrong, right}}

  /* ---------------- 기본 도우미 ---------------- */
  // kind: 한국어 조사 처리 방식
  const P = {
    ni:   { ja: 'に',   ko: '니',   me: '에',     kind: 'e' },
    de:   { ja: 'で',   ko: '데',   me: '에서',   kind: 'e' },
    wo:   { ja: 'を',   ko: '오',   me: '',       kind: 'object' },
    ga:   { ja: 'が',   ko: '가',   me: '',       kind: 'subject' },
    wa:   { ja: 'は',   ko: '와',   me: '',       kind: 'topic' },
    to:   { ja: 'と',   ko: '토',   me: '',       kind: 'with' },
    no:   { ja: 'の',   ko: '노',   me: '의',     kind: 'e' },
    mo:   { ja: 'も',   ko: '모',   me: '도',     kind: 'e' },
    kara: { ja: 'から', ko: '카라', me: '부터',   kind: 'e' },
    made: { ja: 'まで', ko: '마데', me: '까지',   kind: 'e' }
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

  /** 형용사 관형형 (한국어) */
  const ADJ_ATTR = {
    akai: '빨간', ookii: '큰', chiisai: '작은', takai: '비싼', yasui: '싼',
    akarui: '밝은', atatakai: '따뜻한', atsui: '더운', samui: '추운',
    hayai: '빠른', nagai: '긴', furui: '오래된', hoshii: '갖고 싶은'
  };

  /** 받침 유무 (한국어 조사 선택) */
  function hasBatchim(word) {
    const s = String(word || '').replace(/[\s.?!,]/g, '');
    if (!s) return null;
    const code = s.charCodeAt(s.length - 1);
    if (code < 0xac00 || code > 0xd7a3) return null;
    return ((code - 0xac00) % 28) !== 0;
  }

  const PAIR = {
    object: ['을', '를'],
    subject: ['이', '가'],
    topic: ['은', '는'],
    with: ['과', '와']
  };

  function koParticle(base, kind) {
    if (kind === 'e') return null;
    const pair = PAIR[kind];
    if (!pair) return '';
    const b = hasBatchim(base);
    if (b === null) return pair[1];
    return b ? pair[0] : pair[1];
  }

  // 조사를 붙이지 않는 예외 (내일 + 에 → 내일 / あしたに → あした)
  const KO_NO_PARTICLE = { ashita: { e: true } };
  const JA_NO_PARTICLE = { ashita: true, raishuu: true };

  function w(it, opt) {
    const o = {
      id: it.id,
      ja: it.ja,
      ko: it.ko,
      me: (opt && opt.me) || mt(it)
    };
    if (it.kanji) o.kanji = it.kanji;
    return o;
  }

  /** 명사 + 조사 */
  function wp(it, p) {
    const o = w(it);
    const dropJa = JA_NO_PARTICLE[it.id] && p.kind === 'e';
    o.ja = it.ja + (dropJa ? '' : p.ja);
    o.ko = it.ko + (dropJa ? '' : p.ko);
    const base = mt(it);
    const part = koParticle(base, p.kind);
    const skip = KO_NO_PARTICLE[it.id] && KO_NO_PARTICLE[it.id][p.kind];
    o.me = skip ? base : base + (part == null ? p.me : part);
    o.particle = p.ja;
    o.stemJa = it.ja;
    o.stemKo = it.ko;
    o.stemMe = base;
    return o;
  }

  /** 고정 표현 조각 */
  function fx(ja, ko, me, extra) {
    return Object.assign({ ja: ja, ko: ko, me: me, fixed: true }, extra || {});
  }

  /* ---------------- 문장 조립 ---------------- */
  function joinParts(list, field) {
    let out = '';
    list.forEach(function (x) {
      const v = x[field] || '';
      if (!v) return;
      if (!out) out = v;
      else if (/^[。、,か？?]$/.test(v)) out += v;
      else if (/[、。]$/.test(out)) out += v;
      else out += ' ' + v;
    });
    return out;
  }

  function buildSentence(parts) {
    const words = parts.filter(Boolean);
    let ja = joinParts(words, 'ja');
    if (ja && !/[。？！?!]$/.test(ja)) ja += '。';
    const isQ = words.some(function (x) { return x.q; });
    let me = joinParts(words, 'me');
    if (isQ && me && !/[?？]$/.test(me)) me += '?';
    return {
      ja: ja,
      speakJa: ja.replace(/\s+/g, ''),
      ko: joinParts(words, 'ko'),
      me: me,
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

  /* ---------------- 시간 보조 표현 ---------------- */
  const CLOCK = [
    ['いちじ', '이치지', '1시'], ['にじ', '니지', '2시'], ['さんじ', '산지', '3시'],
    ['よじ', '요지', '4시'], ['ごじ', '고지', '5시'], ['ろくじ', '로쿠지', '6시'],
    ['しちじ', '시치지', '7시'], ['はちじ', '하치지', '8시'], ['くじ', '쿠지', '9시'],
    ['じゅうじ', '쥬지', '10시'], ['じゅういちじ', '쥬이치지', '11시'], ['じゅうにじ', '쥬니지', '12시']
  ];

  function clockW(idx, p) {
    const c = CLOCK[idx];
    const o = { ja: c[0], ko: c[1], me: c[2] };
    if (p) {
      o.ja += p.ja; o.ko += p.ko; o.me += p.me;
      o.particle = p.ja; o.stemJa = c[0]; o.stemKo = c[1];
    }
    return o;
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
  const PEOPLE = ['kazoku', 'kanojo', 'kareshi', 'haha', 'chichi', 'ani', 'ane'];
  const ADJ_NOUN = [['akai', 'fuku'], ['ookii', 'saifu'], ['chiisai', 'kutsu'], ['takai', 'saifu'], ['yasui', 'kutsu'], ['akarui', 'fuku']];
  const COUNTERS = ['hitotsu', 'futatsu', 'mittsu', 'yottsu'];
  const COUNTER_ME = { hitotsu: '한 개', futatsu: '두 개', mittsu: '세 개', yottsu: '네 개' };

  /* ---------------- 문형 (템플릿) ---------------- */
  const TEMPLATES = [
    /* 1. 시간 + 장소에서 달리다/놀다 */
    function () {
      const t = item(pickFrom(TIMES));
      const p = item(pickFrom(['koen', 'umi']));
      const v = item(pick(['hashirimasu', 'asobimasu']));
      const a = buildSentence([wp(t, P.ni), wp(p, P.de), w(v)]);
      const q = buildSentence([wp(t, P.ni), fx('どこで', '도코데', '어디에서'), w(v), fx('か', '카', '', { q: true })]);
      return { q: q, a: a, focus: ['장소 데', '시간 니'] };
    },
    /* 2. 시간 + 온천에 갑니다 */
    function () {
      const t = item(pickFrom(TIMES));
      const a = buildSentence([wp(t, P.ni), wp(item('onsen'), P.ni), w(item('ikimasu'))]);
      const q = buildSentence([wp(t, P.ni), fx('どこに', '도코니', '어디에'), w(item('ikimasu')), fx('か', '카', '', { q: true })]);
      return { q: q, a: a, focus: ['방향 니'] };
    },
    /* 3. 시간 + 음식 + 먹습니다 */
    function () {
      const t = item(pickFrom(['ashita', 'doyoubi', 'nichiyoubi', 'shuumatsu']));
      const f = item(pickFrom(FOODS));
      const a = buildSentence([wp(t, P.ni), wp(f, P.wo), w(item('tabemasu'))]);
      const q = buildSentence([wp(t, P.ni), fx('なにを', '나니오', '무엇을'), w(item('tabemasu')), fx('か', '카', '', { q: true })]);
      return { q: q, a: a, focus: ['목적어 오', '시간 니'] };
    },
    /* 4. 가게에서 형용사 + 명사 + 삽니다 */
    function () {
      const t = item(pickFrom(TIMES));
      const pair = pick(ADJ_NOUN);
      const adj = item(pair[0]);
      const noun = item(pair[1]);
      const a = buildSentence([wp(t, P.ni), wp(item('mise'), P.de), w(adj, { me: ADJ_ATTR[adj.id] }), wp(noun, P.wo), w(item('kaimasu'))]);
      const q = buildSentence([wp(t, P.ni), wp(item('mise'), P.de), fx('なにを', '나니오', '무엇을'), w(item('kaimasu')), fx('か', '카', '', { q: true })]);
      return { q: q, a: a, focus: ['장소 데', '목적어 오'] };
    },
    /* 5. 가족과 점심을 만듭니다 */
    function () {
      const t = item(pickFrom(TIMES));
      const person = item(pickFrom(PEOPLE));
      const dish = item(pickFrom(['hirugohan', 'bangohan', 'misoshiru', 'onigiri', 'udon', 'soba']));
      const a = buildSentence([wp(t, P.ni), wp(person, P.to), wp(dish, P.wo), w(item('tsukurimasu'))]);
      const q = buildSentence([wp(t, P.ni), fx('なにを', '나니오', '무엇을'), w(item('tsukurimasu')), fx('か', '카', '', { q: true })]);
      return { q: q, a: a, focus: ['함께 토', '목적어 오'] };
    },
    /* 6. 혼자서 코코아를 만듭니다 */
    function () {
      const t = item(pickFrom(TIMES));
      const dish = item(pickFrom(['hirugohan', 'bangohan', 'misoshiru', 'kokoa']));
      const a = buildSentence([wp(t, P.ni), w(item('hitoride')), wp(dish, P.wo), w(item('tsukurimasu'))]);
      const q = buildSentence([wp(t, P.ni), fx('なにを', '나니오', '무엇을'), w(item('tsukurimasu')), fx('か', '카', '', { q: true })]);
      return { q: q, a: a, focus: ['목적어 오'] };
    },
    /* 7. 동영상을 봅니다 */
    function () {
      const t = item(pickFrom(TIMES));
      const a = buildSentence([wp(t, P.ni), wp(item('douga'), P.wo), w(item('mimasu'))]);
      const q = buildSentence([wp(t, P.ni), fx('なにを', '나니오', '무엇을'), w(item('mimasu')), fx('か', '카', '', { q: true })]);
      return { q: q, a: a, focus: ['목적어 오'] };
    },
    /* 8. 몇 시에 자요? */
    function () {
      const idx = Math.floor(Math.random() * 8) + 4;
      const v = item(pick(['nemasu', 'okimasu']));
      const a = buildSentence([clockW(idx, P.ni), w(v)]);
      const q = buildSentence([fx('なんじに', '난지니', '몇 시에'), w(v), fx('か', '카', '', { q: true })]);
      return { q: q, a: a, focus: ['시간 니', '난지'] };
    },
    /* 9. 하루 일정 (소레카라) */
    function () {
      const f1 = item(pickFrom(['asagohan', 'onigiri', 'tenpura']));
      const p2 = item(pickFrom(['koen', 'mise', 'onsen']));
      const f3 = item(pickFrom(['bangohan', 'misoshiru', 'soba', 'udon']));
      const a = buildSentence([
        clockW(6, P.ni), wp(f1, P.wo), w(item('tabemasu')), fx('。', '', ''),
        clockW(9, P.ni), wp(p2, P.ni), w(item('ikimasu')), fx('。', '', ''),
        fx('それから', '소레카라', '그리고'),
        clockW(11, P.ni), wp(f3, P.wo), w(item('tsukurimasu'))
      ]);
      const q = buildSentence([fx('スケジュールは', '스케주루와', '일정은'), fx('どうですか', '도우데스카', '어떻습니까?', { q: true })]);
      return { q: q, a: a, focus: ['시간 니', '소레카라'] };
    },
    /* 10. ~부터 ~까지 */
    function () {
      const p = item(pick(['koen', 'puuru']));
      const v = item(p.id === 'puuru' ? 'oyogimasu' : pick(['asobimasu', 'hashirimasu']));
      const a = buildSentence([clockW(8, P.kara), clockW(10, P.made), wp(p, P.de), w(v)]);
      const q = buildSentence([fx('なんじから', '난지카라', '몇 시부터'), fx('なんじまで', '난지마데', '몇 시까지'), w(v), fx('か', '카', '', { q: true })]);
      return { q: q, a: a, focus: ['카라 마데', '장소 데'] };
    },
    /* 11. 갖고 싶은 것 (が) */
    function () {
      const pair = pick(ADJ_NOUN);
      const adj = item(pair[0]);
      const noun = item(pair[1]);
      const a = buildSentence([w(adj, { me: ADJ_ATTR[adj.id] }), wp(noun, P.ga), fx('ほしいです', '호시이데스', '갖고 싶습니다')]);
      const q = buildSentence([fx('なにが', '나니가', '무엇이'), fx('ほしいですか', '호시이데스카', '갖고 싶습니까?', { q: true })]);
      return { q: q, a: a, focus: ['호시이 앞은 가'] };
    },
    /* 12. 몇 개 먹어요? */
    function () {
      const f = item(pickFrom(['onigiri', 'tenpura', 'aisukuriimu', 'udon']));
      const c = item(pickFrom(COUNTERS));
      const a = buildSentence([wp(f, P.wo), w(c, { me: COUNTER_ME[c.id] }), w(item('tabemasu'))]);
      const q = buildSentence([wp(f, P.wo), fx('いくつ', '이쿠츠', '몇 개'), w(item('tabemasu')), fx('か', '카', '', { q: true })]);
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
      const v = pick([
        () => buildSentence([fx('ここから', '코코카라', '여기서'), fx('ちかくに', '치카쿠니', '가까운 곳에'), w(item('sundeimasu'))]),
        () => buildSentence([fx('この', '코노', '이'), wp(item('mise'), P.no), fx('ちかくに', '치카쿠니', '근처에'), w(item('sundeimasu'))]),
        () => buildSentence([wp(item('chikaku'), P.ni), wp(item('kazoku'), P.to), w(item('sundeimasu'))])
      ])();
      const q = buildSentence([fx('どこに', '도코니', '어디에'), w(item('sundeimasu')), fx('か', '카', '', { q: true })]);
      return { q: q, a: v, focus: ['거주 순데이마스', '방향 니'] };
    },
    /* 15. 계절은 어때요? */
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
      const a = buildSentence([wp(t, P.no), wp(ev, P.wa), fx('たのしみです', '타노시미데스', '기대됩니다', { id: 'tanoshimi' })]);
      const evMe = mt(ev);
      a.me = mt(t) + ' ' + evMe + koParticle(evMe, 'topic') + ' 기대됩니다';
      const q = buildSentence([fx('なにが', '나니가', '무엇이'), fx('たのしみですか', '타노시미데스카', '기대됩니까?', { q: true })]);
      return { q: q, a: a, focus: ['주제 와', '노'] };
    },
    /* 17. 여기서 종점까지 전철로 30분 */
    function () {
      const mins = pick(MINUTES);
      const a = buildSentence([
        fx('ここから', '코코카라', '여기서'), wp(item('shuuten'), P.made),
        fx('でんしゃで', '덴샤데', '전철로'), fx('いきます。', '이키마스.', '갑니다.'),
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
      const q = buildSentence([w(item('moosugu')), fx('だれが', '다레가', '누가'), wp(item('kochira'), P.ni), w(item('kimasu')), fx('か', '카', '', { q: true })]);
      return { q: q, a: a, focus: ['조사 가', '방향 니'] };
    },
    /* 20. 계단은 어디예요? */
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
      const a = buildSentence([wp(item('sukejuuru'), P.wa), w(item('mou')), fx('できました', '데키마시타', '짜였습니다')]);
      const q = buildSentence([wp(item('sukejuuru'), P.wa), fx('どうですか', '도우데스카', '어떻습니까?', { q: true })]);
      return { q: q, a: a, focus: ['과거형', '주제 와'] };
    },
    /* 22. 토요일엔 뭘 해요? */
    function () {
      const t = item(pickFrom(['doyoubi', 'nichiyoubi', 'shuumatsu']));
      const p = item(pickFrom(['koen', 'umi', 'onsen', 'mise']));
      const v = item(pick(['ikimasu', 'dekakemasu']));
      const a = buildSentence([wp(t, P.ni), wp(p, P.ni), w(v)]);
      const q = buildSentence([wp(t, P.ni), fx('なにを', '나니오', '무엇을'), fx('しますか', '시마스카', '합니까?', { q: true })]);
      return { q: q, a: a, focus: ['시간 니', '방향 니'] };
    },
    /* 23. 몇 년 전부터 */
    function () {
      const a = buildSentence([fx('にねんまえから', '니넨마에카라', '2년 전부터'), fx('れんあいを', '레나이오', '연애를'), fx('しています', '시테이마스', '하고 있습니다')]);
      const q = buildSentence([fx('いつから', '이츠카라', '언제부터'), fx('していますか', '시테이마스카', '하고 있습니까?', { q: true })]);
      return { q: q, a: a, focus: ['카라', '목적어 오'] };
    },
    /* 24. 그 가게는 어때요? (소노 + 형용사) */
    function () {
      const adj = item(pick(['yasui', 'takai', 'chiisai', 'ookii', 'akarui']));
      const pred = {
        yasui: ['やすいです', '야스이데스', '쌉니다'],
        takai: ['たかいです', '다카이데스', '비쌉니다'],
        chiisai: ['ちいさいです', '치이사이데스', '작습니다'],
        ookii: ['おおきいです', '오오키이데스', '큽니다'],
        akarui: ['あかるいです', '아카루이데스', '밝습니다']
      }[adj.id];
      const thing = item(pick(['mise', 'kaidan', 'puuru']));
      const a = buildSentence([fx('その', '소노', '그', { id: 'sono' }), wp(thing, P.wa), fx(pred[0], pred[1], pred[2], { id: adj.id })]);
      const q = buildSentence([fx('その', '소노', '그', { id: 'sono' }), wp(thing, P.wa), fx('どうですか', '도우데스카', '어떻습니까?', { q: true })]);
      return { q: q, a: a, focus: ['소노', '주제 와', '형용사'] };
    }
  ];

  let recentTpl = [];

  /* ---------------- 문제 만들기 (오프라인) ---------------- */
  function make() {
    const candidates = [];
    for (let i = 0; i < 8; i++) {
      let idx = Math.floor(Math.random() * TEMPLATES.length);
      let guard = 0;
      while (recentTpl.indexOf(idx) >= 0 && guard++ < TEMPLATES.length) idx = (idx + 1) % TEMPLATES.length;
      let r;
      try { r = TEMPLATES[idx](); } catch (e) { continue; }
      if (!r || !r.a || !r.a.ja) continue;
      const ids = r.a.used || [];
      const avg = ids.length ? ids.reduce(function (s, id) { return s + weightOf(id); }, 0) / ids.length : 1;
      candidates.push({ idx: idx, r: r, score: avg * (0.55 + Math.random() * 0.95) });
    }
    candidates.sort(function (a, b) { return b.score - a.score; });
    let best = candidates[0];
    if (!best) {
      best = {
        idx: -1,
        r: {
          q: buildSentence([fx('なにを', '나니오', '무엇을'), fx('たべますか', '타베마스카', '먹습니까?', { q: true })]),
          a: buildSentence([wp(item('onigiri'), P.wo), w(item('tabemasu'))]),
          focus: ['목적어 오']
        }
      };
    }
    if (best.idx >= 0) {
      recentTpl.push(best.idx);
      if (recentTpl.length > 5) recentTpl.shift();
    }

    const qa = best.r.q, ab = best.r.a;
    return {
      id: 'local-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
      source: 'local',
      qJa: qa.speakJa,
      qJaSpaced: qa.ja,
      qKo: qa.ko,
      qMe: qa.me,
      aJa: ab.speakJa,
      aJaSpaced: ab.ja,
      aKo: ab.ko,
      aMe: ab.me,
      hint: (ab.words[0] && ab.words[0].ko) || '',
      words: ab.words,
      focus: best.r.focus || []
    };
  }

  /* ---------------- 한글 발음 → 가나 ---------------- */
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
    da: 'だ', de: 'で', do: 'ど',
    na: 'な', ni: 'に', nu: 'ぬ', ne: 'ね', no: 'の',
    ha: 'は', hi: 'ひ', fu: 'ふ', hu: 'ふ', he: 'へ', ho: 'ほ',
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

  function syllableToKana(ch) {
    const code = ch.charCodeAt(0);
    if (code < 0xac00 || code > 0xd7a3) return '';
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
    else if (c === 'j' && v === 'u') rom = 'zu';
    else if (c === 'j' && v === 'a') rom = 'ja';
    else if (c === 'j' && v === 'o') rom = 'jo';
    else if (c === 'j' && v === 'e') rom = 'je';
    else rom = c + v;

    let out = CV[rom] || '';
    if (j) {
      if (j === 'n' || j === 'ng' || j === 'm') out += 'ん';
      else if (j === 'l') out += 'る';
      else if (j === 'p' || j === 'b') out += 'ぶ';
      else out += 'っ';
    }
    return out;
  }

  function hangeulToKana(text) {
    return Array.from(String(text || '')).map(function (ch) {
      return /[가-힣]/.test(ch) ? syllableToKana(ch) : '';
    }).join('');
  }

  /* 단어장 기반 사전 (긴 표기 우선) */
  const KO_LEX = (function () {
    const arr = [];
    function add(ko, ja) {
      const k = String(ko || '').replace(/\s+/g, '');
      if (k && ja) arr.push([k, ja]);
    }
    V.items.forEach(function (it) {
      add(it.ko, it.ja);
      const ja = it.ja || '';
      if (/ます$/.test(ja)) {
        const sJa = ja.replace(/ます$/, '');
        const sKo = String(it.ko || '').replace(/마스$/, '');
        add(sKo + '마시타', sJa + 'ました');
        add(sKo + '마시타카', sJa + 'ましたか');
        add(sKo + '마스카', sJa + 'ますか');
        add(sKo + '마센', sJa + 'ません');
        add(sKo + '마셍', sJa + 'ません');
        add(sKo, sJa);
      }
    });
    [
      ['카라', 'から'], ['마데', 'まで'], ['데시타', 'でした'], ['데스', 'です'],
      ['마시타', 'ました'], ['마스', 'ます'], ['쿠다사이', 'ください'],
      ['이키마스', 'いきます'], ['시마스', 'します'],
      ['니', 'に'], ['데', 'で'], ['오', 'を'], ['가', 'が'], ['와', 'は'],
      ['토', 'と'], ['노', 'の'], ['모', 'も'], ['카', 'か'], ['네', 'ね'], ['요', 'よ']
    ].forEach(function (p) { add(p[0], p[1]); });
    arr.sort(function (a, b) { return b[0].length - a[0].length; });
    return arr;
  })();

  /** 단어장 사전 우선 → 글자 단위 폴백 */
  function hangeulToKanaSmart(text) {
    const s = String(text || '').replace(/[\s.,!?、。？！]/g, '');
    let out = '';
    let i = 0;
    let guard = 0;
    while (i < s.length && guard++ < 400) {
      let hit = null;
      for (let k = 0; k < KO_LEX.length; k++) {
        const e = KO_LEX[k];
        if (e[0].length > 1 && s.startsWith(e[0], i)) { hit = e; break; }
      }
      if (hit) { out += hit[1]; i += hit[0].length; continue; }
      const ch = s[i];
      if (/[가-힣]/.test(ch)) out += syllableToKana(ch);
      i += 1;
    }
    return out;
  }

  /* ---------------- 가나 → 한글 발음 표기 ----------------
   * AI가 만든 문장에 한글 발음이 없거나 가나/로마자가 섞여 있을 때 쓰는 폴백.
   * 표기 방식은 data/vocab.js의 ko 값(예: しゅうまつに → 슈마츠니)과 맞춘다.
   */
  const MORA = {
    'あ': '아', 'い': '이', 'う': '우', 'え': '에', 'お': '오',
    'か': '카', 'き': '키', 'く': '쿠', 'け': '케', 'こ': '코',
    'が': '가', 'ぎ': '기', 'ぐ': '구', 'げ': '게', 'ご': '고',
    'さ': '사', 'し': '시', 'す': '스', 'せ': '세', 'そ': '소',
    'ざ': '자', 'じ': '지', 'ず': '즈', 'ぜ': '제', 'ぞ': '조',
    'た': '타', 'ち': '치', 'つ': '츠', 'て': '테', 'と': '토',
    'だ': '다', 'ぢ': '지', 'づ': '즈', 'で': '데', 'ど': '도',
    'な': '나', 'に': '니', 'ぬ': '누', 'ね': '네', 'の': '노',
    'は': '하', 'ひ': '히', 'ふ': '후', 'へ': '헤', 'ほ': '호',
    'ば': '바', 'び': '비', 'ぶ': '부', 'べ': '베', 'ぼ': '보',
    'ぱ': '파', 'ぴ': '피', 'ぷ': '푸', 'ぺ': '페', 'ぽ': '포',
    'ま': '마', 'み': '미', 'む': '무', 'め': '메', 'も': '모',
    'や': '야', 'ゆ': '유', 'よ': '요',
    'ら': '라', 'り': '리', 'る': '루', 'れ': '레', 'ろ': '로',
    'わ': '와', 'ゐ': '이', 'ゑ': '에', 'を': '오', 'ゔ': '부',
    'ぁ': '아', 'ぃ': '이', 'ぅ': '우', 'ぇ': '에', 'ぉ': '오',
    'ゃ': '야', 'ゅ': '유', 'ょ': '요', 'ゎ': '와'
  };
  const MORA2 = {
    'きゃ': '캬', 'きゅ': '큐', 'きょ': '쿄',
    'ぎゃ': '갸', 'ぎゅ': '규', 'ぎょ': '교',
    'しゃ': '샤', 'しゅ': '슈', 'しょ': '쇼', 'しぇ': '셰',
    'じゃ': '자', 'じゅ': '주', 'じょ': '조', 'じぇ': '제',
    'ちゃ': '차', 'ちゅ': '추', 'ちょ': '초', 'ちぇ': '체',
    'ぢゃ': '자', 'ぢゅ': '주', 'ぢょ': '조',
    'にゃ': '냐', 'にゅ': '뉴', 'にょ': '뇨',
    'ひゃ': '햐', 'ひゅ': '휴', 'ひょ': '효',
    'びゃ': '뱌', 'びゅ': '뷰', 'びょ': '뵤',
    'ぴゃ': '퍄', 'ぴゅ': '퓨', 'ぴょ': '표',
    'みゃ': '먀', 'みゅ': '뮤', 'みょ': '묘',
    'りゃ': '랴', 'りゅ': '류', 'りょ': '료',
    'ふぁ': '화', 'ふぃ': '휘', 'ふぇ': '훼', 'ふぉ': '호',
    'てぃ': '티', 'でぃ': '디', 'とぅ': '투', 'どぅ': '두',
    'うぃ': '위', 'うぇ': '웨', 'うぉ': '워', 'ゔぁ': '바', 'ゔぉ': '보'
  };
  /* っ 뒤 된소리 (덴뿌라·주뿐처럼) */
  const TENSE = { 15: 1, 16: 4, 17: 8, 0: 1, 3: 4, 7: 8, 9: 10, 12: 13 };

  function tenseSyllable(ch) {
    const code = ch.charCodeAt(0);
    if (code < 0xac00 || code > 0xd7a3) return ch;
    const idx = code - 0xac00;
    const ini = Math.floor(idx / 588);
    if (!(ini in TENSE)) return ch;
    return String.fromCharCode(0xac00 + TENSE[ini] * 588 + (idx % 588));
  }

  function addFinalN(out) {
    if (!out) return out;
    const last = out.slice(-1);
    const code = last.charCodeAt(0);
    if (code < 0xac00 || code > 0xd7a3) return out + 'ㄴ';
    const idx = code - 0xac00;
    if ((idx % 28) !== 0) return out; // 이미 받침이 있으면 그대로 (온센·덴샤처럼)
    return out.slice(0, -1) + String.fromCharCode(0xac00 + idx + 4); // ㄴ 받침
  }

  /** 조사 は/へ를 소리대로 (와/에) 읽어 준다 */
  function kanaParticles(s) {
    const a = Array.from(s);
    const isKana = function (c) { return !!c && /[ぁ-ん]/.test(c); };
    const notParticleNext = function (c) { return c === 'ん' || c === 'っ'; };
    for (let i = 1; i < a.length; i++) {
      const prev = a[i - 1];
      if (!isKana(prev) || notParticleNext(a[i + 1])) continue;
      if (prev === 'お' || prev === 'は') continue; // おはよう·はは(어머니)
      if (a[i] === 'は') { a[i] = 'わ'; continue; }
      if (a[i] === 'へ') a[i] = 'え';
    }
    return a.join('');
  }

  /** 일본어 문장(가나) → 한글 발음 표기 */
  function kanaToHangeul(text) {
    const src = kanaParticles(kataToHira(text || ''));
    let out = '';
    let sokuon = false;
    let i = 0;
    while (i < src.length) {
      const ch = src[i];
      if (ch === 'っ') { sokuon = true; i += 1; continue; }
      if (ch === 'ん') { out = addFinalN(out); sokuon = false; i += 1; continue; }
      if (ch === 'ー' || ch === '〜' || ch === '~' || ch === '・' || ch === '…') { sokuon = false; i += 1; continue; }
      if (/[\s\u3000]/.test(ch)) { out += ' '; sokuon = false; i += 1; continue; }
      if (ch === '。' || ch === '．' || ch === '.') { out += '.'; sokuon = false; i += 1; continue; }
      if (ch === '、' || ch === ',') { out += ','; sokuon = false; i += 1; continue; }
      if (ch === '？' || ch === '?') { out += '?'; sokuon = false; i += 1; continue; }
      if (ch === '！' || ch === '!') { out += '!'; sokuon = false; i += 1; continue; }
      if (/[「」『』（）()\[\]]/.test(ch)) { i += 1; continue; }
      const pair = src.slice(i, i + 2);
      let h = MORA2[pair];
      let len = 2;
      if (!h) { h = MORA[ch]; len = 1; }
      if (!h) { out += ch; sokuon = false; i += 1; continue; }
      if (sokuon) {
        if (h.charAt(0) !== 'ㅊ' && h.charAt(0) !== 'ㅎ') h = tenseSyllable(h); // みっつ·よっつ는 그대로
        sokuon = false;
      }
      out += h;
      i += len;
    }
    return out.replace(/\s{2,}/g, ' ').trim();
  }

  /** 한글만으로 된 표기인지 (가나·로마자·한자가 섞이면 false) */
  function isHangulOnly(s) {
    const t = String(s || '');
    if (!/[가-힣]/.test(t)) return false;
    if (/[ぁ-んァ-ンー]/.test(t)) return false;
    if (/[A-Za-z]/.test(t)) return false;
    if (/[一-龯]/.test(t)) return false;
    return true;
  }

  /** 보여 줄 한글 발음: 저장된 값이 온전하면 그대로, 아니면 가나에서 변환 */
  function reading(ja, ko) {
    const k = String(ko || '').trim();
    const tidy = function (s) {
      return String(s || '').replace(/\s+카(?=$|[\s.,!?])/g, '카').trim(); // '미마스 카' → '미마스카'
    };
    if (k && isHangulOnly(k)) return tidy(k);
    return tidy(kanaToHangeul(ja));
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

  const RELAX = {
    'が': 'か', 'ぎ': 'き', 'ぐ': 'く', 'げ': 'け', 'ご': 'こ',
    'ざ': 'さ', 'じ': 'し', 'ず': 'す', 'ぜ': 'せ', 'ぞ': 'そ',
    'だ': 'た', 'ぢ': 'ち', 'づ': 'つ', 'で': 'て', 'ど': 'と',
    'ば': 'は', 'び': 'ひ', 'ぶ': 'ふ', 'べ': 'へ', 'ぼ': 'ほ',
    'ぱ': 'は', 'ぴ': 'ひ', 'ぷ': 'ふ', 'ぺ': 'へ', 'ぽ': 'ほ',
    'を': 'お'
  };
  function relaxJa(s) {
    return Array.from(String(s || '')).map(function (c) { return RELAX[c] || c; }).join('');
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
  const PARTICLE_CHARS = { 'に': 1, 'で': 1, 'を': 1, 'が': 1, 'は': 1, 'と': 1, 'も': 1, 'の': 1, 'へ': 1 };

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
      if (!stem) return;
      if (ans.indexOf(stem + wd.particle) >= 0) return;
      const at = ans.indexOf(stem);
      if (at < 0) return;
      const after = ans.charAt(at + stem.length);
      if (after && PARTICLE_CHARS[after] && after !== wd.particle) {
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
      const asJa = hasHangeul ? hangeulToKanaSmart(input) : input;
      const a = normalizeJa(asJa);
      const b = normalizeJa(quiz.aJa);
      sim = Math.max(similarity(a, b), similarity(relaxJa(a), relaxJa(b)));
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

    let score = Math.round(Math.max(0.05, Math.min(1, sim)) * 100);
    if (tips.length && score > 86) score = 86;
    return {
      score: score,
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
        if (!q[k]) errors.push(k + ' empty');
      });
      if (/[가-힣]/.test(q.aJa)) errors.push('aJa has hangeul: ' + q.aJa);
      if (/[ぁ-んァ-ン]/.test(q.aKo)) errors.push('aKo has kana: ' + q.aKo);
      if (/\s{2,}|。\s。| \.|、 /.test(q.aJaSpaced)) errors.push('spacing: ' + q.aJaSpaced);
    }
    return { ok: errors.length === 0, errors: errors.slice(0, 10) };
  }

  return {
    item: item,
    make: make,
    gradeOffline: gradeOffline,
    hangeulToKana: hangeulToKana,
    hangeulToKanaSmart: hangeulToKanaSmart,
    kanaToHangeul: kanaToHangeul,
    reading: reading,
    normalizeJa: normalizeJa,
    normalizeKo: normalizeKo,
    similarity: similarity,
    templates: TEMPLATES,
    selfTest: selfTest,
    setWordStats: function (s) { Object.assign(wordStats, s || {}); }
  };
})();
