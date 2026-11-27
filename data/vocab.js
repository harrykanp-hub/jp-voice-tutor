/* ============================================================
 * 태호 님의 일본어 단어장 (japanese_vocab.md → 구조화)
 * 기준: 2026-11-28 / 총 121개 어휘
 *  - ko   : 한글 발음 표기 (태호 님이 쓰시는 표기 그대로)
 *  - ja   : 히라가나/가타카나 (음성 재생·채점 기준)
 *  - kanji: 한자 표기 (있으면 결과 카드에 함께 표시)
 *  - me   : 한국어 뜻
 *  - type : n 명사 / v 동사(ます형) / iadj い형용사 / adv 부사 / expr 표현
 *  - added: 추가 시기 (신규 우선 출제에 사용)
 * 새 단어는 이 파일 items 배열 끝에 같은 형식으로 넣으면 앱에 바로 반영됩니다.
 * ============================================================ */
window.VOCAB = {
  version: "2026-11-28",
  items: [
    /* ---------- 11/26 추가 · 시간·거주·일상 (4) ---------- */
    { id: "gojini",    ko: "고지니",      ja: "ごじに",       kanji: "五時に",     me: "다섯 시에",        type: "expr", added: "11-26", note: "'다섯 시쯤'은 고지고로(ごじごろ)" },
    { id: "sundeimasu",ko: "순데이마스",  ja: "すんでいます", kanji: "住んでいます", me: "(…에) 삽니다, 거주합니다", type: "v", added: "11-26", note: "구매는 카이마스(かいます)" },
    { id: "juujigoro", ko: "쥬지고로",    ja: "じゅうじごろ", kanji: "十時ごろ",   me: "열 시쯤",          type: "expr", added: "11-26" },
    { id: "kaidan",    ko: "카이단",      ja: "かいだん",     kanji: "階段",       me: "계단",             type: "n",    added: "11-26" },

    /* ---------- 11/23 추가 · 식당·주문·수량 (22) ---------- */
    { id: "tenpura",   ko: "덴뿌라",      ja: "てんぷら",     kanji: "天ぷら",     me: "튀김(덴푸라)",     type: "n",    added: "11-23" },
    { id: "udon",      ko: "우돈",        ja: "うどん",       kanji: "",           me: "우동",             type: "n",    added: "11-23" },
    { id: "resutoran", ko: "레스토랑",    ja: "レストラン",   kanji: "",           me: "레스토랑, 식당",   type: "n",    added: "11-23" },
    { id: "teishoku",  ko: "테쇼쿠",      ja: "ていしょく",   kanji: "定食",       me: "정식",             type: "n",    added: "11-23" },
    { id: "kudasai",   ko: "구다사이",    ja: "ください",     kanji: "下さい",     me: "주세요",           type: "expr", added: "11-23" },
    { id: "etto",      ko: "에토",        ja: "えっと",       kanji: "",           me: "음, 저기…",        type: "expr", added: "11-23" },
    { id: "mizu",      ko: "미즈",        ja: "みず",         kanji: "水",         me: "물",               type: "n",    added: "11-23" },
    { id: "hitotsu",   ko: "히토츠",      ja: "ひとつ",       kanji: "一つ",       me: "하나 (1개)",       type: "n",    added: "11-23" },
    { id: "futatsu",   ko: "후타츠",      ja: "ふたつ",       kanji: "二つ",       me: "둘 (2개)",         type: "n",    added: "11-23" },
    { id: "mittsu",    ko: "미츠",        ja: "みっつ",       kanji: "三つ",       me: "셋 (3개)",         type: "n",    added: "11-23" },
    { id: "yottsu",    ko: "요츠",        ja: "よっつ",       kanji: "四つ",       me: "넷 (4개)",         type: "n",    added: "11-23" },
    { id: "ja",        ko: "자",          ja: "じゃ",         kanji: "じゃあ",     me: "자, 그러면",       type: "expr", added: "11-23" },
    { id: "onigiri",   ko: "오니기리",    ja: "おにぎり",     kanji: "",           me: "주먹밥",           type: "n",    added: "11-23" },
    { id: "sono",      ko: "소노",        ja: "その",         kanji: "",           me: "그 (명사 앞)",     type: "expr", added: "11-23" },
    { id: "soba",      ko: "소바",        ja: "そば",         kanji: "",           me: "소바(메밀국수)",   type: "n",    added: "11-23" },
    { id: "misoshiru", ko: "미소시루",    ja: "みそしる",     kanji: "味噌汁",     me: "된장국(미소시루)", type: "n",    added: "11-23" },
    { id: "ookii",     ko: "오오키",      ja: "おおきい",     kanji: "大きい",     me: "큰 (크다)",        type: "iadj", added: "11-23" },
    { id: "chiisai",   ko: "치이사이",    ja: "ちいさい",     kanji: "小さい",     me: "작은 (작다)",      type: "iadj", added: "11-23" },
    { id: "dou",       ko: "도우",        ja: "どう",         kanji: "",           me: "어때요?, 어떻게",  type: "adv",  added: "11-23", note: "명사 앞 '어떤'은 돈나(どんな)" },
    { id: "aisukuriimu", ko: "아이스크리무", ja: "アイスクリーム", kanji: "",       me: "아이스크림",       type: "n",    added: "11-23" },
    { id: "koucha",    ko: "코우차",      ja: "こうちゃ",     kanji: "紅茶",       me: "홍차",             type: "n",    added: "11-23" },
    { id: "sukoshi",   ko: "수코시",      ja: "すこし",       kanji: "少し",       me: "조금",             type: "adv",  added: "11-23" },

    /* ---------- 11/18 추가 · 시간·일정·일상 (13) ---------- */
    { id: "shushin",   ko: "슈신",        ja: "しゅしん",     kanji: "出身",       me: "출신",             type: "n",    added: "11-18" },
    { id: "akarui",    ko: "아카루이",    ja: "あかるい",     kanji: "明るい",     me: "밝은, 명랑한",     type: "iadj", added: "11-18" },
    { id: "asagohan",  ko: "아사고한",    ja: "あさごはん",   kanji: "朝ご飯",     me: "아침밥",           type: "n",    added: "11-18" },
    { id: "bangohan",  ko: "반고한",      ja: "ばんごはん",   kanji: "晩ご飯",     me: "저녁밥",           type: "n",    added: "11-18" },
    { id: "kutsu",     ko: "크츠",        ja: "くつ",         kanji: "靴",         me: "신발",             type: "n",    added: "11-18" },
    { id: "ashita",    ko: "아시타",      ja: "あした",       kanji: "明日",       me: "내일",             type: "n",    added: "11-18" },
    { id: "sukejuuru", ko: "스케주루",    ja: "スケジュール", kanji: "",           me: "일정(스케줄)",     type: "n",    added: "11-18" },
    { id: "mou",       ko: "모오",        ja: "もう",         kanji: "",           me: "벌써, 이미",       type: "adv",  added: "11-18" },
    { id: "tabemasu",  ko: "타베마스",    ja: "たべます",     kanji: "食べます",   me: "먹습니다",         type: "v",    added: "11-18" },
    { id: "mimasu",    ko: "미마스",      ja: "みます",       kanji: "見ます",     me: "봅니다",           type: "v",    added: "11-18" },
    { id: "hontou",    ko: "혼토오",      ja: "ほんとう",     kanji: "本当",       me: "정말, 진짜",       type: "adv",  added: "11-18" },
    { id: "nanji",     ko: "난지",        ja: "なんじ",       kanji: "何時",       me: "몇 시",            type: "expr", added: "11-18" },
    { id: "karamade",  ko: "카라 마데",   ja: "から まで",    kanji: "",           me: "~부터 ~까지",      type: "expr", added: "11-18" },

    /* ---------- 기존 통합 단어장 (82) ---------- */
    /* 계절 & 날씨 & 나들이 */
    { id: "koen",      ko: "코엔",        ja: "こうえん",     kanji: "公園",       me: "공원",             type: "n",    added: "base" },
    { id: "haru",      ko: "하루",        ja: "はる",         kanji: "春",         me: "봄",               type: "n",    added: "base" },
    { id: "hi",        ko: "히",          ja: "ひ",           kanji: "日",         me: "날",               type: "n",    added: "base" },
    { id: "atatakai",  ko: "아타타카이",  ja: "あたたかい",   kanji: "暖かい",     me: "따뜻한",           type: "iadj", added: "base" },
    { id: "natsu",     ko: "나츠",        ja: "なつ",         kanji: "夏",         me: "여름",             type: "n",    added: "base" },
    { id: "hare",      ko: "하레",        ja: "はれ",         kanji: "晴れ",       me: "맑음",             type: "n",    added: "base" },
    { id: "umi",       ko: "우미",        ja: "うみ",         kanji: "海",         me: "바다",             type: "n",    added: "base" },
    { id: "doko",      ko: "도코",        ja: "どこ",         kanji: "",           me: "어디",             type: "expr", added: "base" },
    { id: "hanabi",    ko: "하나비",      ja: "はなび",       kanji: "花火",       me: "불꽃놀이",         type: "n",    added: "base" },
    { id: "atsui",     ko: "아츠이",      ja: "あつい",       kanji: "暑い",       me: "덥다",             type: "iadj", added: "base" },
    { id: "puuru",     ko: "푸루",        ja: "プール",       kanji: "",           me: "수영장",           type: "n",    added: "base" },
    { id: "gatsu",     ko: "가츠",        ja: "がつ",         kanji: "月",         me: "월 (〜월)",        type: "n",    added: "base" },
    { id: "yasumi",    ko: "야스미",      ja: "やすみ",       kanji: "休み",       me: "방학, 휴일, 쉼",   type: "n",    added: "base" },
    { id: "ame",       ko: "아메",        ja: "あめ",         kanji: "雨",         me: "비",               type: "n",    added: "base" },
    { id: "aki",       ko: "아키",        ja: "あき",         kanji: "秋",         me: "가을",             type: "n",    added: "base" },
    { id: "kugatsu",   ko: "쿠가츠",      ja: "くがつ",       kanji: "九月",       me: "9월",              type: "n",    added: "base" },
    { id: "konsaato",  ko: "콘사토",      ja: "コンサート",   kanji: "",           me: "콘서트",           type: "n",    added: "base" },
    { id: "yuki",      ko: "유키",        ja: "ゆき",         kanji: "雪",         me: "눈",               type: "n",    added: "base" },
    { id: "fuyu",      ko: "후유",        ja: "ふゆ",         kanji: "冬",         me: "겨울",             type: "n",    added: "base" },
    { id: "kokoa",     ko: "코코아",      ja: "ココア",       kanji: "",           me: "코코아",           type: "n",    added: "base" },
    { id: "samui",     ko: "사무이",      ja: "さむい",       kanji: "寒い",       me: "춥다",             type: "iadj", added: "base" },
    { id: "onsen",     ko: "온센",        ja: "おんせん",     kanji: "温泉",       me: "온천",             type: "n",    added: "base" },

    /* 기본 & 일상 */
    { id: "furui",     ko: "후루이",      ja: "ふるい",       kanji: "古い",       me: "오래된",           type: "iadj", added: "base" },
    { id: "fuku",      ko: "후쿠",        ja: "ふく",         kanji: "服",         me: "옷",               type: "n",    added: "base" },
    { id: "saifu",     ko: "사이후",      ja: "さいふ",       kanji: "財布",       me: "지갑",             type: "n",    added: "base" },
    { id: "takai",     ko: "다카이",      ja: "たかい",       kanji: "高い",       me: "비싼",             type: "iadj", added: "base" },
    { id: "hoshii",    ko: "호시이",      ja: "ほしい",       kanji: "欲しい",     me: "갖고 싶다",        type: "iadj", added: "base", note: "앞에 조사 が" },
    { id: "yasui",     ko: "야스이",      ja: "やすい",       kanji: "安い",       me: "싸다",             type: "iadj", added: "base" },
    { id: "mise",      ko: "미세",        ja: "みせ",         kanji: "店",         me: "가게",             type: "n",    added: "base" },
    { id: "kanojo",    ko: "카노조",      ja: "かのじょ",     kanji: "彼女",       me: "여자친구",         type: "n",    added: "base" },
    { id: "kareshi",   ko: "카레시",      ja: "かれし",       kanji: "彼氏",       me: "남자친구",         type: "n",    added: "base" },
    { id: "kochira",   ko: "코치라",      ja: "こちら",       kanji: "",           me: "이쪽",             type: "expr", added: "base" },
    { id: "toiimasu",  ko: "토 이이마스", ja: "といいます",   kanji: "と言います", me: "~라고 합니다",     type: "v",    added: "base" },
    { id: "itsumo",    ko: "이츠모",      ja: "いつも",       kanji: "",           me: "항상",             type: "adv",  added: "base" },
    { id: "okimasu",   ko: "오키마스",    ja: "おきます",     kanji: "起きます",   me: "일어납니다",       type: "v",    added: "base" },
    { id: "shuu",      ko: "슈",          ja: "しゅう",       kanji: "週",         me: "주 (일주일)",      type: "n",    added: "base" },
    { id: "raishuu",   ko: "라이슈",      ja: "らいしゅう",   kanji: "来週",       me: "다음 주",          type: "n",    added: "base" },
    { id: "goro",      ko: "고로",        ja: "ごろ",         kanji: "",           me: "~시쯤",            type: "expr", added: "base" },
    { id: "tsukurimasu", ko: "츠쿠리마스", ja: "つくります",  kanji: "作ります",   me: "만듭니다",         type: "v",    added: "base" },
    { id: "kaimasu",   ko: "카이마스",    ja: "かいます",     kanji: "買います",   me: "삽니다 (구매)",    type: "v",    added: "base" },
    { id: "nemasu",    ko: "네마스",      ja: "ねます",       kanji: "寝ます",     me: "잡니다",           type: "v",    added: "base" },
    { id: "abimasu",   ko: "아비마스",    ja: "あびます",     kanji: "浴びます",   me: "물을 뒤집어씁니다, 맞습니다", type: "v", added: "base" },
    { id: "oyogimasu", ko: "오요기마스",  ja: "およぎます",   kanji: "泳ぎます",   me: "수영합니다",       type: "v",    added: "base" },
    { id: "dekakemasu", ko: "데카케마스", ja: "でかけます",   kanji: "出かけます", me: "외출합니다, 나갑니다", type: "v", added: "base" },
    { id: "hashirimasu", ko: "하시리마스", ja: "はしります",  kanji: "走ります",   me: "달립니다",         type: "v",    added: "base" },
    { id: "sorekara",  ko: "소레카라",    ja: "それから",     kanji: "",           me: "그리고, 그런 다음", type: "adv", added: "base" },
    { id: "densha",    ko: "덴샤",        ja: "でんしゃ",     kanji: "電車",       me: "전철",             type: "n",    added: "base" },
    { id: "ikimasu",   ko: "이키마스",    ja: "いきます",     kanji: "行きます",   me: "갑니다",           type: "v",    added: "base" },
    { id: "kimasu",    ko: "키마스",      ja: "きます",       kanji: "来ます",     me: "옵니다",           type: "v",    added: "base" },
    { id: "tsugi",     ko: "츠기",        ja: "つぎ",         kanji: "次",         me: "다음",             type: "n",    added: "base" },
    { id: "moosugu",   ko: "모오스구",    ja: "もうすぐ",     kanji: "",           me: "곧",               type: "adv",  added: "base" },
    { id: "hayai",     ko: "하야이",      ja: "はやい",       kanji: "早い",       me: "빠르다, 이르다",   type: "iadj", added: "base" },
    { id: "juppun",    ko: "주뿐",        ja: "じゅっぷん",   kanji: "十分",       me: "10분",             type: "n",    added: "base" },
    { id: "kurai",     ko: "구라이",      ja: "ぐらい",       kanji: "",           me: "~정도, ~쯤",       type: "expr", added: "base" },
    { id: "kakarimasu", ko: "카카리마스", ja: "かかります",   kanji: "かかります", me: "걸립니다",         type: "v",    added: "base" },
    { id: "dono",      ko: "도노",        ja: "どの",         kanji: "",           me: "어느",             type: "expr", added: "base" },
    { id: "shuuten",   ko: "슈텐",        ja: "しゅうてん",   kanji: "終点",       me: "종점",             type: "n",    added: "base" },
    { id: "jikan",     ko: "지칸",        ja: "じかん",       kanji: "時間",       me: "시간",             type: "n",    added: "base" },
    { id: "nagai",     ko: "나가이",      ja: "ながい",       kanji: "長い",       me: "길다",             type: "iadj", added: "base" },
    { id: "sanjikan",  ko: "산지칸",      ja: "さんじかん",   kanji: "三時間",     me: "세 시간",          type: "n",    added: "base" },
    { id: "akai",      ko: "아카이",      ja: "あかい",       kanji: "赤い",       me: "빨갛다",           type: "iadj", added: "base" },
    { id: "nanpun",    ko: "난푼",        ja: "なんぷん",     kanji: "何分",       me: "몇 분",            type: "expr", added: "base" },
    { id: "ato",       ko: "아토",        ja: "あと",         kanji: "後",         me: "더 (앞으로, 남은)", type: "n",   added: "base" },
    { id: "kokokara",  ko: "코코카라",    ja: "ここから",     kanji: "",           me: "여기서",           type: "adv",  added: "base" },
    { id: "tanoshimi", ko: "타노시미",    ja: "たのしみ",     kanji: "楽しみ",     me: "기대되다",         type: "n",    added: "base" },
    { id: "nenmae",    ko: "넨마에",      ja: "ねんまえ",     kanji: "年前",       me: "~년 전",           type: "n",    added: "base" },
    { id: "moukimashitane", ko: "모우키마시타네", ja: "もうきましたね", kanji: "もう来ましたね", me: "이미 왔네요", type: "expr", added: "base" },
    { id: "chikaku",   ko: "치카쿠",      ja: "ちかく",       kanji: "近く",       me: "근처",             type: "n",    added: "base" },

    /* 가족 & 주말 회화 */
    { id: "shuumatsu", ko: "슈마츠",      ja: "しゅうまつ",   kanji: "週末",       me: "주말",             type: "n",    added: "base" },
    { id: "renai",     ko: "레나이",      ja: "れんあい",     kanji: "恋愛",       me: "로맨스(연애)",     type: "n",    added: "base" },
    { id: "hitoride",  ko: "히토리데",    ja: "ひとりで",     kanji: "一人で",     me: "혼자서",           type: "adv",  added: "base" },
    { id: "chichi",    ko: "치치",        ja: "ちち",         kanji: "父",         me: "아버지",           type: "n",    added: "base" },
    { id: "asobimasu", ko: "아소비마스",  ja: "あそびます",   kanji: "遊びます",   me: "놉니다",           type: "v",    added: "base" },
    { id: "haha",      ko: "하하",        ja: "はは",         kanji: "母",         me: "어머니",           type: "n",    added: "base" },
    { id: "kazoku",    ko: "가조쿠",      ja: "かぞく",       kanji: "家族",       me: "가족",             type: "n",    added: "base" },
    { id: "hirugohan", ko: "히루고한",    ja: "ひるごはん",   kanji: "昼ご飯",     me: "점심(점심밥)",     type: "n",    added: "base" },
    { id: "ani",       ko: "아니",        ja: "あに",         kanji: "兄",         me: "형(오빠)",         type: "n",    added: "base" },
    { id: "ane",       ko: "아네",        ja: "あね",         kanji: "姉",         me: "언니(누나)",       type: "n",    added: "base" },
    { id: "doyoubi",   ko: "도요비",      ja: "どようび",     kanji: "土曜日",     me: "토요일",           type: "n",    added: "base" },
    { id: "nichiyoubi",ko: "니치요비",    ja: "にちようび",   kanji: "日曜日",     me: "일요일",           type: "n",    added: "base" },
    { id: "douga",     ko: "도우가",      ja: "どうが",       kanji: "動画",       me: "동영상",           type: "n",    added: "base" },
    { id: "hanashimasu", ko: "하나시마스", ja: "はなします",  kanji: "話します",   me: "이야기합니다",     type: "v",    added: "base" }
  ],

  /* ---------- ⭐ 별표 복습 문장 ---------- */
  starSentences: [
    {
      id: "star-41", label: "41/46번",
      ja: "らいしゅう じゅっぷん ぐらい はしります。",
      ko: "라이슈 주뿐 구라이 하시리마스",
      me: "다음 주 10분 정도 달려요",
      focus: ["구라이(정도)", "시간 표현"]
    },
    {
      id: "star-57", label: "57번",
      ja: "もうすぐ かのじょが こちらに きます。",
      ko: "모오스구 카노조가 코치라니 키마스",
      me: "곧 여자친구가 이쪽으로 옵니다",
      focus: ["조사 가", "방향 니"]
    },
    {
      id: "star-81", label: "81번",
      ja: "この みせは ここから ちかくです。たのしみですね！",
      ko: "코노 미세와 코코카라 치카쿠데스. 타노시미데스네!",
      me: "이 가게는 여기서 근처입니다. 기대되네요!",
      focus: ["주제 와", "여기서 코코카라"]
    },
    {
      id: "star-100", label: "100번",
      ja: "しゅうまつに かぞくと ひるごはんを つくります。それから いつも はなします。たのしみですね！",
      ko: "슈마츠니 가조쿠토 히루고한오 츠쿠리마스. 소레카라 이츠모 하나시마스. 타노시미데스네!",
      me: "주말에 가족과 점심을 만듭니다. 그리고 항상 이야기합니다. 기대되네요!",
      focus: ["시간 니", "함께 토", "목적어 오"]
    },
    {
      id: "star-120", label: "120번",
      ja: "ふゆは さむいです。おんせんに いきます。それから あたたかい ココアを つくります。たのしみですね！",
      ko: "후유와 사무이데스. 온센니 이키마스. 소레카라 아타타카이 코코아오 츠쿠리마스. 타노시미데스네!",
      me: "겨울은 춥습니다. 온천에 갑니다. 그리고 따뜻한 코코아를 만듭니다. 기대되네요!",
      focus: ["주제 와", "목적어 오"]
    }
  ],

  /* ---------- ⭐ 코·소·아·도 지시사 3종 세트 (11/24 별표) ---------- */
  kosoado: {
    title: "코·소·아·도 지시사 3종 세트",
    groups: [
      {
        name: "사물만 (혼자 쓸 때)",
        note: "사람에게는 쓰지 않아요",
        rows: [
          { ja: "これ", ko: "코레", me: "이것" },
          { ja: "それ", ko: "소레", me: "그것" },
          { ja: "あれ", ko: "아레", me: "저것" },
          { ja: "どれ", ko: "도레", me: "어느 것" }
        ]
      },
      {
        name: "명사 앞에 붙일 때",
        note: "사람은 -노 쪽을 씁니다",
        rows: [
          { ja: "この", ko: "코노", me: "이 ~" },
          { ja: "その", ko: "소노", me: "그 ~" },
          { ja: "あの", ko: "아노", me: "저 ~" },
          { ja: "どの", ko: "도노", me: "어느 ~" }
        ]
      },
      {
        name: "장소",
        note: "여기 / 거기 / 저기 / 어디",
        rows: [
          { ja: "ここ", ko: "코코", me: "여기" },
          { ja: "そこ", ko: "소코", me: "거기" },
          { ja: "あそこ", ko: "아소코", me: "저기" },
          { ja: "どこ", ko: "도코", me: "어디" }
        ]
      }
    ]
  },

  /* ---------- 🎯 집중 복습 포인트 ---------- */
  focusPoints: [
    {
      title: "조사 ① 목적어: 오 vs 가",
      body: "카이마스(삽니다)·츠쿠리마스(만듭니다)·타베마스(먹습니다)·미마스(봅니다) 앞은 「오(を)」. 호시이(갖고 싶다) 앞만 「가(が)」.",
      examples: [
        { ja: "ふくを かいます。", ko: "후쿠오 카이마스", me: "옷을 삽니다" },
        { ja: "ココアを つくります。", ko: "코코아오 츠쿠리마스", me: "코코아를 만듭니다" },
        { ja: "あかい さいふが ほしいです。", ko: "아카이 사이후가 호시이데스", me: "빨간 지갑이 갖고 싶습니다" }
      ]
    },
    {
      title: "조사 ② 장소: 데 vs 니",
      body: "장소에서 하는 행동은 「데(で)」 (こうえんで はしります). 이동 목적지·방향은 「니(に)」 (おんせんに いきます). 시간도 「니」 (しゅうまつに).",
      examples: [
        { ja: "こうえんで あそびます。", ko: "코엔데 아소비마스", me: "공원에서 놉니다" },
        { ja: "あした おんせんに いきます。", ko: "아시타 온센니 이키마스", me: "내일 온천에 갑니다" }
      ]
    },
    {
      title: "조사 ③ 주제 와 vs 함께 토",
      body: "「와(は)」는 주제(은/는), 「토(と)」는 함께(~와 함께). ふゆは さむいです / かぞくと ひるごはんを つくります.",
      examples: [
        { ja: "ふゆは さむいです。", ko: "후유와 사무이데스", me: "겨울은 춥습니다" },
        { ja: "かぞくと ひるごはんを つくります。", ko: "가조쿠토 히루고한오 츠쿠리마스", me: "가족과 점심을 만듭니다" }
      ]
    },
    {
      title: "헷갈리는 어휘",
      body: "카이마스(삽니다) ↔ 츠쿠리마스(만듭니다) / 아비마스(뒤집어씁니다) ↔ 아소비마스(놉니다) / 모오스구(곧) ↔ 츠기(다음) ↔ 아토(더, 남은) / 순데이마스(거주) ↔ 카이마스(구매)",
      examples: [
        { ja: "ここに すんでいます。", ko: "코코니 순데이마스", me: "여기에 삽니다" },
        { ja: "もうすぐ きます。", ko: "모오스구 키마스", me: "곧 옵니다" }
      ]
    }
  ]
};
