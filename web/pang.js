/* 알지톡 알지팡 — 같은 그림 3개를 한 줄로 맞추는 60초 미니게임 (그림·규칙은 알지톡 것으로 새로 만들었다)

   규칙
   · 7×7 판, 그림 6가지. 이웃한 두 칸을 바꿔(밀기 또는 차례로 누르기) 3개 이상이 한 줄이 되면 터진다. 안 맞으면 되돌아간다.
   · 4개 한 줄 → 줄 폭탄(가로로 맞추면 가로줄, 세로로 맞추면 세로줄을 지운다) · 5개 이상 또는 ㄱ·ㅜ 모양 → 별 폭탄(둘레 3×3)
   · 터지면 위에서 새 그림이 떨어지고, 이어서 터지면 연쇄(콤보)마다 점수가 곱으로 오른다. 마지막 10초는 점수 2배.
   · 움직일 곳이 없으면 알아서 섞는다. 5초 동안 손을 대지 않으면 맞출 수 있는 곳을 알려 준다.
   · 하트 5개(20분에 1개 회복 · 광고로 1개 · 프리미엄은 무제한). 한 판에 하트 1개.

   상태  st.pang = { best, plays, h, hAt, last:{score,combo,at}, q:[서버로 올릴 점수] }
   판은 이 파일 안(G)에만 있다 — 게임 중에는 화면을 다시 그리지 않게 ATX.hold 로 막는다. */
