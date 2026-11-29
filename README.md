# 영어하마 · English Hama (Pickle English · 1차 프로토타입)

말해보카(빈칸 어휘·문법 퀴즈, 발음기호, 뉘앙스 해설, SM-2 복습) + 듀오링고(유닛 맵, XP, 스트릭, 콤보, 단어 타일) + 스픽(패턴 집중 스피킹 드릴, 미션 클리어형 롤플레이) + 실전 AI 영어회화(상황별 롤플레이, 실시간 문장 교정, 원어민 대체 표현)를 한 화면에 담은 PC·모바일 겸용 영어 학습 웹앱입니다.

- **배포**: Vercel (`nicehama` 팀) · `main` 푸시 시 자동 재배포
- **스택**: Next.js 14 App Router · TypeScript · Tailwind CSS · Zustand(persist → localStorage) · 서버 TTS(OpenAI/Google) + Web Speech API(speechSynthesis / SpeechRecognition)
- **브랜드 컬러**: 쾌적하마 공식 핑크 `#ED2968` (공식 홈페이지 nicehama.co.kr CSS `rgb(237,41,104)`·로고 PNG 실측 `#ED2968`·2027 소개서 `#EC2968`과 동일, 틴트 `#FDF2F6` / `#FCE6ED` / 보더 `#F9C6D6` / 진한 `#DC1656` · `#B00F43`)

## 화면 구성

| 탭 | 내용 |
| --- | --- |
| 학습 | 유닛 맵(일상·여행·비즈니스 6유닛 24문항) + **패턴 드릴(스픽)** |
| AI 회화 | 시나리오 4종(카페·공항·비즈니스 미팅·호텔) + 미션 3개 체크리스트 |
| 복습 | SM-2 변형 SRS 대기열, 4단계 평가(오답/어려움/정답/쉬움), 다음 복습 예정 |
| 단어장 | 퀴즈에서 만난 표현 검색·별표·발음 듣기 |
| 프로필 | 레벨·XP·스트릭·정확도·4주 달력·설정·기록 초기화 |

## 핵심 기능

### 1. 학습 퀴즈 (말해보카 + 듀오링고)
- 테마별 6유닛 × 4문항 = **24문항**. 빈칸 4지선다 20문항 + 단어 타일 조립 4문항.
- 모든 문항에 **발음기호 · 뉘앙스 해설(한국인 오답 포인트) · 원어민 한마디 팁 · 관련 단어**.
- XP, 연속 학습 스트릭, 콤보, 하트, 힌트.
- **한 손 조작**: 확인·다음 액션이 하단 고정(엄지 존), 버튼 최소 44~56px, iOS 안전 영역(`env(safe-area-inset-bottom)`) 대응.
- **PC 단축키**: `1~4` 보기 선택, `Enter` 확인/다음, `Esc` 닫기.

### 2. 리스닝 · 쉐도잉 (소리)
- **서버 오디오 우선**: `GET /api/tts?text=...&lang=en&speed=1.0` 이 mp3를 돌려주고, 클라이언트는 `HTMLAudioElement`로 재생합니다. iOS Safari에서 `speechSynthesis`가 무음이 되던 문제를 없앴습니다.
  - 서버는 `OPENAI_API_KEY`가 있으면 OpenAI TTS(`tts-1`, 기본 음성 `nova`), 없거나 실패하면 **Google Translate TTS 오디오를 서버에서 프록시**합니다(긴 문장은 185자 단위로 나눠 받아 mp3를 이어 붙임). 둘 다 실패하면 502 → 클라이언트가 Web Speech API로 폴백.
  - 클라이언트: 첫 터치에서 무음 WAV로 `Audio` 잠금 해제(iOS 자동재생 정책), 문항이 뜨면 문장 오디오 **미리 받기**, 재생 중 `준비 중 / 재생 중 / 다시` 상태 표시와 오류 안내.
