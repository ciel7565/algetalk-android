/* 알지톡 기도부적 — 지극정성(至極精誠) 100일 기도부적
   자료: talisman-data.js (첨부 문서의 일차별 부적 이름·기도문·효험) · 그림: img/tal/NNN.webp

   규칙
   · 묶음(100일 · 28일 · 72일) 또는 낱개(1일)를 산다. 묶음은 하루에 한 장씩만 열린다.
   · 그날 부적을 열어 "기도 시작" → "기도 끝"을 누르면 부적이 불에 타 사라진다(2D 캔버스 애니메이션).
     태우겠다고 확인한 순간 기록이 먼저 남으므로, 도중에 앱을 꺼도 그 부적은 다시 열리지 않는다.
   · 태운 부적은 어떤 화면에서도 다시 볼 수 없고 다시 사용할 수도 없다. 재구입한 새 부적(새 묶음·낱개)만 다시 사용할 수 있다.
   · 남은 부적이 0장이 되어야 같은 묶음을 다시 살 수 있다. 관리자 테스트 해금은 예외다.
   · 하루를 건너뛰어도 부적은 없어지지 않는다 — 다음에 연 날 이어서 올린다.

   상태  st.tal = { packs:[{ id, code, from, total, used, last:'YYYY-MM-DD', bought, pray:{seq,at}|null, void? }],
                    sel, log:[{pack,code,day,seq,at,sec}], q:[서버로 올릴 태움 기록], trial:무료 체험을 받았는지, last }
   연결  screens.js 의 ATX(화면 동작) · sync.js 가 ATTal.q/ack/applyServer 로 서버와 맞춘다 */
