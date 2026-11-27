# 🇯🇵 일본어 보이스 퀴즈 (jp-voice-tutor)

태호 님의 `japanese_vocab.md` 단어장(121개)을 그대로 넣은 **아이폰 Safari PWA**입니다.
단어를 조합해 만든 문장을 귀로 듣고, 마이크로 말해서 답하면 채점·교정해 줍니다.

- 배포 주소: <https://harrykanp-hub.github.io/jp-voice-tutor/>
- 아이폰: 사파리로 열기 → 공유 버튼 → **홈 화면에 추가**

## 3가지 학습 모드

| 모드 | 들려주는 것 | 답하는 것 |
| --- | --- | --- |
| 일어 → 일어 | 일본어 질문 | 일본어로 대답 |
| 한 → 일 | 한국어 뜻 | 그 문장을 일본어로 |
| 일어 → 한 | 일본어 문장 | 한국어 뜻 |

## 두 개의 두뇌

1. **기본 문형 엔진 (키 없이 동작)** — `js/quiz.js`
   단어장의 단어를 실제로 조합해 23가지 문형으로 문장을 만듭니다. 조사(`데`/`니`, `오`/`가`, `와`/`토`)를 지키도록 문형마다 조사를 고정했고, 최근 추가 어휘(11/26 · 11/23 · 11/18)와 틀린 단어에 가중치를 줘서 자주 나오게 합니다.
2. **Gemini AI (키를 넣으면)** — `js/gemini.js`
   `gemini-4-hydrogen` 등 무료 모델을 브라우저에서 직접 호출해 매번 새 문장을 만들고, 말한 답을 의미·문법·조사 단위로 유연하게 채점합니다.

> API 키는 **이 기기의 localStorage**에만 저장되고, 요청은 브라우저 → Google로 바로 나갑니다(중간 서버 없음).
> 키가 없어도 앱은 그대로 쓸 수 있고, 그때는 오프라인 채점기가 답을 비교합니다.

## 목소리 (TTS / STT)

- **듣기**: 브라우저 `speechSynthesis` (일본어 `ja-JP`, 한국어 `ko-KR`). 1.0x / 0.8x / 0.7x(느리게).
- **말하기**는 3단계 폴백:
  1. `SpeechRecognition`/`webkitSpeechRecognition` (지원되는 기기)
  2. `MediaRecorder`로 녹음 → Gemini가 전사 (AI 키가 있을 때 · iOS Safari의 주 경로)
  3. 글자 입력 — **한글 발음으로 써도 됩니다** (`슈마츠니 코엔데 하시리마스` → 가나로 변환해 채점)

## 파일 구조

```
index.html            화면 뼈대
styles.css            모바일 다크/라이트 카드 UI
data/vocab.js         단어장 121개 + 별표 문장 + 코소아도 + 집중 포인트   ← 단어 추가는 여기
js/quiz.js            문형 생성기 · 오프라인 채점 · 한글→가나 변환
js/speech.js          TTS · STT · 녹음
js/gemini.js          Gemini API 호출 (문제 생성 · 채점 · 전사)
js/app.js             상태 관리 · 화면 렌더링 · 저장
manifest.webmanifest  PWA 설정
sw.js                 서비스워커 (오프라인 캐시, network-first)
icons/                홈 화면 아이콘
```

## 단어 추가하는 법

1. 앱 안 **단어장 → 단어 추가**에 한글 발음 / 일본어 / 뜻을 넣습니다. (기기에만 저장)
2. 영구 반영은 `data/vocab.js`의 `items` 배열 끝에 같은 형식으로 추가하고 push.

```js
{ id: "kaidan", ko: "카이단", ja: "かいだん", kanji: "階段", me: "계단", type: "n", added: "11-26" }
```

- `added` 값을 `11-26` 처럼 넣으면 "신규 우선" 가중치가 붙습니다.
- `type`: `n` 명사 / `v` 동사(ます형) / `iadj` い형용사 / `adv` 부사 / `expr` 표현

## 로컬에서 열기

정적 파일이라 `index.html`을 그대로 열어도 되지만, 서비스워커·마이크 권한 때문에 **https(또는 localhost)**에서 여는 것이 정확합니다.

```bash
cd jp-voice-tutor && python3 -m http.server 8000
# http://localhost:8000
```

## 개인정보

- 학습 기록·오답 통계·API 키는 모두 기기 localStorage에만 있습니다.
- 서버·데이터베이스가 없습니다. Gemini 요청에는 문제·답변 텍스트(또는 녹음 조각)만 실립니다.
