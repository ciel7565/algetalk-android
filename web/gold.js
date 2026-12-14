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
    ['home', '가정·평안'], ['ward', '액운소멸'], ['fame', '인기·관계'], ['fav', '즐겨찾기']
  ];
  const catName = k => (CATS.find(c => c[0] === k) || CATS[0])[1];

  /* 이름은 첨부 스크린샷 표기 그대로 */
  const ITEMS = [
    { n: 1, name: '사업번창·금옥만당 재신부', cat: 'wealth', desc: '사업이 번창하고 집안에 재물이 가득하기를 기원하는 부적이에요.', kw: '사업 재물 금옥만당 재신 돈 장사' },
    { n: 2, name: '관우 여의 재원광진부', cat: 'wealth', desc: '관우의 기운으로 재원의 문이 활짝 열리기를 기원하는 부적이에요.', kw: '관우 재물 재원광진 돈 사업' },
    { n: 3, name: '10조원 적갑부(황금노적가리부적)', cat: 'wealth', desc: '황금 노적가리처럼 재물이 산더미로 쌓이기를 기원하는 부적이에요.', kw: '적갑 황금 노적가리 재물 부자 호랑이' },
    { n: 4, name: '장원급제부적 합격·승진 취업', cat: 'exam', desc: '시험 합격과 승진, 좋은 취업 소식을 기원하는 부적이에요.', kw: '장원급제 합격 승진 취업 시험 말' },
    { n: 5, name: '팔만사천조왕성부(가정의 일체 탈 소멸·무량대복부)', cat: 'home', desc: '가정의 모든 탈이 사라지고 큰 복이 가득하기를 기원하는 부적이에요.', kw: '조왕성 가정 탈 소멸 무량대복 가화만사성' },
    { n: 6, name: '대인관계 원만부적', cat: 'fame', desc: '사람들과의 관계가 둥글고 원만해지기를 기원하는 부적이에요.', kw: '대인관계 원만 사람 인연 호랑이 토끼' },
    { n: 7, name: '질병소멸 가내평안부', cat: 'health', desc: '질병이 물러가고 집안이 평안하기를 기원하는 부적이에요.', kw: '질병소멸 가내평안 건강 장수 거북' },
    { n: 8, name: '수복강녕장수부', cat: 'health', desc: '오래오래 건강하고 복되게 살기를 기원하는 부적이에요.', kw: '수복강녕 장수 건강 학 복' },
    { n: 9, name: '가운번성번창부', cat: 'home', desc: '집안의 운이 번성하고 번창하기를 기원하는 부적이에요.', kw: '가운 번성 번창 가정 행복' },
    { n: 10, name: '문서체결 인수부', cat: 'wealth', desc: '계약과 문서 일이 순조롭게 성사되기를 기원하는 부적이에요.', kw: '문서체결 인수 계약 문서 성사' },
    { n: 11, name: '삼재액운 소멸부', cat: 'ward', desc: '삼재와 액운이 사라지고 무탈하기를 기원하는 부적이에요.', kw: '삼재 액운 소멸 무탈' },
    { n: 12, name: '관재구설 시비 소멸부', cat: 'ward', desc: '관재와 구설, 시비가 조용히 사라지기를 기원하는 부적이에요.', kw: '관재구설 시비 소멸 소송 다툼' },
    { n: 13, name: '대중인기 구독자수 무량증가부', cat: 'fame', desc: '많은 사람에게 사랑받고 구독자가 늘어나기를 기원하는 부적이에요.', kw: '대중인기 구독자 인기 유튜버 무량증가' },
    { n: 14, name: '학업성취부', cat: 'exam', desc: '공부가 잘되고 학업에서 좋은 성과를 기원하는 부적이에요.', kw: '학업성취 공부 세종 한국어 시험' },
    { n: 15, name: '복돼지 사업번창부', cat: 'wealth', desc: '복돼지처럼 복이 들어오고 사업이 번창하기를 기원하는 부적이에요.', kw: '복돼지 사업번창 재물 복 돈' }
  ];
  const item = n => ITEMS.find(i => i.n === n) || ITEMS[0];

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
      (seen ? '<span class="gold-seen">봤어요</span>' : '') +
      '<button class="gold-fav' + (fav ? ' is-on' : '') + '" data-act="gold-fav" data-n="' + it.n + '" aria-label="즐겨찾기 ' + (fav ? '해제' : '추가') + '">' + ic('heart', 'ic--s') + '</button>' +
      '<div class="nm">' + esc(it.name) + '</div><div class="ct">' + catName(it.cat) + (g.burned[it.n] ? ' · 태워 올림 ' + g.burned[it.n] + '회' : '') + '</div></div>';
  }

  S.gold = function (st) {
    const g = G(st), t = todayItem();
    const list = ITEMS.filter(it => g.cat === 'all' ? true : g.cat === 'fav' ? g.fav.indexOf(it.n) >= 0 : it.cat === g.cat);
    const pct = Math.round(g.seen.length / ITEMS.length * 100);
    const recent = g.recent.slice(0, 8).map(n => item(n));
    return '<div class="screen gold-wrap">' + appbar({ back: true, eyebrow: '알지톡 컬렉션', title: '황금부적 컬렉션' }) +
      '<main class="content" style="gap:12px">' +
      '<section class="gold-hero"><div class="rays"></div><canvas class="gold-fx" data-gold-fx></canvas>' + sparks(10) +
      '<div class="gold-hero-in"><div class="gold-today"><div class="gold-flip"><div class="gold-flip-in"><div class="gold-face"><img src="' + IMG(t.n) + '" alt="오늘의 부적 ' + esc(t.name) + '" draggable="false"></div></div></div></div>' +
      '<div style="flex:1;min-width:0"><span class="pill pill--gold">' + ic('sparkle', 'ic--xs') + ' 오늘의 부적</span>' +
      '<h2>' + esc(t.name) + '</h2><p class="cap">' + esc(t.desc) + '</p>' +
      '<div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap"><button class="btn btn--gold btn--sm" data-act="gold-open" data-n="' + t.n + '">열어 보기</button>' +
      '<button class="btn btn--sm" style="background:rgba(255,255,255,.14);color:#FFEFC0" data-act="gold-random">' + ic('refresh', 'ic--xs') + ' 다른 부적 뽑기</button></div></div></div>' +
      '<div style="position:relative;z-index:1;margin-top:12px"><div class="section-head"><span class="cap" style="color:#FFEFC0;font-weight:800">컬렉션 진행도 ' + g.seen.length + ' / ' + ITEMS.length + '종</span><span class="cap" style="color:#E6D9FF">' + pct + '%</span></div>' +
      '<div class="gold-prog"><i style="width:' + pct + '%"></i></div>' +
      (pct >= 100 ? '<p class="cap" style="color:#FFE9A8;margin-top:6px">15종을 모두 만났어요. 황금부적 컬렉션 완성!</p>' : '') + '</div></section>' +
      '<label class="gold-search">' + ic('search', 'ic--s') + '<input id="goldQ" type="search" placeholder="부적 이름·소원으로 검색 (예: 합격, 재물)" value="' + esc(g.q) + '" aria-label="부적 검색"></label>' +
      '<div class="chips chips--scroll" role="group" aria-label="부적 카테고리">' +
      CATS.map(c => '<button class="chip' + (g.cat === c[0] ? ' is-on' : '') + '" data-act="gold-cat" data-cat="' + c[0] + '">' + c[1] + (c[0] === 'fav' && g.fav.length ? ' ' + g.fav.length : '') + '</button>').join('') + '</div>' +
      (recent.length ? '<div><div class="section-head"><h3 class="h3">최근 본 부적</h3></div><div class="gold-recent">' +
        recent.map(it => '<button data-act="gold-open" data-n="' + it.n + '"><img src="' + IMG(it.n) + '" alt="" loading="lazy" draggable="false"><span>' + esc(it.name) + '</span></button>').join('') + '</div></div>' : '') +
      '<div class="gold-grid" id="goldGrid">' +
      (list.length ? list.map((it, i) => card(it, g, i)).join('')
        : '<div class="gold-empty">' + ic('heart') + '<p>아직 즐겨찾기한 부적이 없어요.<br>마음에 드는 부적의 하트를 눌러 보세요.</p></div>') +
      '<div class="gold-empty" id="goldNoResult" style="display:none">' + ic('search') + '<p>검색 결과가 없어요. 다른 말로 찾아 보세요.</p></div></div>' +
      '<p class="cap" style="text-align:center">부적을 누르면 크게 보고, 태워 올리는 미리보기도 할 수 있어요. 전부 무료예요.</p>' +
      '</main>' + tabbar('tal') + '</div>';
  };

  S.golddetail = function (st) {
    const g = G(st), it = item(g.sel), fav = g.fav.indexOf(it.n) >= 0;
    const others = ITEMS.filter(x => x.cat === it.cat && x.n !== it.n);
    return '<div class="screen gold-wrap">' + appbar({ back: true, eyebrow: '황금부적 · ' + catName(it.cat), title: it.name }) +
      '<main class="content" style="gap:12px">' +
      '<section class="gold-stage"><canvas class="gold-fx" data-gold-fx></canvas><div class="halo"></div><div class="ring"></div><div class="ring r2"></div>' + sparks(14) +
      '<div class="gold-flip" id="goldFlip" role="button" tabindex="0" aria-label="부적 뒤집어 보기"><div class="gold-flip-in">' +
      '<div class="gold-face"><img src="' + IMG(it.n) + '" alt="' + esc(it.name) + '" draggable="false"><span class="shine"></span><span class="sweep"></span></div>' +
      '<div class="gold-face gold-face--back"><span class="pill pill--gold">' + catName(it.cat) + '</span><div class="big">' + esc(it.name) + '</div><p class="cap">' + esc(it.desc) + '</p><p class="cap">마음을 모아 기원해 보세요.<br>다시 누르면 앞면으로 돌아와요.</p></div>' +
      '</div></div>' +
      '<p class="cap" style="position:relative;z-index:1;text-align:center;color:#E6D9FF;margin-top:14px">부적을 눌러 뒤집고, 기울이면 빛이 따라 움직여요</p></section>' +
      '<div class="card"><h3 class="h3">' + esc(it.name) + '</h3><p class="body" style="color:var(--ink-2)">' + esc(it.desc) + '</p>' +
      '<p class="cap" style="margin-top:6px">' + (g.burned[it.n] ? '이 부적을 ' + g.burned[it.n] + '번 태워 올렸어요.' : '아직 태워 올린 적 없는 부적이에요.') + ' 효능을 보장하는 것이 아니라, 정성을 모아 기원하는 마음으로 함께해 주세요.</p></div>' +
      '<div class="gold-actions">' +
      '<button class="btn btn--gold wide" data-act="gold-burn" data-n="' + it.n + '">' + ic('flame', 'ic--s') + ' 이 부적 태워 올리기 (미리보기)</button>' +
      '<button class="btn btn--secondary" data-act="gold-fav" data-n="' + it.n + '">' + ic('heart', 'ic--s') + (fav ? ' 즐겨찾기 해제' : ' 즐겨찾기') + '</button>' +
      '<button class="btn btn--secondary" data-act="gold-flipbtn">' + ic('refresh', 'ic--s') + ' 뒤집어 보기</button>' +
      '<button class="btn btn--outline" data-act="gold-share" data-n="' + it.n + '">' + ic('share', 'ic--s') + ' 공유하기</button>' +
      '<button class="btn btn--outline" data-act="gold-save" data-n="' + it.n + '">' + ic('download', 'ic--s') + ' 이미지 저장</button></div>' +
      (others.length ? '<div><div class="section-head"><h3 class="h3">같은 기원의 부적</h3></div><div class="gold-recent">' +
        others.map(x => '<button data-act="gold-open" data-n="' + x.n + '"><img src="' + IMG(x.n) + '" alt="" loading="lazy" draggable="false"><span>' + esc(x.name) + '</span></button>').join('') + '</div></div>' : '') +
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
      if (i >= 0) { g.fav.splice(i, 1); A().toast('즐겨찾기에서 뺐어요', 'heart'); }
      else { g.fav.push(n); A().toast('즐겨찾기에 넣었어요', 'heart'); }
      A().save(); A().render();
    },
    'gold-random': () => {
      const st = A().state(), g = G(st);
      let n = 1 + Math.floor(Math.random() * ITEMS.length);
      if (n === todayItem().n) n = n % ITEMS.length + 1;
      g.sel = n;
      if (g.seen.indexOf(n) < 0) g.seen.push(n);
      g.recent = [n].concat(g.recent.filter(x => x !== n)).slice(0, 8);
      A().save(); A().go('golddetail'); A().toast('오늘의 인연 부적을 뽑았어요', 'sparkle');
    },
    'gold-flipbtn': () => { const f = A().phone.querySelector('#goldFlip'); if (f) f.classList.toggle('is-flipped'); },
    'gold-burn': el => {
      const it = item(+el.dataset.n), st = A().state(), g = G(st);
      if (window.ATTal && window.ATTal.burnPreview) {
        window.ATTal.burnPreview(IMG(it.n), it.name, () => {
          g.burned[it.n] = (g.burned[it.n] || 0) + 1; A().save(); A().render();
        });
      } else A().toast('연소 효과를 불러오지 못했어요', 'info');
    },
    'gold-share': el => {
      const it = item(+el.dataset.n);
      const text = '알지톡 황금부적 「' + it.name + '」 — ' + it.desc;
      if (navigator.share) navigator.share({ title: it.name, text: text }).catch(() => { });
      else if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(() => A().toast('공유 문구를 복사했어요', 'copy'), () => A().toast('복사하지 못했어요', 'info'));
      else A().toast('이 기기에서는 공유를 쓸 수 없어요', 'info');
    },
    'gold-save': el => {
      const it = item(+el.dataset.n), a = document.createElement('a');
      a.href = IMG(it.n); a.download = 'algetalk-gold-' + it.n + '.webp';
      document.body.appendChild(a); a.click(); a.remove();
      A().toast('부적 이미지를 저장했어요', 'download');
    }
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
    phone.querySelectorAll('.gold-card, .gold-flip').forEach(el => {
      const move = (cx, cy) => {
        const r = el.getBoundingClientRect();
        const px = (cx - r.left) / r.width, py = (cy - r.top) / r.height;
        el.style.setProperty('--mx', (px * 100) + '%');
        el.style.setProperty('--my', (py * 100) + '%');
        if (el.classList.contains('gold-card'))
          el.style.transform = 'perspective(700px) rotateY(' + ((px - 0.5) * 16).toFixed(2) + 'deg) rotateX(' + ((0.5 - py) * 14).toFixed(2) + 'deg) translateY(-3px)';
      };
      el.addEventListener('pointermove', e => move(e.clientX, e.clientY));
      el.addEventListener('pointerleave', () => { el.style.transform = ''; });
      el.addEventListener('touchmove', e => { const t = e.touches[0]; if (t) move(t.clientX, t.clientY); }, { passive: true });
      el.addEventListener('touchend', () => { el.style.transform = ''; });
    });
    const flip = phone.querySelector('#goldFlip');
    if (flip) flip.addEventListener('click', () => flip.classList.toggle('is-flipped'));
    /* 자이로: 기기 기울임으로 상세 부적 빛/각도 이동 (권한이 필요한 기기는 조용히 건너뜀) */
    if (!gyroBound && window.DeviceOrientationEvent) {
      gyroBound = true;
      window.addEventListener('deviceorientation', e => {
        const f = A().phone.querySelector('#goldFlip .gold-flip-in');
        if (!f || e.gamma == null) return;
        const gx = Math.max(-1, Math.min(1, e.gamma / 32)), gy = Math.max(-1, Math.min(1, ((e.beta || 45) - 45) / 32));
        f.style.setProperty('--mx', (50 + gx * 42) + '%');
        f.style.setProperty('--my', (50 + gy * 42) + '%');
        if (!f.parentElement.classList.contains('is-flipped'))
          f.style.transform = 'rotateY(' + (gx * 13).toFixed(2) + 'deg) rotateX(' + (-gy * 11).toFixed(2) + 'deg)';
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

  window.ATGOLD = { items: ITEMS, cats: CATS, today: todayItem, state: G };
})();
