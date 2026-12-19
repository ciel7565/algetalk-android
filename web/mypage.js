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
    const loggedOut = !!st.loggedOut && !st.admin;
    const badge = loggedOut ? '<span class="pill pill--muted">로그아웃 상태</span>' : st.admin ? '<span class="pill pill--accent">관리자 · 무제한 무료</span>'
      : st.user.premium ? '<span class="pill pill--accent">프리미엄</span>' : '<span class="pill pill--muted">무료 이용 중</span>';
    const goldThumbs = list => Array.from(new Set((Array.isArray(list) ? list : []).filter(n => Number.isInteger(n) && n >= 1 && n <= 15))).slice(0, 8).map(n =>
      '<button class="mp-thumb" data-act="gold-open" data-n="' + n + '"><img src="' + gimg(n) + '" alt="" loading="lazy" decoding="async" decoding="async" draggable="false"><span>' + esc(GOLD[n - 1] || '') + '</span></button>').join('');

    return '<div class="screen">' + appbar({ back: true, eyebrow: '내 정보와 활동', title: '마이페이지' }) +
      '<main class="content" style="gap:14px">' +

      /* 프로필 */
      '<div class="card mp-profile"><span class="mp-avatar">' + ic('user') + '</span>' +
      '<div class="row-main"><div class="row-title" style="font-size:18px">' + esc(loggedOut ? '로그인해 주세요' : (nick || st.user.name || '주인님')) + '</div>' +
      '<div class="row-sub">' + (loggedOut ? '로그아웃했어요 · 다시 로그인하면 이어서 쓸 수 있어요' : (nick ? '광장 이름 · ' : '광장 이름을 정하면 글·댓글·랭킹에 보여요 · ') + esc(st.user.joined || '') + ' 가입') + '</div>' +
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
        row('user', '광장 표시 이름', loggedOut ? '로그아웃 상태예요' : esc(window.ATMaskName ? window.ATMaskName(nick || st.user.name || '주인님') : (nick || '주인님')) + ' 로 표시돼요', '')) +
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
        row('book', '통합 쇼핑몰', '전자책·실물부적 구입문의 · 장바구니', chev, ' data-go="store"') +
        row('gift', '장바구니 · 구입문의 내역', '담긴 상품과 접수한 문의 확인', chev, ' data-go="shopcart"')) +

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
      sec('쇼핑몰 · 주문 관리',
        row('gift', '주문 내역 관리', '전자책·실물부적 주문 문의 ' + (Array.isArray(st.cardInquiries) ? st.cardInquiries.length : 0) + '건 · 접수 ' + (Array.isArray(st.cardInquiries) ? st.cardInquiries.filter(x => (x.status || '접수') === '접수').length : 0) + '건', chev, ' data-go="adminorders"')) +
      sec('기능 잠금 해제 상태',
        row('sparkle', '프리미엄 기능', st.user.premium ? '해제됨 (관리자)' : '잠김', '<span class="pill ' + (st.user.premium ? 'pill--accent' : 'pill--muted') + '">' + (st.user.premium ? '해제' : '잠김') + '</span>') +
        row('flame', '부적 · 기도', '100일 전체 날짜 해금 · 하루 제한 없음 · 황금부적 15종', '<span class="pill pill--accent">해제</span>') +
        row('trophy', '알지팡', '스테이지 999단계 전부 해금 · 목숨 무제한 · 랭킹 삭제·닉네임 수정 관리자 전용', '<span class="pill pill--accent">해제</span>') +
        row('mic', '녹음 · 재생', '길이 제한 없음 · 소리 없이 재생', '<span class="pill pill--accent">해제</span>')) +
      sec('회원별 녹음 갯수 · 구독 설정 (관리자 전용)', recLimitRows(st)) +
      sec('랭킹 관리 (관리자 전용)',
        row('trophy', '무한모드 랭킹 삭제 · 닉네임 수정', '관리자만 가능 · 일반 회원에게는 버튼이 보이지 않아요', chev, ' data-go="pangrank"')) +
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

  /* 0.41.7 기본 녹음 10개 · 결제 시 관리자가 +채우기/구독 부여로 확장 (0=무제한) */
  function recLimitRows(st) {
    const L = (st.recLimits && typeof st.recLimits === 'object') ? st.recLimits : {};
    const known = new Set(['guest', 'admin']);
    Object.keys(st.memberData || {}).forEach(k => known.add(k));
    Object.keys(L).forEach(k => { if (k !== 'default') known.add(k); });
    const cnt = a => (window.ATRecLimit ? window.ATRecLimit.count(a) : 0);
    const limOf = a => window.ATRecLimit ? window.ATRecLimit.for(a) : 10;
    const subOf = a => window.ATRecLimit ? window.ATRecLimit.sub(a) : null;
    const label = a => a === 'guest' ? '일반 회원(게스트)' : a === 'admin' ? '관리자(항상 무제한)' : esc(a);
    const defLim = ('default' in L) ? (+L.default || 0) : 10;
    let html = '<div class="row"><div class="row-main"><div class="row-title">기본 한도 (새 회원)</div><div class="row-sub">기본 녹음 10개 · 0이면 무제한 · 현재 ' + (defLim ? defLim + '개' : '무제한') + '</div></div>' +
      '<input class="input" style="width:84px;text-align:center" type="number" min="0" max="9999" data-reclimit="default" value="' + defLim + '" aria-label="기본 녹음 한도"></div>';
    known.forEach(a => {
      const lim = limOf(a);
      const sb = subOf(a);
      html += '<div class="row"><div class="row-main"><div class="row-title">' + label(a) + '</div><div class="row-sub">녹음 ' + cnt(a) + '개 · 한도 ' + (lim ? lim + '개' : '무제한') + (lim && cnt(a) >= lim ? ' · 한도 도달' : '') + ' · 구독 ' + (sb ? (sb.plan === 'unlimited' ? '무제한' : '프리미엄') : '없음(기본)') + '</div>' +
        '<div style="display:flex;gap:6px;margin-top:6px;flex-wrap:wrap"><button class="btn btn--xs btn--secondary" data-act="reclimit-add" data-acct="' + esc(a) + '" data-n="1">+1 채우기</button>' +
        '<button class="btn btn--xs btn--secondary" data-act="reclimit-add" data-acct="' + esc(a) + '" data-n="5">+5</button>' +
        '<button class="btn btn--xs btn--secondary" data-act="reclimit-add" data-acct="' + esc(a) + '" data-n="10">+10</button>' +
        '<button class="btn btn--xs btn--ghost" data-act="reclimit-unlim" data-acct="' + esc(a) + '">무제한</button>' +
        '<button class="btn btn--xs btn--secondary" data-act="sub-grant" data-acct="' + esc(a) + '" data-plan="premium">구독 부여(100개)</button>' +
        '<button class="btn btn--xs btn--secondary" data-act="sub-grant" data-acct="' + esc(a) + '" data-plan="unlimited">무제한 구독 부여</button>' +
        (sb ? '<button class="btn btn--xs btn--ghost" data-act="sub-revoke" data-acct="' + esc(a) + '">구독 해제</button>' : '') + '</div></div>' +
        '<input class="input" style="width:84px;text-align:center" type="number" min="0" max="9999" data-reclimit="' + esc(a) + '" value="' + lim + '" aria-label="' + label(a) + ' 녹음 한도"></div>';
    });
    html += '<div class="row"><div class="row-main"><div class="row-title">회원 아이디 추가</div><div class="row-sub">아이디와 갯수를 넣고 추가하면 그 회원 한도가 생겨요</div>' +
      '<div style="display:flex;gap:6px;margin-top:6px"><input class="input" id="reclimitNewId" placeholder="회원 아이디" style="flex:1"><input class="input" id="reclimitNewN" type="number" min="0" max="9999" placeholder="갯수" style="width:84px;text-align:center">' +
      '<button class="btn btn--sm btn--primary" data-act="reclimit-new">추가</button></div></div></div>';
    return html;
  }
  X.after.adminpage = function (st, phone) {
    phone.querySelectorAll('[data-reclimit]').forEach(inp => inp.addEventListener('change', () => {
      const A = window.ATApp; if (!A || !st.admin) return;
      st.recLimits = (st.recLimits && typeof st.recLimits === 'object') ? st.recLimits : {};
      const v = Math.max(0, Math.min(9999, Math.floor(+inp.value || 0)));
      st.recLimits[inp.dataset.reclimit] = v; A.save(); A.render();
      A.toast('녹음 한도를 ' + (v ? v + '개' : '무제한') + '로 설정했어요', 'check');
    }));
  };
  Object.assign(X.acts, {
    'reclimit-add': el => { const A = window.ATApp, st = A.state(); if (!st.admin) return;
      st.recLimits = (st.recLimits && typeof st.recLimits === 'object') ? st.recLimits : {};
      const a = el.dataset.acct, cur = window.ATRecLimit ? window.ATRecLimit.for(a) : 10;
      if (!cur) { A.toast('이미 무제한이에요', 'info'); return; }
      const base = cur;
      st.recLimits[a] = Math.min(9999, base + (+el.dataset.n || 1)); A.save(); A.render();
      A.toast(label2(a) + ' 녹음 한도 ' + st.recLimits[a] + '개로 채웠어요', 'check');
      function label2(x) { return x === 'guest' ? '일반 회원' : x === 'admin' ? '관리자' : x; } },
    'reclimit-unlim': el => { const A = window.ATApp, st = A.state(); if (!st.admin) return;
      st.recLimits = (st.recLimits && typeof st.recLimits === 'object') ? st.recLimits : {};
      st.recLimits[el.dataset.acct] = 0; A.save(); A.render(); A.toast('무제한으로 설정했어요', 'check'); },
    'sub-grant': el => { const A = window.ATApp, st = A.state(); if (!st.admin) return;
      st.subs = (st.subs && typeof st.subs === 'object') ? st.subs : {};
      st.subs[el.dataset.acct] = { plan: el.dataset.plan === 'unlimited' ? 'unlimited' : 'premium', since: new Date().toISOString(), by: 'admin' };
      A.save(); A.render(); A.toast(el.dataset.acct + ' 구독을 부여했어요 · 녹음 한도 ' + (el.dataset.plan === 'unlimited' ? '무제한' : '100개'), 'check'); },
    'sub-revoke': el => { const A = window.ATApp, st = A.state(); if (!st.admin) return;
      if (st.subs) delete st.subs[el.dataset.acct];
      A.save(); A.render(); A.toast(el.dataset.acct + ' 구독을 해제했어요 · 기본 녹음 10개로 돌아가요', 'check'); },
    'reclimit-new': () => { const A = window.ATApp, st = A.state(); if (!st.admin) return;
      const idEl = document.querySelector('#reclimitNewId'), nEl = document.querySelector('#reclimitNewN');
      const id = idEl ? idEl.value.trim() : ''; if (!id) { A.toast('회원 아이디를 넣어 주세요', 'info'); return; }
      st.recLimits = (st.recLimits && typeof st.recLimits === 'object') ? st.recLimits : {};
      st.recLimits[id] = Math.max(0, Math.min(9999, Math.floor(+(nEl && nEl.value) || 0)));
      A.save(); A.render(); A.toast(id + ' 녹음 한도 ' + (st.recLimits[id] ? st.recLimits[id] + '개' : '무제한') + '로 설정했어요', 'check'); }
  });
  /* ---------- 관리자 주문 관리 (쇼핑몰 관리자페이지) ---------- */
  const OST = ['접수', '확인중', '제작중', '발송완료', '완료', '취소'];
  const ordersOf = st => Array.isArray(st.cardInquiries) ? st.cardInquiries : (st.cardInquiries = []);
  const oStatus = o => OST.indexOf(o.status) >= 0 ? o.status : '접수';
  const oDate = o => o.at ? new Date(o.at).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '-';
  S.adminorders = function (st) {
    if (!st.admin) {
      return '<div class="screen">' + appbar({ back: true, title: '주문 관리' }) +
        '<main class="content content--center" style="gap:12px"><span class="mp-avatar">' + ic('lock') + '</span>' +
        '<h1 class="h1">접근할 수 없는 페이지예요</h1><p class="lead">이 페이지는 이용할 수 없어요.</p>' +
        '<button class="btn btn--ghost wide" data-act="back">돌아가기</button></main></div>';
    }
    const list = ordersOf(st);
    const ui = st.adminOrdersUi || (st.adminOrdersUi = { q: '', f: '전체', k: '전체', open: '' });
    const cnt = x => list.filter(o => oStatus(o) === x).length;
    const qty = list.reduce((a, o) => a + (+o.qty || 1), 0);
    const q = (ui.q || '').trim().toLowerCase();
    const kindOf = o => o.kind === 'book' ? '전자책' : o.kind === 'mixed' ? '통합' : '실물부적';
    const shown = list.map((o, i) => ({ o, i })).filter(({ o }) =>
      (ui.f === '전체' || oStatus(o) === ui.f) && ((ui.k || '전체') === '전체' || kindOf(o) === ui.k) &&
      (!q || [o.item, o.name, o.country, o.addr, o.contact, o.memo].join(' ').toLowerCase().indexOf(q) >= 0));
    const chip = f => '<button class="chip' + (ui.f === f ? ' is-on' : '') + '" data-act="ao-filter" data-f="' + f + '">' + f + (f === '전체' ? ' ' + list.length : ' ' + cnt(f)) + '</button>';
    const card = ({ o, i }) => {
      const open = ui.open === String(i), stt = oStatus(o);
      return '<div class="card ao-card" data-search="' + esc([o.item, o.name, o.country, o.contact].join(' ').toLowerCase()) + '">' +
        '<button class="ao-head" data-act="ao-open" data-i="' + i + '" aria-expanded="' + open + '">' +
        '<span class="ao-main"><b>' + esc(o.item || '특수목적부적') + '</b><small>' + (o.kind === 'book' ? '전자책 · ' : o.kind === 'mixed' ? '통합 · ' : '실물부적 · ') + esc(o.name || '-') + ' · ' + esc(o.country || '-') + ' · ' + (+o.qty || 1) + '장 · ' + oDate(o) + '</small></span>' +
        '<span class="pill ao-pill ao-' + OST.indexOf(stt) + '">' + stt + '</span>' + ic('chevR', 'ic--s') + '</button>' +
        (open ? '<div class="ao-detail">' +
          '<table class="ao-table"><tbody>' +
          '<tr><th>받는 분</th><td>' + esc(o.name || '-') + '</td></tr>' +
          '<tr><th>국가</th><td>' + esc(o.country || '-') + '</td></tr>' +
          '<tr><th>주소</th><td>' + esc(o.addr || '-') + '</td></tr>' +
          '<tr><th>연락처</th><td>' + esc(o.contact || '-') + '</td></tr>' +
          '<tr><th>수량</th><td>' + (+o.qty || 1) + '개</td></tr>' +
          (Array.isArray(o.items) && o.items.length ? '<tr><th>상품</th><td>' + o.items.map(x => esc(x.name) + ' ' + (+x.qty || 1) + '개').join('<br>') + '</td></tr>' : '') +
          (o.memo ? '<tr><th>요청</th><td>' + esc(o.memo) + '</td></tr>' : '') +
          '<tr><th>접수일</th><td>' + oDate(o) + '</td></tr></tbody></table>' +
          '<label class="ao-status">주문 상태<select data-ao-status="' + i + '">' +
          OST.map(x => '<option' + (x === stt ? ' selected' : '') + '>' + x + '</option>').join('') + '</select></label>' +
          '<div class="ao-actions"><button class="btn btn--sm btn--secondary" data-act="ao-copy" data-i="' + i + '">' + ic('copy', 'ic--xs') + ' 주문 복사</button>' +
          '<button class="btn btn--sm btn--danger" data-act="ao-del" data-i="' + i + '">' + ic('trash', 'ic--xs') + ' 삭제</button></div></div>' : '') +
        '</div>';
    };
    return '<div class="screen">' + appbar({ back: true, eyebrow: '관리자 전용 · 쇼핑몰', title: '주문 내역 관리' }) +
      '<main class="content" style="gap:12px">' +
      '<div class="mp-stats ao-stats">' + stat(list.length + '건', '전체 주문') + stat(cnt('접수') + '건', '신규 접수') +
      stat((cnt('확인중') + cnt('제작중')) + '건', '처리 중') + stat(qty + '장', '총 수량') + '</div>' +
      '<label class="gold-search ao-search">' + ic('search', 'ic--s') + '<input id="aoQ" type="search" placeholder="부적·받는 분·국가·연락처 검색" value="' + esc(ui.q || '') + '" aria-label="주문 검색"></label>' +
      '<div class="chips chips--scroll" role="group" aria-label="주문 종류 필터">' + ['전체', '전자책', '실물부적', '통합'].map(k => '<button class="chip' + ((ui.k || '전체') === k ? ' is-on' : '') + '" data-act="ao-kind" data-k="' + k + '">' + k + '</button>').join('') + '</div>' +
      '<div class="chips chips--scroll" role="group" aria-label="주문 상태 필터">' + ['전체'].concat(OST).map(chip).join('') + '</div>' +
      (shown.length ? shown.map(card).join('')
        : '<div class="card" style="text-align:center"><p class="body">' + (list.length ? '조건에 맞는 주문이 없어요.' : '아직 접수된 주문 문의가 없어요.') + '</p><p class="cap">실물 부적 구입에서 접수한 주문이 여기에 모여요. (이 기기에 저장된 내역)</p></div>') +
      '<p class="cap" style="text-align:center">주문은 이 기기에 저장된 문의 내역이에요. 실제 결제·배송 연동 후에는 서버 주문과 연결돼요.</p>' +
      '<div style="height:8px"></div></main>' + tabbar(st.route) + '</div>';
  };
  X.after.adminorders = function (st, phone) {
    const inp = phone.querySelector('#aoQ');
    if (inp) inp.addEventListener('input', () => {
      const ui = st.adminOrdersUi || (st.adminOrdersUi = { q: '', f: '전체', k: '전체', open: '' });
      ui.q = inp.value; const pos = inp.selectionStart;
      window.ATApp.render();
      const i2 = document.querySelector('#aoQ');
      if (i2) { i2.focus(); try { i2.setSelectionRange(pos, pos); } catch (e) {} }
    });
    phone.querySelectorAll('[data-ao-status]').forEach(sel => sel.addEventListener('change', () => {
      const list = ordersOf(st), o = list[+sel.dataset.aoStatus];
      if (!o) return; o.status = sel.value; window.ATApp.save();
      window.ATApp.toast('주문 상태를 ' + sel.value + '(으)로 바꿨어요', 'check'); window.ATApp.render();
    }));
  };
  Object.assign(X.acts, {
    'ao-filter': el => { const A = window.ATApp, st = A.state(); (st.adminOrdersUi || (st.adminOrdersUi = {})).f = el.dataset.f; A.save(); A.render(); },
    'ao-kind': el => { const A = window.ATApp, st = A.state(); (st.adminOrdersUi || (st.adminOrdersUi = {})).k = el.dataset.k; A.save(); A.render(); },
    'ao-open': el => { const A = window.ATApp, st = A.state(), ui = st.adminOrdersUi || (st.adminOrdersUi = {}); ui.open = ui.open === el.dataset.i ? '' : el.dataset.i; A.save(); A.render(); },
    'ao-copy': el => {
      const A = window.ATApp, o = ordersOf(A.state())[+el.dataset.i]; if (!o) return;
      const txt = '[알지톡 실물 부적 주문]\n상태: ' + oStatus(o) + '\n부적: ' + o.item + '\n수량: ' + (+o.qty || 1) + '장\n받는 분: ' + o.name + '\n국가: ' + o.country + '\n주소: ' + o.addr + '\n연락처: ' + o.contact + '\n요청: ' + (o.memo || '');
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(() => A.toast('주문 내용을 복사했어요', 'check'), () => A.toast('복사에 실패했어요', 'info'));
    },
    'ao-del': el => {
      const A = window.ATApp, st = A.state(), list = ordersOf(st), o = list[+el.dataset.i]; if (!o) return;
      if (!window.confirm('이 주문 내역을 삭제할까요?\n' + (o.item || '') + ' · ' + (o.name || ''))) return;
      list.splice(+el.dataset.i, 1); if (st.adminOrdersUi) st.adminOrdersUi.open = ''; A.save();
      A.toast('주문 내역을 삭제했어요', 'check'); A.render();
    }
  });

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
