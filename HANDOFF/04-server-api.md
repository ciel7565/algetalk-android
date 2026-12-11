# 04. 서버 API 계약 (초안)

지금 앱에는 서버가 없습니다. 아래는 화면과 상태 구조(`02-architecture.md`)에 맞춰 잡은 계약 초안이고, 기계가 읽는 버전은 `openapi.yaml`입니다. 이름·필드는 서버 개발자가 바꿔도 됩니다. 다만 '금액은 서버가 정한다', '전달 횟수 상한은 서버가 검증한다' 같은 원칙은 지켜야 합니다.

## 데이터 모델

| 모델 | 필드 | 비고 |
|---|---|---|
| User | id, nickname, isMinor, premiumUntil, lang, createdAt | 18세 미만 여부는 본인확인 결과로만 설정 |
| Wish | id, text(≤40자), title, category, status(playing/paused/done), silent, bgm, durationSec, audioUrl, createdAt, doneAt | 슬롯 개수 검증은 서버에서 |
| PlayCount | userId, wishId, date(YYYY-MM-DD, 사용자 시간대), count | 하루 합계 상한 10,800 (86,400초 ÷ 8초) |
| Order | id(orderId), userId, kind(book/single/sub), itemId, amount, status, paymentKey, approvedAt | 금액은 서버의 상품표에서 |
| Subscription | userId, plan(month/year), billingKey(암호화 저장), customerKey, nextChargeAt, status | 7일 무료 체험 후 청구 |
| Book | id, title, price, listPrice, status(on/hidden/soon), coverUrl, fileUrl | 관리자에서 등록 |
| ClubPost | id, userId, category, days, plays, text, cheers, status(visible/hidden/reported) | 남이 쓴 글이므로 렌더 시 이스케이프 |

## 엔드포인트 요약

인증
- `POST /v1/auth/kakao` — 카카오 인가 코드 → 세션 토큰
- `POST /v1/auth/identity` — 본인확인 결과 제출(18세 미만 판정)
- `GET /v1/me` · `DELETE /v1/me` (계정 삭제: 앱 안 경로 필수)

소원·녹음
- `GET /v1/wishes` · `POST /v1/wishes` · `PATCH /v1/wishes/{id}` · `DELETE /v1/wishes/{id}`
- `PUT /v1/wishes/{id}/audio` — 녹음 업로드(`audio/wav`, 최대 8초). 서버가 AAC로 변환·보관 권장
- `POST /v1/plays:batch` — 기기에서 모은 전달 횟수를 주기적으로 올림. `[{wishId, date, count}]`. 서버는 하루 합계 10,800 초과분을 버림
- `GET /v1/stats?range=week`

슬롯·광고
- `GET /v1/slots` → `{owned, used}`
- `POST /v1/ads/reward` — AdMob SSV(서버 측 검증) 콜백으로만 슬롯 증가

결제 (토스페이먼츠)
- `POST /v1/orders` — `{kind, itemId}` → 서버가 금액을 정해 `{orderId, amount, orderName}` 반환
- `POST /v1/payments/confirm` — 앱/웹이 결제위젯 성공 후 `{paymentKey, orderId, amount}` 전달 → 서버가 금액 대조 후 토스 승인 API 호출
- `POST /v1/billing/issue` — 빌링 인증 성공 후 `{authKey, customerKey}` → 서버가 빌링키 발급·암호화 저장
- `POST /v1/webhooks/toss` — 결제 상태 변경 수신
- `GET /v1/orders` — 결제 이력

토스 API (서버 → 토스, 시크릿 키로 Basic 인증):
- 승인 `POST https://api.tosspayments.com/v1/payments/confirm` `{paymentKey, orderId, amount}`
- 빌링키 발급 `POST https://api.tosspayments.com/v1/billing/authorizations/issue` `{authKey, customerKey}`
- 정기 청구 `POST https://api.tosspayments.com/v1/billing/{billingKey}` `{customerKey, amount, orderId, orderName}`

위 경로·필드는 작성 시점의 공개 문서 기준입니다. 연동 전에 토스페이먼츠 개발자센터의 최신 문서로 다시 확인하세요. 시크릿 키와 빌링키는 서버에만 둡니다(앱·웹에 넣지 않음).

도서
- `GET /v1/books` · `GET /v1/library` · `GET /v1/books/{id}/file` (구매 확인 후 서명된 짧은 URL)

소원클럽
- `GET /v1/club?cursor=` · `POST /v1/club` · `POST /v1/club/{id}/cheer` · `POST /v1/club/{id}/report`

관리자 (별도 인증, 웹 전용)
- `GET/POST/PATCH /v1/admin/books` · `GET /v1/admin/orders` · `POST /v1/admin/orders/{id}/refund` · `GET/PUT /v1/admin/suri` (전화번호 수리 설정)

## 앱 쪽에서 바꿔야 할 곳

| 지금 (로컬) | 바꿀 곳 |
|---|---|
| `app.js` `addWish()` — 상태에 소원 추가 | `POST /v1/wishes` 후 `PUT …/audio` |
| 재생 틱 — `todayPlays`, `w.total` 증가 | 그대로 세고 `POST /v1/plays:batch`로 주기 동기화(앱 백그라운드 진입 시 포함) |
| `acts.pay` / `acts['billing-auth']` | 토스 결제위젯 SDK 호출 → 서버 confirm/issue |
| `acts['watch-ad']` / `showAd()` | AdMob 보상형 광고 |
| `acts.login` / `acts.verify` | OAuth·본인확인 |
| `st.club` | `GET /v1/club` |
