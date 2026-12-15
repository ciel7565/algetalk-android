/* 알지톡 마이페이지 — 프로필·내 활동·구입/결제 내역·설정 바로가기
   실제 결제 연동 전이라 구입/결제 내역은 "없음" 상태만 표시한다 (가짜 내역 금지).
   로그인은 통합 로그인 시트 하나로만 한다 (별도 관리자 로그인 입구 없음). */
(function () {
  'use strict';
  const AT = window.AT, X = window.ATX;
  if (!AT || !X) return;
  const S = AT.screens, ic = AT.ic, esc = AT.escHtml, fmt = AT.fmt, appbar = AT.appbar, tabbar = AT.tabbar;
  const GOLD = ["문재신 초재만당부", "관성제군 상고흥왕부", "홍옥신호 십조황금노적부", "장원급제 출세성취부", "삼족오 성왕 가화만사성부", "호토화합 대인관계원만부", "질병소멸 가내평안부", "수복강녕 선학연실 무병장수부", "가운만사 태극팔괘 행복성취부", "문서계약성사부", "삼두응호 탁진삼재부", "구사대길 관재구설소멸부", "만인래집 구독자무량증가부", "세종대왕 훈민개지부", "만복 부귀장생돈부"];
  const gimg = n => 'img/gold/g' + String(n).padStart(2, '0') + '.webp';
  const chev = '<span class="row-val">' + ic('chevR', 'ic--s') + '</span>';
  function row(icon, title, sub, right, attrs) {
    return '<div class="row' + (attrs ? ' row--tap' : '') + '"' + (attrs ? ' role="button" tabindex="0"' : '') + (attrs || '') + '><span class="row-ic">' + ic(icon) + '</span>' +
      '<div class="row-main"><div class="row-title">' + title + '</div>' + (sub ? '<div class="row-sub">' + sub + '</div>' : '') + '</div>' + (right || '') + '</div>';
  }
  const sec = (l, inner) => '<div class="section"><div class="label">' + l + '</div><div class="list list--card">' + inner + '</div></div>';
  const stat = (v, l) => '<div class="card mp-stat"><span class="num num--md">' + v + '</span><span class="cap">' + l + '</span></div>';

  S.mypage = function (st) {
    const nick = (st.sns && st.sns.nick) || '';
    const wishes = st.wishes || [], playing = wishes.filter(w => w.status === 'playing').length;
    const doneW = wishes.filter(w => w.status === 'done').length;
    const tal = st.tal || {}, packs = (tal.packs || []).filter(p => !p.void);
    const talUsed = packs.reduce((a, p) => a + (p.used | 0), 0);
    const talTotal = packs.reduce((a, p) => a + (p.total | 0), 0);
    const gold = st.gold || {}, fav = gold.fav || [], seen = gold.seen || [], recent = gold.recent || [];
    const pang = st.pang || {};
    const myPosts = (st.club || []).filter(c => c.mine || c.nick === '나').length;
    const library = st.library || [], orders = st.orders || [];
    const savedNames = (st.naming && st.naming.saved) || st.savedNames || [];
    st.user = st.user || {};
    const badge = st.admin ? '<span class="pill pill--accent">관리자 · 무제한 무료</span>'
      : st.user.premium ? '<span class="pill pill--accent">프리미엄</span>' : '<span class="pill pill--muted">무료 이용 중</span>';
    const goldThumbs = list => Array.from(new Set((Array.isArray(list) ? list : []).filter(n => Number.isInteger(n) && n >= 1 && n <= 15))).slice(0, 8).map(n =>
      '<button class="mp-thumb" data-act="gold-open" data-n="' + n + '"><img src="' + gimg(n) + '" alt="" loading="lazy" decoding="async" decoding="async" draggable="false"><span>' + esc(GOLD[n - 1] || '') + '</span></button>').join('');

    return '<div class="screen">' + appbar({ back: true, eyebrow: '내 정보와 활동', title: '마이페이지' }) +
      '<main class="content" style="gap:14px">' +

      /* 프로필 */
      '<div class="card mp-profile"><span class="mp-avatar">' + ic('user') + '</span>' +
      '<div class="row-main"><div class="row-title" style="font-size:18px">' + esc(nick || st.user.name || '주인님') + '</div>' +
      '<div class="row-sub">' + (nick ? '광장 이름 · ' : '광장 이름을 정하면 글·댓글·랭킹에 보여요 · ') + esc(st.user.joined || '') + ' 가입</div>' +
      '<div style="margin-top:6px">' + badge + '</div></div>' +
      '<button class="btn btn--xs btn--secondary" data-act="sn-nick">이름 바꾸기</button></div>' +

      /* 로그인 */
      sec('로그인', st.admin
        ? row('shield', '관리자 모드 로그인 중', '모든 기능 무제한 무료 (테스트용)', '<span class="pill pill--accent">관리자</span>') +
          row('shield', '관리자 페이지', '관리자 전용 기능', chev, ' data-go="adminpage"') +
          row('lock', '비밀번호 변경', '', chev, ' data-act="admin-change"') +
          row('user', '로그아웃', '', chev, ' data-act="admin-logout"')
        : row('user', '로그인', '아이디로 로그인 · 지금은 로그인 없이도 전 기능 무료', chev, ' data-act="login-id"')) +

      sec('본인인증', row('shield', '본인인증 상태', '본인인증 연동 준비 중 · 인증 후 실명은 가려서 표시돼요 (예: 전*웅)', '<span class="row-val">준비 중</span>', ' data-act="verify"') +
        row('user', '광장 표시 이름', esc(window.ATMaskName ? window.ATMaskName(nick || st.user.name || '주인님') : (nick || '주인님')) + ' 로 표시돼요', '')) +
      /* 내 활동 요약 */
      '<div class="mp-stats">' + stat(fmt(st.todayPlays | 0), '오늘 전달') + stat((st.streak | 0) + '일', '연속 기록') +
      stat(wishes.length + '개', '내 소원') + stat(seen.length + '/15', '황금부적') + '</div>' +

      sec('내 소원 · 녹음',
        row('mic', '내 소원 목록', '재생 중 ' + playing + '개 · 이루어짐 ' + doneW + '개 · 누적 ' + fmt(st.totalPlays | 0) + '번 전달', chev, ' data-go="wishes"') +
        row('plus', '새 소원 녹음하기', '한 글자부터 길이 제한 없이', chev, ' data-go="record1"') +
        row('chart', '성장 기록', '스트릭 ' + (st.streak | 0) + '일 · 최고 ' + (st.bestStreak | 0) + '일', chev, ' data-go="growth"')) +

      sec('기도 · 부적',
        row('flame', '100일 기도부적', packs.length ? '태워 올린 부적 ' + talUsed + ' / ' + talTotal + '장' : '아직 시작한 기도가 없어요', chev, ' data-go="tal"') +
        row('sparkle', '황금부적 컬렉션', '열어 본 부적 ' + seen.length + '종 · 마음에 담은 부적 ' + fav.length + '종', chev, ' data-go="gold"') +
        (tal.myPrayer ? row('edit', '내 기도 문구', esc(String(tal.myPrayer).slice(0, 40)), chev, ' data-go="tal"') : '')) +

      (fav.length ? '<div><div class="section-head"><h3 class="h3">마음에 담은 부적</h3><span class="cap">' + fav.length + '종</span></div><div class="mp-thumbs">' + goldThumbs(fav) + '</div></div>' : '') +
      (recent.length ? '<div><div class="section-head"><h3 class="h3">최근 본 부적</h3></div><div class="mp-thumbs">' + goldThumbs(recent) + '</div></div>' : '') +

      sec('알지팡 · 광장 · 작명',
        row('trophy', '알지팡 기록', '최고 ' + fmt(pang.best | 0) + '점 · 스테이지 ' + (pang.stageBest | 0) + '단계 · 하트 ♥×' + (typeof pang.h === 'number' ? pang.h : 3), chev, ' data-go="pang"') +
        row('chat', '광장 내 글', '내가 쓴 글 ' + myPosts + '개', chev, ' data-go="sns"') +
        row('edit', '한글이름 작명', savedNames.length ? '저장한 이름 ' + savedNames.length + '개' : '세종대왕 작명법으로 이름 짓기', chev, ' data-go="naming"') +
        row('sparkle', '오늘의 운세 · 띠별 운세 · 이름 · 만세력', '양력·음력 변환까지 한 화면에서 보기', chev, ' data-go="fortune"')) +

      /* 구입 · 결제 내역 — 실제 연동 전: 없음 상태만 */
      sec('구입 내역',
        (orders.length || library.length
          ? row('book', '구입한 전자책', library.length + '권 · 내 서재에서 읽기', chev, ' data-go="library"')
          : row('gift', '구입한 내역이 없어요', '실물 부적 구입은 준비 중이에요 · 지금은 전 기능 무료', '<span class="row-val">준비 중</span>', ' data-act="gold-buy"')) +
        row('sparkle', '실물 부적 구입 안내', '황금부적 실물 소장 안내', chev, ' data-go="gold"')) +
      sec('결제 내역',
        row('card', '결제 내역이 없어요', '구독·결제 기능 준비 중 · 결제된 금액이 없습니다', '<span class="row-val">준비 중</span>', ' data-go="paywall"') +
        row('card', '구독 관리', '지금은 모든 기능을 무료로 쓸 수 있어요', chev, ' data-go="paywall"')) +

      sec('연동 상태 (로그인 · 본인인증 · 결제)',
        row('user', '1단계 로그인', st.admin ? '로그인됨' : '로그인 연동 준비 중', '<span class="row-val">' + (st.admin ? '로그인됨' : '준비 중') + '</span>', st.admin ? '' : ' data-act="login-id"') +
        row('shield', '2단계 본인인증', '연동 준비 중 · 인증 후 실명은 가려서 표시 (예: 전*웅)', '<span class="row-val">준비 중</span>', ' data-act="verify"') +
        row('card', '3단계 결제', '결제 연동 준비 중 · 지금은 전 기능 무료', '<span class="row-val">준비 중</span>', ' data-go="paywall"')) +
      sec('설정 · 지원',
        row('sliders', '설정', '재생 · 알림 · 언어 · 볼륨', chev, ' data-go="settings"') +
        row('bell', '알림 설정', '스트릭 · 챌린지 알림', chev, ' data-go="settings"') +
        row('info', '알지톡의 원리 · FAQ', '', chev, ' data-go="faq"') +
        row('book', '전자책 책방', library.length ? '내 서재 ' + library.length + '권' : '알지톡 출판사 전자책', chev, ' data-go="' + (library.length ? 'library' : 'store') + '"')) +

      sec('앱 정보',
        row('sparkle', '버전', '알지톡', '<span class="row-val">' + esc(window.AT_VERSION || '') + '</span>') +
        (window.ATSync ? row('refresh', '서버 동기화', esc(window.ATSync.label()), '') : '')) +
      '<div style="height:8px"></div></main>' + tabbar(st.route) + '</div>';
  };
  /* ---------- 관리자 페이지 (관리자 로그인 상태에서만) ---------- */
  S.adminpage = function (st) {
    if (!st.admin) {
      return '<div class="screen">' + appbar({ back: true, title: '관리자 페이지' }) +
        '<main class="content content--center" style="gap:12px"><span class="mp-avatar">' + ic('lock') + '</span>' +
        '<h1 class="h1">접근할 수 없는 페이지예요</h1><p class="lead">이 페이지는 이용할 수 없어요.</p>' +
        '<button class="btn btn--ghost wide" data-act="back">돌아가기</button></main></div>';
    }
    const wishes = st.wishes || [], packs = ((st.tal || {}).packs || []).filter(x => !x.void);
    let storage = 0; try { storage = (localStorage.getItem('algetalk-proto-v5') || '').length; } catch (e) {}
    return '<div class="screen">' + appbar({ back: true, eyebrow: '관리자 전용', title: '관리자 페이지' }) +
      '<main class="content" style="gap:14px">' +
      '<div class="card mp-profile"><span class="mp-avatar">' + ic('shield') + '</span><div class="row-main">' +
      '<div class="row-title" style="font-size:17px">관리자 모드 켜짐</div><div class="row-sub">모든 기능 잠금 해제 · 무제한 무료 (테스트용)</div></div>' +
      '<span class="pill pill--accent">관리자</span></div>' +
      sec('기능 잠금 해제 상태',
        row('sparkle', '프리미엄 기능', st.user.premium ? '해제됨 (관리자)' : '잠김', '<span class="pill ' + (st.user.premium ? 'pill--accent' : 'pill--muted') + '">' + (st.user.premium ? '해제' : '잠김') + '</span>') +
        row('flame', '부적 · 기도', '100일 전체 날짜 해금 · 하루 제한 없음 · 황금부적 15종', '<span class="pill pill--accent">해제</span>') +
        row('trophy', '알지팡', '스테이지 100단계 전부 해금 · 목숨 무제한', '<span class="pill pill--accent">해제</span>') +
        row('mic', '녹음 · 재생', '길이 제한 없음 · 소리 없이 재생', '<span class="pill pill--accent">해제</span>')) +
      sec('앱 상태',
        row('sparkle', '버전', '알지톡', '<span class="row-val">' + esc(window.AT_VERSION || '') + '</span>') +
        row('refresh', '서버 동기화', window.ATSync ? esc(window.ATSync.label()) : '연결 안 됨', '') +
        row('info', '저장 데이터', '소원 ' + wishes.length + '개 · 기도 묶음 ' + packs.length + '개 · 약 ' + Math.round(storage / 1024) + 'KB', '')) +
      sec('데이터 관리',
        row('download', '데이터 백업 (복사)', '현재 상태를 클립보드에 복사해요', chev, ' data-act="admin-backup"') +
        row('trash', '모든 데이터 초기화', '녹음·소원·기록을 지워요 (확인 후 실행)', chev, ' data-act="reset"')) +
      sec('계정',
        row('lock', '비밀번호 변경', '출시 전 반드시 바꿔 주세요', chev, ' data-act="admin-change"') +
        row('user', '로그아웃', '', chev, ' data-act="admin-logout"')) +
      '<p class="cap" style="text-align:center">관리자 페이지는 관리자 로그인 상태에서만 열려요.</p>' +
      '<div style="height:8px"></div></main>' + tabbar(st.route) + '</div>';
  };
  X.acts['admin-backup'] = function () {
    const A = window.ATApp; if (!A) return;
    try {
      const data = localStorage.getItem('algetalk-proto-v5') || '{}';
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(data).then(() => A.toast('데이터 백업을 복사했어요', 'check'), () => A.toast('복사에 실패했어요', 'info'));
      } else A.toast('이 기기에서는 복사를 쓸 수 없어요', 'info');
    } catch (e) { A.toast('백업에 실패했어요', 'info'); }
  };

})();