(function () {
  'use strict';
  const AT = window.AT, X = window.ATX, D = window.AT_TAL;
  if (!AT || !X || !D) return;
  const S = AT.screens, ic = AT.ic, esc = AT.escHtml, won = AT.won, appbar = AT.appbar, tabbar = AT.tabbar, P = AT.PRODUCTS;
  const A = () => window.ATApp;
  const IMG = 'img/tal/';
  const pad3 = n => String(n).padStart(3, '0');
  const today = () => AT.dayKey();
  const info = d => D.days[Math.min(100, Math.max(1, d | 0)) - 1];
  const part = d => d <= 28 ? '북두칠성 28일' : '진택 72일';
  const gist = r => r.h || r.y;                               // 한 줄 소개: 진택 부 제목 / 별자리 상징
  const hOf = d => D.hs[d - 1] || 1080;
  const dot = k => String(k || '').replace(/-/g, '.');
  const mmss = s => String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
  const FACE = 'img/dosa-face.webp', HERO = 'img/dosa-hero.webp';
  const dosa = (html, cls) => '<div class="dosa' + (cls ? ' ' + cls : '') + '"><img decoding="async" class="dosa-face" src="' + FACE + '" alt="일초선생" width="60" height="60"><div class="dosa-say"><span class="dosa-name">일초선생</span>' + html + '</div></div>';

  /* ---------- 상품 (이름·가격·판매 여부는 관리자 › 부적에서 바꾸면 sync.js 가 여기를 덮어쓴다) ---------- */
  P.tal100 = { id: 'tal100', name: '지극정성 100일 기도부적 완전판', price: 99000, kind: 'once', from: 1, total: 100, desc: '북두칠성 28일 + 진택 72일 · 100일간 지니는 수호 부적 2종 포함 (100일 기도 결제자 전용 · 100일 후 자동 삭제)', active: true };
  P.tal28 = { id: 'tal28', name: '북두칠성 28일 기도부적', price: 33000, kind: 'once', from: 1, total: 28, desc: '제1~28일 · 북두칠성과 28성군 기도부', active: true };
  P.tal72 = { id: 'tal72', name: '진택 72일 기도부적', price: 77000, kind: 'once', from: 29, total: 72, desc: '제29~100일 · 집과 가족을 지키는 진택 72령부', active: true };
  P.tal1 = { id: 'tal1', name: '낱개 기도부적', price: 1900, kind: 'once', total: 1, desc: '원하는 날의 부적 한 장', active: true };
  const PACKS = ['tal100', 'tal28', 'tal72'];
  const CFG = { trial: true };                                // 서버 설정: 1일차 무료 체험을 열어 둘지

  /* ---------- 상태 ---------- */
  function T(st) {
    if (!st.tal || typeof st.tal !== 'object') st.tal = {};
    const t = st.tal;
    if (!Array.isArray(t.packs)) t.packs = [];
    if (!Array.isArray(t.log)) t.log = [];
    if (!Array.isArray(t.q)) t.q = [];
    if (typeof t.trial !== 'boolean') t.trial = false;
    if (typeof t.myPrayer !== 'string') t.myPrayer = '';
    if (typeof t.autoBurn !== 'boolean') t.autoBurn = false;   /* 기도 종료 후 자동 소각 옵션 (사용자 선택, 기본 끔=수동) */
    return t;
  }
  const STALE = 12 * 3600 * 1000;
  const left = p => Math.max(0, p.total - p.used);
  const dayOf = p => p.from + p.used;                         // 지금 올릴 차례인 부적의 일차
  const live = t => t.packs.filter(p => !p.void && p.used < p.total);
  /* ready 열 수 있음 · praying 기도 중 · wait 오늘은 이미 올림(내일 열림) · done 모두 올림 */
  const isAdmin = st => !!(st && st.admin);
  function status(p, admin) {
    if (p.void) return 'void';
    if (p.used >= p.total) return 'done';
    if (!admin && p.last && p.last >= today()) return 'wait';   // 관리자 테스트: 하루 한 장 제한 없음           // 기기 날짜를 뒤로 돌려도 다시 열리지 않는다
    /* 기도를 시작해 놓고 반나절 넘게 돌아오지 않았으면(또는 시작 시각이 앞날이면) 처음부터 — 기도 시간이 하루를 넘게 찍히지 않는다 */
    if (p.pray && (Date.now() - p.pray.at > STALE || p.pray.at - Date.now() > 60000)) p.pray = null;
    return p.pray && p.pray.seq === p.used + 1 ? 'praying' : 'ready';
  }
  function current(st) {
    const t = T(st), l = live(t);
    return l.find(p => p.id === t.sel) || l[0] || null;
  }
  const packName = p => p.code === 'trial' ? '1일차 무료 체험' : p.code === 'tal1' ? '낱개 · 제' + p.from + '일' : (P[p.code] ? P[p.code].name : '기도부적');
  function blocked(t, code, day) {
    const p = P[code];
    if (!p || p.active === false) return '지금은 판매하지 않는 상품이에요';
    const have = live(t).find(x => x.code === code && (code !== 'tal1' || x.from === day));
    if (have) return code === 'tal1' ? '제' + day + '일 부적은 이미 갖고 있어요 · 태워 올린 뒤에 다시 살 수 있어요' : '남은 부적 ' + left(have) + '장을 모두 태워 올린 뒤에 다시 살 수 있어요';
    return '';
  }

  /* 태운 부적 잠금: 한 번이라도 태워 올린 일차는, 재구입한 새 묶음·낱개에 그 일차가 아직 안 태운 상태로 들어 있을 때만 다시 쓸 수 있다 */
  const everBurned = (t, d) => t.packs.some(x => !x.void && d >= x.from && d < x.from + x.used) || t.log.some(r => r.day === d);
  const freshCopy = (t, d) => live(t).some(x => d >= x.from + x.used && d < x.from + x.total);
  const burnedLocked = (st, t, d) => !isAdmin(st) && everBurned(t, d) && !freshCopy(t, d);
  /* 기도 제한: 기도(100일 기도 진행·기도문)는 구입한 부적이 있을 때만 가능. 관리자만 모든 제한 해제 */
  const prayerAccess = st => isAdmin(st) || T(st).packs.some(x => !x.void && x.code !== 'trial');
  const PRAY_LOCK_MSG = '기도는 부적을 구입하시면 시작할 수 있어요 · 구입 준비 중';
  /* 수호 부적 2종: 100일 기도(완전판) 결제한 사람만 제공. 100일 완료 또는 결제 후 100일이 지나면 자동 삭제돼 볼 수 없다. 관리자 예외. */
  const GUARD_NOTICE = '수호 부적 2종은 100일 기도를 결제한 분께만 제공돼요. 100일이 지나면 자동으로 삭제돼서 더 이상 볼 수 없어요.';
  const dayDiff = (a, b) => { const pa = String(a || '').split('-').map(Number), pb = String(b || '').split('-').map(Number); if (pa.length !== 3 || pb.length !== 3 || pa.some(isNaN) || pb.some(isNaN)) return 0; return Math.round((Date.UTC(pb[0], pb[1] - 1, pb[2]) - Date.UTC(pa[0], pa[1] - 1, pa[2])) / 86400000); };
  const guardExpired = p => p.code === 'tal100' && !p.void && (p.used >= p.total || dayDiff(p.bought, today()) >= 100);
  function purgeGuardians(st) {   /* 100일 지난 수호 부적 자동 삭제 표시 (한 번 삭제되면 되돌리지 않는다) */
    if (isAdmin(st)) return false;
    let changed = false;
    T(st).packs.forEach(p => { if (guardExpired(p) && !p.guardGone) { p.guardGone = true; p.guardGoneAt = today(); changed = true; } });
    if (changed && A() && A().save) A().save();
    return changed;
  }
  const guardPack = st => { purgeGuardians(st); return T(st).packs.find(p => p.code === 'tal100' && !p.void && !p.guardGone && p.used < p.total && dayDiff(p.bought, today()) < 100) || null; };
  const guardWasDeleted = st => T(st).packs.some(p => p.code === 'tal100' && (p.guardGone || guardExpired(p)));
  const REBUY_MSG = '태워 올린 부적은 다시 사용할 수 없어요 · 재구입하시면 다시 사용할 수 있어요 (구입 준비 중)';

  /* ---------- 부품 ---------- */
  const strip = (d, cls) => '<div class="tal-strip' + (cls ? ' ' + cls : '') + '"><img src="img/tal-burn/' + pad3(d) + '.webp" width="250" height="596" alt="제' + d + '일 부적" loading="lazy" decoding="async" draggable="false"></div>';
  const ashStrip = '<div class="tal-strip tal-strip--ash" role="img" aria-label="태워 올린 부적">' + ic('flame') + '</div>';
  const bul = a => '<ul class="bul">' + a.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>';
  function untilMidnight() {
    const n = new Date(), m = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1);
    const s = Math.max(0, Math.floor((m - n) / 1000));
    return String(Math.floor(s / 3600)).padStart(2, '0') + ':' + mmss(s % 3600);
  }

  /* 0.41.7 아래 버튼 영역 접기/펼치기 — 접으면 위 내용이 가려지지 않고 넓게 보인다 */
  const ctaFold = (st, inner, label) => {
    const folded = !!st.talCtaFold;
    return '<div class="cta cta--fold' + (folded ? ' is-folded' : '') + '">' +
      '<button class="cta-handle" data-act="tal-cta-toggle" aria-expanded="' + !folded + '" aria-label="' + (folded ? '버튼 영역 펼치기' : '버튼 영역 접기') + '">' +
      '<span class="cta-grab" aria-hidden="true"></span><span>' + (folded ? label + ' 펼치기 ▲' : '버튼 접기 ▼ · 위 내용 넓게 보기') + '</span></button>' +
      '<div class="cta-body">' + inner + '</div></div>';
  };
  /* ---------- 부적 탭 ---------- */
  function intro(st, t) {
    const doneN = t.packs.filter(p => !p.void && p.used >= p.total && p.code !== 'trial').length;
    const canTrial = false;   // 기도는 구입 시에만 — 무료 체험 신규 발급 중단 (관리자 예외)
    return '<div class="screen">' + appbar({ title: '기도부적', eyebrow: '지극정성 100일' }) +
      '<main class="content" style="gap:12px">' +
      '<div class="hero-pic"><img decoding="async" src="' + IMG + 'cover.webp" alt="" width="900" height="675"><div class="h2">지극정성 100일 기도부적</div><div class="cap">제1~28일 북두칠성 · 28성군 + 제29~100일 진택 72령부</div></div>' +
      dosa('하루에 <b>부적 한 장</b>. 장독대에 정안수를 떠 놓고 한마음으로 빈 뒤 태워 올리게. 백 장이 모두 재가 되는 날이 회향일세.') + (window.AT_HERITAGE?window.AT_HERITAGE.introCard():'') +
      '<div class="card"><h3 class="h3">' + esc(D.meaningTitle) + '</h3><p class="body" style="color:var(--ink-2)">' + esc(D.meaning) + '</p></div>' +
      '<div class="card"><h3 class="h3">이렇게 진행돼요</h3><ol class="stepline">' +
      [['묶음을 고릅니다', '100일 완전판 · 북두칠성 28일 · 진택 72일, 또는 원하는 날 한 장'],
        ['하루에 한 장이 열립니다', '그날의 부적 그림 · 기도 대상 · 기도문 · 효험을 볼 수 있어요'],
        ['기도 시작 → 기도 끝', '기도 끝을 누르면 부적이 불에 타 사라지고, 다시 열 수 없어요'],
        ['남은 부적이 0장이 되면 회향', '모두 올린 뒤에는 같은 묶음을 다시 살 수 있어요']]
        .map((s, i) => '<li><span class="n">' + (i + 1) + '</span><div class="row-main"><div class="row-title">' + s[0] + '</div><div class="row-sub">' + s[1] + '</div></div></li>').join('') + '</ol></div>' +
      (doneN ? '<div class="card card--gold"><div class="section-head"><h3 class="h3">회향한 묶음 ' + doneN + '개</h3>' + ic('sparkle') + '</div><p class="cap" style="color:var(--gold-ink)">부적을 모두 태워 올렸어요. 새 묶음으로 다시 시작할 수 있어요.</p></div>' : '') +
      '<button class="link" data-go="tallist" style="align-self:center">100일 차례 미리 보기 ' + ic('chevR', 'ic--xs') + '</button>' +
      '</main>' + ctaFold(st, '<button class="btn btn--primary" data-go="talshop">' + ic('talis', 'ic--s') + ' 부적 묶음 고르기</button>' +
      (isAdmin(st) ? '<button class="btn btn--gold" data-act="tal-admin-start">' + ic('shield', 'ic--s') + ' 관리자 테스트 · 100일 전체 해금으로 시작</button>' : '<button class="btn btn--gold" data-go="talshop">기도 구입 안내 보기</button>') + '<button class="btn btn--ghost" data-act="tal-burn-preview">' + ic('flame', 'ic--s') + ' 부적 타는 효과 미리보기</button><button class="btn btn--gold" data-go="gold">' + ic('sparkle', 'ic--s') + ' 황금부적 컬렉션 15종 보기</button>', '버튼') + tabbar('tal') + '</div>';
  }

  S.tal = function (st) {
    const t = T(st), packs = live(t), p = current(st);
    if (!p) return intro(st, t);
    const stt = status(p, isAdmin(st)), d = dayOf(p), r = info(d), rem = left(p);
    const chips = packs.length > 1 ? '<div class="chips chips--scroll">' + packs.map(x => '<button class="chip' + (x.id === p.id ? ' is-on' : '') + '" data-act="tal-sel" data-id="' + esc(x.id) + '">' + esc(packName(x)) + ' · ' + left(x) + '장</button>').join('') + '</div>' : '';
    let card;
    if (stt === 'wait') {
      card = '<div class="card"><div class="tal-today">' + ashStrip + '<div class="row-main" style="gap:8px"><span class="pill pill--muted" style="align-self:flex-start">' + ic('check', 'ic--xs') + ' 오늘 기도 완료</span>' +
        '<h3 class="h3">오늘 부적은 재가 되어 하늘에 올랐어요</h3><p class="cap">다음 부적 <b>제' + d + '일 · ' + esc(r.n) + '</b>은 내일 0시에 열려요.</p>' +
        '<div class="pill pill--gold pill--lg" style="align-self:flex-start">' + ic('hourglass', 'ic--s') + ' <span id="talLeft">' + untilMidnight() + '</span> 남음</div></div></div></div>';
    } else {
      card = '<div class="card"><div class="tal-today">' + strip(d) + '<div class="row-main" style="gap:8px"><span class="pill pill--gold" style="align-self:flex-start">' + ic('sparkle', 'ic--xs') + ' 오늘의 부적 · 제' + d + '일</span>' +
        '<h3 class="h3">' + esc(r.n) + '</h3><p class="cap">' + esc(gist(r)) + '</p><p class="cap">' + esc(part(d)) + (r.l ? ' · ' + esc(r.l) : '') + '</p>' +
        '<button class="btn btn--primary btn--sm" data-go="talday" style="align-self:flex-start;margin-top:auto">' + (stt === 'praying' ? '기도 이어가기' : '부적 열기') + ' ' + ic('chevR', 'ic--xs') + '</button></div></div></div>';
    }
    const cells = p.total > 1 ? Array.from({ length: p.total }, (_, i) => {
      const day = p.from + i, c = i < p.used ? ' is-burn' : (i === p.used && stt !== 'wait' ? ' is-today' : '');
      return '<button class="tal-cell' + c + (day === 28 || day === 100 ? ' is-part' : '') + '" data-act="tal-cell" data-i="' + i + '" aria-label="제' + day + '일' + (isAdmin(st) ? ' · 관리자 테스트 열기' : i < p.used ? ' · 태워 올림' : i === p.used ? (stt === 'wait' ? ' · 내일 열림' : ' · 오늘') : ' · 잠김') + '"><span>' + day + '</span></button>';
    }).join('') : '';
    return '<div class="screen">' + appbar({ title: '기도부적', eyebrow: '지극정성 100일', right: '<button class="iconbtn" data-go="talshop" aria-label="부적 묶음 · 낱개 구매">' + ic('plus') + '</button>' }) +
      '<main class="content" style="gap:12px">' + chips +
      '<div class="card card--soft"><div class="section-head"><span class="label">' + esc(packName(p)) + '</span><span class="cap">' + p.used + ' / ' + p.total + '장 올림</span></div>' +
      '<div class="tal-count"><span class="body">남은 부적</span><b id="talRemain">' + rem + '</b><span class="body">장</span></div>' +
      '<div class="bar bar--fire" role="progressbar" aria-valuemin="0" aria-valuemax="' + p.total + '" aria-valuenow="' + p.used + '"><i style="width:' + (p.used / p.total * 100).toFixed(1) + '%"></i></div>' +
      '<p class="cap">' + (p.last ? '마지막 기도 ' + dot(p.last) + ' · ' : '') + '0장이 되면 같은 묶음을 다시 살 수 있어요.</p></div>' +
      card +
      (cells ? '<div class="card"><div class="section-head"><h3 class="h3">기도 달력</h3><span class="cap">숫자 = 일차</span></div><div class="tal-grid">' + cells + '</div>' +
        '<p class="cap">' + (isAdmin(st) ? '관리자 테스트 모드: 어느 칸이든 눌러 그날 부적을 바로 열 수 있어요.' : '검은 칸은 태워 올린 부적이에요. 한 번 올린 부적은 다시 열 수 없고, 재구입해야 다시 사용할 수 있어요.') + '</p></div>' : '') +
      (p.code === 'tal100' && (isAdmin(st) || guardPack(st)) ? '<div class="card card--tap" data-go="talguard" role="button" tabindex="0"><div class="card-head"><span class="row-ic">' + ic('shield') + '</span><div class="row-main"><div class="row-title">100일간 지니는 수호 부적 2종</div><div class="row-sub">28숙 성부 · 태을부 · 100일 기도 결제자 전용 · 100일 후 자동 삭제</div></div>' + ic('chevR', 'ic--s') + '</div></div>' : '') +
      dosa(esc(D.carry)) +
      '<div class="list list--card"><div class="row row--tap" data-go="tallist" role="button" tabindex="0"><span class="row-ic">' + ic('book') + '</span><div class="row-main"><div class="row-title">100일 차례 보기</div><div class="row-sub">날마다 어떤 기도를 올리는지</div></div>' + ic('chevR', 'ic--s') + '</div>' +
      '<div class="row row--tap" data-go="gold" role="button" tabindex="0"><span class="row-ic">' + ic('sparkle') + '</span><div class="row-main"><div class="row-title">황금부적 컬렉션</div><div class="row-sub">재물·건강·합격·액운소멸 부적 15종 · 전부 무료</div></div>' + ic('chevR', 'ic--s') + '</div>' +
      '<div class="row row--tap" data-go="talshop" role="button" tabindex="0" style="border-bottom:0"><span class="row-ic">' + ic('gift') + '</span><div class="row-main"><div class="row-title">묶음 · 낱개 구매</div><div class="row-sub">지금까지 ' + t.log.length + '장을 태워 올렸어요</div></div>' + ic('chevR', 'ic--s') + '</div></div>' +
      '</main>' + tabbar('tal') + '</div>';
  };

  /* 기도 종료 후 소각 방식 선택: 자동 소각 켜기/끄기 + 수동 소각/삭제 */
  const autoBurnCard = st => {
    const on = !!T(st).autoBurn;
    return '<div class="card"><h3 class="h3">기도 종료 후 소각 방식</h3>' +
      '<p class="cap" style="margin:4px 0 8px">' + (on
        ? '자동 소각이 켜져 있어요. 기도 끝을 누르면 확인 없이 바로 부적이 소각돼요.'
        : '자동 소각이 꺼져 있어요. 기도 끝을 누르면 수동 소각·삭제·보류 중에서 직접 고를 수 있어요.') + '</p>' +
      '<div class="chips" role="group" aria-label="자동 소각 설정">' +
      '<button class="chip' + (on ? ' is-on' : '') + '" data-act="tal-autoburn" data-v="on" aria-pressed="' + on + '">자동 소각 켜기</button>' +
      '<button class="chip' + (!on ? ' is-on' : '') + '" data-act="tal-autoburn" data-v="off" aria-pressed="' + (!on) + '">자동 소각 끄기 (수동)</button></div></div>';
  };

  /* 내 기도 문구 — 오늘의 기도문구에 내 소원을 직접 더해 함께 읽는다 (기기 안에 저장) */
  const myPrayerCard = st => {
    const mine = (T(st).myPrayer || '').trim();
    return '<div class="card card--gold"><h3 class="h3">내 기도 문구 더하기</h3>' +
      '<p class="cap">오늘의 기도문구에 내 소원을 직접 적어 함께 읽어 보세요. 적은 문구는 이 기기에 저장돼 100일 내내 이어져요.</p>' +
      (mine ? '<div class="tal-prayer" id="talMyPrayerView">' + esc(mine) + '</div>' : '') +
      '<textarea class="textarea" id="talMyPrayer" rows="3" placeholder="예) 우리 가족 모두 건강하고, 하는 일이 막힘없이 풀리게 하옵소서.">' + esc(T(st).myPrayer || '') + '</textarea>' +
      '<button class="btn btn--gold" data-act="tal-my-save">' + ic('check', 'ic--s') + ' 내 기도 문구 저장</button></div>';
  };

  /* ---------- 오늘의 부적: 살펴보기 → 기도 시작 → 기도 끝(태우기) ---------- */
  S.talday = function (st) {
    if (!prayerAccess(st)) {
      return '<div class="screen">' + appbar({ back: true, title: '오늘의 부적' }) + '<main class="content content--center" style="justify-content:center;gap:12px">' + ashStrip +
        '<h2 class="h2">기도는 구입 시 시작할 수 있어요</h2><p class="body" style="color:var(--ink-2)">부적을 구입하시면 100일 기도를 진행할 수 있어요. 구입 기능은 준비 중이라 지금은 구입할 수 없어요.</p></main>' +
        '<div class="cta"><button class="btn btn--primary" data-go="talshop">구입 안내 보기</button></div></div>';
    }
    const p = current(st), stt = p ? status(p, isAdmin(st)) : 'none';
    if (stt !== 'ready' && stt !== 'praying') {
      return '<div class="screen">' + appbar({ back: true, title: '오늘의 부적' }) + '<main class="content content--center" style="justify-content:center;gap:12px">' + ashStrip +
        '<h2 class="h2">' + (stt === 'wait' ? '오늘 부적은 이미 태워 올렸어요' : '열 수 있는 부적이 없어요') + '</h2><p class="body" style="color:var(--ink-2)">' + (stt === 'wait' ? '다음 부적은 내일 0시에 열려요.' : '묶음을 고르면 오늘 첫 부적이 열려요.') + '</p></main>' +
        '<div class="cta"><button class="btn btn--primary" data-go="' + (stt === 'wait' ? 'tal' : 'talshop') + '">' + (stt === 'wait' ? '기도부적으로' : '부적 묶음 고르기') + '</button></div></div>';
    }
    const d = dayOf(p), r = info(d), pray = stt === 'praying', a = d <= 28;
    const illu = '<div class="cap">제' + d + '일 · ' + esc(r.l) + '</div>';
    const paper = '<div class="tal-paper' + (pray ? ' tal-paper--pray' : '') + '"><img decoding="async" src="' + IMG + pad3(d) + '.webp" width="' + D.w + '" height="' + hOf(d) + '" alt="제' + d + '일 부적 ' + esc(r.n) + '" draggable="false"></div>';
    let body, detail, rest = '';
    if (pray) {
      body = dosa('맑은 물 옆에 부적을 모시고, 아래 기도문을 마음을 다해 읽게. 다 올렸거든 <b>기도 끝</b>을 누르면 되네.') +
        '<div class="section-head"><h3 class="h3">오늘의 기도 문구</h3><span class="tal-timer" aria-label="기도 시간">' + ic('clock', 'ic--xs') + ' <span id="talTimer">' + mmss(Math.max(0, Math.round((Date.now() - p.pray.at) / 1000))) + '</span></span></div>' +
        '<div class="tal-prayer" id="talPrayer">' + esc(r.p) + '</div>' + myPrayerCard(st);
      detail = '';
      rest = '<div class="card card--soft"><div class="label">기도 대상</div><p class="body">' + esc(r.t) + '</p></div>' +
        '<div class="card card--soft"><div class="label">' + (a ? '정성 수칙' : '실천 수칙') + '</div><p class="body">' + esc(a ? D.common.uA : D.common.uB) + '</p></div>';
    } else {
      body = myPrayerCard(st);
      detail = '<dl class="kv card">' + (a
        ? '<dt>북두칠성</dt><dd>' + esc(r.lf) + '</dd><dt>28수</dt><dd>' + esc(r.s) + '</dd><dt>천문 좌표</dt><dd>' + esc(r.c) + '</dd><dt>상징</dt><dd>' + esc(r.y) + '</dd>'
        : '<dt>부적</dt><dd>' + esc(r.h) + '</dd><dt>원전 명문</dt><dd>' + esc(r.o) + '</dd>') + '</dl>';
      rest = '<div class="card"><h3 class="h3">' + (a ? '오늘의 별과 성군이 하는 일' : '오늘 부적이 하는 일') + '</h3>' + bul(r.r) + '</div>' +
        '<div class="card"><h3 class="h3">누구에게 무엇을 비는가</h3><dl class="kv"><dt>기도 대상</dt><dd>' + esc(r.t) + '</dd><dt>기도 내용</dt><dd>' + esc(r.w) + '</dd></dl></div>' +
        '<div class="card"><h3 class="h3">효험</h3>' + bul(a ? r.e : r.e.concat([D.common.kB])) + '</div>' +
        '<div class="card card--soft"><div class="label">실천 안내</div><p class="body">' + esc(D.carry) + '</p></div>';
    }
    return '<div class="screen">' + appbar({ back: true, eyebrow: '제' + d + '일 · ' + part(d), title: esc(r.n) }) +
      '<main class="content" style="gap:12px;padding-bottom:28px">' + (window.AT_HERITAGE?window.AT_HERITAGE.jangdok(d,r,detail,rest):detail+rest) + body + autoBurnCard(st) + (window.AT_HERITAGE?window.AT_HERITAGE.orderCard('지극정성 100일 기도부적 (정사각 카드형)'):'') + '</main>' +
      ctaFold(st, (pray
        ? '<button class="btn btn--dark" data-act="tal-end">' + ic('flame', 'ic--s') + (T(st).autoBurn ? ' 기도 끝 · 자동 소각하기' : ' 기도 끝 · 소각 방식 고르기') + '</button>' +
        '<div style="display:flex;gap:8px"><button class="btn btn--secondary" style="flex:1" data-act="tal-manual-burn">' + ic('flame', 'ic--s') + ' 수동 소각</button>' +
        '<button class="btn btn--secondary" style="flex:1" data-act="tal-manual-delete">부적 삭제</button></div>' +
        '<button class="btn btn--ghost" data-act="tal-unpray">기도 멈추고 다시 살펴보기</button>'
        : '<button class="btn btn--primary" data-act="tal-pray">' + ic('sparkle', 'ic--s') + ' 기도 시작</button>'), pray ? '기도 끝 버튼' : '기도 시작 버튼') + '</div>';
  };

  /* ---------- 태워 올린 뒤 ---------- */
  S.taldone = function (st) {
    const t = T(st), rec = t.last;
    if (!rec) return S.tal(st);
    const r = info(rec.day), p = t.packs.find(x => x.id === rec.pack), rem = p ? left(p) : 0, fin = !p || rem === 0;
    const nx = !fin ? info(dayOf(p)) : null;
    const rows = [['부적', '제' + rec.day + '일 · ' + r.n], ['기도 시간', rec.sec ? mmss(rec.sec) : '—'], ['남은 부적', rem + '장 / ' + (p ? p.total : 1) + '장']].concat(nx ? [['다음 부적', '내일 · 제' + dayOf(p) + '일 ' + nx.n]] : []);
    return '<div class="screen">' + appbar({ title: fin ? '회향' : '기도 완료', right: '<button class="iconbtn iconbtn--ghost" data-go="tal" aria-label="닫기">' + ic('x') + '</button>' }) +
      '<main class="content content--center" style="gap:12px">' +
      '<img decoding="async" class="dosa-hero-img" src="' + HERO + '" alt="일초선생" width="148" height="148" style="width:148px;height:148px;border-radius:50%;object-fit:cover;box-shadow:var(--shadow)">' +
      '<h1 class="h1">' + (rec.deleted ? '제' + rec.day + '일 부적을 삭제했습니다' : fin ? '모든 부적을 태워 올렸습니다' : '제' + rec.day + '일 기도가 하늘에 올랐습니다') + '</h1>' +
      '<p class="body" style="color:var(--ink-2)">' + (rec.deleted ? '삭제한 부적은 다시 열리지 않네. 재구입하기 전에는 다시 쓸 수 없으니, 내일 새 부적으로 다시 만나세.' : fin ? '달걀 위에 달걀을 올리는 정성으로 끝까지 오셨네. 지극정성이 하늘에 닿았을 걸세.' : '오늘 부적은 재가 되어 다시 열리지 않네. 재구입하기 전에는 다시 쓸 수 없으니, 내일 새 부적으로 다시 만나세.') + '</p>' +
      '<div class="card receipt" style="width:100%;text-align:left">' + rows.map(x => '<div class="rc"><span>' + x[0] + '</span><b>' + esc(x[1]) + '</b></div>').join('') + '</div>' +
      (fin && p && p.code !== 'trial' ? '<div class="card card--gold" style="width:100%;text-align:left"><h3 class="h3">같은 묶음을 다시 살 수 있어요</h3><p class="cap" style="color:var(--gold-ink)">남은 부적이 0장이 되어 구매가 다시 열렸어요.</p></div>' : '') +
      (fin && p && p.code === 'trial' ? '<div class="card card--accent" style="width:100%;text-align:left"><h3 class="h3">체험은 여기까지예요</h3><p class="cap">100일 완전판으로 매일 한 장씩 이어서 올려 보세요.</p></div>' : '') +
      '</main><div class="cta">' + (fin ? '<button class="btn btn--primary" data-go="talshop">부적 묶음 보기</button>' : '<button class="btn btn--primary" data-go="tal">확인</button>') +
      '<button class="btn btn--secondary" data-act="tal-share">' + ic('chat', 'ic--s') + ' 광장에 기도 인증 남기기</button></div></div>';
  };

  /* ---------- 묶음 · 낱개 구매 ---------- */
  S.talshop = function (st) {
    const t = T(st);
    const prod = (code, best) => {
      const p = P[code]; if (!p || p.active === false) return '';
      const have = live(t).find(x => x.code === code), per = Math.round(p.price / p.total);
      return '<div class="card tal-prod' + (best ? ' is-best' : '') + '">' + (best ? '<span class="ribbon">가장 많이 선택</span>' : '') +
        '<div class="section-head"><h3 class="h3">' + esc(p.name) + '</h3><span class="pill pill--muted">' + p.total + '일</span></div>' +
        '<p class="cap">' + esc(p.desc) + '</p>' +
        '<div class="price"><b>구입 준비 중</b><span class="cap">구입하시면 기도를 시작할 수 있어요</span></div>' +
        (have ? '<div class="pill pill--gold" style="align-self:flex-start">' + ic('flame', 'ic--xs') + ' 진행 중 · 남은 ' + left(have) + '장</div><button class="btn btn--outline btn--sm" disabled style="width:100%">남은 부적을 모두 올리면 다시 시작할 수 있어요</button>'
          : (t.packs.some(x => !x.void && x.code === code && x.used >= x.total) ? '<div class="pill pill--muted" style="align-self:flex-start">모두 태워 올림 · 재구입해야 다시 사용 가능</div>' : '') + '<button class="btn ' + (best ? 'btn--primary' : 'btn--secondary') + ' btn--sm" style="width:100%" data-act="tal-buy" data-code="' + code + '">' + (t.packs.some(x => !x.void && x.code === code && x.used >= x.total) ? '재구입 안내 보기' : '이 묶음으로 시작하기') + '</button>') + '</div>';
    };
    const one = P.tal1 && P.tal1.active !== false ? '<div class="card tal-prod"><div class="section-head"><h3 class="h3">' + esc(P.tal1.name) + '</h3><span class="pill pill--muted">1일</span></div><p class="cap">' + esc(P.tal1.desc) + ' · 오늘 필요한 기도만 골라 올릴 수 있어요.</p>' +
      '<div class="price"><b>결제 준비 중</b><span class="cap">한 장</span></div><button class="btn btn--outline btn--sm" style="width:100%" data-go="tallist">차례에서 고르기</button></div>' : '';
    const trial = isAdmin(st) && CFG.trial && !t.trial ? '<div class="card card--gold"><div class="section-head"><h3 class="h3">제1일 부적 무료 체험</h3><span class="pill pill--gold">0원</span></div><p class="cap" style="color:var(--gold-ink)">28숙 각성부를 열어 기도하고 태워 올리는 과정을 먼저 해 볼 수 있어요. 기기마다 한 번.</p><button class="btn btn--dark btn--sm" style="width:100%" data-act="tal-trial">무료로 올려 보기</button></div>' : '';
    return '<div class="screen">' + appbar({ back: true, title: '부적 묶음', eyebrow: '지극정성 100일 기도부적' }) +
      '<main class="content" style="gap:14px">' +
      (isAdmin(st) ? '<div class="card card--gold"><h3 class="h3">관리자 테스트 해금</h3><p class="cap">묶음·낱개를 누르면 결제 없이 바로 지급돼요. 100일 어느 날이든 차례에서 골라 열 수 있어요.</p></div>' : '') + dosa('묶음을 고르면 <b>하루에 한 장씩</b> 열리네. 남은 부적을 모두 태워 올려야 같은 묶음을 다시 시작할 수 있으니, 정성껏 이어 가게.') +
      trial + prod('tal100', true) + prod('tal28') + prod('tal72') + one +
      '<p class="cap">기도는 부적을 구입하시면 시작할 수 있어요. 구입 기능은 준비 중이라 지금은 구입할 수 없고, 기도 끝을 누른 부적은 되돌릴 수 없어요.</p>' +
      '</main></div>';
  };

  /* ---------- 100일 차례 · 부적 소개 (그림은 흐리게 — 연 날에만 또렷이 보인다) ---------- */
  S.tallist = function (st) {
    const f = st.talF === 'a' || st.talF === 'b' ? st.talF : 'all', p = current(st), wait = !!p && status(p, isAdmin(st)) === 'wait';   // 오늘 이미 올렸으면 다음 부적은 내일 열린다
    const chip = (k, l) => '<button class="chip' + (f === k ? ' is-on' : '') + '" data-set="talF" data-val="' + k + '">' + l + '</button>';
    const t = T(st);
    const rows = D.days.filter(r => f === 'all' || (f === 'a') === (r.d <= 28)).map(r => {
      const own = p && r.d >= p.from && r.d < p.from + p.total, burned = burnedLocked(st, t, r.d), now = own && r.d === dayOf(p) && !burned;
      return '<button class="tal-row" data-act="tal-info" data-d="' + r.d + '">' + (burned ? '<span class="tal-thumb is-burn" aria-hidden="true"></span>' : '<span class="tal-thumb"><img src="' + IMG + 't/' + pad3(r.d) + '.webp" alt="" width="40" height="78" loading="lazy" decoding="async"></span>') +
        '<span class="row-main"><span class="row-title">제' + r.d + '일 · ' + esc(r.n) + '</span><span class="row-sub">' + (burned ? '태워 올린 부적 · 재구입 시 다시 사용 가능' : esc(gist(r))) + '</span></span>' +
        (isAdmin(st) ? '<span class="pill pill--gold pill--xs">해금</span>' : burned ? '<span class="pill pill--muted pill--xs">올림 · 재구입 필요</span>' : now ? (wait ? '<span class="pill pill--muted pill--xs">내일</span>' : '<span class="pill pill--gold pill--xs">오늘</span>') : ic('chevR', 'ic--s')) + '</button>';
    }).join('');
    return '<div class="screen">' + appbar({ back: true, title: '100일 차례', eyebrow: '기도부적' }) +
      '<main class="content" style="gap:10px"><div class="chips chips--scroll">' + chip('all', '전체 100일') + chip('a', '북두칠성 28일') + chip('b', '진택 72일') + '</div>' +
      '<div class="list list--card">' + rows + '</div></main></div>';
  };

  S.talinfo = function (st) {
    const d = Math.min(100, Math.max(1, st.talD | 0 || 1)), r = info(d), t = T(st), p = current(st), a = d <= 28;
    const mine = p && d === dayOf(p) && (status(p, isAdmin(st)) === 'ready' || status(p, isAdmin(st)) === 'praying');
    const burned = burnedLocked(st, t, d);
    const why = blocked(t, 'tal1', d);
    return '<div class="screen">' + appbar({ back: true, eyebrow: '제' + d + '일 · ' + part(d), title: esc(r.n) }) +
      '<main class="content" style="gap:12px">' +
      '<div class="tal-today">' + (isAdmin(st) ? strip(d) : burned ? ashStrip : '<div class="tal-strip tal-strip--blur"><img decoding="async" src="img/tal-burn/' + pad3(d) + '.webp" width="92" height="219" alt=""><span class="lock">' + ic('lock') + '</span></div>') +
      '<div class="row-main" style="gap:8px"><h3 class="h3">' + (burned ? '태워 올린 부적' : esc(gist(r))) + '</h3>' + (burned ? '<p class="cap">한 번 태워 올린 부적은 다시 열거나 사용할 수 없어요.</p>' : a ? '<p class="cap">' + esc(r.lf) + '<br>' + esc(r.s) + ' · ' + esc(r.c) + '</p>' : '<p class="cap">원전 명문 ' + esc(r.o) + '</p>') +
      (burned ? '<span class="pill pill--muted" style="align-self:flex-start">이미 태워 올린 부적 · 재구입 필요</span>' : '') + '</div></div>' +
      (burned ? '<div class="card card--gold"><h3 class="h3">재구입 안내</h3><p class="body">이 부적을 다시 사용하시려면 재구입이 필요해요. 구입 기능은 준비 중이라 지금은 구입할 수 없어요.</p></div>'
        : prayerAccess(st) && freshCopy(t, d) || isAdmin(st) ? (isAdmin(st) ? '<div class="card card--gold"><h3 class="h3">기도 문구 (관리자 테스트)</h3><div class="tal-prayer">' + esc(r.p) + '</div></div>' : '') + '<div class="card"><h3 class="h3">기도 내용</h3><p class="body">' + esc(r.w) + '</p></div>' +
          '<div class="card"><h3 class="h3">효험</h3>' + bul(r.e) + '</div>'
        : '<div class="card card--gold"><h3 class="h3">기도 구입 안내</h3><p class="body">기도 내용과 기도문은 부적을 구입하시면 열려요. 구입 기능은 준비 중이라 지금은 구입할 수 없어요.</p></div>') +
      '<p class="cap">' + (isAdmin(st) ? '관리자 테스트 모드: 그림·기도 문구가 전부 열려 있어요.' : burned ? '재구입한 새 부적만 다시 사용할 수 있어요.' : '부적 그림과 기도 문구는 부적을 연 날에 또렷이 볼 수 있어요.') + '</p></main>' +
      '<div class="cta">' + (isAdmin(st) ? '<button class="btn btn--primary" data-act="tal-admin-day" data-d="' + d + '">제' + d + '일 부적 열기 (관리자 테스트)</button>' : burned ? '<button class="btn btn--primary" data-act="tal-buy1" data-d="' + d + '">재구입 안내 보기</button><p class="cap" style="text-align:center">구입 준비 중 · 재구입해야 다시 사용할 수 있어요</p>' : mine ? '<button class="btn btn--primary" data-go="talday">오늘의 부적 열기</button>'
        : P.tal1 && P.tal1.active !== false ? '<button class="btn btn--primary" data-act="tal-buy1" data-d="' + d + '"' + (why ? ' disabled' : '') + '>이 부적 한 장 시작하기</button>' + (why ? '<p class="cap" style="text-align:center">' + esc(why) + '</p>' : '') : '') +
      '</div></div>';
  };

  S.talguard = function (st) {
    const gp = guardPack(st), ok = isAdmin(st) || !!gp, gone = !ok && guardWasDeleted(st);
    const remain = gp ? Math.max(0, 100 - dayDiff(gp.bought, today())) : 0;
    return '<div class="screen">' + appbar({ back: true, title: '수호 부적 2종', eyebrow: '100일간 지니는 공통 부적' }) +
      '<main class="content" style="gap:12px">' + (ok
        ? '<div class="tal-guard">' + D.guardians.map((g, i) => '<figure><img decoding="async" src="' + IMG + 'g' + (i + 1) + '.webp" width="540" height="' + g.h + '" alt="' + esc(g.n) + '" draggable="false"><figcaption class="cap">(' + (i + 1) + ') ' + esc(g.n) + '</figcaption></figure>').join('') + '</div>' +
          dosa('이 두 장은 태우지 않고 <b>100일 내내 지니는</b> 부적일세. 100일 완전판을 진행하는 동안 여기서 볼 수 있네.') +
          '<div class="card"><h3 class="h3">안내</h3><p class="body" style="color:var(--ink-2)">' + GUARD_NOTICE + (isAdmin(st) ? ' (관리자 테스트에서는 예외로 계속 볼 수 있어요.)' : ' 자동 삭제까지 ' + remain + '일 남았어요.') + '</p></div>'
        : '<div class="empty-box">' + ic('lock') + '<p class="body">' + (gone ? '100일이 지나 수호 부적 2종이 자동으로 삭제됐어요. 다시 보려면 100일 기도를 새로 결제해 주세요. (구입 준비 중)' : GUARD_NOTICE + ' (구입 준비 중)') + '</p></div>') +
      '</main></div>';
  };

  /* ---------- 홈 카드 (묶음을 진행 중일 때만) ---------- */
  X.home.push(function (st) {
    const p = current(st); if (!p) return '';
    const stt = status(p, isAdmin(st)), d = dayOf(p);
    return '<div class="card card--gold card--tap" style="width:100%;flex-direction:row;align-items:center;gap:12px;text-align:left" data-go="' + (stt === 'wait' ? 'tal' : 'talday') + '" role="button" tabindex="0"><span class="row-ic" style="background:#fff;color:var(--tal-red)">' + ic('talis') + '</span>' +
      '<div class="row-main"><div class="row-title">' + (stt === 'wait' ? '오늘 기도 완료 · 남은 부적 ' + left(p) + '장' : '오늘의 부적 · 제' + d + '일 ' + esc(info(d).n)) + '</div><div class="row-sub">' + (stt === 'wait' ? '다음 부적은 내일 열려요' : '기도하고 태워 올리기') + '</div></div>' + ic('chevR', 'ic--s') + '</div>';
  });

  /* ---------- 결제 연결 ---------- */
  X.cart.talisman = function (st, c) {
    const code = PACKS.indexOf(c.code) >= 0 || c.code === 'tal1' ? c.code : 'tal100', p = P[code], t = T(st);
    const single = code === 'tal1', day = single ? Math.min(100, Math.max(1, c.day | 0 || 1)) : 0, r = single ? info(day) : null;
    const o = {
      kind: 'once', icon: 'talis', orderType: 'talisman', go: 'tal', cta: '부적 보러 가기', amount: p.price,
      name: single ? p.name + ' · 제' + day + '일 ' + r.n : p.name,
      sub: single ? gist(r) : p.desc,
      ref: single ? 'tal1:' + day : code,
      msg: single ? '부적 한 장이 준비됐어요.' : p.total + '일 기도가 시작됐어요. 오늘 첫 부적이 열렸어요.',
      note: '부적은 하루에 한 장씩 열리고, 기도 끝을 누르면 불에 타 사라져 다시 열 수 없어요. 남은 부적을 모두 올리면 같은 묶음을 다시 살 수 있어요.'
    };
    const why = blocked(t, code, day); if (why) o.blocked = why;
    return o;
  };
  function addPack(st, pack) { const t = T(st); t.packs.unshift(pack); t.sel = pack.id; return pack; }
  X.pay.talisman = function () { /* 결제 연동 전: 지급 없음 */ };

  /* ---------- 동작 ---------- */
  const tick = { iv: 0 };
  const stopTick = () => { if (tick.iv) { clearInterval(tick.iv); tick.iv = 0; } };
  X.after.tal = function (st, phone) {
    stopTick();
    if (!phone.querySelector('#talLeft')) return;
    tick.iv = setInterval(() => {
      const el = phone.querySelector('#talLeft'); if (!el) { stopTick(); return; }
      el.textContent = untilMidnight();
      const p = current(A().state()); if (p && status(p) !== 'wait' && A().canRedraw()) A().render();   // 자정이 지나 새 부적이 열렸다
    }, 1000);
  };
  X.after.talday = function (st, phone) {
    const ta = phone.querySelector('#talMyPrayer');
    if (ta) ta.addEventListener('input', () => { T(A().state()).myPrayer = ta.value; A().save(); const v = phone.querySelector('#talMyPrayerView'); if (v) v.textContent = ta.value; });
    stopTick();
    if (!phone.querySelector('#talTimer')) return;
    tick.iv = setInterval(() => {
      const el = phone.querySelector('#talTimer'), p = current(A().state());
      if (!el || !p || !p.pray) { stopTick(); return; }
      el.textContent = mmss(Math.max(0, Math.round((Date.now() - p.pray.at) / 1000)));
    }, 1000);
  };
  X.leave.tal = stopTick; X.leave.talday = stopTick;

  Object.assign(X.acts, {
    'tal-cta-toggle': () => { const st = A().state(); const c = A().phone.querySelector('.content'); const top = c ? c.scrollTop : 0;
      st.talCtaFold = !st.talCtaFold; A().save(); A().render();
      const c2 = A().phone.querySelector('.content'); if (c2) c2.scrollTop = top; },
    'tal-sel': el => { T(A().state()).sel = el.dataset.id; A().render(); },
    'tal-cell': el => {
      const st = A().state(), p = current(st); if (!p) return;
      if (isAdmin(st)) { p.used = Math.min(p.total - 1, Math.max(0, +el.dataset.i || 0)); p.last = ''; p.pray = null; A().save(); A().go('talday'); return; }
      const i = +el.dataset.i, stt = status(p, isAdmin(st));
      if (i < p.used) A().toast(REBUY_MSG, 'flame');
      else if (i === p.used && stt !== 'wait') A().go('talday');
      else A().toast('제' + (p.from + i) + '일 부적은 ' + (i - p.used + (stt === 'wait' ? 1 : 0)) + '일 뒤에 열려요 · 하루 한 장', 'lock');
    },
    'tal-info': el => A().go('talinfo', { talD: +el.dataset.d || 1 }),
    'tal-buy': el => {
      const st = A().state();
      if (isAdmin(st)) { const code = el.dataset.code, have = live(T(st)).find(x => x.code === code); if (have) { T(st).sel = have.id; A().save(); A().go('tal'); } else { const pp = P[code]; addPack(st, { id: 'ADM-' + Date.now().toString(36), code: code, from: pp.from || 1, total: pp.total, used: 0, last: '', bought: today(), pray: null }); A().save(); A().go('talday'); } A().toast('관리자 테스트 해금 · 묶음이 지급됐어요', 'sparkle'); return; }
      const why = blocked(T(st), el.dataset.code, 0);
      if (why) { A().toast(why, 'info'); return; }
      const doneBefore = T(st).packs.some(x => !x.void && x.code === el.dataset.code && x.used >= x.total);
      A().toast(doneBefore ? '재구입은 준비 중입니다 · 재구입하시면 다시 사용할 수 있어요' : '결제 기능은 준비 중입니다 · 지금은 무료 기능만 쓸 수 있어요', 'info');
    },
    'tal-buy1': el => {
      const st = A().state(), d = +el.dataset.d || 1;
      if (isAdmin(st)) { X.acts['tal-admin-day']({ dataset: { d: d } }); return; }
      const why = blocked(T(st), 'tal1', d);
      if (why) { A().toast(why, 'info'); return; }
      A().toast(burnedLocked(st, T(st), d) ? '재구입은 준비 중입니다 · 재구입하시면 이 부적을 다시 사용할 수 있어요' : '결제 기능은 준비 중입니다 · 지금은 무료 기능만 쓸 수 있어요', 'info');
    },
    'tal-trial': () => {
      const st = A().state(), t = T(st);
      if (!isAdmin(st)) { A().toast(PRAY_LOCK_MSG, 'lock'); return; }
      if (t.trial || !CFG.trial) { A().toast('무료 체험은 한 번만 받을 수 있어요', 'info'); return; }
      t.trial = true;
      addPack(st, { id: 'TRIAL-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), code: 'trial', from: 1, total: 1, used: 0, last: '', bought: today(), pray: null });
      st.history = st.history.filter(r => r !== 'talshop');
      A().go('talday'); A().toast('제1일 부적이 열렸어요', 'sparkle');
    },
    'tal-admin-start': () => { X.acts['tal-admin-day']({ dataset: { d: 1 } }); },
    'tal-admin-day': el => {
      const st = A().state(); if (!isAdmin(st)) return;
      const d = Math.min(100, Math.max(1, +el.dataset.d || 1)), t = T(st);
      let p = live(t).find(x => x.code === 'tal100');
      if (!p) p = addPack(st, { id: 'ADM-' + Date.now().toString(36), code: 'tal100', from: 1, total: 100, used: 0, last: '', bought: today(), pray: null });
      t.sel = p.id; p.used = d - 1; p.last = ''; p.pray = null;
      st.history = (st.history || []).filter(r => r !== 'talshop' && r !== 'tallist' && r !== 'talinfo');
      A().save(); A().go('talday'); A().toast('관리자 테스트 · 제' + d + '일 부적이 열렸어요', 'sparkle');
    },
    'tal-my-save': () => { const ta = A().phone.querySelector('#talMyPrayer'); if (ta) T(A().state()).myPrayer = ta.value; A().save(); A().render(); A().toast('내 기도 문구를 저장했어요 · 기도할 때 함께 읽어 보세요', 'check'); },
    'tal-pray': () => { const st = A().state(), p = current(st); if (!prayerAccess(st)) { A().toast(PRAY_LOCK_MSG, 'lock'); return; } if (!p || status(p, isAdmin(st)) !== 'ready') return; p.pray = { seq: p.used + 1, at: Date.now() }; st.talCtaFold = true; A().render(); const c = A().phone.querySelector('.content'); if (c) c.scrollTop = 0; },
    'tal-unpray': () => { const p = current(A().state()); if (p) p.pray = null; A().render(); },
    'tal-autoburn': el => {
      const st = A().state(); T(st).autoBurn = el.dataset.v === 'on'; A().save(); A().render();
      A().toast(T(st).autoBurn ? '자동 소각을 켰어요 · 기도 끝을 누르면 바로 소각돼요' : '자동 소각을 껐어요 · 기도 끝에서 수동으로 고를 수 있어요', 'flame');
    },
    'tal-manual-burn': () => {
      const st = A().state(), p = current(st); if (!prayerAccess(st)) { A().toast(PRAY_LOCK_MSG, 'lock'); return; } if (!p || status(p, isAdmin(st)) !== 'praying') return;
      const d = dayOf(p), r = info(d);
      A().sheet('수동으로 소각할까요?', '제' + d + '일 부적 「' + esc(r.n) + '」을 지금 태워 올려요. 태운 부적은 다시 열 수 없고, 재구입해야 다시 사용할 수 있어요. 남은 부적은 ' + (left(p) - 1) + '장이 돼요.', '수동 소각하기', () => burnNow(p.id), true);
    },
    'tal-manual-delete': () => {
      const st = A().state(), p = current(st); if (!prayerAccess(st)) { A().toast(PRAY_LOCK_MSG, 'lock'); return; } if (!p || status(p, isAdmin(st)) !== 'praying') return;
      const d = dayOf(p), r = info(d);
      A().sheet('부적을 삭제할까요?', '제' + d + '일 부적 「' + esc(r.n) + '」을 소각하지 않고 삭제해요. 삭제한 부적은 다시 열 수 없고, 재구입해야 다시 사용할 수 있어요. 남은 부적은 ' + (left(p) - 1) + '장이 돼요.', '삭제하기', () => deleteNow(p.id), true);
    },
    'tal-end': () => {
      const st = A().state(), p = current(st); if (!prayerAccess(st)) { A().toast(PRAY_LOCK_MSG, 'lock'); return; } if (!p || status(p, isAdmin(st)) !== 'praying') return;
      const d = dayOf(p), r = info(d);
      if (T(st).autoBurn) { burnNow(p.id); return; }   /* 자동 소각 켜짐: 기도 종료 즉시 소각 */
      /* 자동 소각 꺼짐: 수동 소각 / 삭제 / 보류 선택지 */
      A().choiceSheet('기도를 마쳤어요 · 부적을 어떻게 할까요?', [
        ['burn', '수동 소각하기', '제' + d + '일 「' + r.n + '」을 태워 올려요 · 다시 열 수 없어요'],
        ['delete', '부적 삭제하기', '소각하지 않고 삭제해요 · 다시 열 수 없어요'],
        ['keep', '아직 태우지 않기', '기도 화면으로 돌아가 계속 살펴봐요']
      ], null, v => {
        if (v === 'burn') burnNow(p.id);
        else if (v === 'delete') deleteNow(p.id);
      }, '자동 소각을 켜면 다음부터 기도 끝을 누르는 즉시 소각돼요.');
    },
    'tal-burn-preview': () => { const st = A().state(); if (burnedLocked(st, T(st), 1)) { A().toast(REBUY_MSG, 'flame'); return; } burnOverlay({ day: 1, preview: true }, () => { A().render(); }); },
    'tal-share': () => {
      const st = A().state(), rec = T(st).last; if (!rec) return;
      const p = T(st).packs.find(x => x.id === rec.pack), txt = '지극정성 기도 제' + rec.day + '일, 「' + info(rec.day).n + '」을 태워 올렸어요.' + (p && p.total > 1 ? ' 남은 부적 ' + left(p) + '장.' : '');
      if (window.ATSns) window.ATSns.compose('pray', txt); else A().toast('광장 기능을 불러오지 못했어요', 'info');
    }
  });

  /* ---------- 태우기: 기록을 먼저 남기고(되돌릴 수 없음) → 애니메이션 ---------- */
  function commit(st, p, deleted) {
    const t = T(st), seq = p.used + 1, d = dayOf(p);
    if (t.log.some(r => r.pack === p.id && r.seq === seq)) return t.log.find(r => r.pack === p.id && r.seq === seq);   // 같은 부적 중복 태움 방지
    const sec = p.pray ? Math.min(86400, Math.max(0, Math.round((Date.now() - p.pray.at) / 1000))) : 0;
    p.used = seq; p.last = today(); p.pray = null;
    if (p.used >= p.total) p.doneAt = today();
    const rec = { pack: p.id, code: p.code, day: d, seq: seq, at: today(), sec: sec, deleted: !!deleted };
    t.log.unshift(rec); if (t.log.length > 400) t.log.length = 400;
    t.q.push(rec); if (t.q.length > 400) t.q.splice(0, t.q.length - 400);
    t.last = rec;
    A().save();
    return rec;
  }
  function deleteNow(packId) {
    const st = A().state(), p = T(st).packs.find(x => x.id === packId);
    if (!p || status(p, isAdmin(st)) !== 'praying') return;
    const rec = commit(st, p, true);
    A().toast('제' + rec.day + '일 부적을 삭제했어요 · 재구입해야 다시 사용할 수 있어요', 'info');
    const s = A().state();
    s.history = (s.history || []).filter(r => r !== 'talday' && r !== 'talinfo');
    A().go('taldone');
  }
  function burnNow(packId) {
    const st = A().state(), p = T(st).packs.find(x => x.id === packId);
    if (!p || status(p, isAdmin(st)) !== 'praying') return;
    const rec = commit(st, p);
    burnOverlay(rec, () => {
      const s = A().state();
      s.history = (s.history || []).filter(r => r !== 'talday' && r !== 'talinfo');
      A().go('taldone');
    });
  }

  /* 2D 모션그래픽 — 종이 캔버스(픽셀마다 타는 시각을 미리 정해 두고 그 경계를 불빛·그을음·재로 칠한다)
     + 효과 캔버스(불꽃·불티·연기·재). 밑에서 불이 붙어 위로 번진다. */
  function burnOverlay(rec, done) {
    const phone = A().phone, r = rec.name ? { n: rec.name } : info(rec.day), fast = !!window.AT_FAST_BURN;
    const calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const BURN_RATIOS = [2440,2162,2327,2148,2075,2147,2325,2262,2167,2094,2254,2221,2091,2305,2255,2273,2246,2143,2324,2389,2327,2270,2168,2169,2381,2331,2268,2286,2333,2368,2363,2380,2365,2305,2239,2336,2527,2251,2407,2271,2318,2348,2220,2299,2433,2461,2199,2227,2360,2335,2203,2367,2327,2372,2235,2512,2386,2353,2395,2586,2315,2336,2383,2366,2516,2424,2547,2378,2089,2399,2205,2361,2377,2400,2403,2336,2490,2523,2439,2446,2451,2354,2429,2281,2220,2307,2337,2211,2403,2347,2262,2294,2426,2303,2198,2394,2300,2425,2312,2298];
    const ratio = rec.ratio || ((BURN_RATIOS[rec.day - 1] || 2300) / 1000);
    const W = ratio > 2 ? 260 : 320, H = Math.round(W * ratio), FW = Math.round(W * 2.4), FH = Math.round(H * 1.8), X0 = Math.round(W * 0.7), Y0 = Math.round(H * 0.5);
    const inv = (1 / ratio).toFixed(5), stageW = 'min(' + (rec.img ? '78vw,340px' : '56vw,240px') + ',calc(46dvh * ' + inv + '),calc((100dvh - 300px) * ' + inv + '))';
    const ov = document.createElement('div');
    ov.className = 'burn-ov ov-hold'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', '부적을 태워 올리는 중');
    ov.style.cssText = 'position:fixed;inset:0;z-index:99999;background:radial-gradient(130% 85% at 50% 105%,#5A2408 0%,#2A0E12 42%,#07050F 78%);color:#F8EBD2;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;padding:calc(12px + env(safe-area-inset-top,0px)) 16px calc(18px + env(safe-area-inset-bottom,0px));text-align:center;overflow:hidden;box-sizing:border-box';
    ov.innerHTML = '<div class="burn-glow"></div><div class="burn-rays"></div><div class="burn-phase" aria-live="polite" style="position:relative;z-index:2;flex:none;font-size:24px;font-weight:900;color:#FFE1A8;min-height:32px;text-shadow:0 2px 14px rgba(0,0,0,.8)">🔥 불을 붙이고 있어요…</div><div class="burn-stage" style="position:relative;width:' + stageW + ';aspect-ratio:' + W + '/' + H + ';max-height:46dvh;flex:none;overflow:visible"><canvas class="paper" width="' + W + '" height="' + H + '" style="display:block;width:100%;height:100%;object-fit:contain;margin:0 auto;border-radius:4px;filter:drop-shadow(0 18px 42px rgba(0,0,0,.65)) drop-shadow(0 0 26px rgba(255,150,50,.35))"></canvas><canvas class="fx" width="' + FW + '" height="' + FH + '" style="position:absolute;left:-70%;top:-50%;width:240%;height:180%;pointer-events:none"></canvas></div>' +
      '<div style="position:relative;z-index:2;flex:none;width:min(82vw,360px);height:12px;border-radius:99px;background:rgba(255,255,255,.16);overflow:hidden"><i data-burn-bar style="display:block;height:100%;width:0%;border-radius:99px;background:linear-gradient(90deg,#FF5A1F,#FFB02E,#FFE29A)"></i></div><div data-burn-pct style="position:relative;z-index:2;flex:none;font-size:16px;font-weight:800;color:#FFD9A0">0%</div>' +
      '<div class="burn-msg" aria-live="polite"><div class="h2">' + (rec.preview ? '당신의 정성이 하늘에 올라갔습니다' : '제' + rec.day + '일 기도가 하늘에 올랐습니다') + '</div><div class="cap">' + esc(r.n) + (rec.preview ? '' : ' · 태운 부적은 다시 열리지 않습니다') + '</div></div>' +
      '<button class="btn btn--gold" data-burn-ok style="position:relative;z-index:2;flex:none;width:min(82vw,360px);margin:2px 0 calc(10px + env(safe-area-inset-bottom,0px))">확인</button>';
    document.body.appendChild(ov);
    const msg = ov.querySelector('.burn-msg'), okBtn = ov.querySelector('[data-burn-ok]');
    const phaseEl = ov.querySelector('.burn-phase'), raysEl = ov.querySelector('.burn-rays'), stageEl = ov.querySelector('.burn-stage');
    let closed = false, raf = 0;
    const close = () => { if (closed) return; closed = true; if (raf) cancelAnimationFrame(raf); ov.remove(); done(); };
    okBtn.addEventListener('click', close);
    const finish = () => { msg.classList.add('is-on'); okBtn.classList.add('is-on'); try { okBtn.focus(); } catch (e) { /* 초점을 못 줘도 괜찮다 */ } };

    const pc = ov.querySelector('canvas.paper'), ctx = pc.getContext && pc.getContext('2d', { willReadFrequently: true });
    const fc = ov.querySelector('canvas.fx'), fx = fc.getContext && fc.getContext('2d');
    const img = new Image();
    let begun = false;
    const begin = ok => {
      if (closed || begun) return; begun = true;
      if (!ctx || !fx) { finish(); return; }
      if (ok) { ctx.fillStyle = '#E9CD65'; ctx.fillRect(0, 0, W, H); const sc = Math.min(W / img.naturalWidth, H / img.naturalHeight), dw = img.naturalWidth * sc, dh = img.naturalHeight * sc; ctx.drawImage(img, 0, 0, img.naturalWidth, img.naturalHeight, (W - dw) / 2, (H - dh) / 2, dw, dh); }
      else { ctx.fillStyle = '#F5D352'; ctx.fillRect(0, 0, W, H); ctx.fillStyle = '#D4322A'; ctx.font = '700 22px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(rec.name || ('제' + rec.day + '일'), W / 2, H / 2); }
      let frame0;
      try { frame0 = ctx.getImageData(0, 0, W, H); } catch (e) { frame0 = null; }
      if (!frame0) {                                            // 픽셀을 읽을 수 없는 환경에서도 불꽃 오버레이는 보이게
        pc.style.transition = 'opacity 3s ease, filter 3s ease'; pc.style.filter = 'sepia(1) brightness(.55)'; pc.style.opacity = '0.15';
        setTimeout(finish, fast ? 60 : 3400); return;
      }
      run(frame0);   // 움직임 줄이기(calm)여도 연소 진행은 그대로 보인다 — 파티클만 줄인다
    };
    img.onload = () => begin(true); img.onerror = () => begin(false);
    img.src = rec.img || ('img/tal-burn/' + pad3(rec.day) + '.webp');
    setTimeout(() => begin(!!(img.complete && img.naturalWidth)), 900);   // 이미지 로드가 늦어도 효과는 시작한다

    function run(frame0) {
      const N = W * H, src = frame0.data, out = ctx.createImageData(W, H), o = out.data;
      /* 타는 시각 지도: 아래에서 위로 + 울퉁불퉁한 잡음 (0 = 먼저 탐 · 1 = 마지막) */
      const map = new Float32Array(N), gw = 9, gh = 17, g1 = new Float32Array(gw * gh), g2 = new Float32Array(gw * gh);
      for (let i = 0; i < gw * gh; i++) { g1[i] = Math.random(); g2[i] = Math.random(); }
      const lerp = (g, u, v) => { const x = u * (gw - 1), y = v * (gh - 1), xi = Math.min(gw - 2, x | 0), yi = Math.min(gh - 2, y | 0), fxx = x - xi, fy = y - yi, a = g[yi * gw + xi], b = g[yi * gw + xi + 1], c = g[(yi + 1) * gw + xi], d = g[(yi + 1) * gw + xi + 1]; return (a + (b - a) * fxx) * (1 - fy) + (c + (d - c) * fxx) * fy; };
      const ignite = [0.18 + Math.random() * 0.2, 0.45 + Math.random() * 0.2, 0.72 + Math.random() * 0.2];   // 불이 붙는 자리 세 곳
      let mn = 9, mx = -9;
      for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) {
        const u = x / (W - 1), v = y / (H - 1);
        const near = Math.min(Math.abs(u - ignite[0]), Math.abs(u - ignite[1]), Math.abs(u - ignite[2]));
        /* 하나의 불꽃 경계선이 아치 모양으로 종이를 가로지른다 — 가운데가 먼저 타고, 경계는 잡음으로 일렁인다 */
        const arc = Math.sin(u * Math.PI) * 0.13;
        const m = (1 - v) * 0.86 - arc + near * 0.1 + lerp(g1, u, v) * 0.11 + lerp(g2, (u * 3.1) % 1, (v * 3.7) % 1) * 0.045;
        map[i] = m; if (m < mn) mn = m; if (m > mx) mx = m;
      }
      const BINS = 160, bins = Array.from({ length: BINS }, () => []);
      for (let i = 0; i < N; i++) { map[i] = (map[i] - mn) / (mx - mn); if ((i & 3) === 0) bins[Math.min(BINS - 1, (map[i] * BINS) | 0)].push(i); }

      const glow = (stops) => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), rg = g.createRadialGradient(32, 32, 0, 32, 32, 32); stops.forEach(s => rg.addColorStop(s[0], s[1])); g.fillStyle = rg; g.fillRect(0, 0, 64, 64); return c; };
      const sFlame = glow([[0, 'rgba(255,244,190,.95)'], [0.25, 'rgba(255,190,70,.8)'], [0.6, 'rgba(240,90,30,.38)'], [1, 'rgba(200,40,10,0)']]);
      const sRed = glow([[0, 'rgba(255,150,60,.7)'], [0.5, 'rgba(210,50,20,.35)'], [1, 'rgba(120,20,10,0)']]);
      const sSmoke = glow([[0, 'rgba(120,112,108,.5)'], [0.6, 'rgba(90,84,82,.22)'], [1, 'rgba(60,56,56,0)']]);
      const sCore = glow([[0, 'rgba(255,255,240,1)'], [0.3, 'rgba(255,230,150,.95)'], [0.65, 'rgba(255,170,60,.45)'], [1, 'rgba(255,120,30,0)']]);
      const sOuter = glow([[0, 'rgba(255,110,40,.55)'], [0.45, 'rgba(220,55,15,.34)'], [0.8, 'rgba(140,25,8,.14)'], [1, 'rgba(90,10,5,0)']]);
      const glowEl = ov.querySelector('.burn-glow');
      const flames = [], embers = [], smokes = [], ashes = [];
      const PRE = 0.09, EDGE = 0.075, CHAR = 0.11, DUR = fast ? 420 : 9000, TAIL = fast ? 120 : 2600, SPAN = 1 + CHAR + 0.02;
      let t0 = 0, last = 0, shown = false;

      function cornerAlpha(x, y) { return 1; }
      function paint(T) {
        for (let i = 0, j = 0; i < N; i++, j += 4) {
          const dl = T - map[i];
          if (dl <= -PRE) { o[j] = src[j]; o[j + 1] = src[j + 1]; o[j + 2] = src[j + 2]; o[j + 3] = 255 * cornerAlpha(i % W, (i / W) | 0); }
          else if (dl < 0) { const k = 1 + dl / PRE, m = 1 - 0.66 * k; o[j] = src[j] * m; o[j + 1] = src[j + 1] * m * (1 - 0.3 * k); o[j + 2] = src[j + 2] * m * (1 - 0.45 * k); o[j + 3] = 255 * cornerAlpha(i % W, (i / W) | 0); }
          else if (dl < EDGE) { const k = dl / EDGE; o[j] = 255; o[j + 1] = 250 - 162 * k; o[j + 2] = 205 - 190 * k; o[j + 3] = 255 * cornerAlpha(i % W, (i / W) | 0); }
          else {
            /* 경계 아래는 검게 그을린 재 영역으로 오래 남는다 — 식으면서 붉은 기가 빠지고,
               오래된 아래쪽부터 부스러져 사라진다. 원본 명암을 남겨 재 질감을 만든다. */
            const cool = Math.min(1, (dl - EDGE) / 0.09);
            const lum = (src[j] * 0.3 + src[j + 1] * 0.59 + src[j + 2] * 0.11) / 255;
            const tex = 0.55 + lum * 0.7 + ((map[i] * 7919) % 1) * 0.35;
            o[j] = (120 * (1 - cool) + 26 * tex) | 0;
            o[j + 1] = (34 * (1 - cool) + 21 * tex) | 0;
            o[j + 2] = (8 * (1 - cool) + 18 * tex) | 0;
            let a = 255;
            if (dl > 0.5) a *= Math.max(0, 1 - (dl - 0.5) / 0.42);
            if (T > 0.94) a *= Math.max(0, 1 - (T - 0.94) / 0.18);
            o[j + 3] = a * cornerAlpha(i % W, (i / W) | 0);
          }
        }
        ctx.putImageData(out, 0, 0);
      }
      function spawn(T, k) {
        const b = bins[Math.min(BINS - 1, Math.max(0, (T * BINS) | 0))];
        if (!b || !b.length || T >= 1) return;
        const pick = () => { const i = b[(Math.random() * b.length) | 0]; return [X0 + (i % W), Y0 + ((i / W) | 0)]; };
        for (let n = Math.round((calm ? 22 : 58) * k); n > 0; n--) { const q = pick(), layer = Math.random() < 0.34 ? 0 : Math.random() < 0.62 ? 1 : 2; flames.push({ x: q[0], y: q[1], vx: (Math.random() - 0.5) * 0.6, vy: -(1.3 + Math.random() * 3.0), a: 0, m: 340 + Math.random() * 560, s: 8 + Math.random() * 17, layer: layer }); }
        for (let n = Math.round((calm ? 2.4 : 6.5) * k); n > 0; n--) { const q = pick(); embers.push({ x: q[0], y: q[1], px: q[0], py: q[1], vx: (Math.random() - 0.5) * 1.9, vy: -(1.3 + Math.random() * 2.6), a: 0, m: 1000 + Math.random() * 1100, s: 1.2 + Math.random() * 2.0, w: Math.random() * 6.28 }); }
        if (Math.random() < 0.92 * k) { const q = pick(); smokes.push({ x: q[0], y: q[1] - 10, vx: (Math.random() - 0.5) * 0.35, vy: -(0.55 + Math.random() * 0.7), a: 0, m: 1700 + Math.random() * 1100, s: 17 + Math.random() * 14 }); }
        if (Math.random() < 0.9 * k) { const q = pick(); ashes.push({ x: q[0], y: q[1], vx: (Math.random() - 0.5) * 0.9, vy: 0.3 + Math.random() * 0.9, a: 0, m: 1400 + Math.random() * 1000, s: 1.5 + Math.random() * 2.8, w: Math.random() * 6.28 }); }
        if (flames.length > 950) flames.splice(0, flames.length - 950);
        if (embers.length > 560) embers.splice(0, embers.length - 560);
        if (smokes.length > 130) smokes.splice(0, smokes.length - 130);
        if (ashes.length > 220) ashes.splice(0, ashes.length - 220);
      }
      function step(list, dt, k, fn) {
        for (let i = list.length - 1; i >= 0; i--) {
          const p = list[i]; p.a += dt;
          if (p.a >= p.m) { list[i] = list[list.length - 1]; list.pop(); continue; }
          p.x += p.vx * k; p.y += p.vy * k; fn(p, p.a / p.m);
        }
      }
      /* 타닥거리는 불 소리 (합성 노이즈) — 실패하면 조용히 */
      let crackle = null;
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC && !fast) {
          const ac = new AC(), len = ac.sampleRate * 2, buf = ac.createBuffer(1, len, ac.sampleRate), ch = buf.getChannelData(0);
          for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * (Math.random() < 0.012 ? 1 : 0.12);
          const srcN = ac.createBufferSource(); srcN.buffer = buf; srcN.loop = true;
          const flt = ac.createBiquadFilter(); flt.type = 'lowpass'; flt.frequency.value = 1250;
          const gn = ac.createGain(); gn.gain.value = 0.0;
          gn.gain.linearRampToValueAtTime(0.075, ac.currentTime + 0.8);
          srcN.connect(flt); flt.connect(gn); gn.connect(ac.destination); srcN.start();
          crackle = { ac: ac, gn: gn }; if (window.ATSoundSettings && window.ATSoundSettings.talisman && !window.ATSoundSettings.talisman.on) gn.gain.value = 0; else if (window.ATSoundSettings && window.ATSoundSettings.talisman) gn.gain.value *= Math.pow(window.ATSoundSettings.talisman.vol/100,1.5); if (window.ATEngine && ATEngine.setExternalMute) ATEngine.setExternalMute(true, 'talisman'); /* 0.41.14 부적 소리 분리 */
        }
      } catch (e) { crackle = null; }
      let phase = -1, burst = false;
      function loop(now) {
        if (closed) return;
        if (!ov.isConnected) { close(); return; }               // 화면이 통째로 다시 그려졌다 — 기록은 이미 남았으니 다음으로
        if (!t0) { t0 = now; last = now; }
        const el = now - t0, dt = Math.min(50, now - last), k = dt / 16.67; last = now;
        const lin = Math.min(1, el / DUR), T = (lin * lin * (3 - 2 * lin) * 0.35 + lin * 0.65) * SPAN;
        const bar = ov.querySelector('[data-burn-bar]'), pct = ov.querySelector('[data-burn-pct]');
        if (bar) bar.style.width = Math.round(lin * 100) + '%';
        if (pct) pct.textContent = Math.round(lin * 100) + '% 타올랐어요';
        paint(T); spawn(T, k);
        if (stageEl && !fast) { const wob = Math.sin(now / 90) * (0.25 + lin * 0.75); stageEl.style.transform = 'skewX(' + (wob * 0.55).toFixed(3) + 'deg) rotate(' + (wob * 0.22).toFixed(3) + 'deg) translateY(' + (-Math.abs(wob)).toFixed(2) + 'px)'; }
        if (glowEl) glowEl.style.filter = 'brightness(' + (1 + lin * 1.15).toFixed(2) + ') saturate(' + (1 + lin * 0.5).toFixed(2) + ')';
        fx.clearRect(0, 0, FW, FH);
        fx.globalCompositeOperation = 'source-over';
        step(smokes, dt, k, (p, q) => { const s = p.s * (1 + q * 2.4); fx.globalAlpha = 0.5 * Math.sin(Math.PI * q); fx.drawImage(sSmoke, p.x - s, p.y - s, s * 2, s * 2); });
        step(ashes, dt, k, (p, q) => { p.vx += Math.sin(p.w + q * 9) * 0.03 * k; fx.globalAlpha = 0.8 * (1 - q); fx.fillStyle = '#1d1a18'; fx.fillRect(p.x, p.y, p.s, p.s * 0.6); });
        fx.globalCompositeOperation = 'lighter';
        step(flames, dt, k, (p, q) => {
          p.vx += (Math.random() - 0.5) * 0.13 * k + Math.sin(now / 130 + p.y / 26) * 0.035 * k;
          const base = p.s * (0.7 + Math.sin(Math.PI * q) * 0.65), fade = Math.sin(Math.PI * q);
          const so = base * 1.9; fx.globalAlpha = fade * 0.42; fx.drawImage(sOuter, p.x - so * 0.85, p.y - so * 2.5, so * 1.7, so * 3.6);
          fx.globalAlpha = fade * 0.9; fx.drawImage(q < 0.5 ? sFlame : sRed, p.x - base * 0.8, p.y - base * 2.3, base * 1.6, base * 3.4);
          if (p.layer === 2) { const sc2 = base * 0.55; fx.globalAlpha = fade; fx.drawImage(sCore, p.x - sc2 * 0.8, p.y - sc2 * 2.6, sc2 * 1.6, sc2 * 3.8); }
        });
        step(embers, dt, k, (p, q) => {
          p.vx += Math.sin(p.w + q * 12) * 0.05 * k;
          fx.globalAlpha = (1 - q) * (0.65 + 0.35 * Math.sin(q * 40 + p.w));
          fx.strokeStyle = q < 0.5 ? '#FFE29A' : '#FF7A2E'; fx.lineWidth = p.s * 0.8;
          fx.beginPath(); fx.moveTo(p.px != null ? p.px : p.x, p.py != null ? p.py : p.y); fx.lineTo(p.x, p.y); fx.stroke();
          fx.fillStyle = '#FFF3C4'; fx.fillRect(p.x, p.y, p.s, p.s);
          p.px = p.x - p.vx * 2.4; p.py = p.y - p.vy * 2.4;
        });
        fx.globalAlpha = 1;
        const ph = lin < 0.12 ? 0 : lin < 0.55 ? 1 : lin < 0.88 ? 2 : 3;
        if (ph !== phase) {
          phase = ph;
          if (phaseEl) phaseEl.textContent = ['🔥 불이 붙었어요…', '🔥 활활 타오르고 있어요', '🌫 재가 되어 하늘로 올라가요', '✨ 기도가 하늘에 닿았어요'][ph];
          if (stageEl) stageEl.classList.toggle('is-shaking', ph === 1 || ph === 2);
          if (ph === 3 && raysEl) raysEl.classList.add('is-on');
        }
        if (!burst && lin > 0.9) {                              // 마무리 황금 불티 폭발
          burst = true;
          for (let i = 0; i < 190; i++) { const bx = X0 + W / 2 + (Math.random() - 0.5) * W * 0.85, by = Y0 + H * (0.15 + Math.random() * 0.65); embers.push({ x: bx, y: by, px: bx, py: by, vx: (Math.random() - 0.5) * 3.2, vy: -(1.8 + Math.random() * 3.6), a: 0, m: 1200 + Math.random() * 1300, s: 1.6 + Math.random() * 2.8, w: Math.random() * 6.28 }); }
          for (let i = 0; i < 70; i++) flames.push({ x: X0 + Math.random() * W, y: Y0 + H * (0.35 + Math.random() * 0.6), vx: (Math.random() - 0.5) * 1.4, vy: -(2.2 + Math.random() * 3.2), a: 0, m: 500 + Math.random() * 700, s: 12 + Math.random() * 20, layer: 2 });
        }
        if (!shown && lin > 0.8) { shown = true; msg.classList.add('is-on'); }
        if (el < DUR + TAIL || flames.length || embers.length) raf = requestAnimationFrame(loop);
        else {
          fx.clearRect(0, 0, FW, FH);
          if (stageEl) { stageEl.classList.remove('is-shaking'); stageEl.style.transform = ''; }
          if (crackle) { try { crackle.gn.gain.linearRampToValueAtTime(0.0001, crackle.ac.currentTime + 0.6); setTimeout(() => { if (window.ATEngine && ATEngine.setExternalMute) ATEngine.setExternalMute(false, 'talisman'); try { crackle.ac.close(); } catch (e) { /* 이미 닫힘 */ } }, 800); } catch (e) { /* 무시 */ } }
          finish();
        }
      }
      raf = requestAnimationFrame(loop);
    }
  }

  /* ---------- 바깥(sync.js · sns.js · 시험)에서 쓰는 것 ---------- */
  window.ATTal = {
    /* 황금부적 컬렉션 등에서 임의 이미지로 연소 미리보기 (기록 없음) */
    burnPreview: (img, name, done) => {
      const probe = new Image();
      let started = false;
      const start = ratio => { if (started) return; started = true; burnOverlay({ day: 1, preview: true, img: img, name: name, ratio: ratio }, done || (() => A().render())); };
      probe.onload = () => start(probe.naturalHeight / Math.max(1, probe.naturalWidth));
      probe.onerror = () => start(1.15);
      probe.src = img;
      setTimeout(() => { if (!probe.complete) start(1.15); }, 900);
    },
    state: T, live: live, status: status, left: left, dayOf: dayOf, current: current, burnedLocked: burnedLocked, prayerAccess: prayerAccess, config: CFG, products: PACKS.concat(['tal1']),
    queue: st => T(st).q.slice(),
    ack: (st, rec) => { const t = T(st); t.q = t.q.filter(x => !(x.pack === rec.pack && x.seq === rec.seq)); },
    applyConfig: c => { if (c && typeof c.trial === 'boolean') CFG.trial = c.trial; },
    /* 서버가 아는 이 기기의 묶음: 환불(void)되면 닫고, 관리자가 넣어 준 묶음은 새로 연다 */
    applyServer: (st, list) => {
      const t = T(st); let changed = false;
      (Array.isArray(list) ? list : []).forEach(sp => {
        const id = String(sp.ref || ''), loc = t.packs.find(x => x.id === id);
        if (!id) return;
        if (loc) { const v = sp.status === 'void'; if (v !== !!loc.void) { loc.void = v; loc.pray = null; changed = true; } return; }   // 환불·회수 → 닫기, 되돌리면 다시 열기
        if (sp.status !== 'active' || !(sp.total > 0) || !(sp.from >= 1) || sp.from + sp.total - 1 > 100) return;
        const used = Math.min(sp.total, Math.max(0, sp.used | 0));
        t.packs.unshift({ id: id, code: String(sp.code || 'tal1').slice(0, 16), from: sp.from | 0, total: sp.total | 0, used: used, last: /^\d{4}-\d\d-\d\d$/.test(sp.last || '') ? sp.last : '', bought: today(), pray: null, granted: true });
        if (String(sp.code) === 'trial') t.trial = true;
        changed = true;
      });
      return changed;
    }
  };
})();
