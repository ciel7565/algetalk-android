# 02. 코드 구조 · 화면 · 상태

## 파일

| 파일 | 줄 | 역할 |
|---|---|---|
| `web/index.html` | — | 앱 모드 셸. `window.AT_APP = true`, 폰 프레임 없이 기기 전체 화면 + safe-area |
| `web/prototype.html` | — | 화면 점프 사이드바가 있는 미리보기 셸 (같은 코드) |
| `web/screens.js` | 1,074 | `window.AT`: 37개 화면 렌더러(`AT.screens.<route>(st)` → HTML 문자열), `defaultState()`, 템플릿·카테고리·캠페인·FAQ·볼륨↔Hz 표·도서·64괘·전화번호 수리 함수, `logo()`·`genie()` SVG |
| `web/app.js` | 309 | 라우터·상태 저장·이벤트 위임·토스트/시트/광고 시뮬레이션·8초 재생 틱·결제 시뮬레이션. 엔진 연결과 `window.ATApp` 훅 |
| `web/engine.js` | 206 | `window.ATEngine`: 녹음·무음 제거·WAV 인코딩·IndexedDB 저장·재생 |
| `web/native-bridge.js` | 11 | Capacitor 안에서만: 하드웨어 뒤로가기 → `ATApp.handleBack()` |
| `web/app.css` | 454 | 디자인 토큰(:root)과 전체 컴포넌트 스타일. 앱 내부는 밝은 테마 하나 |
| `web/assets.js` | 2 | `window.AT_ASSETS`: 로고 벡터 패스, 표지·저자 사진(data URI) |
| `web/admin.html` | 266 | 관리자 시안(도서·결제·전화번호 수리). 앱과 같은 localStorage 키를 읽고 씀 |
| `web/spec.html` | — | 화면 설계서(화면별 UX 의도·지표, 결정 필요 G장 17항목 등). 문서용 |

스크립트 로드 순서는 `assets.js → screens.js → engine.js → app.js → native-bridge.js` (순서가 바뀌면 동작하지 않음).

## 동작 방식

- 렌더: `render()`가 `AT.screens[st.route](st)`의 HTML 문자열을 `#phone`에 `innerHTML`로 넣습니다. 화면 전환 = 전체 다시 그리기. 프레임워크 없음.
- 이벤트: `#phone` 하나에 클릭 위임. 요소 속성으로 동작을 정합니다.
  - `data-go="<route>"` 화면 이동 (`data-id`, `data-book` 같이 넘김)
  - `data-act="<name>"` `app.js`의 `acts[name](el)` 실행
  - `data-set="a.b" data-val="x"` 상태 값 설정 후 다시 그림 (`data-val` 없으면 토글)
  - `data-tpl="<cat>"` 소원 템플릿 선택
- 이동 기록: `go()`가 `st.history`에 쌓고 `back()`이 꺼냅니다 (최대 40).
- 재생 틱: 1초마다 `st.loopPct += 1/8`. 8초가 차면 전달 1회(카운트 증가)하고 `playCurrent()`가 현재 소원의 녹음을 한 번 재생합니다.

## 저장

| 무엇 | 어디 | 키 |
|---|---|---|
| 화면 상태 전체(`st`) | localStorage | `algetalk-proto-v5` (관리자 화면과 공유) |
| 녹음 오디오 | IndexedDB `algetalk-audio` / store `clips` | `draft`(녹음 직후), `wish:<id>`(보낸 소원). 값 = 16bit 모노 WAV ArrayBuffer |

정식 버전에서는 서버가 원본 저장소가 되고, 기기 저장은 캐시와 오프라인 재생용으로 남기는 구성을 권장합니다 (`04-server-api.md`).

## 상태(`st`) 스키마 — `AT.defaultState()`

```
route: string            현재 화면 키 (아래 표)
history: string[]        뒤로가기 스택
user: {name, premium, minor, manager, lang, autoLang, joined}
streak, bestStreak: number      연속 일수 (스트릭 기준 하루 450번)
todayPlays, totalPlays: number  오늘/누적 전달 횟수
goal: 10800              하루 목표 (86,400초 ÷ 8초)
playing: boolean         재생 중 여부
loopPct: number          현재 8초 루프 진행률 0..1
currentWish: number      재생 중인 소원 id
wishes: Wish[]           아래
slots: {owned, used}     소원 슬롯
draft: {cat, text, dur, silent, bgm, sleep, window, real?}   녹음 중인 소원 (real = 실제 녹음 여부)
rec: {phase: 'ready'|'rec'|'saving'|'done', t, trim?, real?}
ads: {watched, need: 3}  보상형 광고 3개 → 슬롯 1개
challenge: {day, total: 66, restored, restoreLeft}
settings: {silent, volume(-20..0), bgm, sleep, sleepMin, window, reminder, streakAlert, challengeAlert}
family, manager, week, campaign, genieState, genieMsg, idleDays, achievedCount, faqOpen, volUnit, plan
catalog: Book[] · library: string[] · orders: Order[] · cart · pay: {method, cardCo, agree}
num: {birth, purpose, target, myPhone, keepFront, seed}   행운의 전화번호
roadmap: {seed, ego, will, action}                        꿈 로드맵
club: ClubPost[]
```

