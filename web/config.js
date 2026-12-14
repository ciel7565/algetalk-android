/* 알지톡 앱 설정 — 앱 버전 · 서버 주소. screens.js 보다 먼저 읽는다.
   서버 주소 정하는 순서
     1) 서버의 /app/ 에서 열린 웹앱(아이폰 홈 화면 앱) → 그 서버 (예: https://aladintalk.com/algetalk/app/ → https://aladintalk.com/algetalk)
     2) 그 밖(안드로이드 APK 의 https://app.algetalk.local, 개발용 정적 서버) → DEFAULT_SERVER
     3) 개발·시험용: localStorage 'algetalk-server' 에 주소를 넣으면 그 주소가 이긴다 · 'off' 면 서버 없이(동기화 끔) 쓴다
   안드로이드 앱은 https 서버에만 연결된다 (http 는 혼합 콘텐츠로 막힘). */
(function () {
  'use strict';
  window.AT_VERSION = '0.13.0';
  /* 무료 출시판 (원스토어 검증 반려 2026-12-14 대응).
     결제·광고·구독·로그인·본인인증은 아직 서버 연동이 없는 화면(시뮬레이션)이라, 스토어 판에서는 모두 숨기고
     모든 기능을 무료로 연다. 시작할 때 이용약관·개인정보 수집 동의를 체크박스로 받는다.
     결제를 실제로 붙이는 날 false 로 바꾼다 (원스토어는 인앱결제 또는 외부결제 'Y' 신규 등록이 필요). */
  window.AT_FREE = true;
  window.AT_POLICY_URL = { terms: 'https://ciel7565.github.io/app-privacy/algetalk-terms.html', privacy: 'https://ciel7565.github.io/app-privacy/algetalk.html' };
  var DEFAULT_SERVER = 'https://aladintalk.com/algetalk';
  var srv = DEFAULT_SERVER;
  if (/^https?:$/.test(location.protocol) && location.hostname !== 'app.algetalk.local') {
    var m = location.pathname.match(/^(.*)\/app\/(?:index\.html)?$/);
    if (m) srv = location.origin + m[1];
  }
  try { var o = localStorage.getItem('algetalk-server'); if (o === 'off') srv = ''; else if (o && /^https?:\/\/[^\s"'<>]+$/.test(o)) srv = o; } catch (e) { /* 저장소를 못 쓰면 기본값 */ }
  window.AT_SERVER = srv.replace(/\/+$/, '');
  /* 지난번 서버에서 받은 회사 정보(문의 메일·약관 주소 등)를 첫 화면 전에 넣는다 — screens.js 가 AT_COMPANY 를 읽는다 */
  try {
    var c = JSON.parse(localStorage.getItem('algetalk-sync-v1') || 'null');
    if (c && c.cfg && c.cfg.company && typeof c.cfg.company === 'object') window.AT_COMPANY = c.cfg.company;
  } catch (e) { /* 캐시가 깨졌으면 무시 */ }
  /* 서버의 /app/ 에서 열린 웹앱만 오프라인 캐시(sw.js)를 쓴다 — 아이폰 "홈 화면에 추가" 용 */
  if ('serviceWorker' in navigator && location.protocol === 'https:' && location.hostname !== 'app.algetalk.local' && /\/app\/(index\.html)?$/.test(location.pathname)) {
    window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () { /* 지원 안 하면 그냥 온라인으로 */ }); });
  }
})();
