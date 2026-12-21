/* 알지톡 앱 설정 — 앱 버전 · 서버 주소. screens.js 보다 먼저 읽는다.
   서버 주소 정하는 순서
     1) 서버의 /app/ 에서 열린 웹앱(아이폰 홈 화면 앱) → 그 서버 (예: https://aladintalk.com/algetalk/app/ → https://aladintalk.com/algetalk)
     2) 그 밖(안드로이드 APK 의 https://app.algetalk.local, 개발용 정적 서버) → DEFAULT_SERVER
   안드로이드 앱은 https 서버에만 연결된다 (http 는 혼합 콘텐츠로 막힘). */
(function () {
  'use strict';
  window.AT_VERSION = '0.41.28';
  /* 0.41.25 전역 오류 가드: 한 기능 오류가 앱 전체를 멈추지 않게 기록만 하고 계속 진행 */
  window.AT_LAST_ERROR = '';
  window.addEventListener('error', function (e) { try { window.AT_LAST_ERROR = String((e && e.message) || 'error').slice(0, 200); } catch (_) {} });
  window.addEventListener('unhandledrejection', function (e) { try { window.AT_LAST_ERROR = String((e && e.reason && e.reason.message) || e.reason || 'rejection').slice(0, 200); e.preventDefault(); } catch (_) {} });
  var DEFAULT_SERVER = 'https://aladintalk.com/algetalk';
  var srv = DEFAULT_SERVER;
  if (/^https?:$/.test(location.protocol) && location.hostname !== 'app.algetalk.local') {
    var m = location.pathname.match(/^(.*)\/app\/(?:index\.html)?$/);
    if (m) srv = location.origin + m[1];
  }
  window.AT_SERVER = srv.replace(/\/+$/, '');
  /* 닉네임 규칙 (0.39.3) — 광장 이름·알지팡 랭킹 닉네임 공통. 서버 lib/migrate.php 와 같은 규칙.
     · 2~12자, 한글·영문·숫자만. 띄어쓰기·특수문자는 등록 불가(지우지 않고 거부해 알려 준다)
     · 관리자·운영자 등 운영자로 보이는 말은 관리자만 쓸 수 있고 소비자는 앞뒤 글자·공백·기호·숫자를 끼워도 불가
     · 욕설·음란단어는 관리자·소비자 모두 불가 (끼워넣기 포함) */
  var NICK_RESERVED = ['관리자', '운영자', '알지톡', '고객센터', '공식', 'admin', 'official'];
  var NICK_PROFANE = ['씨발', '시발', '씨팔', '시팔', '씨바', '시바', '좆', '좃', '존나', '졸라', '개새끼', '개색기', '개새기', '새끼', '병신', '븅신', '지랄', '염병', '미친놈', '미친년', '개년', '개놈', '쌍놈', '쌍년', '후레자식', '엿먹어', '꺼져', '닥쳐', '등신', '머저리', '찌질이', '호로자식', '니미', '애미', '애비', '씹새', '씹년', '씹놈', '보지', '보쥐', '자지', '자쥐', '섹스', '성기', '음경', '항문', '똥꼬', '야동', '포르노', '오르가즘', '사정', '발기', '변태', '치한', '강간', '성폭행', '매춘', '창녀', '걸레년', '보빨', '자위', '딸딸이', '떡치', '불알', '고환', '음모', '젖꼭지', '유두', '클리토리스', 'fuck', 'shit', 'bitch', 'asshole', 'dick', 'pussy', 'porn', 'cock', 'whore', 'slut', 'bastard', 'nigger', 'faggot', 'sex'];
  var nickFlat = function (v) { return String(v == null ? '' : v).replace(/[^가-힣a-zA-Z]/g, '').toLowerCase(); };
  window.ATNickReserved = function (v) { var f = nickFlat(v); return NICK_RESERVED.some(function (w) { return f.indexOf(w) >= 0; }); };
  window.ATNickProfane = function (v) { var f = nickFlat(v); return NICK_PROFANE.some(function (w) { return f.indexOf(w) >= 0; }); };
  /* 쓸 수 있으면 '', 아니면 안내 문구. allowReserved=true 는 관리자 본인 닉네임일 때만 */
  window.ATNickCheck = function (v, allowReserved) {
    v = String(v == null ? '' : v).trim();
    if (v.length < 2 || v.length > 12) return '닉네임은 2~12자로 적어 주세요.';
    if (/\s/.test(v)) return '띄어쓰기가 들어간 닉네임은 등록할 수 없어요. 붙여서 적어 주세요.';
    if (/[^0-9A-Za-z\uAC00-\uD7A3]/.test(v)) return '특수문자가 들어간 닉네임은 등록할 수 없어요. 한글·영문·숫자만 쓸 수 있어요.';
    if (!allowReserved && window.ATNickReserved(v)) return '관리자·운영자 들어간 닉네임은 관리자만 쓸 수 있어요. 소비자는 등록할 수 없어요.';
    if (window.ATNickProfane(v)) return '욕설·음란단어가 들어간 닉네임은 등록할 수 없어요.';
    return '';
  };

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