Wish 예:
```json
{"id":6,"title":"시험 합격","text":"나는 2027년 1월 시험에 합격해 축하를 받고 있다","cat":"exam",
 "status":"playing","total":0,"days":1,"today":0,"dur":2.18,"started":"2026.10.14",
 "silent":true,"bgm":"none","week":[0,0,0,0,0,0,0],"audio":true}
```
`status`: `playing` | `paused` | `done`. `audio: true`면 IndexedDB `wish:<id>`에 녹음이 있음.

주의: 첫 실행 상태에 샘플 소원 5개와 샘플 숫자(누적 29,175번 등)가 들어 있습니다. 샘플 소원은 녹음이 없어서 재생해도 소리가 나지 않습니다. 정식 버전은 빈 상태로 시작해야 합니다.

## 화면 37개 (route 키)

| 번호 | route | 화면 | 번호 | route | 화면 |
|---|---|---|---|---|---|
| 00 | `splash` | 스플래시 | 19 | `paywall` | 프리미엄 |
| 01 | `onboarding1` | 환영 | 20 | `settings` | 설정 |
| 02 | `onboarding2` | 작동 원리 | 21 | `language` | 앱 언어 |
| 03 | `signin` | 로그인 | 22 | `family` | 가족 응원 |
| 04 | `verify18` | 18세 미만 인증 | 23 | `managerapply` | 매니저 신청 |
| 05 | `reminder` | 시작 설정 | 24 | `manager` | 알지 매니저 |
| 06 | `home` | 홈 | 26 | `volume` | 볼륨·주파수 |
| 06b | `homeidle` | 홈(램프 꺼짐) | 27 | `faq` | FAQ |
| 07 | `record1` | 녹음 ① 문장 | 28 | `store` | 전자책 스토어 |
| 08 | `record2` | 녹음 ② 점검 | 29 | `bookdetail` | 도서 상세 |
| 09 | `record3` | 녹음 ③ 녹음 | 30 | `library` | 내 서재 |
| 10 | `playsetup` | 재생 설정 | 31 | `reader` | 리더 |
| 11 | `unlock` | 슬롯 열기 | 32 | `checkout` | 결제(일시불) |
| 12 | `wishes` | 내 소원 | 33 | `billing` | 구독(빌링) |
| 13 | `wishdetail` | 소원 상세 | 34 | `paydone` | 결제 완료 |
| 14 | `player` | 우주 플레이어 | 35 | `numbers` | 행운의 전화번호 |
| 15 | `growth` | 성장 | 36 | `roadmap` | 꿈 로드맵 |
| 16 | `challenge` | 66일 챌린지 | — | — | 25 운영 대시보드·37~39 관리자는 웹(`admin.html`) |
| 17 | `achieved` | 달성 인증 | | | |
| 18 | `club` | 소원클럽 | | | |

## 오디오 엔진 API (`window.ATEngine`)

```
supported()                          → 마이크·WebAudio·IndexedDB·보안 컨텍스트가 모두 있는지
startRecording()                     → Promise (마이크 권한 요청 포함)
stopRecording()                      → Promise<{raw, dur, trimmed, rate}>  'draft'에 저장. 소리가 없으면 Error('no-voice')
cancelRecording() · isRecording() · level() · elapsed()
preview()                            → 'draft'를 원래 볼륨으로 재생
playWish(id, volume, silent)         → 'wish:<id>'를 볼륨 적용해 1회 재생
stop()
commitDraft(id) · removeWish(id) · hasWish(id) · exportWish(id) → Blob(audio/wav) · reset()
gainFor(volume, silent)              → 실제 게인 값
CFG = {MAX_SEC: 8, DB_PER_STEP: 1, SILENT_CAP: -12, ...}
```

볼륨: 화면 표기 그대로 볼륨 v = v dB (`DB_PER_STEP = 1`). 무가청 모드는 v를 -12 이하로 묶습니다. -12 dB는 사람 귀에 들리는 크기입니다. '안 들리게'가 목표라면 `DB_PER_STEP`이나 `SILENT_CAP` 값을 회사가 정해야 합니다. Hz 표기(7.83 Hz 등)는 제품 환산표의 라벨이며, 오디오 신호에 주파수 처리를 하지 않습니다.

## 네이티브 훅 (`window.ATApp`)

```
handleBack() → true(웹이 처리함) | false(앱 종료해도 됨)
go(route, extra) · back() · state() · pause()
```
`android-lite`의 `MainActivity.onBackPressed()`와 Capacitor의 `native-bridge.js`가 이 훅을 부릅니다.

## 정식 개발로 넘어갈 때의 선택지

1. 지금 코드를 그대로 쓰는 경우 (가장 빠름): Capacitor 셸 + 이 웹 코드. 서버 연동, 백그라운드 재생 같은 네이티브 기능은 플러그인으로 붙입니다. Apple 심사 4.2(웹을 포장한 앱)에 걸리지 않으려면 네이티브 기능(마이크 녹음, 로컬 알림, 백그라운드 재생)이 앱 안에서 실제로 동작해야 합니다.
2. 네이티브/크로스플랫폼으로 다시 만드는 경우 (React Native, Flutter 등): `screens.js`를 화면 명세로, `app.css` 토큰을 디자인 시스템으로, `engine.js`를 오디오 처리 기준으로 삼습니다.

어느 쪽이든 `innerHTML` 문자열 렌더 방식은 서버 데이터(특히 소원클럽 글처럼 남이 쓴 글)를 붙이기 전에 이스케이프 처리하거나 컴포넌트 렌더로 바꿔야 합니다.
