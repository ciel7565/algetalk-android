/* 알지톡 통합 쇼핑몰 — 전자책 + 실물부적 구입문의 (실제 결제 연동 전, 가짜 결제 없음)
   장바구니/찜/구입문의는 기기 저장, 주문은 관리자 주문관리(cardInquiries)와 연동. */
(function () {
  'use strict';
  const AT = window.AT, X = window.ATX;
  if (!AT || !X) return;
  const S = AT.screens, ic = AT.ic, esc = AT.escHtml, appbar = AT.appbar, tabbar = AT.tabbar;
  const A = () => window.ATApp;
  const TAL = ["문재신 초재만당부", "관성제군 상고흥왕부", "홍옥신호 십조황금노적부", "장원급제 출세성취부", "삼족오 성왕 가화만사성부", "호토화합 대인관계원만부", "질병소멸 가내평안부", "수복강녕 선학연실 무병장수부", "가운만사 태극팔괘 행복성취부", "문서계약성사부", "삼두응호 탁진삼재부", "구사대길 관재구설소멸부", "만인래집 구독자무량증가부", "세종대왕 훈민개지부", "만복 부귀장생돈부", "칠성평안 개운부귀도", "송무마등 독각수 기업장흥부", "만국통상 황금용선 대재부 부적", "복재임문 가운창성 백자만화부", "천하경상지신 무량재물 거만금부", "만사여의 불족불수 황금여래 대원만부", "십장생 천수강녕 만수무강부", "상수령정 부귀초래부", "쌍복쌍경 용섬쌍호 재원배증부", "어화성룡 만운극성 부귀권세 승천부", "만장고루 세대부호 건물취득대길부", "팔방래재 만복초재대길부", "가문번영 다자다복 장수부", "만사형통 태평만복 목동보우부", "금보홍옥 복록수삼성 태극만수부", "용봉정양 만사형통 대길부", "쌍복임문 만사형통 대재운부", "황금과 루비의 수호인", "팔선과해 사복피사 부", "칠성신단 홍익인간 단군대제부", "재원곤곤 거부가운부", "백조재물성취부"];
  const catalog = st => (st.catalog || AT.BOOKS || []).filter(b => b.status !== 'private');
  const owned = (st, id) => !!st.admin || (st.library || []).indexOf(id) >= 0;
  const cart = st => {
    if (!Array.isArray(st.shopCart)) st.shopCart = [];
    st.shopCart = st.shopCart.map(x => typeof x === 'string' ? { kind: 'book', id: x, qty: 1 } : x).filter(x => x && x.id);
    return st.shopCart;
  };
  const favs = st => Array.isArray(st.shopFav) ? st.shopFav : (st.shopFav = []);
  const ui = st => st.shopUi || (st.shopUi = { tab: '전체', q: '', sort: '추천' });
  const key = x => x.kind + ':' + x.id;
  function prod(st, kind, id) {
    if (kind === 'book') { const b = catalog(st).find(x => x.id === id); return b && { kind, id, name: b.title, sub: b.author + ' · 전자책' + (b.pages ? ' · ' + b.pages + '쪽' : ''), img: null, book: b, soon: b.status === 'soon' }; }
    const n = +id; return TAL[n - 1] && { kind, id: String(n), name: TAL[n - 1], sub: '실물부적 · 카드 크기 제작 · 택배 문의', img: 'img/gold/g' + String(n).padStart(2, '0') + '.webp', n };
  }
  const cover = (st, p, cls) => p.kind === 'book' ? AT.bookCover(p.book, cls || 'cover--sm')
    : '<img decoding="async" class="cover ' + (cls || 'cover--sm') + '" src="' + p.img + '" alt="' + esc(p.name) + '">';
  const inCart = (st, kind, id) => cart(st).some(x => x.kind === kind && String(x.id) === String(id));
  const cartCount = st => cart(st).reduce((a, x) => a + (+x.qty || 1), 0);
  function addCart(st, kind, id, qty) {
    const c = cart(st), ex = c.find(x => x.kind === kind && String(x.id) === String(id));
    if (ex) ex.qty = Math.min(10, (+ex.qty || 1) + (qty || 1)); else c.push({ kind, id: String(id), qty: qty || 1 });
  }
  const headBtns = st => '<button class="iconbtn shop-headbtn" data-go="shopcart" aria-label="장바구니">' + ic('gift') + (cartCount(st) ? '<span class="shop-badge">' + cartCount(st) + '</span>' : '') + '</button>' +
    '<button class="iconbtn" data-go="library" aria-label="내 서재">' + ic('book') + '</button>';

  function pCard(st, p) {
    const fav = favs(st).indexOf(key(p)) >= 0, own = p.kind === 'book' && owned(st, p.id);
    const detail = p.kind === 'book' ? ' data-go="bookdetail" data-book="' + p.id + '"' : ' data-act="gold-open" data-n="' + p.n + '"';
    return '<div class="card shop-card">' +
      '<div class="shop-card-main" role="button" tabindex="0"' + detail + '>' + cover(st, p) +
      '<div class="row-main"><div class="row-title">' + esc(p.name) + '</div><div class="row-sub">' + esc(p.sub) + '</div>' +
      '<div class="chips" style="gap:6px;margin-top:6px"><span class="pill ' + (p.kind === 'book' ? 'pill--accent' : 'pill--gold') + '">' + (p.kind === 'book' ? '전자책' : '실물부적') + '</span>' +
      (p.soon ? '<span class="pill pill--muted">입고 예정</span>' : own ? '<span class="pill pill--accent">' + ic('check', 'ic--xs') + ' 내 서재</span>' : '<span class="pill pill--muted">구입문의 접수 중</span>') + '</div></div>' + ic('chevR', 'ic--s') + '</div>' +
      '<div class="shop-actions">' +
      '<button class="btn btn--sm btn--secondary" data-act="shop-fav" data-kind="' + p.kind + '" data-id="' + p.id + '" aria-pressed="' + fav + '">' + ic('heart', 'ic--xs') + (fav ? ' 찜 해제' : ' 찜하기') + '</button>' +
      (own ? '<button class="btn btn--sm btn--primary" data-go="reader" data-book="' + p.id + '">읽기</button>'
        : p.soon ? '<button class="btn btn--sm btn--secondary" data-act="restock" data-book="' + p.id + '">' + ic('bell', 'ic--xs') + (((st.restock || {})[p.id]) ? ' 입고 알림 켜짐' : ' 입고 알림') + '</button>'
        : '<button class="btn btn--sm btn--secondary" data-act="shop-add" data-kind="' + p.kind + '" data-id="' + p.id + '">' + (inCart(st, p.kind, p.id) ? '장바구니 담김' : '장바구니') + '</button>' +
          '<button class="btn btn--sm btn--primary" data-act="shop-buy" data-kind="' + p.kind + '" data-id="' + p.id + '">구입문의</button>') +
      '</div></div>';
  }

  /* 통합 쇼핑몰 (기존 책방 대체) */
  S.store = function (st) {
    const u = ui(st), q = (u.q || '').trim().toLowerCase();
    let list = [];
    if (u.tab !== '실물부적') list = list.concat(catalog(st).map(b => prod(st, 'book', b.id)));
    if (u.tab !== '전자책') list = list.concat(TAL.map((_, i) => prod(st, 'talisman', i + 1)));
    list = list.filter(p => p && (!q || (p.name + ' ' + p.sub).toLowerCase().indexOf(q) >= 0));
    if (u.sort === '이름순') list.sort((a, b) => a.name.localeCompare(b.name, 'ko'));
    const main = catalog(st).find(b => b.status === 'sale') || catalog(st)[0];
    const tab = t => '<button class="chip' + (u.tab === t ? ' is-on' : '') + '" data-act="shop-tab" data-tab="' + t + '">' + t + '</button>';
    return '<div class="screen">' + appbar({ back: true, title: '쇼핑몰', eyebrow: '전자책 · 실물부적 구입문의', right: headBtns(st) }) +
      '<main class="content" style="gap:12px">' +
      (main ? '<div class="card card--cosmos card--tap" style="flex-direction:row;gap:14px;align-items:center" data-go="bookdetail" data-book="' + main.id + '">' + AT.bookCover(main, 'cover--md') +
        '<div class="row-main" style="gap:6px"><span class="label" style="color:var(--cosmos-muted)">신간 전자책</span><div class="h3" style="color:#fff">' + esc(main.title) + '</div><p class="cap" style="color:var(--cosmos-muted)">' + esc(main.sub) + '</p>' +
        '<span class="pill pill--cosmos" style="align-self:flex-start">' + (owned(st, main.id) ? '내 서재에서 읽기' : '미리보기 무료 · 구입문의') + '</span></div></div>' : '') +
      '<div class="genie-row">' + AT.genie('idle') + '<div class="bubble bubble--left">전자책과 실물부적을 한 장바구니에 담아 <b>구입문의</b>로 접수해요. 실제 결제 연동 전이라 결제·카드 입력은 받지 않아요.</div></div>' +
      '<label class="ao-search">' + ic('search', 'ic--s') + '<input id="shopQ" type="search" placeholder="책·부적 이름 검색" value="' + esc(u.q || '') + '" aria-label="상품 검색"></label>' +
      '<div class="section-head"><div class="chips" role="group" aria-label="상품 종류">' + ['전체', '전자책', '실물부적'].map(tab).join('') + '</div>' +
      '<select id="shopSort" class="shop-sort" aria-label="정렬">' + ['추천', '이름순'].map(s => '<option' + (u.sort === s ? ' selected' : '') + '>' + s + '</option>').join('') + '</select></div>' +
      '<div class="section-head"><h3 class="h3">' + u.tab + ' 상품</h3><span class="cap">' + list.length + '개 · 장바구니 ' + cartCount(st) + '개</span></div>' +
      (list.length ? list.map(p => pCard(st, p)).join('') : '<div class="card" style="text-align:center"><p class="body">찾으시는 상품이 없어요.</p></div>') +
      '<div class="shop-actions"><button class="btn btn--secondary" data-go="shopcart">장바구니 보기</button><button class="btn btn--secondary" data-go="myorders">구입문의 내역</button><button class="btn btn--secondary" data-go="library">내 서재</button></div>' +
      '<p class="cap">알지톡 출판사 전자책과 카드형 실물부적(국내·외 택배 문의)을 함께 접수해요. 구입문의 후 안내를 드리며, 결제 연동 전까지 금액 결제는 하지 않아요.</p>' +
      '</main>' + tabbar('') + '</div>';
  };
  X.after.store = function (st, phone) {
    const inp = phone.querySelector('#shopQ');
    if (inp) inp.addEventListener('input', () => { ui(st).q = inp.value; const pos = inp.selectionStart; A().render(); const i2 = document.querySelector('#shopQ'); if (i2) { i2.focus(); try { i2.setSelectionRange(pos, pos); } catch (e) {} } });
    const sel = phone.querySelector('#shopSort');
    if (sel) sel.addEventListener('change', () => { ui(st).sort = sel.value; A().save(); A().render(); });
  };

  /* 도서 상세 */
  S.bookdetail = function (st) {
    const b = catalog(st).find(x => x.id === st.bookId) || catalog(st)[0];
    if (!b) return S.store(st);
    const own = owned(st, b.id), p = prod(st, 'book', b.id), fav = favs(st).indexOf(key(p)) >= 0;
    const toc = (b.toc || []).map((t, i) => '<div class="row" style="padding:9px 0"><span class="cap" style="width:20px;flex:none;font-weight:600;color:var(--accent)">' + (i + 1) + '</span><div class="row-main"><div class="row-title" style="font-size:14px">' + esc(t) + '</div></div>' +
      (own ? '' : i < b.preview ? '<span class="pill pill--green" style="height:22px;font-size:11px">미리보기</span>' : '<span style="color:var(--ink-3)">' + ic('lock', 'ic--xs') + '</span>') + '</div>').join('');
    const rel = catalog(st).filter(x => x.id !== b.id).slice(0, 3).map(x => pCard(st, prod(st, 'book', x.id))).join('');
    return '<div class="screen">' + appbar({ back: true, title: '도서 상세', eyebrow: '전자책 구입문의', right: headBtns(st) }) +
      '<main class="content" style="gap:12px">' +
      '<div style="display:flex;gap:14px;align-items:flex-start">' + AT.bookCover(b, 'cover--lg') +
      '<div class="row-main" style="gap:6px"><h1 class="h2">' + esc(b.title) + '</h1><p class="cap">' + esc(b.sub) + '</p>' +
      '<div class="chips" style="gap:6px"><span class="pill ' + (b.status === 'soon' ? 'pill--muted' : 'pill--green') + '">' + (b.status === 'soon' ? '입고 예정' : '구입문의 접수 중') + '</span>' +
      '<span class="pill pill--outline">' + esc(b.format) + '</span>' + (b.pages ? '<span class="pill pill--outline">' + b.pages + '쪽</span>' : '') + '</div>' +
      '<p class="cap">' + esc(b.author) + ' · ' + esc(b.publisher || '알지톡 출판사') + '</p></div></div>' +
      '<p class="body" style="color:var(--ink-2)">' + esc(b.desc || '') + '</p>' +
      (toc ? '<div class="card" style="gap:0"><div class="section-head" style="padding-bottom:6px"><h3 class="h3">목차</h3><span class="cap">' + (own ? '전체 열람' : '미리보기 ' + b.preview + '장') + '</span></div>' + toc + '</div>' : '') +
      '<div class="shop-actions"><button class="btn btn--secondary" data-act="shop-fav" data-kind="book" data-id="' + b.id + '">' + ic('heart', 'ic--xs') + (fav ? ' 찜 해제' : ' 찜하기') + '</button>' +
      '<button class="btn btn--secondary" data-go="reader" data-book="' + b.id + '">미리보기 읽기</button></div>' +
      (rel ? '<h3 class="h3">함께 보면 좋은 책</h3>' + rel : '') +
      '<p class="cap">구입문의 접수 후 안내를 드려요. 실제 결제 연동 전이라 지금은 결제·카드 입력을 받지 않으며, 문의만으로 내 서재에 책이 추가되지는 않아요.</p></main>' +
      '<div class="cta shop-cta">' + (own ? '<button class="btn btn--primary wide" data-go="reader" data-book="' + b.id + '">내 서재에서 읽기</button>'
        : b.status === 'soon' ? '<button class="btn btn--primary wide" data-act="restock" data-book="' + b.id + '">' + (((st.restock || {})[b.id]) ? '입고 알림 켜짐' : '입고되면 알려주기') + '</button>'
        : '<button class="btn btn--secondary" data-act="shop-add" data-kind="book" data-id="' + b.id + '">장바구니 담기</button><button class="btn btn--primary" data-act="shop-buy" data-kind="book" data-id="' + b.id + '">바로 구입문의</button>') + '</div></div>';
  };

  /* 장바구니 */
  S.shopcart = function (st) {
    const items = cart(st).map(x => ({ x, p: prod(st, x.kind, x.id) })).filter(y => y.p);
    const rows = items.map(({ x, p }) => '<div class="card shop-card"><div class="shop-card-main">' + cover(st, p) +
      '<div class="row-main"><div class="row-title">' + esc(p.name) + '</div><div class="row-sub">' + esc(p.sub) + '</div>' +
      '<span class="pill ' + (p.kind === 'book' ? 'pill--accent' : 'pill--gold') + '" style="align-self:flex-start;margin-top:6px">' + (p.kind === 'book' ? '전자책' : '실물부적') + '</span></div></div>' +
      '<div class="shop-actions"><span class="shop-qty"><button data-act="shop-qty" data-kind="' + p.kind + '" data-id="' + p.id + '" data-d="-1" aria-label="수량 줄이기">−</button><b>' + (+x.qty || 1) + '</b><button data-act="shop-qty" data-kind="' + p.kind + '" data-id="' + p.id + '" data-d="1" aria-label="수량 늘리기">+</button></span>' +
      '<button class="btn btn--sm btn--danger" data-act="shop-remove" data-kind="' + p.kind + '" data-id="' + p.id + '">' + ic('trash', 'ic--xs') + ' 삭제</button></div></div>').join('');
    return '<div class="screen">' + appbar({ back: true, title: '장바구니', eyebrow: '전자책 · 실물부적 통합' }) +
      '<main class="content" style="gap:12px">' +
      (items.length ? rows +
        '<div class="card"><div class="section-head"><span>담긴 상품</span><b>' + items.length + '종 · 총 ' + cartCount(st) + '개</b></div>' +
        '<p class="cap">실제 결제 연동 전이라 금액 결제 없이 구입문의로 접수해요. 접수 후 안내를 드립니다.</p></div>' +
        '<button class="btn btn--ghost" data-act="shop-clear">장바구니 비우기</button>'
        : '<div class="card" style="text-align:center;gap:8px;padding:28px 16px"><div class="h3">장바구니가 비어 있어요</div><p class="cap">전자책과 실물부적을 함께 담을 수 있어요.</p><button class="btn btn--primary" data-go="store">쇼핑몰 가기</button></div>') +
      '</main>' + (items.length ? '<div class="cta"><button class="btn btn--primary wide" data-go="shoporder">구입문의 접수하기 (' + cartCount(st) + '개)</button></div>' : '') + tabbar('') + '</div>';
  };

  /* 통합 구입문의 접수 */
  S.shoporder = function (st) {
    const items = cart(st).map(x => ({ x, p: prod(st, x.kind, x.id) })).filter(y => y.p);
    const o = st.cardOrder || {};
    if (!items.length) return '<div class="screen">' + appbar({ back: true, title: '구입문의' }) +
      '<main class="content content--center" style="gap:12px;text-align:center"><h1 class="h1">담긴 상품이 없어요</h1><p class="lead">쇼핑몰에서 전자책이나 실물부적을 먼저 담아 주세요.</p><button class="btn btn--primary" data-go="store">쇼핑몰 가기</button></main></div>';
    return '<div class="screen">' + appbar({ back: true, title: '구입문의 접수', eyebrow: '전자책 · 실물부적 통합 주문' }) +
      '<main class="content" style="gap:12px">' +
      '<div class="card"><h3 class="h3">주문 상품 ' + items.length + '종 · 총 ' + cartCount(st) + '개</h3>' +
      items.map(({ x, p }) => '<div class="shop-order-row">' + cover(st, p, 'cover--xs') + '<span class="row-main"><b>' + esc(p.name) + '</b><small>' + (p.kind === 'book' ? '전자책' : '실물부적 · 카드 크기') + ' · ' + (+x.qty || 1) + '개</small></span></div>').join('') + '</div>' +
      '<div class="card"><h3 class="h3">문의자 정보</h3><p class="cap">실물부적은 국내·외 주소로 택배 발송을 준비 중이에요. 실제 결제 연동 전이라 결제·카드 입력은 받지 않습니다.</p><div class="order-grid">' +
      '<label>받는 분<input id="soName" value="' + esc(o.name || '') + '" autocomplete="name"></label>' +
      '<label>국가<input id="soCountry" value="' + esc(o.country || '대한민국') + '" autocomplete="country-name"></label>' +
      '<label>주소(외국 포함)<textarea id="soAddr" rows="3" autocomplete="street-address">' + esc(o.addr || '') + '</textarea></label>' +
      '<label>연락처/이메일<input id="soContact" value="' + esc(o.contact || '') + '" autocomplete="email"></label>' +
      '<label>요청 사항<textarea id="soMemo" rows="2">' + esc(o.memo || '') + '</textarea></label></div>' +
      '<button class="btn btn--primary wide" data-act="shop-order-save">구입문의 접수 · 내용 복사</button></div>' +
      '</main>' + tabbar('') + '</div>';
  };

  /* 내 구입문의 내역 */
  S.myorders = function (st) {
    const list = Array.isArray(st.cardInquiries) ? st.cardInquiries : [];
    const rows = list.map((o, i) => '<div class="card shop-card"><div class="shop-card-main"><div class="row-main">' +
      '<div class="row-title">' + esc(o.item || '구입문의') + '</div><div class="row-sub">' + (o.kind === 'book' ? '전자책' : o.kind === 'mixed' ? '전자책·실물부적' : '실물부적') + ' · ' + (+o.qty || 1) + '개 · ' + (o.at ? new Date(o.at).toLocaleDateString('ko-KR') : '') + '</div></div>' +
      '<span class="pill pill--accent">' + esc(o.status || '접수') + '</span></div>' +
      '<div class="shop-actions"><button class="btn btn--sm btn--secondary" data-act="ao-copy" data-i="' + i + '">' + ic('copy', 'ic--xs') + ' 내용 복사</button>' +
      '<button class="btn btn--sm btn--danger" data-act="ao-del" data-i="' + i + '">' + ic('trash', 'ic--xs') + ' 내역 삭제</button></div></div>').join('');
    return '<div class="screen">' + appbar({ back: true, title: '구입문의 내역', eyebrow: '전자책 · 실물부적 통합' }) +
      '<main class="content" style="gap:12px">' + (rows || '<div class="card" style="text-align:center;gap:8px;padding:28px 16px"><div class="h3">아직 구입문의가 없어요</div><button class="btn btn--primary" data-go="store">쇼핑몰 가기</button></div>') +
      '<p class="cap">접수 상태는 관리자 확인 후 바뀔 수 있어요. 실제 결제 연동 전이라 문의 접수만으로 결제가 이뤄지지 않아요.</p></main>' + tabbar('') + '</div>';
  };

  /* 내 서재 */
  S.library = function (st) {
    const books = catalog(st).filter(b => owned(st, b.id)), pct = st.readPct || {};
    const items = books.map(b => '<div class="book" data-go="reader" data-book="' + b.id + '" role="button" tabindex="0">' + AT.bookCover(b, 'cover--sm') +
      '<div class="row-main"><div class="row-title">' + esc(b.title) + '</div><div class="row-sub">' + esc(b.author) + ' · ' + (pct[b.id] ? pct[b.id] + '% 읽음' : '아직 안 읽음') + '</div>' +
      '<div class="bar" style="margin-top:6px"><i style="width:' + (pct[b.id] || 0) + '%"></i></div></div><span class="btn btn--xs btn--secondary">읽기</span></div>').join('');
    const favList = favs(st).map(k => { const [kind, id] = k.split(':'); return prod(st, kind, id); }).filter(Boolean);
    const orders = Array.isArray(st.cardInquiries) ? st.cardInquiries : [];
    return '<div class="screen">' + appbar({ back: true, title: '내 서재', eyebrow: '보유 전자책 ' + books.length + '권', right: headBtns(st) }) +
      '<main class="content" style="gap:12px">' +
      (items ? '<div class="list list--card">' + items + '</div>'
        : '<div class="card card--soft" style="align-items:center;text-align:center;gap:8px;padding:28px 16px"><div class="h3">아직 보유한 책이 없어요</div><p class="cap">미리보기는 무료로 읽을 수 있고, 구입은 문의로 접수해요.</p><button class="btn btn--sm btn--primary" data-go="store">쇼핑몰 가기</button></div>') +
      '<div class="shop-actions"><button class="btn btn--secondary" data-go="shopcart">장바구니 (' + cartCount(st) + ')</button>' +
      '<button class="btn btn--secondary" data-go="myorders">구입문의 내역 (' + orders.length + ')</button></div>' +
      (favList.length ? '<h3 class="h3">찜한 상품</h3>' + favList.map(p => pCard(st, p)).join('') : '') +
      '<p class="cap">구입문의 접수만으로 책이 서재에 추가되지는 않아요. 안내 후 보유가 확정되면 여기서 읽을 수 있어요.</p></main>' + tabbar('') + '</div>';
  };

  Object.assign(X.acts, {
    'shop-tab': el => { const st = A().state(); ui(st).tab = el.dataset.tab; A().save(); A().render(); },
    'shop-fav': el => {
      const st = A().state(), f = favs(st), k = el.dataset.kind + ':' + el.dataset.id, i = f.indexOf(k);
      if (i >= 0) f.splice(i, 1); else f.push(k);
      A().save(); A().toast(i >= 0 ? '찜을 해제했어요' : '찜한 상품에 담았어요', 'heart'); A().render();
    },
    'shop-add': el => { const st = A().state(); addCart(st, el.dataset.kind, el.dataset.id, 1); A().save(); A().toast('장바구니에 담았어요', 'check'); A().render(); },
    'shop-buy': el => { const st = A().state(); if (!inCart(st, el.dataset.kind, el.dataset.id)) addCart(st, el.dataset.kind, el.dataset.id, 1); A().save(); A().go('shoporder'); },
    'shop-qty': el => {
      const st = A().state(), x = cart(st).find(y => y.kind === el.dataset.kind && String(y.id) === String(el.dataset.id));
      if (x) { x.qty = Math.max(1, Math.min(10, (+x.qty || 1) + (+el.dataset.d))); A().save(); A().render(); }
    },
    'shop-remove': el => { const st = A().state(); st.shopCart = cart(st).filter(y => !(y.kind === el.dataset.kind && String(y.id) === String(el.dataset.id))); A().save(); A().toast('장바구니에서 뺐어요', 'check'); A().render(); },
    'shop-clear': () => { const st = A().state(); if (!window.confirm('장바구니를 비울까요?')) return; st.shopCart = []; A().save(); A().render(); },
    'shop-order-save': () => {
      const st = A().state(), v = id => { const e = document.getElementById(id); return e ? e.value.trim() : ''; };
      const items = cart(st).map(x => ({ x, p: prod(st, x.kind, x.id) })).filter(y => y.p);
      if (!items.length) { A().toast('담긴 상품이 없어요', 'info'); return; }
      const o = { name: v('soName'), country: v('soCountry'), addr: v('soAddr'), contact: v('soContact'), memo: v('soMemo') };
      if (!o.name || !o.country || !o.addr || !o.contact) { A().toast('받는 분·국가·주소·연락처를 입력해 주세요', 'info'); return; }
      const kinds = Array.from(new Set(items.map(y => y.p.kind)));
      const order = Object.assign({}, o, {
        kind: kinds.length > 1 ? 'mixed' : kinds[0],
        items: items.map(y => ({ kind: y.p.kind, id: y.p.id, name: y.p.name, qty: +y.x.qty || 1 })),
        item: items.map(y => y.p.name + ' ' + (+y.x.qty || 1) + '개').join(', '),
        qty: cartCount(st), at: Date.now(), id: 'o' + Date.now().toString(36), status: '접수'
      });
      st.cardOrder = o;
      if (!Array.isArray(st.cardInquiries)) st.cardInquiries = [];
      st.cardInquiries.unshift(order); st.shopCart = []; A().save();
      const txt = '[알지톡 통합 쇼핑몰 구입문의]\n상품: ' + order.item + '\n받는 분: ' + o.name + '\n국가: ' + o.country + '\n주소: ' + o.addr + '\n연락처: ' + o.contact + '\n요청: ' + o.memo;
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).catch(() => {});
      A().toast('구입문의를 접수하고 복사했어요 · 결제 연동 전입니다', 'check'); A().go('myorders');
    }
  });
})();
