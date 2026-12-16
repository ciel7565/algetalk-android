/* 알지톡 앱 설정 — 앱 버전 · 서버 주소. screens.js 보다 먼저 읽는다.
   서버 주소 정하는 순서
     1) 서버의 /app/ 에서 열린 웹앱(아이폰 홈 화면 앱) → 그 서버 (예: https://aladintalk.com/algetalk/app/ → https://aladintalk.com/algetalk)
     2) 그 밖(안드로이드 APK 의 https://app.algetalk.local, 개발용 정적 서버) → DEFAULT_SERVER
   안드로이드 앱은 https 서버에만 연결된다 (http 는 혼합 콘텐츠로 막힘). */
(function () {
  'use strict';
  window.AT_VERSION = '0.16.1';
  /* 무료 출시판 (원스토어 검증 반려 2026-12-14 대응).
     서버 연동이 없는 로그인·본인인증·결제·구독·광고 화면은 스토어 판에서 숨기고 모든 기능을 무료로 연다.
     시작할 때 이용약관·개인정보 수집·마이크 녹음 동의를 체크박스로 받는다. 결제를 실제로 붙이는 날 false 로 바꾼다. */
  window.AT_FREE = true;
  /* 관리자 로그인: 스토어 빌드는 false (로그인 입구 자체가 없다). 테스트 빌드만 ALGETALK_ADMIN_LOGIN=1 로 빌드하면
     mobile/scripts/copy-web.mjs 가 true 로 바꾼다. 켜져 있어도 서버 관리자 계정(api admin/verify)으로만 열린다. */
  window.AT_ADMIN_LOGIN = false;
  window.AT_POLICY_URL = { terms: 'https://ciel7565.github.io/app-privacy/algetalk-terms.html', privacy: 'https://ciel7565.github.io/app-privacy/algetalk.html' };
  var DEFAULT_SERVER = 'https://aladintalk.com/algetalk';
  var srv = DEFAULT_SERVER;
  if (/^https?:$/.test(location.protocol) && location.hostname !== 'app.algetalk.local') {
    var m = location.pathname.match(/^(.*)\/app\/(?:index\.html)?$/);
    if (m) srv = location.origin + m[1];
  }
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
  document.addEventListener('visibilitychange', function () {
    document.documentElement.classList.toggle('at-hidden', document.hidden);
  });
})();