(function () {
  'use strict';
  const AT = window.AT, X = window.ATX;
  if (!AT || !X) return;
  const S = AT.screens, ic = AT.ic, fmt = AT.fmt, appbar = AT.appbar, tabbar = AT.tabbar;
  const A = () => window.ATApp;
  const SIZE = 7, KINDS = 6, TIME = 60000, FEVER = 10000, HEART_MAX = 5, HEART_MS = 20 * 60000;
  const ICON = [
    '<path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4 6.1 20.5l1.2-6.5L2.5 9.4l6.6-.9z"/>',
    '<path d="M12 21s-7.5-4.6-9.3-9.4C1.3 7.8 3.6 4.5 7 4.5c2 0 3.6 1 5 2.8 1.4-1.8 3-2.8 5-2.8 3.4 0 5.7 3.3 4.3 7.1C19.5 16.4 12 21 12 21z"/>',
    '<path d="M12 2.5c3.4 4.4 6.5 7.9 6.5 11.5a6.5 6.5 0 0 1-13 0C5.5 10.4 8.6 6.9 12 2.5z"/>',
    '<circle cx="8.3" cy="8.3" r="4.1"/><circle cx="15.7" cy="8.3" r="4.1"/><circle cx="8.3" cy="15.7" r="4.1"/><circle cx="15.7" cy="15.7" r="4.1"/>',
    '<path d="M20.5 14.6A8.6 8.6 0 0 1 9.4 3.5a8.6 8.6 0 1 0 11.1 11.1z"/>',
    '<path d="M12 2.5l8.5 9.5-8.5 9.5L3.5 12z"/>'
  ];
  const NAME = ['별', '하트', '물방울', '클로버', '달', '보석'];
  const ms = n => window.AT_FAST_PANG ? 0 : n;
  const sleep = n => new Promise(r => setTimeout(r, ms(n)));
  const rnd = n => Math.floor(Math.random() * n);

  /* ---------- 상태 (하트 · 기록) ---------- */
  function P(st) {
    if (!st.pang || typeof st.pang !== 'object') st.pang = {};
    const p = st.pang;
    p.best = p.best | 0; p.plays = p.plays | 0;
    if (typeof p.h !== 'number') { p.h = HEART_MAX; p.hAt = 0; }
    if (!Array.isArray(p.q)) p.q = [];
    const now = Date.now();
    if (p.h >= HEART_MAX) { p.h = HEART_MAX; p.hAt = 0; }
    else {
      if (!p.hAt || p.hAt > now) p.hAt = now;                  // 시계를 뒤로 돌렸으면 지금부터 다시 센다
      const gain = Math.floor((now - p.hAt) / HEART_MS);
      if (gain > 0) { p.h = Math.min(HEART_MAX, p.h + gain); p.hAt = p.h >= HEART_MAX ? 0 : p.hAt + gain * HEART_MS; }
    }
    return p;
  }
  const premium = st => !!(st.user && st.user.premium);
  const nextHeart = p => { const s = Math.max(0, Math.ceil((p.hAt + HEART_MS - Date.now()) / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

  /* ---------- 판 계산 (화면과 무관 — 시험하기 쉽게 따로 둔다) ---------- */
  let uid = 1;
  const mk = k => ({ id: uid++, k: k, sp: '' });
  /* 한 줄로 3개 이상 이어진 곳을 모두 찾는다 → [{ cells:[[r,c]…], dir:'h'|'v', k }] */
  function runs(g) {
    const out = [];
    for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE;) {
      const t = g[r][c]; let e = c + 1;
      if (t) { while (e < SIZE && g[r][e] && g[r][e].k === t.k) e++; if (e - c >= 3) out.push({ dir: 'h', k: t.k, cells: Array.from({ length: e - c }, (_, i) => [r, c + i]) }); }
      c = e;
    }
    for (let c = 0; c < SIZE; c++) for (let r = 0; r < SIZE;) {
      const t = g[r][c]; let e = r + 1;
      if (t) { while (e < SIZE && g[e][c] && g[e][c].k === t.k) e++; if (e - r >= 3) out.push({ dir: 'v', k: t.k, cells: Array.from({ length: e - r }, (_, i) => [r + i, c]) }); }
      r = e;
    }
    return out;
  }
  const swapCells = (g, a, b) => { const t = g[a[0]][a[1]]; g[a[0]][a[1]] = g[b[0]][b[1]]; g[b[0]][b[1]] = t; };
  /* 바꾸면 맞춰지는 곳 하나 → [[r,c],[r,c]] 또는 null */
  function findMove(g) {
    for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) for (const d of [[0, 1], [1, 0]]) {
      const r2 = r + d[0], c2 = c + d[1]; if (r2 >= SIZE || c2 >= SIZE) continue;
      swapCells(g, [r, c], [r2, c2]); const hit = runs(g).length > 0; swapCells(g, [r, c], [r2, c2]);
      if (hit) return [[r, c], [r2, c2]];
    }
    return null;
  }
  function newBoard() {
    for (let tries = 0; tries < 200; tries++) {
      const g = [];
      for (let r = 0; r < SIZE; r++) {
        g.push([]);
        for (let c = 0; c < SIZE; c++) {
          let k, n = 0;
          do { k = rnd(KINDS); n++; } while (n < 20 && ((c >= 2 && g[r][c - 1].k === k && g[r][c - 2].k === k) || (r >= 2 && g[r - 1][c].k === k && g[r - 2][c].k === k)));
          g[r].push(mk(k));
        }
      }
      if (!runs(g).length && findMove(g)) return g;
    }
    throw new Error('pang board');
  }
  /* 맞춰진 줄 → 지울 칸과 새로 생길 폭탄. moved = 방금 바꾼 두 칸(폭탄이 생길 자리로 먼저 고른다) */
  function plan(g, rs, moved) {
    const key = c => c[0] * SIZE + c[1], clear = new Map(), make = [];
    const groups = [];                                         // 칸을 함께 쓰는 줄끼리 묶는다 (ㄱ·ㅜ 모양)
    rs.forEach(run => {
      const hit = groups.filter(gr => gr.k === run.k && gr.cells.some(c => run.cells.some(d => d[0] === c[0] && d[1] === c[1])));
      const merged = { k: run.k, runs: [run], cells: run.cells.slice() };
      hit.forEach(gr => { merged.runs = merged.runs.concat(gr.runs); gr.cells.forEach(c => { if (!merged.cells.some(d => d[0] === c[0] && d[1] === c[1])) merged.cells.push(c); }); groups.splice(groups.indexOf(gr), 1); });
      groups.push(merged);
    });
    groups.forEach(gr => {
      gr.cells.forEach(c => clear.set(key(c), c));
      const longest = gr.runs.reduce((a, b) => b.cells.length > a.cells.length ? b : a), cross = gr.runs.some(r => r.dir === 'h') && gr.runs.some(r => r.dir === 'v');
      const sp = cross || longest.cells.length >= 5 ? 'bomb' : longest.cells.length === 4 ? (longest.dir === 'h' ? 'row' : 'col') : '';
      if (!sp) return;
      let at = (moved || []).find(m => gr.cells.some(c => c[0] === m[0] && c[1] === m[1]));
      if (!at && cross) at = gr.cells.find(c => gr.runs.filter(r => r.cells.some(d => d[0] === c[0] && d[1] === c[1])).length > 1);
      if (!at) at = longest.cells[Math.floor(longest.cells.length / 2)];
      if (!g[at[0]][at[1]].sp) make.push({ at: at, sp: sp, k: gr.k });   // 이미 폭탄인 칸이면 그 폭탄이 터지고 새로 만들지 않는다
    });
    make.forEach(m => clear.delete(key(m.at)));
    /* 지워지는 폭탄은 터지면서 줄·둘레를 함께 지운다 (연쇄) */
    const queue = Array.from(clear.values()), fired = new Set();
    while (queue.length) {
      const c = queue.pop(), t = g[c[0]][c[1]];
      if (!t || !t.sp || fired.has(t.id)) continue;
      fired.add(t.id);
      const area = [];
      if (t.sp === 'row') for (let i = 0; i < SIZE; i++) area.push([c[0], i]);
      else if (t.sp === 'col') for (let i = 0; i < SIZE; i++) area.push([i, c[1]]);
      else for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) { const r = c[0] + dr, cc = c[1] + dc; if (r >= 0 && r < SIZE && cc >= 0 && cc < SIZE) area.push([r, cc]); }
      area.forEach(a => { if (!g[a[0]][a[1]] || clear.has(key(a)) || make.some(m => m.at[0] === a[0] && m.at[1] === a[1])) return; clear.set(key(a), a); queue.push(a); });
    }
    return { clear: Array.from(clear.values()), make: make, fired: fired.size };
  }
  /* 빈칸을 메운다: 위의 그림이 내려오고 맨 위에 새 그림이 생긴다 → 새로 생긴 [{t, r, c, from}] */
  function settle(g) {
    const born = [];
    for (let c = 0; c < SIZE; c++) {
      let w = SIZE - 1;
      for (let r = SIZE - 1; r >= 0; r--) if (g[r][c]) { if (r !== w) { g[w][c] = g[r][c]; g[r][c] = null; } w--; }
      for (let r = w, n = 1; r >= 0; r--, n++) { g[r][c] = mk(rnd(KINDS)); born.push({ t: g[r][c], r: r, c: c, from: -n }); }
    }
    return born;
  }
  function shuffle(g) {
    const all = []; g.forEach(row => row.forEach(t => all.push(t)));
    for (let tries = 0; tries < 60; tries++) {
      for (let i = all.length - 1; i > 0; i--) { const j = rnd(i + 1), t = all[i]; all[i] = all[j]; all[j] = t; }
      for (let i = 0; i < all.length; i++) g[Math.floor(i / SIZE)][i % SIZE] = all[i];
      if (!runs(g).length && findMove(g)) return true;
    }
    const fresh = newBoard(); for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) g[r][c] = fresh[r][c];
    return false;
  }

  /* ---------- 게임 (화면) ---------- */
  let G = null;                                               // 진행 중인 판: { g, score, combo, best, left, state, busy, sel, … }
  const playing = () => !!G && G.state === 'play';
  X.hold.push(playing);

  const boardEl = () => A().phone.querySelector('.pg-board');
  const place = (el, r, c) => { el.style.transform = 'translate(' + c * 100 + '%,' + r * 100 + '%)'; };
  function tileEl(t) {
    const el = document.createElement('div');
    el.className = 'pg-tile pg-k' + t.k + (t.sp ? ' sp-' + t.sp : ''); el.dataset.id = t.id;
    el.innerHTML = '<i style="position:relative"><svg viewBox="0 0 24 24" aria-hidden="true">' + ICON[t.k] + '</svg></i>';
    return el;
  }
  function mount() {                                           // 판을 다시 그린다 (게임 시작 · 화면이 다시 그려진 뒤)
    const b = boardEl(); if (!b || !G) return;
    b.querySelectorAll('.pg-tile').forEach(e => e.remove());
    G.els = new Map();
    G.g.forEach((row, r) => row.forEach((t, c) => { if (!t) return; const el = tileEl(t); place(el, r, c); b.appendChild(el); G.els.set(t.id, el); }));
    hud();
  }
  function hud() {
    const ph = A().phone, sc = ph.querySelector('#pgScore'), tb = ph.querySelector('#pgBar'), tt = ph.querySelector('#pgTime');
    if (!G) return;
    if (sc) sc.textContent = fmt(G.score);
    const left = Math.max(0, G.left);
    if (tb) { tb.style.transform = 'scaleX(' + (left / TIME).toFixed(4) + ')'; tb.parentNode.classList.toggle('is-low', left <= FEVER); }
    if (tt) tt.textContent = left <= FEVER && left > 0 ? '피버 ×2 · ' + Math.ceil(left / 1000) + '초' : Math.ceil(left / 1000) + '초';
  }
  function float(r, c, text) {
    const b = boardEl(); if (!b) return;
    const el = document.createElement('div'); el.className = 'pg-float'; el.textContent = text;
    el.style.left = ((c + 0.5) / SIZE * 100) + '%'; el.style.top = ((r + 0.5) / SIZE * 100) + '%';
    b.appendChild(el); setTimeout(() => el.remove(), 820);
  }
  function comboBadge(n) {
    const b = boardEl(); if (!b) return;
    const old = b.querySelector('.pg-combo'); if (old) old.remove();
    if (n < 2) return;
    const el = document.createElement('div'); el.className = 'pg-combo'; el.textContent = n + '연쇄!'; b.appendChild(el); setTimeout(() => el.remove(), 900);
  }
  function clearMarks() {
    const b = boardEl(); if (b) b.querySelectorAll('.is-sel,.is-hint').forEach(e => e.classList.remove('is-sel', 'is-hint'));
    if (G) { G.sel = null; clearTimeout(G.hintT); if (G.state === 'play') G.hintT = setTimeout(hint, 5000); }
  }
  function hint() {
    if (!playing() || G.busy) return;
    const m = findMove(G.g); if (!m) return;
    m.forEach(c => { const el = G.els.get(G.g[c[0]][c[1]].id); if (el) el.classList.add('is-hint'); });
  }

  /* 맞춰진 줄이 없어질 때까지: 터뜨리기 → 내려오기 → 다시 찾기 */
  async function resolve(game, moved) {
    let chain = 0;
    for (;;) {
      const rs = runs(game.g); if (!rs.length) break;
      chain++; game.maxCombo = Math.max(game.maxCombo, chain);
      const pl = plan(game.g, rs, chain === 1 ? moved : null), fever = game.left <= FEVER ? 2 : 1;
      const gain = (pl.clear.length * 10 + pl.make.length * 30 + pl.fired * 20) * chain * fever;
      game.score += gain; game.cleared += pl.clear.length;
      if (G === game) {
        const mid = pl.clear[Math.floor(pl.clear.length / 2)] || rs[0].cells[1];
        float(mid[0], mid[1], '+' + gain); comboBadge(chain); hud();
        pl.clear.forEach(c => { const el = game.els.get(game.g[c[0]][c[1]].id); if (el) el.classList.add('is-pop'); });
        pl.make.forEach(m => { const t = game.g[m.at[0]][m.at[1]], el = game.els.get(t.id); if (el) el.className = 'pg-tile pg-k' + t.k + ' sp-' + m.sp; });
      }
      pl.make.forEach(m => { game.g[m.at[0]][m.at[1]].sp = m.sp; });
      await sleep(170);
      pl.clear.forEach(c => { const t = game.g[c[0]][c[1]]; if (!t) return; const el = game.els && game.els.get(t.id); if (el) { el.remove(); game.els.delete(t.id); } game.g[c[0]][c[1]] = null; });
      const born = settle(game.g);
      if (G === game) {
        const b = boardEl();
        born.forEach(n => { const el = tileEl(n.t); place(el, n.from, n.c); if (b) b.appendChild(el); game.els.set(n.t.id, el); });
        if (b) void b.offsetWidth;                              // 시작 위치를 그린 뒤 떨어뜨린다
        game.g.forEach((row, r) => row.forEach((t, c) => { const el = game.els.get(t.id); if (el) place(el, r, c); }));
      }
      await sleep(200);
      if (G !== game) return;
    }
    if (!findMove(game.g)) {
      shuffle(game.g);
      if (G === game) { mount(); A().toast('맞출 곳이 없어 판을 섞었어요', 'refresh'); }
      await sleep(120);
    }
  }
  async function trySwap(a, b) {
    const game = G;
    if (!playing() || game.busy) return;
    if (Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) !== 1) return;
    game.busy = true; clearMarks(); clearTimeout(game.hintT);
    const ta = game.g[a[0]][a[1]], tb = game.g[b[0]][b[1]];
    swapCells(game.g, a, b);
    place(game.els.get(ta.id), b[0], b[1]); place(game.els.get(tb.id), a[0], a[1]);
    await sleep(180);
    if (G !== game) return;
    if (!runs(game.g).length) {                                // 안 맞으면 되돌린다
      swapCells(game.g, a, b);
      place(game.els.get(ta.id), a[0], a[1]); place(game.els.get(tb.id), b[0], b[1]);
      await sleep(180);
    } else { game.moves++; await resolve(game, [a, b]); }
    if (G !== game) return;
    game.busy = false;
    if (game.left <= 0) { finish(); return; }
    game.hintT = setTimeout(hint, 5000);
  }

  function bindBoard(b) {
    let drag = null;
    const cellAt = e => { const q = b.getBoundingClientRect(); return [Math.min(SIZE - 1, Math.max(0, Math.floor((e.clientY - q.top) / q.height * SIZE))), Math.min(SIZE - 1, Math.max(0, Math.floor((e.clientX - q.left) / q.width * SIZE)))]; };
    b.addEventListener('pointerdown', e => {
      if (!playing() || G.busy) return;
      drag = { cell: cellAt(e), x: e.clientX, y: e.clientY };
      try { b.setPointerCapture(e.pointerId); } catch (err) { /* 일부 브라우저는 잡지 못한다 — 없어도 동작한다 */ }
    });
    b.addEventListener('pointermove', e => {
      if (!drag || !playing()) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y, lim = b.getBoundingClientRect().width / SIZE * 0.34;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < lim) return;
      const a = drag.cell, t = Math.abs(dx) > Math.abs(dy) ? [a[0], a[1] + (dx > 0 ? 1 : -1)] : [a[0] + (dy > 0 ? 1 : -1), a[1]];
      drag = null;
      if (t[0] < 0 || t[0] >= SIZE || t[1] < 0 || t[1] >= SIZE) return;
      trySwap(a, t);
    });
    b.addEventListener('pointerup', () => {
      if (!drag || !playing()) { drag = null; return; }
      const c = drag.cell; drag = null;
      if (G.busy) return;
      const s = G.sel;
      if (s && Math.abs(s[0] - c[0]) + Math.abs(s[1] - c[1]) === 1) { trySwap(s, c); return; }
      const same = s && s[0] === c[0] && s[1] === c[1];
      clearMarks();
      if (!same) { G.sel = c; const el = G.els.get(G.g[c[0]][c[1]].id); if (el) el.classList.add('is-sel'); }
    });
    b.addEventListener('pointercancel', () => { drag = null; });
  }

  function start() {
    const st = A().state(), p = P(st);
    if (playing()) return;
    if (!premium(st)) {
      if (p.h <= 0) { A().toast('하트가 없어요 · ' + nextHeart(p) + ' 뒤에 1개가 채워져요', 'heart'); return; }
      if (p.h >= HEART_MAX) p.hAt = Date.now();
      p.h--;
    }
    stopGame();
    G = { g: newBoard(), score: 0, combo: 0, maxCombo: 0, cleared: 0, moves: 0, left: TIME, state: 'play', busy: false, sel: null, els: new Map(), last: Date.now(), hintT: 0, iv: 0 };
    A().save(); A().render();                                  // 판을 그릴 자리(덮개 없는 화면)를 만든 뒤 X.after.pang 이 mount 한다
    G.iv = setInterval(tick, 100);
    G.hintT = setTimeout(hint, 5000);
  }
  function tick() {
    if (!playing()) return;
    const now = Date.now(), dt = Math.min(1000, Math.max(0, now - G.last)); G.last = now;
    if (document.hidden || A().phone.querySelector('.sheet-backdrop, .ad')) return;             // 앱이 뒤로 갔거나 창이 떠 있으면 시간을 멈춘다
    G.left -= dt; hud();
    if (G.left <= 0 && !G.busy) finish();
  }
  function stopGame() { if (!G) return; clearInterval(G.iv); clearTimeout(G.hintT); G = null; }
  function finish() {
    const game = G; if (!game || game.state !== 'play') return;
    clearInterval(game.iv); clearTimeout(game.hintT);
    game.state = 'over'; game.left = 0;
    const st = A().state(), p = P(st), best = game.score > p.best;
    p.plays++; if (best) p.best = game.score;
    game.newBest = best && game.score > 0;
    p.last = { score: game.score, combo: game.maxCombo, at: AT.dayKey() };
    if (game.score > 0) { p.q.push({ score: game.score, combo: game.maxCombo, moves: game.moves, at: AT.dayKey(), ref: 'g' + Date.now().toString(36) + rnd(1e6).toString(36) }); if (p.q.length > 20) p.q.splice(0, p.q.length - 20); }
    A().save(); A().render();
    if (window.ATSync && window.ATSync.now) setTimeout(() => window.ATSync.now(), 600);   // 점수를 바로 올린다 (연결이 없으면 다음 동기화 때)
  }

  /* ---------- 화면 ---------- */
  const hearts = (st, p) => premium(st) ? '<span class="pill pill--gold pill--xs">' + ic('heart', 'ic--xs') + ' 무제한</span>'
    : '<span class="pg-hearts" role="img" aria-label="하트 ' + p.h + '개">' + Array.from({ length: HEART_MAX }, (_, i) => '<span class="' + (i < p.h ? '' : 'off') + '">' + ic('heart', 'ic--s') + '</span>').join('') + '</span>';
  S.pang = function (st) {
    const p = P(st), play = playing(), over = !!G && G.state === 'over';
    let cover = '';
    if (over) {
      cover = '<div class="pg-cover" id="pgCover"><div class="label" style="color:#CFC9F5">시간 끝</div><div class="num num--xl" id="pgFinal">' + fmt(G.score) + '</div>' +
        (G.newBest ? '<span class="pill pill--gold">' + ic('trophy', 'ic--xs') + ' 새 최고 기록</span>' : '<div class="cap">최고 ' + fmt(p.best) + '점</div>') +
        '<div class="cap">가장 긴 연쇄 ' + G.maxCombo + ' · 움직인 횟수 ' + G.moves + '</div>' +
        '<button class="btn btn--primary" data-act="pg-start">' + ic('refresh', 'ic--s') + ' 다시 하기</button>' +
        '<div class="btn-row" style="width:100%;max-width:240px"><button class="btn btn--cosmos btn--sm" data-go="pangrank">랭킹</button><button class="btn btn--cosmos btn--sm" data-act="pg-share">자랑하기</button></div></div>';
    } else if (!play) {
      const empty = !premium(st) && p.h <= 0;
      cover = '<div class="pg-cover" id="pgCover"><div class="h2">알지팡</div><div class="cap">같은 그림 3개 이상을 한 줄로!<br>60초 동안 가장 높은 점수에 도전해요.</div>' +
        '<div class="pill pill--cosmos">' + ic('trophy', 'ic--xs') + ' 내 최고 ' + fmt(p.best) + '점</div>' +
        (empty ? '<div class="cap">하트가 없어요 · <b id="pgNext">' + nextHeart(p) + '</b> 뒤에 1개가 채워져요</div><button class="btn btn--gold" data-act="pg-ad">' + ic('ad', 'ic--s') + ' 광고 보고 하트 받기</button>'
          : '<button class="btn btn--primary" data-act="pg-start">' + ic('play', 'ic--s') + ' 시작 (하트 1개)</button>') +
        '<button class="btn btn--cosmos btn--sm" data-go="pangrank">이번 주 랭킹</button></div>';
    }
    return '<div class="screen">' + appbar({ title: '알지팡', eyebrow: '60초 그림 맞추기', right: play ? '<button class="iconbtn" data-act="pg-quit" aria-label="게임 그만두기">' + ic('x') + '</button>' : '<button class="iconbtn" data-go="pangrank" aria-label="랭킹">' + ic('trophy') + '</button>' }) +
      '<main class="content" style="gap:10px">' +
      '<div class="pg-hud"><div><div class="label">점수</div><div class="sc" id="pgScore">' + fmt(G ? G.score : 0) + '</div></div><div class="pill pill--muted" id="pgTime">' + (G ? Math.ceil(Math.max(0, G.left) / 1000) : 60) + '초</div><div style="display:flex;justify-content:flex-end">' + hearts(st, p) + '</div></div>' +
      '<div class="pg-time"><i id="pgBar" style="transform:scaleX(' + (G ? Math.max(0, G.left) / TIME : 1) + ')"></i></div>' +
      '<div class="pg-wrap"><div class="pg-board" role="application" aria-label="알지팡 판 · 이웃한 두 그림을 밀어서 바꿔요">' + '</div>' + cover + '</div>' +
      (play ? '<p class="cap" style="text-align:center">밀거나, 두 칸을 차례로 눌러 바꿔요 · 4개는 줄 폭탄, 5개·ㄱ 모양은 별 폭탄</p>'
        : '<div class="card card--soft" style="gap:6px"><div class="section-head"><span class="cap">지금까지 ' + fmt(p.plays) + '판</span><span class="cap">' + NAME.join(' · ') + '</span></div><p class="cap">4개를 한 줄로 맞추면 줄 폭탄, 5개나 ㄱ·ㅜ 모양은 별 폭탄이 생겨요. 이어서 터지면 점수가 곱으로 올라요.</p></div>') +
      '</main>' + (play ? '' : tabbar('pang')) + '</div>';
  };
  let nextIv = 0;
  X.after.pang = function (st, phone) {
    const b = phone.querySelector('.pg-board'); if (!b) return;
    bindBoard(b);
    if (G) mount();
    else { const g = newBoard(); g.forEach((row, r) => row.forEach((t, c) => { const el = tileEl(t); place(el, r, c); b.appendChild(el); })); }   // 덮개 뒤에 보이는 꾸밈 판
    clearInterval(nextIv);
    if (phone.querySelector('#pgNext')) nextIv = setInterval(() => {
      const el = A().phone.querySelector('#pgNext'), p = P(A().state());
      if (!el) { clearInterval(nextIv); return; }
      if (p.h > 0) { clearInterval(nextIv); if (A().canRedraw()) A().render(); } else el.textContent = nextHeart(p);
    }, 1000);
  };
  X.leave.pang = function () { clearInterval(nextIv); stopGame(); };          // 다른 화면으로 가면 그 판은 끝난다 (점수 없음)
  X.back.push(function (st) {
    if (st.route !== 'pang' || !playing()) return false;
    X.acts['pg-quit'](); return true;
  });

  S.pangrank = function (st) {
    const p = P(st), R = st.pangRank;
    const rows = R && Array.isArray(R.top) && R.top.length ? '<div class="list list--card">' + R.top.map((x, i) => '<div class="pg-rank' + (x.mine ? ' is-me' : '') + '"><span class="no">' + (i + 1) + '</span><span>' + AT.escHtml(x.nick) + (x.mine ? ' (나)' : '') + '</span><span class="pt">' + fmt(x.score) + '</span></div>').join('') + '</div>'
      : '<div class="empty-box">' + ic('trophy') + '<p class="body">' + (R && R.error ? '랭킹을 불러오지 못했어요. 연결되면 다시 보여 드려요.' : R ? '이번 주 첫 기록의 주인공이 되어 보세요.' : '랭킹을 불러오는 중…') + '</p></div>';
    return '<div class="screen">' + appbar({ back: true, title: '이번 주 랭킹', eyebrow: '알지팡' }) +
      '<main class="content" style="gap:12px"><div class="card card--cosmos"><div class="label" style="color:var(--cosmos-muted)">내 최고 점수</div><div class="section-head"><span class="num num--lg" style="color:#fff">' + fmt(p.best) + '점</span>' +
      (R && R.me && R.me.rank ? '<span class="pill pill--cosmos">이번 주 ' + R.me.rank + '위 · ' + fmt(R.me.score) + '점</span>' : '') + '</div></div>' + rows +
      '<p class="cap">랭킹은 매주 월요일 0시에 새로 시작해요. 이름은 광장 › 내 이름에서 바꿀 수 있어요.</p></main></div>';
  };
  X.after.pangrank = function () {
    const sync = window.ATSync;
    const done = (r, err) => { const s = A().state(); if (s.route !== 'pangrank') return; s.pangRank = err ? { error: true, top: [] } : { top: (r.top || []).slice(0, 50).map(x => ({ nick: String(x.nick || '').slice(0, 20), score: x.score | 0, mine: !!x.mine })), me: r.me && r.me.rank ? { rank: r.me.rank | 0, score: r.me.score | 0 } : null, at: Date.now() }; if (A().canRedraw()) A().render(); };
    const s = A().state();
    if (s.pangRank && s.pangRank.at && Date.now() - s.pangRank.at < 15000) return;      // 방금 받은 것은 다시 받지 않는다 (다시 그리기 반복 방지)
    if (!sync || !sync.call) { if (!s.pangRank || !s.pangRank.error) { s.pangRank = { error: true, top: [], at: Date.now() }; A().render(); } return; }
    sync.call('pang/top').then(r => done(r.j, !r.ok), () => done(null, true));
  };

  Object.assign(X.acts, {
    'pg-start': start,
    'pg-quit': () => A().sheet('게임을 그만둘까요?', '지금 점수는 기록되지 않고, 쓴 하트는 돌아오지 않아요.', '그만두기', () => { stopGame(); A().render(); }, true),
    'pg-ad': () => A().showAd(() => { const p = P(A().state()); p.h = Math.min(HEART_MAX, p.h + 1); if (p.h >= HEART_MAX) p.hAt = 0; A().save(); A().render(); A().toast('하트 1개를 받았어요', 'heart'); }, '광고를 끝까지 보면 하트 1개를 받아요'),
    'pg-share': () => {
      const p = P(A().state()); if (!p.last) return;
      const txt = '알지팡 ' + fmt(p.last.score) + '점! 가장 긴 연쇄 ' + p.last.combo + '. 내 최고 기록은 ' + fmt(p.best) + '점이에요.';
      if (window.ATSns) window.ATSns.compose('game', txt); else A().toast('광장 기능을 불러오지 못했어요', 'info');
    }
  });

  window.ATPang = {
    state: P, queue: st => P(st).q.slice(), ack: (st, ref) => { const p = P(st); p.q = p.q.filter(x => x.ref !== ref); },
    /* 시험용: 판 계산 함수와 진행 중인 판 */
    _: { runs: runs, plan: plan, settle: settle, findMove: findMove, newBoard: newBoard, shuffle: shuffle, mk: mk, game: () => G, swap: (a, b) => trySwap(a, b), mount: mount, finish: finish, SIZE: SIZE }
  };
})();
