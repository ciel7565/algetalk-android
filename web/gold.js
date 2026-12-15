/* 알지톡 황금부적 컬렉션 — 부적 15종 갤러리 · 카테고리/검색 · 즐겨찾기 · 오늘의 부적 · 연소 미리보기 연결
   모션: 3D 틸트(터치/자이로) · 카드 플립 · 황금 파티클 캔버스 · 빛줄기 스윕 · 패럴랙스 · 스태거 등장
   전 기능 무료, 가격/결제 표시 없음. 효능 문구는 보장 표현 없이 "기원"으로만 쓴다. */
(function () {
  'use strict';
  const AT = window.AT, X = window.ATX;
  if (!AT || !X) return;
  const S = AT.screens, ic = AT.ic, esc = AT.escHtml, appbar = AT.appbar, tabbar = AT.tabbar;
  const A = () => window.ATApp;
  const IMG = n => 'img/gold/g' + String(n).padStart(2, '0') + '.webp';

  const CATS = [
    ['all', '전체'], ['wealth', '재물·사업'], ['health', '건강·장수'], ['exam', '합격·학업'],
    ['home', '가정·평안'], ['ward', '액운소멸'], ['fame', '인기·관계'], ['fav', '마음에 담은 부적']
  ];
  const catName = k => (CATS.find(c => c[0] === k) || CATS[0])[1];

  /* 이름은 첨부 스크린샷 표기 그대로 */
  const ITEMS = [
    { n: 1, name: '사업번창·금옥만당 재신부', cat: 'wealth', desc: '사업이 날로 번창하고, 집안 곳간에 재물이 그득 차오르기를 기원하는 재신부입니다.', kw: '사업 재물 금옥만당 재신 돈 장사' },
    { n: 2, name: '관우 여의 재원광진부', cat: 'wealth', desc: '관우의 늠름한 기운을 빌어 재원의 문이 활짝 열리기를 기원하는 부적입니다.', kw: '관우 재물 재원광진 돈 사업' },
    { n: 3, name: '10조원 적갑부(황금노적가리부적)', cat: 'wealth', desc: '황금 노적가리처럼 재물이 산을 이루며 쌓여 가기를 기원하는 적갑부입니다.', kw: '적갑 황금 노적가리 재물 부자 호랑이' },
    { n: 4, name: '장원급제부적 합격·승진 취업', cat: 'exam', desc: '장원급제의 기운으로 합격과 승진, 좋은 취업 소식이 닿기를 기원하는 부적입니다.', kw: '장원급제 합격 승진 취업 시험 말' },
    { n: 5, name: '팔만사천조왕성부(가정의 일체 탈 소멸·무량대복부)', cat: 'home', desc: '가정의 모든 탈이 물러가고 무량한 큰 복이 머물기를 기원하는 조왕성부입니다.', kw: '조왕성 가정 탈 소멸 무량대복 가화만사성' },
    { n: 6, name: '대인관계 원만부적', cat: 'fame', desc: '사람과의 인연이 둥글게 맺어지고 관계가 원만해지기를 기원하는 부적입니다.', kw: '대인관계 원만 사람 인연 호랑이 토끼' },
    { n: 7, name: '질병소멸 가내평안부', cat: 'health', desc: '질병은 물러가고 집안에는 평안이 깃들기를 기원하는 부적입니다.', kw: '질병소멸 가내평안 건강 장수 거북' },
    { n: 8, name: '수복강녕장수부', cat: 'health', desc: '수복강녕 — 오래도록 건강하고 복되게 살아가기를 기원하는 장수부입니다.', kw: '수복강녕 장수 건강 학 복' },
    { n: 9, name: '가운번성번창부', cat: 'home', desc: '집안의 운세가 번성하고 살림이 번창하기를 기원하는 부적입니다.', kw: '가운 번성 번창 가정 행복' },
    { n: 10, name: '문서체결 인수부', cat: 'wealth', desc: '계약과 문서의 일이 막힘없이 순조롭게 성사되기를 기원하는 부적입니다.', kw: '문서체결 인수 계약 문서 성사' },
    { n: 11, name: '삼재액운 소멸부', cat: 'ward', desc: '삼재와 액운이 조용히 소멸하고 무탈한 날들이 이어지기를 기원하는 부적입니다.', kw: '삼재 액운 소멸 무탈' },
    { n: 12, name: '관재구설 시비 소멸부', cat: 'ward', desc: '관재와 구설, 시비가 흔적 없이 사라지기를 기원하는 부적입니다.', kw: '관재구설 시비 소멸 소송 다툼' },
    { n: 13, name: '대중인기 구독자수 무량증가부', cat: 'fame', desc: '많은 이들의 사랑을 받고 구독의 인연이 무량히 늘어나기를 기원하는 부적입니다.', kw: '대중인기 구독자 인기 유튜버 무량증가' },
    { n: 14, name: '학업성취부', cat: 'exam', desc: '배움에 깊이가 더해지고 학업에서 빛나는 성과를 거두기를 기원하는 부적입니다.', kw: '학업성취 공부 세종 한국어 시험' },
    { n: 15, name: '복돼지 사업번창부', cat: 'wealth', desc: '복돼지의 넉넉한 복이 들어오고 사업이 번창하기를 기원하는 부적입니다.', kw: '복돼지 사업번창 재물 복 돈' }
  ];
  const item = n => ITEMS.find(i => i.n === n) || ITEMS[0];
  /* 기도문 — 1번은 사용자가 제공한 문재신 발원 기도문 그대로, 나머지는 같은 문체로 각 부적 주제에 맞춰 작성 */
  const PRAYERS = {
    1: ['재물과 복록을 부르는 문재신(文財神) 발원 기도문', '천지의 맑은 기운과 만물의 풍요를 주관하시는 위대하신 문재신께 지극한 정성으로 머리 숙여 발원하옵나이다. 황금빛 서기 속에 거룩한 자태를 드러내시어 한 손에는 세상의 모든 재화를 품은 황금 원보를 받드시고, 다른 한 손에는 뜻하는 바를 막힘없이 이루게 하는 옥여의를 쥐셨으니, 그 크신 덕화와 자비로운 광명이 오늘 이 자리와 저의 가문에 가득 비추게 하옵소서. 붉은 보석처럼 찬란하게 새겨진 ‘재원광진(財源廣進)’의 글귀처럼, 저의 일터와 사업, 그리고 걸어가는 모든 길마다 마르지 않는 재물의 샘물이 사방팔방에서 넓고 깊게 흘러들어오게 하옵소서. ‘초재진보(招財進寶)’의 기운을 내리시어 귀한 인연과 복된 재물이 제 발걸음을 따라 스스로 찾아들게 하시고, 뜻밖의 손재와 막힘은 구름처럼 흩어지게 하옵소서. 나아가 ‘금옥만당(金玉滿堂)’의 축복으로 집안 가득 금과 옥 같은 풍요와 평안이 넘쳐나 자손 대대로 부족함 없이 베풀며 살아가게 하옵소서.'],
    2: ['관우 여의 재원광진 발원 기도문', '충의와 신의를 지키시며 재물의 문을 여시는 관우 장군께 지극한 정성으로 발원하옵나이다. 여의의 기운으로 뜻하는 바가 막힘없이 이루어지고, ‘재원광진(財源廣進)’의 글귀처럼 재원의 샘물이 사방에서 넓게 흘러들어오게 하옵소서. 장사의 길에 귀한 손님과 복된 인연이 끊이지 않게 하시고, 속임과 손재는 멀리 물러가게 하옵소서. 쌓인 재물이 의로운 곳에 쓰여 가문과 이웃에 복이 되게 하옵소서.'],
    3: ['황금노적가리 적갑 발원 기도문', '황금 노적가리처럼 재물이 산을 이루는 복을 주관하시는 신령께 발원하옵나이다. 붉은 갑옷의 호랑이 기운으로 재물을 지키고 불리게 하시어, 들어온 복이 새어 나가지 않고 차곡차곡 쌓이게 하옵소서. 일터마다 풍요의 기운이 가득하고, 가난과 궁핍의 그늘은 구름처럼 흩어지게 하옵소서. 쌓인 황금 같은 복을 베풀며 살아가는 넉넉한 삶이 되게 하옵소서.'],
    4: ['장원급제 합격·승진·취업 발원 기도문', '학문과 벼슬의 길을 밝히시는 신령께 지극한 정성으로 발원하옵나이다. 장원급제의 기운을 내리시어 시험과 면접의 자리에서 머리가 맑아지고 아는 것이 막힘없이 떠오르게 하옵소서. 합격의 소식과 승진의 기쁨, 좋은 일터와의 인연이 제 발걸음을 따라 찾아오게 하옵소서. 노력이 헛되지 않고 그 결실이 가문의 영광이 되게 하옵소서.'],
    5: ['팔만사천조왕성 가화만사성 발원 기도문', '부엌과 집안을 지키시는 조왕신께 지극한 정성으로 발원하옵나이다. 팔만사천 조왕의 기운으로 가정의 일체 탈이 소멸하고, ‘가화만사성(家和萬事成)’의 글귀처럼 집안이 화목하여 모든 일이 이루어지게 하옵소서. 가족의 마음이 서로 둥글게 맺어지고, 무량한 큰 복이 대문 안에 머물게 하옵소서. 웃음소리 끊이지 않는 따뜻한 가정이 되게 하옵소서.'],
    6: ['대인관계 원만 발원 기도문', '사람과 사람 사이의 인연을 둥글게 맺어 주시는 신령께 발원하옵나이다. 호랑이의 당당함과 토끼의 온화함을 함께 내리시어, 만나는 사람마다 마음이 열리고 관계가 원만해지게 하옵소서. 오해와 다툼은 봄눈처럼 녹아 사라지고, 귀한 인연이 제 곁에 머물게 하옵소서. 베푼 정성이 배가 되어 돌아오는 복된 삶이 되게 하옵소서.'],
    7: ['질병소멸 가내평안 발원 기도문', '건강과 평안을 주관하시는 신령께 지극한 정성으로 발원하옵나이다. ‘건강장수 가내평안(健康長壽 家內平安)’의 글귀처럼 질병은 물러가고 집안에는 평안이 깃들게 하옵소서. 아픈 곳은 치유의 기운으로 감싸 주시고, 가족 모두가 무탈하게 하루하루를 보내게 하옵소서. 거북의 긴 수명처럼 오래도록 건강한 삶이 이어지게 하옵소서.'],
    8: ['수복강녕장수 발원 기도문', '수명과 복을 내리시는 신령께 지극한 정성으로 발원하옵나이다. ‘수복강녕(壽福康寧)’의 기운으로 오래도록 건강하고 복되게 살아가게 하옵소서. 학의 고고한 날갯짓처럼 근심은 멀리 날아가고, 몸과 마음에 맑은 기운이 가득하게 하옵소서. 자손의 번영을 보며 웃을 수 있는 장수의 복을 내리시옵소서.'],
    9: ['가운번성번창 발원 기도문', '집안의 운세를 번성하게 하시는 신령께 발원하옵나이다. ‘가운만사여의(家運萬事如意)’의 글귀처럼 집안의 모든 일이 뜻대로 이루어지고, 살림이 날로 번창하게 하옵소서. 행복의 기운이 대문 안에 가득 차오르고, 가족의 앞길마다 빛이 비치게 하옵소서. 대대로 번성하는 복된 가문이 되게 하옵소서.'],
    10: ['문서체결 인수 발원 기도문', '문서와 계약의 성사를 주관하시는 신령께 지극한 정성으로 발원하옵나이다. ‘문서계약성사(文書契約成事)’의 기운으로 계약과 문서의 일이 막힘없이 순조롭게 이루어지게 하옵소서. 도장을 찍는 자리마다 좋은 인연과 바른 조건이 함께하게 하시고, 속임과 분쟁은 멀리 물러가게 하옵소서. 맺은 약속이 모두에게 복이 되는 성사가 되게 하옵소서.'],
    11: ['삼재액운 소멸 발원 기도문', '액운을 거두어 가시는 신령께 지극한 정성으로 발원하옵나이다. 삼재와 액운이 조용히 소멸하고, 무탈한 날들이 이어지게 하옵소서. 다가오는 화는 비켜 가게 하시고, 지나간 고난은 복으로 바뀌게 하옵소서. 맑은 기운이 저와 가족을 감싸 평안한 걸음이 되게 하옵소서.'],
    12: ['관재구설 시비 소멸 발원 기도문', '시비와 구설을 잠재우시는 신령께 발원하옵나이다. ‘관재구설소멸(官災口舌消滅)’의 기운으로 관재와 구설, 다툼이 흔적 없이 사라지게 하옵소서. 억울한 일은 바르게 풀리고, 말로 인한 화는 봄바람에 흩어지게 하옵소서. 평온한 마음으로 본업에 집중하는 날들이 되게 하옵소서.'],
    13: ['대중인기 구독자수 무량증가 발원 기도문', '많은 이들의 사랑과 관심을 모아 주시는 신령께 발원하옵나이다. ‘구독자수무량증가(購讀者數無量增加)’의 글귀처럼 저의 이야기가 널리 닿고, 구독의 인연이 무량히 늘어나게 하옵소서. 만인의 사랑을 받는 기운으로 창작의 길에 빛이 비치고, 악플과 시기는 멀리 물러가게 하옵소서. 함께 웃고 응원하는 복된 공동체가 되게 하옵소서.'],
    14: ['학업성취 발원 기도문', '배움의 길을 밝히신 세종대왕의 기운을 빌어 지극한 정성으로 발원하옵나이다. 공부가 쉬워지고 이해가 깊어져 학업에서 빛나는 성과를 거두게 하옵소서. 집중의 기운이 머리에 가득하고, 배운 것이 삶에 쓰이는 지혜가 되게 하옵소서. 끊임없이 배우며 성장하는 복된 삶이 되게 하옵소서.'],
    15: ['복돼지 사업번창 발원 기도문', '복을 몰고 오는 복돼지의 기운을 주관하시는 신령께 발원하옵나이다. ‘부귀영화 불로장생(富貴榮華 不老長生)’의 글귀처럼 사업이 번창하고 재물이 넉넉히 쌓이게 하옵소서. 복돼지가 물어 오는 복이 일터와 가정에 가득 차오르고, 손재와 막힘은 멀리 물러가게 하옵소서. 베풀며 살아가는 풍요로운 삶이 되게 하옵소서.']
  };
  const prayerOf = it => PRAYERS[it.n] || PRAYERS[1];
  /* 기도 제한: 기도문·7분 기도는 구입 시에만 가능. 관리자만 모든 제한 해제 */
  const prayAccess = st => !!(st && st.admin) || !!(window.ATTal && window.ATTal.prayerAccess && window.ATTal.prayerAccess(st));


  function G(st) {
    if (!st.gold || typeof st.gold !== 'object') st.gold = {};
    const g = st.gold;
    if (!Array.isArray(g.fav)) g.fav = [];
    if (!Array.isArray(g.seen)) g.seen = [];
    if (!Array.isArray(g.recent)) g.recent = [];
    if (!g.cat) g.cat = 'all';
    if (typeof g.q !== 'string') g.q = '';
    if (!g.sel) g.sel = 1;
    if (!g.burned || typeof g.burned !== 'object') g.burned = {};
    if (typeof g.prayWish !== 'string') g.prayWish = '';
    if (!g.praySel) g.praySel = 0;
    return g;
  }
  /* 오늘의 부적: 날짜 해시로 매일 한 장 (같은 날엔 항상 같은 부적) */
  function todayItem() {
    const k = AT.dayKey(); let h = 0;
    for (let i = 0; i < k.length; i++) h = (h * 31 + k.charCodeAt(i)) >>> 0;
    return ITEMS[h % ITEMS.length];
  }
  const sparks = n => Array.from({ length: n }, (_, i) =>
    '<i class="gold-spark" style="left:' + ((i * 37 + 9) % 94) + '%;top:' + ((i * 53 + 12) % 82) + '%;animation-delay:' + (i * 0.37).toFixed(2) + 's"></i>').join('');

  function card(it, g, i) {
    const fav = g.fav.indexOf(it.n) >= 0, seen = g.seen.indexOf(it.n) >= 0;
    return '<div class="gold-card" role="button" tabindex="0" data-act="gold-open" data-n="' + it.n + '" data-search="' + esc((it.name + ' ' + it.kw + ' ' + catName(it.cat)).toLowerCase()) + '" style="animation-delay:' + (i * 55) + 'ms" aria-label="' + esc(it.name) + '">' +
      '<div class="ph"><img src="' + IMG(it.n) + '" alt="' + esc(it.name) + '" loading="lazy" draggable="false"><span class="shine"></span><span class="sweep" style="animation-delay:' + (i * 0.6) + 's"></span></div>' +
      (seen ? '<span class="gold-seen">열어 본 부적</span>' : '') +
      '<button class="gold-fav' + (fav ? ' is-on' : '') + '" data-act="gold-fav" data-n="' + it.n + '" aria-label="마음에 담기 ' + (fav ? '해제' : '추가') + '">' + ic('heart', 'ic--s') + '</button>' +
      '<div class="nm">' + esc(it.name) + '</div><div class="ct">' + catName(it.cat) + '</div></div>';
  }

  S.gold = function (st) {
    const g = G(st), t = todayItem();
    const list = ITEMS.filter(it => g.cat === 'all' ? true : g.cat === 'fav' ? g.fav.indexOf(it.n) >= 0 : it.cat === g.cat);
    const pct = Math.round(g.seen.length / ITEMS.length * 100);
    const recent = g.recent.slice(0, 8).map(n => item(n));
    return '<div class="screen gold-wrap">' + appbar({ back: true, eyebrow: '알지톡 황금부적', title: '황금부적 컬렉션' }) +
      '<main class="content" style="gap:12px">' +
      '<section class="gold-hero"><div class="rays"></div><canvas class="gold-fx" data-gold-fx></canvas>' + sparks(10) +
      '<div class="gold-hero-in"><div class="gold-today"><div class="gold-flip"><div class="gold-flip-in"><div class="gold-face"><img src="' + IMG(t.n) + '" alt="오늘의 부적 ' + esc(t.name) + '" draggable="false"></div></div></div></div>' +
      '<div style="flex:1;min-width:0"><span class="pill pill--gold">' + ic('sparkle', 'ic--xs') + ' 오늘의 부적</span>' +
      '<h2>' + esc(t.name) + '</h2><p class="cap">' + esc(t.desc) + '</p>' +
      '<div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap"><button class="btn btn--gold btn--sm" data-act="gold-open" data-n="' + t.n + '">부적 열어 보기</button>' +
      '<button class="btn btn--sm" style="background:rgba(255,255,255,.14);color:#FFEFC0" data-act="gold-random">' + ic('refresh', 'ic--xs') + ' 다른 부적 뽑기</button>' +
      '<button class="btn btn--sm" style="background:rgba(255,255,255,.14);color:#FFEFC0" data-act="gold-today-pray">' + ic('flame', 'ic--xs') + ' 오늘의 기도 7분</button></div></div></div>' +
      '<div style="position:relative;z-index:1;margin-top:12px"><div class="section-head"><span class="cap" style="color:#FFEFC0;font-weight:800">컬렉션 진행도 ' + g.seen.length + ' / ' + ITEMS.length + '종</span><span class="cap" style="color:#E6D9FF">' + pct + '%</span></div>' +
      '<div class="gold-prog"><i style="width:' + pct + '%"></i></div>' +
      (pct >= 100 ? '<p class="cap" style="color:#FFE9A8;margin-top:6px">열다섯 종의 황금부적을 모두 만났습니다. 컬렉션이 완성되었어요.</p>' : '') + '</div></section>' +
      '<label class="gold-search">' + ic('search', 'ic--s') + '<input id="goldQ" type="search" placeholder="부적 이름이나 소원으로 찾아보기 (예: 합격, 재물)" value="' + esc(g.q) + '" aria-label="부적 검색"></label>' +
      '<div class="chips chips--scroll" role="group" aria-label="부적 카테고리">' +
      CATS.map(c => '<button class="chip' + (g.cat === c[0] ? ' is-on' : '') + '" data-act="gold-cat" data-cat="' + c[0] + '">' + c[1] + (c[0] === 'fav' && g.fav.length ? ' ' + g.fav.length : '') + '</button>').join('') + '</div>' +
      (recent.length ? '<div><div class="section-head"><h3 class="h3">최근에 열어 본 부적</h3></div><div class="gold-recent">' +
        recent.map(it => '<button data-act="gold-open" data-n="' + it.n + '"><img src="' + IMG(it.n) + '" alt="" loading="lazy" draggable="false"><span>' + esc(it.name) + '</span></button>').join('') + '</div></div>' : '') +
      '<div class="gold-grid" id="goldGrid">' +
      (list.length ? list.map((it, i) => card(it, g, i)).join('')
        : '<div class="gold-empty">' + ic('heart') + '<p>아직 마음에 담은 부적이 없습니다.<br>마음에 드는 부적의 하트를 눌러 담아 보세요.</p></div>') +
      '<div class="gold-empty" id="goldNoResult" style="display:none">' + ic('search') + '<p>찾으시는 부적이 보이지 않습니다. 다른 말로 찾아 보세요.</p></div></div>' +
      '<div class="card gold-buy"><h3 class="h3">실물 부적 구입 안내</h3><p class="body" style="color:var(--ink-2)">황금부적을 실물로 소장하실 수 있는 구입 안내를 준비하고 있습니다. 준비가 되는 대로 이곳에서 알려 드리겠습니다.</p><button class="btn btn--gold wide" style="margin-top:10px" data-act="gold-buy">' + ic('sparkle', 'ic--s') + ' 구입 안내 보기</button></div>' +
      '<p class="cap" style="text-align:center">부적을 누르면 크게 감상하고, 정성을 담아 태워 올리는 미리보기도 하실 수 있습니다. 감상은 무료이고, 기도는 구입 시 시작할 수 있습니다.</p>' +
      '</main>' + tabbar('tal') + '</div>';
  };

  S.golddetail = function (st) {
    const g = G(st), it = item(g.sel), fav = g.fav.indexOf(it.n) >= 0;
    const others = ITEMS.filter(x => x.cat === it.cat && x.n !== it.n);
    return '<div class="screen gold-wrap">' + appbar({ back: true, eyebrow: '황금부적 · ' + catName(it.cat), title: it.name }) +
      '<main class="content" style="gap:12px">' +
      '<section class="gold-stage"><canvas class="gold-fx" data-gold-fx></canvas><div class="halo"></div><div class="ring"></div><div class="ring r2"></div>' + sparks(14) +
      '<div class="gold-flip" id="goldFlip" role="button" tabindex="0" aria-label="부적 돌려 보기"><div class="gold-flip-in">' +
      '<div class="gold-face"><img src="' + IMG(it.n) + '" alt="' + esc(it.name) + '" draggable="false"><span class="shine"></span><span class="sweep"></span></div>' +
      '<div class="gold-face gold-face--back"><span class="pill pill--gold">' + catName(it.cat) + '</span><div class="big">' + esc(it.name) + '</div><p class="cap">' + esc(it.desc) + '</p><p class="cap">마음을 모아 정성껏 기원해 보세요.<br>다시 누르면 앞면으로 돌아옵니다.</p></div>' +
      '</div></div>' +
      '<p class="cap" style="position:relative;z-index:1;text-align:center;color:#E6D9FF;margin-top:14px">부적을 눌러 뒤집고, 손가락으로 끌어 돌려 보세요. 빛이 따라 움직입니다</p></section>' +
      '<div class="card"><h3 class="h3">' + esc(it.name) + '</h3><p class="body" style="color:var(--ink-2)">' + esc(it.desc) + '</p>' +
      '<p class="cap" style="margin-top:6px">효능을 보장하는 부적이 아니라, 정성을 모아 기원하는 마음을 담는 부적입니다.</p></div>' +
      (prayAccess(st) ? '<div class="card gold-pray"><span class="pill pill--gold">' + ic('flame', 'ic--xs') + ' 기도문</span><h3 class="h3" style="margin-top:8px">' + esc(prayerOf(it)[0]) + '</h3>' +
      '<p class="body gold-pray-text">' + esc(prayerOf(it)[1]) + '</p>' +
      '<p class="cap" style="margin-top:8px">오늘의 기도문구에 자신의 기도내용을 더해, 화면을 보며 7분간 같은 내용을 반복해 읊조리면 기도가 완성됩니다.</p>' +
      '<button class="btn btn--gold wide" style="margin-top:10px" data-act="gold-pray" data-n="' + it.n + '">' + ic('flame', 'ic--s') + ' 7분 기도 시작하기</button></div>'
      : '<div class="card gold-pray"><span class="pill pill--gold">' + ic('lock', 'ic--xs') + ' 기도문</span><h3 class="h3" style="margin-top:8px">기도는 구입 시 시작할 수 있어요</h3>' +
      '<p class="body">기도문과 7분 기도는 부적을 구입하시면 열려요. 구입 기능은 준비 중이라 지금은 구입할 수 없어요.</p>' +
      '<button class="btn btn--gold wide" style="margin-top:10px" data-act="gold-buy" data-n="' + it.n + '">' + ic('sparkle', 'ic--s') + ' 구입 안내 보기</button></div>') +
      '<div class="card gold-buy"><h3 class="h3">실물 부적 구입</h3><p class="body" style="color:var(--ink-2)">이 부적을 실물로 소장하고 싶으신 분들을 위한 구입 안내를 준비하고 있습니다.</p>' +
      '<button class="btn btn--gold wide" style="margin-top:10px" data-act="gold-buy" data-n="' + it.n + '">' + ic('sparkle', 'ic--s') + ' 구입 안내 보기</button></div>' +
      '<div class="gold-actions">' +
      '<button class="btn btn--gold wide" data-act="gold-burn" data-n="' + it.n + '">' + ic('flame', 'ic--s') + ' 정성 담아 태워 올리기</button>' +
      '<button class="btn btn--secondary" data-act="gold-fav" data-n="' + it.n + '">' + ic('heart', 'ic--s') + (fav ? ' 담기 해제' : ' 마음에 담기') + '</button>' +
      '<button class="btn btn--secondary" data-act="gold-flipbtn">' + ic('refresh', 'ic--s') + ' 뒤집어 감상하기</button></div>' +
      (others.length ? '<div><div class="section-head"><h3 class="h3">같은 기원을 담은 부적</h3></div><div class="gold-recent">' +
        others.map(x => '<button data-act="gold-open" data-n="' + x.n + '"><img src="' + IMG(x.n) + '" alt="" loading="lazy" draggable="false"><span>' + esc(x.name) + '</span></button>').join('') + '</div></div>' : '') +
      '</main>' + tabbar('tal') + '</div>';
  };


  /* 오늘의 기도 — 기도문구를 보며 7분간 반복 읊조리는 화면 */
  S.goldpray = function (st) {
    const g = G(st), it = g.praySel ? item(g.praySel) : todayItem(), pr = prayerOf(it);
    if (!prayAccess(st)) {
      return '<div class="screen gold-wrap">' + appbar({ back: true, eyebrow: '오늘의 기도', title: '7분 기도' }) +
        '<main class="content content--center" style="justify-content:center;gap:12px;text-align:center"><h2 class="h2">기도는 구입 시 시작할 수 있어요</h2>' +
        '<p class="body" style="color:var(--ink-2)">부적을 구입하시면 기도문과 7분 기도를 이용할 수 있어요. 구입 기능은 준비 중이라 지금은 구입할 수 없어요.</p></main>' +
        '<div class="cta"><button class="btn btn--gold wide" data-act="gold-buy">구입 안내 보기</button></div>' + tabbar('tal') + '</div>';
    }
    return '<div class="screen gold-wrap">' + appbar({ back: true, eyebrow: '오늘의 기도 · ' + esc(it.name), title: '7분 기도' }) +
      '<main class="content" style="gap:12px">' +
      '<section class="gold-stage gold-pray-stage"><canvas class="gold-fx" data-gold-fx></canvas><div class="halo"></div><div class="ring"></div>' + sparks(14) +
      '<img class="gold-pray-img" src="' + IMG(it.n) + '" alt="' + esc(it.name) + '" draggable="false">' +
      '<div class="gold-pray-ring" aria-hidden="true"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="54" class="gp-track"/><circle cx="60" cy="60" r="54" class="gp-bar" id="gpBar"/></svg>' +
      '<div class="gold-pray-time" id="gpTime">7:00</div></div>' +
      '<p class="cap" style="position:relative;z-index:1;text-align:center;color:#E6D9FF">기도문구를 보며 같은 내용을 천천히 반복해 읊조려 보세요.<br>7분이 지나면 오늘의 기도가 완성됩니다.</p></section>' +
      '<div class="card gold-pray"><span class="pill pill--gold">' + ic('flame', 'ic--xs') + ' 오늘의 기도문구</span><h3 class="h3" style="margin-top:8px">' + esc(pr[0]) + '</h3>' +
      '<p class="body gold-pray-text gold-pray-text--big">' + esc(pr[1]) + '</p></div>' +
      '<div class="card"><h3 class="h3">나의 기도내용 더하기</h3><p class="cap" style="margin:4px 0 8px">오늘의 기도문구에 자신의 기도내용을 추가해서 함께 기도해 보세요.</p>' +
      '<textarea id="gpWish" class="gold-pray-wish" rows="3" placeholder="예: 우리 가족이 건강하고, 하는 일이 순조롭게 풀리기를 기원합니다" aria-label="나의 기도내용">' + esc(g.prayWish) + '</textarea></div>' +
      '<div class="gold-pray-done" id="gpDone" style="display:none">' + ic('sparkle', 'ic--s') + ' 7분 기도가 완성되었습니다. 당신의 정성이 하늘에 올라갔습니다.</div>' +
      '<div class="gold-actions"><button class="btn btn--gold wide" id="gpToggle">' + ic('flame', 'ic--s') + ' 기도 시작</button>' +
      '<button class="btn btn--secondary" id="gpReset">처음부터</button>' +
      '<button class="btn btn--secondary" data-act="gold-pray-back">부적으로 돌아가기</button></div>' +
      '</main>' + tabbar('tal') + '</div>';
  };

  /* 홈 카드 */
  X.home.push(function (st) {
    const g = G(st), t = todayItem();
    return '<div class="card card--gold card--tap" style="width:100%;flex-direction:row;align-items:center;gap:12px;text-align:left" data-go="gold" role="button" tabindex="0">' +
      '<img src="' + IMG(t.n) + '" alt="" width="54" height="54" style="width:54px;height:54px;object-fit:cover;border-radius:12px;flex:none;box-shadow:0 8px 18px rgba(107,74,0,.3)">' +
      '<div class="row-main"><div class="row-title">황금부적 컬렉션 15종</div><div class="row-sub" style="color:var(--gold-ink)">오늘의 부적 · ' + esc(t.name) + ' · ' + g.seen.length + '/15종 만남</div></div>' + ic('chevR', 'ic--s') + '</div>';
  });

  Object.assign(X.acts, {
    'gold-cat': el => { G(A().state()).cat = el.dataset.cat; A().render(); },
    'gold-open': el => {
      const st = A().state(), g = G(st), n = +el.dataset.n || 1;
      g.sel = n;
      if (g.seen.indexOf(n) < 0) g.seen.push(n);
      g.recent = [n].concat(g.recent.filter(x => x !== n)).slice(0, 8);
      A().save(); A().go('golddetail');
    },
    'gold-fav': el => {
      const st = A().state(), g = G(st), n = +el.dataset.n;
      const i = g.fav.indexOf(n);
      if (i >= 0) { g.fav.splice(i, 1); A().toast('마음에 담은 부적에서 뺐습니다', 'heart'); }
      else { g.fav.push(n); A().toast('마음에 담았습니다', 'heart'); }
      A().save(); A().render();
    },
    'gold-random': () => {
      const st = A().state(), g = G(st);
      let n = 1 + Math.floor(Math.random() * ITEMS.length);
      if (n === todayItem().n) n = n % ITEMS.length + 1;
      g.sel = n;
      if (g.seen.indexOf(n) < 0) g.seen.push(n);
      g.recent = [n].concat(g.recent.filter(x => x !== n)).slice(0, 8);
      A().save(); A().go('golddetail'); A().toast('인연의 황금부적을 뽑았습니다', 'sparkle');
    },
    'gold-flipbtn': () => { if (window.__goldFlipToggle) window.__goldFlipToggle(); },
    'gold-burn': el => {
      const it = item(+el.dataset.n), st = A().state(), g = G(st);
      if (window.ATTal && window.ATTal.burnPreview) {
        window.ATTal.burnPreview(IMG(it.n), it.name, () => { A().render(); });
      } else A().toast('연소 효과를 불러오지 못했습니다', 'info');
    },
    'gold-pray': el => { const st = A().state(), g = G(st); if (!prayAccess(st)) { A().toast('기도는 부적을 구입하시면 시작할 수 있어요 · 구입 준비 중', 'lock'); return; } g.praySel = +el.dataset.n || 1; A().save(); A().go('goldpray'); },
    'gold-today-pray': () => { const st = A().state(), g = G(st); if (!prayAccess(st)) { A().toast('기도는 부적을 구입하시면 시작할 수 있어요 · 구입 준비 중', 'lock'); return; } g.praySel = todayItem().n; A().save(); A().go('goldpray'); },
    'gold-back': () => { const st = A().state(); st.history = st.history.filter(r => r !== 'golddetail' && r !== 'goldpray'); st.route = 'gold'; A().render(); },
    'gold-pray-back': () => { const st = A().state(); st.history = st.history.filter(r => r !== 'goldpray'); st.route = 'golddetail'; A().render(); },
    'gold-buy': () => {
      if (A().sheet) A().sheet('실물 부적 구입 안내', '실물 황금부적 구입은 아직 준비 중입니다. 실제 결제 연동이 완료되면 이곳에서 안내해 드리겠습니다. 지금은 컬렉션 부적을 무료로 감상하실 수 있고, 기도는 구입 시 시작할 수 있습니다.', '확인', () => {});
      else A().toast('구입 준비 중입니다', 'info');
    },
  });

  /* ---------- 모션: 파티클 캔버스 · 3D 틸트 · 자이로 · 패럴랙스 · 검색 ---------- */
  let raf = 0, gyroBound = false;
  function particles(phone) {
    cancelAnimationFrame(raf);
    const cvs = phone.querySelectorAll('canvas[data-gold-fx]');
    if (!cvs.length) return;
    const calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const layers = Array.from(cvs).map(cv => {
      const r = cv.parentElement.getBoundingClientRect();
      cv.width = Math.max(2, r.width); cv.height = Math.max(2, r.height);
      const n = calm ? 26 : 64;
      return {
        cv, ctx: cv.getContext('2d'),
        ps: Array.from({ length: n }, () => ({
          x: Math.random() * cv.width, y: Math.random() * cv.height,
          r: 0.8 + Math.random() * 2.4, vy: -(0.14 + Math.random() * 0.5),
          vx: (Math.random() - 0.5) * 0.24, ph: Math.random() * 6.28, sp: 0.008 + Math.random() * 0.02
        }))
      };
    });
    let t = 0;
    (function loop() {
      if (!document.body.contains(phone) || !phone.querySelector('canvas[data-gold-fx]')) return;
      t++;
      layers.forEach(L => {
        const { ctx, cv } = L;
        ctx.clearRect(0, 0, cv.width, cv.height);
        L.ps.forEach(p => {
          p.y += p.vy; p.x += p.vx + Math.sin(t * p.sp + p.ph) * 0.22;
          if (p.y < -6) { p.y = cv.height + 6; p.x = Math.random() * cv.width; }
          if (p.x < -6) p.x = cv.width + 6; if (p.x > cv.width + 6) p.x = -6;
          const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * p.sp * 2 + p.ph));
          const grd = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 4);
          grd.addColorStop(0, 'rgba(255,246,222,' + (0.95 * tw) + ')');
          grd.addColorStop(0.4, 'rgba(255,214,110,' + (0.55 * tw) + ')');
          grd.addColorStop(1, 'rgba(233,185,73,0)');
          ctx.fillStyle = grd;
          ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 4, 0, 6.29); ctx.fill();
        });
      });
      raf = requestAnimationFrame(loop);
    })();
  }
  function tilt(phone) {
    /* 카드: 포인터/터치 틸트 (등장 애니메이션 종료 후 transform 이 살아나도록 CSS fill 조정) */
    phone.querySelectorAll('.gold-card').forEach(el => {
      let rafT = 0;
      const move = (cx, cy) => {
        const r = el.getBoundingClientRect();
        const px = Math.max(0, Math.min(1, (cx - r.left) / r.width)), py = Math.max(0, Math.min(1, (cy - r.top) / r.height));
        el.style.setProperty('--mx', (px * 100) + '%');
        el.style.setProperty('--my', (py * 100) + '%');
        cancelAnimationFrame(rafT);
        rafT = requestAnimationFrame(() => {
          el.style.transition = 'transform .12s ease-out';
          el.style.transform = 'perspective(700px) rotateY(' + ((px - 0.5) * 22).toFixed(2) + 'deg) rotateX(' + ((0.5 - py) * 18).toFixed(2) + 'deg) translateY(-4px) scale(1.02)';
        });
      };
      const reset = () => { el.style.transition = 'transform .45s cubic-bezier(.2,.9,.3,1.3)'; el.style.transform = ''; };
      el.addEventListener('pointermove', e => move(e.clientX, e.clientY));
      el.addEventListener('pointerdown', e => move(e.clientX, e.clientY));
      el.addEventListener('pointerleave', reset);
      el.addEventListener('pointerup', reset);
      el.addEventListener('touchmove', e => { const t = e.touches[0]; if (t) move(t.clientX, t.clientY); }, { passive: true });
      el.addEventListener('touchend', reset);
    });
    /* 상세 부적: 드래그로 3D 회전 + 관성 + 놓으면 천천히 자동 회전, 탭하면 뒤집기 */
    const flip = phone.querySelector('#goldFlip');
    if (flip) {
      const inner = flip.querySelector('.gold-flip-in');
      let ry = 0, rx = 0, vy = 0, dragging = false, moved = 0, lx = 0, ly = 0, lastT = 0, idle = 0;
      const calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const apply = () => {
        const base = flip.classList.contains('is-flipped') ? 180 : 0;
        inner.style.transform = 'rotateY(' + (base + ry).toFixed(2) + 'deg) rotateX(' + rx.toFixed(2) + 'deg)';
        inner.style.setProperty('--mx', (50 + Math.max(-42, Math.min(42, ry * 1.4))) + '%');
        inner.style.setProperty('--my', (50 - Math.max(-42, Math.min(42, rx * 1.6))) + '%');
      };
      inner.style.transition = 'none';
      flip.style.touchAction = 'pan-y';
      flip.addEventListener('pointerdown', e => { dragging = true; moved = 0; lx = e.clientX; ly = e.clientY; vy = 0; idle = 0; try { flip.setPointerCapture(e.pointerId); } catch (err) {} });
      flip.addEventListener('pointermove', e => {
        if (!dragging) return;
        const dx = e.clientX - lx, dy = e.clientY - ly; lx = e.clientX; ly = e.clientY;
        moved += Math.abs(dx) + Math.abs(dy);
        ry += dx * 0.55; rx = Math.max(-32, Math.min(32, rx - dy * 0.35)); vy = dx * 0.55;
        apply();
      });
      let downAt = 0;
      flip.addEventListener('pointerdown', () => { downAt = Date.now(); });
      const toggleFlip = () => {
        flip.classList.toggle('is-flipped');
        ry = 0; rx = 0; vy = 0; idle = 0;
        inner.style.transition = 'transform .95s cubic-bezier(.25,.85,.3,1.18)';   // 확실히 체감되는 3D 뒤집기
        apply();
        setTimeout(() => { inner.style.transition = 'none'; }, 980);
      };
      window.__goldFlipToggle = toggleFlip;
      const endDrag = e => {
        const wasDrag = moved > 14;
        dragging = false; idle = 0;
        if (!wasDrag && Date.now() - downAt < 450) toggleFlip();   // 짧은 탭 = 뒤집기 (click 이벤트와 무관하게 보장)
        moved = 0;
      };
      flip.addEventListener('pointerup', endDrag);
      flip.addEventListener('pointercancel', () => { dragging = false; moved = 0; });
      /* 관성 + 자동 회전 루프 */
      (function spin(now) {
        if (!document.body.contains(flip)) return;
        if (!dragging) {
          if (Math.abs(vy) > 0.05) { ry += vy; vy *= 0.94; rx *= 0.96; apply(); }
          else if (!calm && now - lastT > 16) {
            idle++;
            if (idle > 90) { ry = Math.sin(now / 1400) * 16; rx = Math.sin(now / 1900) * 6; apply(); }  // 가만히 두면 천천히 흔들리며 빛남
          }
        }
        lastT = now;
        requestAnimationFrame(spin);
      })(performance.now());
    }
    /* 자이로: 기기 기울임으로 상세 부적 빛 이동 (권한이 필요한 기기는 조용히 건너뜀) */
    if (!gyroBound && window.DeviceOrientationEvent) {
      gyroBound = true;
      window.addEventListener('deviceorientation', e => {
        const f = A().phone.querySelector('#goldFlip .gold-flip-in');
        if (!f || e.gamma == null) return;
        const gx = Math.max(-1, Math.min(1, e.gamma / 32)), gy = Math.max(-1, Math.min(1, ((e.beta || 45) - 45) / 32));
        f.style.setProperty('--mx', (50 + gx * 42) + '%');
        f.style.setProperty('--my', (50 + gy * 42) + '%');
      });
    }
  }
  function parallax(phone) {
    const content = phone.querySelector('.content'), hero = phone.querySelector('.gold-hero-in'), stage = phone.querySelector('.gold-stage .gold-flip');
    if (!content || (!hero && !stage)) return;
    content.addEventListener('scroll', () => {
      const y = content.scrollTop;
      if (hero) hero.style.transform = 'translateY(' + Math.min(26, y * 0.16) + 'px)';
      if (stage) stage.style.translate = '0 ' + Math.min(20, y * 0.1) + 'px';
    }, { passive: true });
  }
  function search(phone, st) {
    const inp = phone.querySelector('#goldQ');
    if (!inp) return;
    const apply = () => {
      const q = inp.value.trim().toLowerCase(); G(st).q = inp.value; A().save();
      let shown = 0;
      phone.querySelectorAll('#goldGrid .gold-card').forEach(c => {
        const on = !q || (c.dataset.search || '').indexOf(q) >= 0;
        c.style.display = on ? '' : 'none'; if (on) shown++;
      });
      const none = phone.querySelector('#goldNoResult');
      if (none) none.style.display = shown ? 'none' : '';
    };
    inp.addEventListener('input', apply);
    if (inp.value) apply();
  }
  const after = (st, phone) => { particles(phone); tilt(phone); parallax(phone); search(phone, st); };
  X.after.gold = after;
  X.after.golddetail = after;
  X.leave.gold = () => cancelAnimationFrame(raf);
  X.leave.golddetail = () => cancelAnimationFrame(raf);


  /* 뒤로가기: 부적 상세/기도에서 누르면 목록(상세)으로 — 앱 종료 아님 */
  X.back.push(function (st) {
    if (st.route === 'golddetail') { st.history = st.history.filter(r => r !== 'golddetail' && r !== 'goldpray'); st.route = 'gold'; A().render(); return true; }
    if (st.route === 'goldpray') { st.history = st.history.filter(r => r !== 'goldpray'); st.route = 'golddetail'; A().render(); return true; }
    return false;
  });
  /* 앱 내 뒤로 버튼도 같은 규칙으로 (appbar의 data-act 교체) */
  function fixBackBtn(phone, act) {
    const b = phone.querySelector('.appbar [data-act="back"]');
    if (b) b.dataset.act = act;
  }
  /* 7분 기도 타이머 */
  let prayInt = 0;
  function prayTimer(phone, st) {
    const timeEl = phone.querySelector('#gpTime'), bar = phone.querySelector('#gpBar'),
      btn = phone.querySelector('#gpToggle'), reset = phone.querySelector('#gpReset'),
      done = phone.querySelector('#gpDone'), wish = phone.querySelector('#gpWish');
    if (!timeEl || !btn) return;
    const TOTAL = 7 * 60, CIRC = 2 * Math.PI * 54;
    let left = TOTAL, running = false, endAt = 0;
    if (bar) { bar.style.strokeDasharray = CIRC; bar.style.strokeDashoffset = CIRC; }
    const draw = () => {
      const m = Math.floor(left / 60), sec = left % 60;
      timeEl.textContent = m + ':' + String(sec).padStart(2, '0');
      if (bar) bar.style.strokeDashoffset = CIRC * (left / TOTAL);
    };
    const stop = () => { running = false; clearInterval(prayInt); prayInt = 0; };
    const finish = () => {
      stop(); left = 0; draw();
      btn.innerHTML = '다시 기도하기';
      if (done) done.style.display = '';
      A().toast('7분 기도가 완성되었습니다', 'sparkle');
      if (A().cheerBurst) A().cheerBurst(2600);
    };
    btn.addEventListener('click', () => {
      if (running) { stop(); btn.innerHTML = '이어서 기도하기'; return; }
      if (left <= 0) { left = TOTAL; if (done) done.style.display = 'none'; }
      running = true; endAt = Date.now() + left * 1000;
      btn.innerHTML = '일시정지';
      clearInterval(prayInt);
      prayInt = setInterval(() => {
        left = Math.max(0, Math.round((endAt - Date.now()) / 1000));
        draw();
        if (left <= 0) finish();
      }, 250);
    });
    if (reset) reset.addEventListener('click', () => { stop(); left = TOTAL; draw(); btn.innerHTML = '기도 시작'; if (done) done.style.display = 'none'; });
    if (wish) wish.addEventListener('input', () => { G(st).prayWish = wish.value; A().save(); });
    draw();
  }
  const afterPray = (st, phone) => { particles(phone); fixBackBtn(phone, 'gold-pray-back'); prayTimer(phone, st); };
  X.after.goldpray = afterPray;
  X.leave.goldpray = () => { cancelAnimationFrame(raf); clearInterval(prayInt); prayInt = 0; };
  const afterDetail = X.after.golddetail;
  X.after.golddetail = (st, phone) => { afterDetail(st, phone); fixBackBtn(phone, 'gold-back'); };

  /* 일초선생 프로필 클릭 시 전체사진 보기 */
  if (!window.__dosaProfileBound) {
    window.__dosaProfileBound = true;
    document.addEventListener('click', e => {
      const img = e.target.closest && e.target.closest('.dosa-face, .dosa-hero-img');
      if (!img) return;
      const phone = A().phone || document.body;
      const old = phone.querySelector('.dosa-full-ov'); if (old) old.remove();
      const ov = document.createElement('div');
      ov.className = 'dosa-full-ov'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', '일초선생 전체사진');
      ov.innerHTML = '<img src="img/dosa-full.webp" alt="일초선생 전체사진"><div class="dosa-full-name">일초선생</div><button class="dosa-full-close" aria-label="닫기">닫기</button>';
      ov.addEventListener('click', () => ov.remove());
      phone.appendChild(ov);
    });
  }

  window.ATGOLD = { items: ITEMS, cats: CATS, today: todayItem, state: G };
})();