- 0.8x / 1.0x / 1.2x 속도 토글(`playbackRate`, 피치 유지).
- 정답·콤보·완료 시 **경량 효과음**(Web Audio, 첫 터치에서 unlock). 퀴즈 상단 🔔/🔕 버튼과 프로필 > 학습 설정에서 음소거.
- `SpeechRecognition`으로 따라 말하기 → **단어 단위 초록(일치)/주황(누락·오인식)** 채점, 일치율 표시.
- 마이크·STT 미지원 브라우저에서는 자동으로 **타이핑 폴백**.
- "오늘 말한 문장 N" 카운터.

### 3. SRS 복습 (SM-2 변형)
- 4단계 평가로 ease·interval 조정(오답 10분 뒤, 정답 1일→3일→ease 배수).
- 오답은 **세션 마지막에 즉시 재출제**되고 복습 탭 대기열에 자동 등록.

### 4. 스픽식 패턴 드릴
- 핵심 패턴 3종(`Could I get ~?` / `Do you have ~?` / `Could you ~?`) × 변형 4문장 = 12회 연속 발화.
- 말한 단어 초록 / 놓친 단어 주황 하이라이트, 변형별 발음 포인트 해설, 패턴 클리어 화면.

### 5. AI 회화 (미션 클리어형)
- 시나리오 상단에 **미션 3개 체크리스트** — 사용자가 말할 때마다 키워드로 자동 체크(✅), 3개 완료 시 "미션 클리어" 배너 + 보너스 XP.
- AI 발화 자동/수동 재생 + 속도 토글 + **한국어 자막 ON/OFF**.
- 사용자 턴: 마이크(STT) / 타이핑 전환, 막힐 때 **추천 답변 힌트** 1줄 버튼.
- 전송할 때마다 **실시간 교정 카드**: 원문 / 교정문 / 핵심 포인트 / 원어민 자연스러운 표현.

### 6. 자동 저장
- XP·스트릭·복습 카드·대화·단어장·설정을 `localStorage`(zustand persist)에 자동 저장, 새로고침·재접속 시 복원.

## AI 연동

- `GET /api/tts` — 문장 mp3 (`text`, `lang`, `speed`, `voice`). 응답 헤더 `x-tts-source: openai|google`
- `POST /api/chat` — 시나리오 롤플레이 응답 (JSON: `ai`, `ko`)
- `POST /api/correct` — 문장 교정 (JSON: `original`, `corrected`, `points[]`, `natural`, `naturalNote`)
- `OPENAI_API_KEY`가 없으면 두 라우트 모두 **키 없이 완성된 스마트 데모 엔진**(시나리오 비트 + 규칙 기반 교정)으로 동작합니다. 키를 넣으면 즉시 실연동(`gpt-4o-mini`, `OPENAI_MODEL`로 변경 가능)되고, 호출 실패 시 데모로 매끄럽게 폴백합니다.
- `GET /api/chat` — 현재 모드(`demo` / `openai`)와 시나리오 목록 확인용.

```bash
npm install
npm run dev     # http://localhost:3200
npm run build && npm start
```

## 검증 메모

- 모바일(390×844)·데스크톱(1440×900) 라이브 검증: 학습 퀴즈 해설, AI 회화 교정 카드·미션 클리어, 새로고침 후 XP 유지, 콘솔 에러 0건.
- 2026-11-29 핑크·소리 점검(`scripts/check_pink_sound.py`, `scripts/live_check_pink_sound.py`): 라이브 `/api/tts?text=Hello&lang=en` → 200 · `audio/mpeg` · 6.9KB(`x-tts-source: google`), 189자 긴 문장 → 107KB(청크 병합), 퀴즈·AI 회화에서 `HTMLAudioElement.currentTime` 진행 확인(무음 아님), 핑크 `rgb(235,46,103)` · 정답 초록 `rgb(31,168,92)` · 오답 코럴 확인, 콘솔 에러 0건.
- 화면 오류 수집: `lib/errorMonitor.ts`가 `console.error`·`window.onerror`·`unhandledrejection`을 `window.__APP_ERRORS`에 남깁니다(화면에는 노출되지 않음).
