/* 알지톡 알지팡 0.13 — 같은 그림 3개를 한 줄로 맞추는 스테이지 미니게임

   규칙
   · 7×7 판. 이웃한 두 칸을 바꿔(밀기 또는 차례로 누르기) 3개 이상이 한 줄이 되면 터진다. 안 맞으면 되돌아간다.
   · 4개 한 줄 → 줄 폭탄 · 5개 이상 또는 ㄱ·ㅜ 모양 → 별 폭탄(둘레 3×3). 블록 4개 매치는 그 블록 점수 ×2, 5개 이상 매치는 ×4 (럭셔리 연출). 연쇄마다 점수가 곱으로 오른다. 마지막 10초는 피버 ×2.
   · 난이도: 쉬움(그림 5종·90초) / 보통(6종·75초) / 어려움(6종·60초·목표 높음). 소비자 기본 목숨 3개, 관리자 목숨 무제한, 아이템 목숨은 한도 없이 누적.
   · 스테이지: 목표 점수를 채우면 다음 스테이지로 넘어가고 시간이 크게 늘어난다(+15초, 보스 +25초, 빠른 클리어·콤보 보너스 추가).
     클리어하면 화려한 축하 화면에서 멈추고, '다음 스테이지' 버튼을 눌러야만 넘어간다(타이머 정지). 콤보는 무제한, 3연쇄부터 시간 추가, 점수는 연쇄마다 곱절(×1·×2·×4·×8…).
   · 아이템(전부 게임 안에서 무료로 획득 — 타일 위에 배지로 표시되고, 그 타일이 터지면 발동):
     목숨(♥ 시간 끝나도 20초 부활) · 시간(◷ +8초) · 별(★ 12초 점수 ×2) · 자석(◎ 가장 많은 그림 전부 수집)
     실드(⛨ 6초 시간 정지) · 폭탄(✸ 3×3 폭발) · 십자(✚ 가로·세로줄 제거) · 섞기(⇄ 판 새로 섞기 + 힌트)
   · 하트 5개(20분에 1개 회복). 한 판에 하트 1개. 주간 랭킹 연동은 기존과 동일(점수·콤보·이동 횟수).

   상태  st.pang = { best, plays, h, hAt, diff, stageBest, items, last:{score,combo,stage,at}, q:[서버로 올릴 점수] }
   판은 이 파일 안(G)에만 있다 — 게임 중에는 화면을 다시 그리지 않게 ATX.hold 로 막는다. */
(function () {
  'use strict';
  const AT = window.AT, X = window.ATX;
  if (!AT || !X) return;
  const S = AT.screens, ic = AT.ic, fmt = AT.fmt, appbar = AT.appbar, tabbar = AT.tabbar;
  const A = () => window.ATApp;
  const SIZE = 7, FEVER = 10000, HEART_MAX = 5, HEART_MS = 20 * 60000, STAGE_MAX = 100;
  const DIFFS = {
    easy:   { label: '쉬움',   kinds: 5, time: 90000, target: 2200, itemRate: 0.050, lives: 3, desc: '그림 5종 · 90초 · 기본 목숨 3개' },
    normal: { label: '보통',   kinds: 6, time: 75000, target: 3400, itemRate: 0.042, lives: 3, desc: '그림 6종 · 75초 · 기본 목숨 3개' },
    hard:   { label: '어려움', kinds: 6, time: 60000, target: 4800, itemRate: 0.034, lives: 3, desc: '그림 6종 · 60초 · 목표 높음 · 기본 목숨 3개' }
  };
  const ITEMS = {
    life:   { badge: '♥', name: '목숨',   desc: '시간이 끝나도 20초 부활', color: '#EE5A7B' },
    clock:  { badge: '◷', name: '시간',   desc: '+8초', color: '#3DA9F2' },
    star:   { badge: '★', name: '별',     desc: '12초 동안 점수 ×2', color: '#F2B33D' },
    magnet: { badge: '◎', name: '자석',   desc: '가장 많은 그림 전부 수집', color: '#8E6BFF' },
    shield: { badge: '⛨', name: '실드',   desc: '6초 동안 시간 정지', color: '#37B26C' },
    bomb:   { badge: '✸', name: '폭탄',   desc: '5×5 대폭발 (눌러도 발동)', color: '#F27E3D' },
    rowline:{ badge: '↔', name: '가로줄', desc: '눌러서 가로 한 줄 삭제', color: '#E0483C' },
    colline:{ badge: '↕', name: '세로줄', desc: '눌러서 세로 한 줄 삭제', color: '#5B3FE0' },
    cross:  { badge: '✚', name: '십자',   desc: '가로·세로줄 동시 제거 (눌러도 발동)', color: '#E0483C' },
    shuffle:{ badge: '⇄', name: '섞기',   desc: '판 섞기 + 힌트', color: '#5B8DEF' }
  };
  const ITEM_KEYS = Object.keys(ITEMS);
  const ICON = [
    '<path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4 6.1 20.5l1.2-6.5L2.5 9.4l6.6-.9z"/>',
    '<path d="M12 21s-7.5-4.6-9.3-9.4C1.3 7.8 3.6 4.5 7 4.5c2 0 3.6 1 5 2.8 1.4-1.8 3-2.8 5-2.8 3.4 0 5.7 3.3 4.3 7.1C19.5 16.4 12 21 12 21z"/>',
    '<path d="M12 2.5c3.4 4.4 6.5 7.9 6.5 11.5a6.5 6.5 0 0 1-13 0C5.5 10.4 8.6 6.9 12 2.5z"/>',
    '<circle cx="8.3" cy="8.3" r="4.1"/><circle cx="15.7" cy="8.3" r="4.1"/><circle cx="8.3" cy="15.7" r="4.1"/><circle cx="15.7" cy="15.7" r="4.1"/>',
    '<path d="M20.5 14.6A8.6 8.6 0 0 1 9.4 3.5a8.6 8.6 0 1 0 11.1 11.1z"/>',
    '<path d="M12 2.5l8.5 9.5-8.5 9.5L3.5 12z"/>'
  ];
  const NAME = ['별', '하트', '물방울', '클로버', '달', '보석'];
  const COLOR = ['#F2B33D', '#EE5A7B', '#3DA9F2', '#37B26C', '#8E6BFF', '#F27E3D'];
  const ms = n => window.AT_FAST_PANG ? 0 : n;
  const sleep = n => new Promise(r => setTimeout(r, ms(n)));
  const rnd = n => Math.floor(Math.random() * n);
  const stageTarget = (diff, stage) => Math.round(DIFFS[diff].target * (1 + (stage - 1) * 0.55) * (stage % 5 === 0 ? 1.6 : 1) / 100) * 100;

  /* ---------- 소리 (WebAudio 합성 — 파일 없음, 실패하면 조용히) ---------- */
  let AC = null;
  function audio() {
    try {
      if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)();
      if (AC.state === 'suspended') AC.resume();
      return AC;
    } catch (e) { return null; }
  }
  function tone(freq, dur, type, vol, when) {
    const ac = audio(); if (!ac) return;
    try {
      const t = ac.currentTime + (when || 0), o = ac.createOscillator(), g = ac.createGain();
      o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(vol || 0.08, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + dur + 0.02);
    } catch (e) { /* 소리 없이 진행 */ }
  }
  const sndPop = chain => { tone(520 + chain * 90, 0.12, 'triangle', 0.09); tone(780 + chain * 120, 0.09, 'sine', 0.05, 0.03); };
  const sndItem = kind => {
    const seq = { life: [659, 880, 1046, 1318], clock: [1046, 1318, 1568, 2093], star: [1318, 1568, 2093], shield: [523, 784, 1046], bomb: [196, 147, 98], cross: [392, 587, 880], magnet: [740, 988, 1480], shuffle: [587, 740, 880, 1174] }[kind] || [880, 1174, 1568];
    seq.forEach((f, i) => tone(f, 0.15, kind === 'bomb' ? 'sawtooth' : 'sine', 0.075, i * 0.055));
  };
  const sndTime = () => { [1568, 2093, 2637].forEach((f, i) => tone(f, 0.16, 'triangle', 0.08, i * 0.07)); };
  const sndStage = () => { [523, 659, 784, 1046, 1318, 1568, 2093].forEach((f, i) => tone(f, 0.3, 'triangle', 0.1, i * 0.09));
    [523, 659, 784, 1046].forEach(f => tone(f, 0.9, 'sine', 0.055, 0.62)); [1046, 1318, 1568].forEach(f => tone(f, 0.9, 'sine', 0.05, 1.05)); };
  const sndBoom = () => tone(120, 0.3, 'sawtooth', 0.06);
  const sndLux = mult => { const seq = mult >= 4 ? [784, 988, 1175, 1568, 1976, 2349, 3136] : [659, 880, 1175, 1568, 2093];
    seq.forEach((f, i) => { tone(f, 0.34, 'triangle', 0.1, i * 0.07); tone(f * 2, 0.22, 'sine', 0.045, i * 0.07 + 0.02); });
    [1568, 2093, 2637].forEach(f => tone(f, 0.7, 'sine', 0.05, seq.length * 0.07)); };
  const sndOver = () => { [659, 523, 392].forEach((f, i) => tone(f, 0.25, 'triangle', 0.08, i * 0.14)); };

  /* ---------- 상태 (하트 · 기록) ---------- */
  function P(st) {
    if (!st.pang || typeof st.pang !== 'object') st.pang = {};
    const p = st.pang;
    p.best = p.best | 0; p.plays = p.plays | 0; p.stageBest = p.stageBest | 0; p.items = p.items | 0;
    p.unlocked = Math.min(STAGE_MAX, Math.max(1, p.unlocked | 0));
    p.selStage = Math.min(st.admin ? STAGE_MAX : p.unlocked, Math.max(1, p.selStage | 0 || 1));   // 관리자: 100단계 전부 해금 (저장 해금값은 안 건드림)
    if (!DIFFS[p.diff]) p.diff = 'normal';
    if (typeof p.h !== 'number') { p.h = HEART_MAX; p.hAt = 0; }
    if (!Array.isArray(p.q)) p.q = [];
    const now = Date.now();
    if (p.h >= HEART_MAX) { p.hAt = 0; }   // 아이템으로 늘어난 하트는 상한 없이 유지 (증가 횟수 무제한)
    else {
      if (!p.hAt || p.hAt > now) p.hAt = now;
      const gain = Math.floor((now - p.hAt) / HEART_MS);
      if (gain > 0) { p.h = Math.min(HEART_MAX, p.h + gain); p.hAt = p.h >= HEART_MAX ? 0 : p.hAt + gain * HEART_MS; }
    }
    return p;
  }
  const premium = st => !!(st.user && st.user.premium);
  const lifeLabel = g => g.admin ? '♥×∞' + (g.lifeBonus ? ' +' + g.lifeBonus : '') : '♥×' + g.lives;
  const nextHeart = p => { const s = Math.max(0, Math.ceil((p.hAt + HEART_MS - Date.now()) / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

  /* ---------- 판 계산 ---------- */
  let uid = 1;
  const mk = (k, kinds) => ({ id: uid++, k: k == null ? rnd(kinds || 6) : k, sp: '', item: '' });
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
  function findMove(g) {
    for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) for (const d of [[0, 1], [1, 0]]) {
      const r2 = r + d[0], c2 = c + d[1]; if (r2 >= SIZE || c2 >= SIZE) continue;
      swapCells(g, [r, c], [r2, c2]); const hit = runs(g).length > 0; swapCells(g, [r, c], [r2, c2]);
      if (hit) return [[r, c], [r2, c2]];
    }
    return null;
  }
  function newBoard(kinds) {
    kinds = kinds || 6;
    for (let tries = 0; tries < 200; tries++) {
      const g = [];
      for (let r = 0; r < SIZE; r++) {
        g.push([]);
        for (let c = 0; c < SIZE; c++) {
          let k, n = 0;
          do { k = rnd(kinds); n++; } while (n < 20 && ((c >= 2 && g[r][c - 1].k === k && g[r][c - 2].k === k) || (r >= 2 && g[r - 1][c].k === k && g[r - 2][c].k === k)));
          g[r].push(mk(k, kinds));
        }
      }
      if (!runs(g).length && findMove(g)) return g;
    }
    throw new Error('pang board');
  }
  function plan(g, rs, moved) {
    const key = c => c[0] * SIZE + c[1], clear = new Map(), make = [];
    const groups = [];
    rs.forEach(run => {
      const hit = groups.filter(gr => gr.k === run.k && gr.cells.some(c => run.cells.some(d => d[0] === c[0] && d[1] === c[1])));
      const merged = { k: run.k, runs: [run], cells: run.cells.slice() };
      hit.forEach(gr => { merged.runs = merged.runs.concat(gr.runs); gr.cells.forEach(c => { if (!merged.cells.some(d => d[0] === c[0] && d[1] === c[1])) merged.cells.push(c); }); groups.splice(groups.indexOf(gr), 1); });
      groups.push(merged);
    });
    groups.forEach(gr => {
      gr.count = gr.cells.length;
      gr.mult = gr.count >= 5 ? 4 : gr.count === 4 ? 2 : 1;   // 블록 4개 점수 ×2 · 5개 이상 ×4
      gr.cells.forEach(c => clear.set(key(c), c));
      const longest = gr.runs.reduce((a, b) => b.cells.length > a.cells.length ? b : a), cross = gr.runs.some(r => r.dir === 'h') && gr.runs.some(r => r.dir === 'v');
      const sp = cross || longest.cells.length >= 5 ? 'bomb' : longest.cells.length === 4 ? (longest.dir === 'h' ? 'row' : 'col') : '';
      if (!sp) return;
      let at = (moved || []).find(m => gr.cells.some(c => c[0] === m[0] && c[1] === m[1]));
      if (!at && cross) at = gr.cells.find(c => gr.runs.filter(r => r.cells.some(d => d[0] === c[0] && d[1] === c[1])).length > 1);
      if (!at) at = longest.cells[Math.floor(longest.cells.length / 2)];
      if (!g[at[0]][at[1]].sp) make.push({ at: at, sp: sp, k: gr.k });
    });
    make.forEach(m => clear.delete(key(m.at)));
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
    return { clear: Array.from(clear.values()), make: make, fired: fired.size, groups: groups, bestCount: Math.max.apply(null, groups.map(gr => gr.count).concat([0])), bestMult: Math.max.apply(null, groups.map(gr => gr.mult).concat([1])) };
  }
  function settle(g, kinds) {
    const born = [];
    for (let c = 0; c < SIZE; c++) {
      let w = SIZE - 1;
      for (let r = SIZE - 1; r >= 0; r--) if (g[r][c]) { if (r !== w) { g[w][c] = g[r][c]; g[r][c] = null; } w--; }
      for (let r = w, n = 1; r >= 0; r--, n++) { g[r][c] = mk(null, kinds || 6); born.push({ t: g[r][c], r: r, c: c, from: -n }); }
    }
    return born;
  }
  function shuffle(g, kinds) {
    const all = []; g.forEach(row => row.forEach(t => all.push(t)));
    for (let tries = 0; tries < 60; tries++) {
      for (let i = all.length - 1; i > 0; i--) { const j = rnd(i + 1), t = all[i]; all[i] = all[j]; all[j] = t; }
      for (let i = 0; i < all.length; i++) g[Math.floor(i / SIZE)][i % SIZE] = all[i];
      if (!runs(g).length && findMove(g)) return true;
    }
    const fresh = newBoard(kinds); for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) g[r][c] = fresh[r][c];
    return false;
  }

  /* ---------- 게임 (화면 + 이펙트) ---------- */
  let G = null;
  const playing = () => !!G && G.state === 'play';
  X.hold.push(playing);

  const boardEl = () => A().phone.querySelector('.pg-board');
  const place = (el, r, c) => { if (el) el.style.transform = 'translate(' + c * 100 + '%,' + r * 100 + '%)'; };
  function tileEl(t) {
    const el = document.createElement('div');
    el.className = 'pg-tile pg-k' + t.k + (t.sp ? ' sp-' + t.sp : '') + (t.item ? ' has-item' : ''); el.dataset.id = t.id;
    el.innerHTML = '<i><svg viewBox="0 0 24 24" aria-hidden="true">' + ICON[t.k] + '</svg>' +
      (t.item ? '<b class="pg-item" style="background:' + ITEMS[t.item].color + '" aria-label="' + ITEMS[t.item].name + ' 아이템">' + ITEMS[t.item].badge + '</b>' : '') + '</i>';
    return el;
  }

  /* 파티클 캔버스 — 판 위에 겹쳐 그리고, 입자가 없으면 rAF를 멈춘다 */
  const FX = { cv: null, ctx: null, parts: [], rings: [], raf: 0, last: 0 };
  function fxMount(b) {
    FX.cv = document.createElement('canvas'); FX.cv.className = 'pg-fx';
    const r = b.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
    FX.cv.width = Math.max(2, Math.round((r.width || 340) * dpr)); FX.cv.height = FX.cv.width;
    FX.ctx = FX.cv.getContext && FX.cv.getContext('2d');
    b.appendChild(FX.cv); FX.parts = []; FX.rings = [];
  }
  function fxBurst(r, c, color, n, power) {
    if (!FX.ctx || window.AT_FAST_PANG) return;
    const W = FX.cv.width, cell = W / SIZE, x = (c + 0.5) * cell, y = (r + 0.5) * cell;
    for (let i = 0; i < (n || 14); i++) {
      const a = Math.random() * Math.PI * 2, v = (0.6 + Math.random() * 2.2) * (power || 1) * W / 340;
      FX.parts.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - W / 340, a: 0, m: 420 + Math.random() * 420, s: (2 + Math.random() * 3.4) * W / 340, color: color, star: Math.random() < 0.3 });
    }
    if (FX.parts.length > 420) FX.parts.splice(0, FX.parts.length - 420);
    fxRun();
  }
  function fxRing(r, c, color) {
    if (!FX.ctx || window.AT_FAST_PANG) return;
    const W = FX.cv.width, cell = W / SIZE;
    FX.rings.push({ x: (c + 0.5) * cell, y: (r + 0.5) * cell, a: 0, m: 460, color: color || '#fff', max: cell * 2.6 });
    fxRun();
  }
  function fxRun() {
    if (FX.raf || !FX.ctx) return;
    FX.last = performance.now();
    const loop = now => {
      FX.raf = 0;
      if (!FX.cv || !FX.cv.isConnected) { FX.parts = []; FX.rings = []; return; }
      const dt = Math.min(50, now - FX.last), k = dt / 16.67; FX.last = now;
      const ctx = FX.ctx, W = FX.cv.width;
      ctx.clearRect(0, 0, W, W);
      ctx.globalCompositeOperation = 'lighter';
      for (let i = FX.rings.length - 1; i >= 0; i--) {
        const p = FX.rings[i]; p.a += dt;
        if (p.a >= p.m) { FX.rings.splice(i, 1); continue; }
        const q = p.a / p.m;
        ctx.globalAlpha = (1 - q) * 0.8; ctx.strokeStyle = p.color; ctx.lineWidth = 3 * (1 - q) + 1;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.max * (0.2 + q * 0.8), 0, Math.PI * 2); ctx.stroke();
      }
      for (let i = FX.parts.length - 1; i >= 0; i--) {
        const p = FX.parts[i]; p.a += dt;
        if (p.a >= p.m) { FX.parts.splice(i, 1); continue; }
        p.vy += 0.09 * k * W / 340; p.x += p.vx * k; p.y += p.vy * k;
        const q = p.a / p.m;
        ctx.globalAlpha = (1 - q) * 0.95; ctx.fillStyle = p.color;
        if (p.star) { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(q * 5); ctx.fillRect(-p.s, -p.s * 0.32, p.s * 2, p.s * 0.64); ctx.fillRect(-p.s * 0.32, -p.s, p.s * 0.64, p.s * 2); ctx.restore(); }
        else { ctx.beginPath(); ctx.arc(p.x, p.y, p.s * (1 - q * 0.5), 0, Math.PI * 2); ctx.fill(); }
      }
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      if (FX.parts.length || FX.rings.length) FX.raf = requestAnimationFrame(loop);
      else ctx.clearRect(0, 0, W, W);
    };
    FX.raf = requestAnimationFrame(loop);
  }
  function shake(big) {
    const b = boardEl(); if (!b || window.AT_FAST_PANG) return;
    b.classList.remove('pg-shake', 'pg-shake-lg'); void b.offsetWidth;
    b.classList.add(big ? 'pg-shake-lg' : 'pg-shake');
    setTimeout(() => b.classList.remove('pg-shake', 'pg-shake-lg'), big ? 460 : 300);
  }
  function banner(text, sub, cls) {
    const b = boardEl(); if (!b) return;
    const old = b.querySelector('.pg-banner'); if (old) old.remove();
    const el = document.createElement('div');
    el.className = 'pg-banner ' + (cls || '');
    el.innerHTML = '<b>' + text + '</b>' + (sub ? '<span>' + sub + '</span>' : '');
    b.appendChild(el); setTimeout(() => el.remove(), 1500);
  }

  /* 줄 삭제·폭탄 빛줄기 연출 */
  function beam(r, c, dir) {
    const b = boardEl(); if (!b || window.AT_FAST_PANG) return;
    const el = document.createElement('div');
    el.className = 'pg-beam pg-beam--' + dir;
    if (dir === 'row') el.style.top = ((r + 0.5) / SIZE * 100) + '%';
    else if (dir === 'col') el.style.left = ((c + 0.5) / SIZE * 100) + '%';
    else { el.style.left = ((c + 0.5) / SIZE * 100) + '%'; el.style.top = ((r + 0.5) / SIZE * 100) + '%'; }
    b.appendChild(el); setTimeout(() => el.remove(), 520);
  }
  /* 줄 삭제·폭탄 빛줄기 연출 */
  function beam(r, c, dir) {
    const b = boardEl(); if (!b || window.AT_FAST_PANG) return;
    const el = document.createElement('div');
    el.className = 'pg-beam pg-beam--' + dir;
    if (dir === 'row') el.style.top = ((r + 0.5) / SIZE * 100) + '%';
    else if (dir === 'col') el.style.left = ((c + 0.5) / SIZE * 100) + '%';
    else { el.style.left = ((c + 0.5) / SIZE * 100) + '%'; el.style.top = ((r + 0.5) / SIZE * 100) + '%'; }
    b.appendChild(el); setTimeout(() => el.remove(), 520);
  }
  function mount() {
    const b = boardEl(); if (!b || !G) return;
    b.querySelectorAll('.pg-tile,.pg-fx').forEach(e => e.remove());
    G.els = new Map();
    G.g.forEach((row, r) => row.forEach((t, c) => { if (!t) return; const el = tileEl(t); place(el, r, c); b.appendChild(el); G.els.set(t.id, el); }));
    fxMount(b);
    hud();
  }
  const starOn = () => !!G && Date.now() < G.starUntil;
  const frozen = () => !!G && Date.now() < G.freezeUntil;
  function hud() {
    const ph = A().phone; if (!G) return;
    const sc = ph.querySelector('#pgScore'), tb = ph.querySelector('#pgBar'), tt = ph.querySelector('#pgTime');
    const stEl = ph.querySelector('#pgStage'), tg = ph.querySelector('#pgTarget'), lv = ph.querySelector('#pgLives'), fx = ph.querySelector('#pgFx');
    if (sc) sc.textContent = fmt(G.score);
    const left = Math.max(0, G.left);
    const shown = G.dispLeft != null && G.dispLeft < left ? Math.max(0, G.dispLeft) : left;
    if (tb) { tb.style.transform = 'scaleX(' + Math.min(1, shown / G.timeCap).toFixed(4) + ')'; tb.parentNode.classList.toggle('is-low', left <= FEVER && !frozen()); }
    if (tt) tt.textContent = frozen() ? '시간 정지 ' + Math.ceil((G.freezeUntil - Date.now()) / 1000) + '초'
      : left <= FEVER && left > 0 ? '피버 ×2 · ' + Math.ceil(shown / 1000) + '초' : Math.ceil(shown / 1000) + '초';
    const b = boardEl(); if (b) b.classList.toggle('is-fever', left <= FEVER && left > 0 && playing());
    if (stEl) stEl.textContent = (G.stage % 5 === 0 ? '보스 스테이지 ' : '스테이지 ') + G.stage;
    if (tg) {
      const need = stageTarget(G.diff, G.stage), got = Math.min(need, G.score - G.stageStart);
      tg.innerHTML = '<i style="transform:scaleX(' + (got / need).toFixed(3) + ')"></i>';
      const lb = ph.querySelector('#pgTargetLb');
      if (lb) lb.textContent = '목표 ' + fmt(got) + ' / ' + fmt(need);
    }
    if (lv) lv.innerHTML = G.admin ? lifeLabel(G) : G.lives > 0 ? '♥×' + G.lives : '<span class="off">♥×0</span>';
    if (fx) {
      const tags = [];
      if (starOn()) tags.push('★ 점수 ×2 ' + Math.ceil((G.starUntil - Date.now()) / 1000) + '초');
      if (frozen()) tags.push('⛨ 시간 정지');
      fx.textContent = tags.join(' · ');
      fx.style.display = tags.length ? '' : 'none';
    }
  }
  function float(r, c, text, cls) {
    const b = boardEl(); if (!b) return;
    const el = document.createElement('div'); el.className = 'pg-float ' + (cls || ''); el.textContent = text;
    el.style.left = ((c + 0.5) / SIZE * 100) + '%'; el.style.top = ((r + 0.5) / SIZE * 100) + '%';
    b.appendChild(el); setTimeout(() => el.remove(), 900);
  }
  function comboBadge(n) {
    const b = boardEl(); if (!b) return;
    const old = b.querySelector('.pg-combo'); if (old) old.remove();
    if (n < 2) return;
    const el = document.createElement('div'); el.className = 'pg-combo' + (n >= 4 ? ' is-big' : '');
    el.textContent = n + '연쇄! 점수 ×' + Math.pow(2, n - 1) + (n >= 3 ? ' · 시간 +' + (n - 1) + '초' : '') + (n >= 5 ? ' 대박!' : ''); b.appendChild(el); setTimeout(() => el.remove(), 1150);
  }
  /* 블록 4개(×2)·5개 이상(×4) 럭셔리 연출 — 금빛 광선·색종이·배지·빛줄기·진동 */
  function luxMatch(pl) {
    const b = boardEl(); if (!b || window.AT_FAST_PANG || pl.bestCount < 4) return;
    const five = pl.bestCount >= 5;
    b.classList.remove('is-lux4', 'is-lux5'); void b.offsetWidth;
    b.classList.add(five ? 'is-lux5' : 'is-lux4');
    setTimeout(() => b.classList.remove('is-lux4', 'is-lux5'), five ? 1150 : 900);
    const old = b.querySelector('.pg-lux'); if (old) old.remove();
    const el = document.createElement('div'); el.className = 'pg-lux' + (five ? ' is-five' : '');
    let spark = '';
    const cols = ['#FFD27A', '#fff', '#EE5A7B', '#8E6BFF', '#3DA9F2', '#F2B33D'];
    for (let i = 0; i < (five ? 44 : 28); i++) spark += '<i style="left:' + (Math.random() * 100).toFixed(1) + '%;background:' + cols[i % cols.length] + ';animation-delay:' + (Math.random() * 0.35).toFixed(2) + 's;animation-duration:' + (0.75 + Math.random() * 0.65).toFixed(2) + 's;transform:rotate(' + Math.round(Math.random() * 360) + 'deg)"></i>';
    el.innerHTML = '<div class="pg-lux-rays"></div><div class="pg-lux-spark">' + spark + '</div>' +
      '<div class="pg-lux-badge"><small>' + (five ? '👑 LUXURY MATCH 👑' : '✨ GREAT MATCH ✨') + '</small><b>' + pl.bestCount + '개 매치!</b><strong>점수 ×' + pl.bestMult + '</strong></div>';
    b.appendChild(el); setTimeout(() => el.remove(), five ? 1250 : 1000);
    pl.groups.filter(gr => gr.count >= 4).forEach(gr => {
      gr.runs.forEach(run => { if (run.cells.length >= 4) beam(run.cells[0][0], run.cells[0][1], run.dir === 'h' ? 'row' : 'col'); });
      gr.cells.forEach(c => { fxRing(c[0], c[1], '#FFD27A'); fxBurst(c[0], c[1], '#FFD27A', five ? 22 : 15, five ? 1.9 : 1.45); fxBurst(c[0], c[1], COLOR[gr.k], 10, 1.2); });
    });
    shake(five); sndLux(pl.bestMult);
    try { if (navigator.vibrate) navigator.vibrate(five ? [35, 40, 55, 40, 90] : [30, 35, 60]); } catch (e) { /* 진동 없음 */ }
  }
  /* 시간 보너스: 즉시 가산 + 타이머 바 반짝임 + 숫자 카운트업 + "+N초" 표시 */
  function addTime(game, msAdd, label) {
    if (msAdd <= 0) return;
    const before = Math.max(0, game.left);
    game.left += msAdd; game.timeCap = Math.max(game.timeCap, game.left);
    game.dispLeft = before; game.dispRate = Math.max(18, msAdd / 600);
    if (G !== game) return;
    const ph = A().phone, bar = ph.querySelector('.pg-time'), pill = ph.querySelector('#pgTime');
    [bar, pill].forEach(el => { if (!el) return; el.classList.remove('is-bonus'); void el.offsetWidth; el.classList.add('is-bonus'); setTimeout(() => el.classList.remove('is-bonus'), 1100); });
    const b = boardEl();
    if (b) {
      const el = document.createElement('div'); el.className = 'pg-timebonus';
      el.textContent = '+' + Math.round(msAdd / 1000) + '초' + (label ? ' ' + label : '');
      b.appendChild(el); setTimeout(() => el.remove(), 1400);
    }
    sndTime(); hud();
  }
  /* 아이템 발동 연출: 아이콘 확대·글로우 팝 */
  function itemPop(r, c, it) {
    const b = boardEl(); if (!b || window.AT_FAST_PANG) return;
    const el = document.createElement('div'); el.className = 'pg-item-pop';
    el.style.left = ((c + 0.5) / SIZE * 100) + '%'; el.style.top = ((r + 0.5) / SIZE * 100) + '%';
    el.style.background = it.color; el.style.boxShadow = '0 0 0 4px rgba(255,255,255,.85),0 0 34px 10px ' + it.color;
    el.textContent = it.badge;
    b.appendChild(el); setTimeout(() => el.remove(), 750);
  }
  /* 5초간 못 찾으면 가능한 타일 쌍을 금빛으로 반짝여 표시 — 움직이면 타이머 리셋 */
  function armHint() {
    if (!G) return;
    clearTimeout(G.hintT);
    if (G.state === 'play') G.hintT = setTimeout(hint, 5000);
  }
  function clearHint() {
    const b = boardEl(); if (b) b.querySelectorAll('.is-hint').forEach(e => e.classList.remove('is-hint'));
    if (b) b.querySelectorAll('.pg-hint-label').forEach(e => e.remove());
  }
  function clearMarks() {
    const b = boardEl(); if (b) b.querySelectorAll('.is-sel').forEach(e => e.classList.remove('is-sel'));
    clearHint();
    if (G) { G.sel = null; armHint(); }
  }
  function hint() {
    if (!playing()) return;
    if (G.busy || document.hidden) { G.hintT = setTimeout(hint, 600); return; }
    const m = findMove(G.g); if (!m) { G.hintT = setTimeout(hint, 1000); return; }
    clearHint();
    m.forEach(c => { const el = G.els.get(G.g[c[0]][c[1]].id); if (el) el.classList.add('is-hint'); });
    const b = boardEl();
    if (b) {
      const mid = [(m[0][0] + m[1][0]) / 2, (m[0][1] + m[1][1]) / 2];
      const el = document.createElement('div'); el.className = 'pg-hint-label'; el.textContent = '✨ 여기!';
      el.style.left = ((mid[1] + 0.5) / SIZE * 100) + '%'; el.style.top = ((mid[0] + 0.5) / SIZE * 100) + '%';
      b.appendChild(el);
    }
  }

  /* 새로 떨어지는 타일에 아이템을 심는다 (확률 + 오래 안 나오면 보장) */
  function seedItems(game, born) {
    /* 시간이 촉박할수록 아이템이 더 자주 나와 오래 플레이할 수 있게 */
    const rate = DIFFS[game.diff].itemRate * (game.left < 25000 ? 1.9 : game.left < 40000 ? 1.35 : 1);
    const pity = game.left < 25000 ? 26 : 38;
    born.forEach(n => {
      game.sinceItem++;
      if (Math.random() < rate || game.sinceItem >= pity) {
        game.sinceItem = 0;
        /* 목숨 16% · 시간 24% · 나머지는 고르게 */
        const roll = Math.random();
        n.t.item = roll < 0.16 ? 'life' : roll < 0.40 ? 'clock' : ITEM_KEYS[2 + rnd(ITEM_KEYS.length - 2)];
      }
    });
  }
  function collectItems(game, cells) {
    cells.forEach(c => {
      const t = game.g[c[0]][c[1]];
      if (t && t.item) { game.itemQ.push({ item: t.item, r: c[0], c: c[1] }); t.item = ''; }
    });
  }

  /* 맞춰진 줄이 없어질 때까지 */
  async function resolve(game, moved) {
    let chain = 0;
    for (;;) {
      const rs = runs(game.g); if (!rs.length) break;
      chain++; game.maxCombo = Math.max(game.maxCombo, chain); game.stageCombo = Math.max(game.stageCombo || 0, chain);
      const pl = plan(game.g, rs, chain === 1 ? moved : null);
      const mult = (game.left <= FEVER ? 2 : 1) * (starOn() ? 2 : 1) * (game.diff === 'hard' ? 1.3 : 1);
      const comboMult = Math.pow(2, chain - 1);   // 콤보 무제한 · 연쇄마다 점수 곱절 ×1 ×2 ×4 ×8 …
      const matched = new Set(); pl.groups.forEach(gr => gr.cells.forEach(c => matched.add(c[0] * SIZE + c[1])));
      const extra = pl.clear.filter(c => !matched.has(c[0] * SIZE + c[1])).length;   // 폭탄으로 함께 터진 칸
      const blockBase = pl.groups.reduce((sum, gr) => sum + gr.count * 10 * gr.mult, 0);   // 4개 ×2 · 5개 이상 ×4
      const gain = Math.round((blockBase + extra * 10 + pl.make.length * 30 + pl.fired * 20) * comboMult * mult);
      if (chain >= 3) addTime(game, (chain - 1) * 1000, chain + '연쇄 콤보');   // 3연쇄부터 시간 추가 (3연쇄 +2초, 4연쇄 +3초…)
      game.score += gain; game.cleared += pl.clear.length;
      collectItems(game, pl.clear);
      if (G === game) {
        const mid = pl.clear[Math.floor(pl.clear.length / 2)] || rs[0].cells[1];
        float(mid[0], mid[1], '+' + fmt(gain) + (pl.bestCount >= 4 ? ' ×' + pl.bestMult : ''), pl.bestCount >= 4 ? 'is-lux' : chain >= 3 ? 'is-big' : ''); comboBadge(chain); luxMatch(pl); hud();
        sndPop(chain);
        const luxCells = new Set(); pl.groups.filter(gr => gr.count >= 4).forEach(gr => gr.cells.forEach(c => luxCells.add(c[0] * SIZE + c[1])));
        pl.clear.forEach(c => {
          const t = game.g[c[0]][c[1]], el = game.els.get(t.id), lux = luxCells.has(c[0] * SIZE + c[1]);
          if (el) el.classList.add('is-pop'); if (el && lux) el.classList.add(pl.bestCount >= 5 ? 'is-lux-pop5' : 'is-lux-pop');
          fxBurst(c[0], c[1], lux ? '#FFD27A' : COLOR[t.k], lux ? 20 : chain >= 3 ? 18 : 11, (lux ? 1.7 : 1) + chain * 0.15);
        });
        if (pl.fired) { shake(pl.fired >= 2); sndBoom(); pl.clear.slice(0, 3).forEach(c => fxRing(c[0], c[1], '#FFD27A')); }
        else if (chain >= 3) shake(false);
        pl.make.forEach(m => { const t = game.g[m.at[0]][m.at[1]], el = game.els.get(t.id); if (el) { el.className = 'pg-tile pg-k' + t.k + ' sp-' + m.sp + (t.item ? ' has-item' : ''); fxRing(m.at[0], m.at[1], '#fff'); } });
      }
      pl.make.forEach(m => { game.g[m.at[0]][m.at[1]].sp = m.sp; });
      await sleep(pl.bestCount >= 5 ? 360 : pl.bestCount === 4 ? 290 : 180);   // 럭셔리 연출을 볼 시간
      pl.clear.forEach(c => { const t = game.g[c[0]][c[1]]; if (!t) return; const el = game.els && game.els.get(t.id); if (el) { el.remove(); game.els.delete(t.id); } game.g[c[0]][c[1]] = null; });
      const born = settle(game.g, DIFFS[game.diff].kinds);
      seedItems(game, born);
      if (G === game) {
        const b = boardEl();
        born.forEach(n => { const el = tileEl(n.t); place(el, n.from, n.c); if (b) b.appendChild(el); game.els.set(n.t.id, el); });
        if (b) void b.offsetWidth;
        game.g.forEach((row, r) => row.forEach((t, c) => { const el = game.els.get(t.id); if (el) place(el, r, c); }));
      }
      await sleep(210);
      if (G !== game) return;
    }
    if (!findMove(game.g)) {
      shuffle(game.g, DIFFS[game.diff].kinds);
      if (G === game) { mount(); banner('판 섞기', '맞출 곳이 없어 새로 섞었어요'); }
      await sleep(140);
    }
  }

  /* 아이템으로 칸들을 지운다 (자석·폭탄·십자 공용) */
  async function clearCells(game, cells, label, color) {
    const uniq = [], seen = new Set();
    cells.forEach(c => { const k = c[0] * SIZE + c[1]; if (game.g[c[0]][c[1]] && !seen.has(k)) { seen.add(k); uniq.push(c); } });
    if (!uniq.length) return;
    collectItems(game, uniq);
    const gain = Math.round(uniq.length * 15 * (starOn() ? 2 : 1) * (game.diff === 'hard' ? 1.3 : 1));
    game.score += gain; game.cleared += uniq.length;
    if (G === game) {
      const mid = uniq[Math.floor(uniq.length / 2)];
      float(mid[0], mid[1], label + ' +' + fmt(gain), 'is-big'); hud();
      uniq.forEach(c => { const t = game.g[c[0]][c[1]], el = game.els.get(t.id); if (el) el.classList.add('is-pop'); fxBurst(c[0], c[1], color || COLOR[t.k], 12, 1.2); });
      shake(uniq.length >= 9); sndBoom();
    }
    await sleep(200);
    uniq.forEach(c => { const t = game.g[c[0]][c[1]]; if (!t) return; const el = game.els && game.els.get(t.id); if (el) { el.remove(); game.els.delete(t.id); } game.g[c[0]][c[1]] = null; });
    const born = settle(game.g, DIFFS[game.diff].kinds);
    seedItems(game, born);
    if (G === game) {
      const b = boardEl();
      born.forEach(n => { const el = tileEl(n.t); place(el, n.from, n.c); if (b) b.appendChild(el); game.els.set(n.t.id, el); });
      if (b) void b.offsetWidth;
      game.g.forEach((row, r) => row.forEach((t, c) => { const el = game.els.get(t.id); if (el) place(el, r, c); }));
    }
    await sleep(210);
  }

  async function applyItem(game, got) {
    const it = ITEMS[got.item]; if (!it) return;
    game.itemsGot++;
    if (G === game) { float(got.r, got.c, it.badge + ' ' + it.name + '!', 'is-item'); itemPop(got.r, got.c, it); fxRing(got.r, got.c, it.color); setTimeout(() => fxRing(got.r, got.c, '#fff'), 110); fxBurst(got.r, got.c, it.color, 36, 1.6); fxBurst(got.r, got.c, '#FFD27A', 14, 1.1); sndItem(got.item); }
    if (got.item === 'life') {
      game.lifeBonus = (game.lifeBonus || 0) + 1;   // 관리자·소비자 모두 아이템 먹을 때마다 목숨 +1, 증가 횟수 무제한
      if (!game.admin) game.lives = game.lives + 1;   // 소비자: 기본 3개에서 한도 없이 누적 / 관리자: 무제한(∞) 표시에 +N 누적
      const st = A().state(), p = P(st); p.h++; if (p.h >= HEART_MAX) p.hAt = 0; A().save();
      if (G === game) banner('♥ 목숨 +1 (' + lifeLabel(game) + ')', '시간이 끝나도 20초 부활해요 · 아이템 목숨은 한도 없이 쌓여요', 'is-life');
    } else if (got.item === 'clock') {
      addTime(game, 8000, '시간 아이템');
    } else if (got.item === 'star') {
      game.starUntil = Math.max(game.starUntil, Date.now()) + 12000;
    } else if (got.item === 'shield') {
      game.freezeUntil = Math.max(game.freezeUntil, Date.now()) + 6000;
    } else if (got.item === 'shuffle') {
      shuffle(game.g, DIFFS[game.diff].kinds);
      if (G === game) { mount(); setTimeout(hint, 350); }
      await sleep(160);
    } else if (got.item === 'magnet') {
      const count = {}; let bestK = 0, bestN = -1;
      game.g.forEach(row => row.forEach(t => { if (t) { count[t.k] = (count[t.k] || 0) + 1; if (count[t.k] > bestN) { bestN = count[t.k]; bestK = t.k; } } }));
      const cells = [];
      game.g.forEach((row, r) => row.forEach((t, c) => { if (t && t.k === bestK) cells.push([r, c]); }));
      await clearCells(game, cells, '◎ 자석', COLOR[bestK]);
      await resolve(game, null);
    } else if (got.item === 'bomb') {
      const cells = [];
      for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++) { const r = got.r + dr, c = got.c + dc; if (r >= 0 && r < SIZE && c >= 0 && c < SIZE && !(Math.abs(dr) === 2 && Math.abs(dc) === 2)) cells.push([r, c]); }
      beam(got.r, got.c, 'bomb'); shake(true);
      await clearCells(game, cells, '✸ 대폭탄', '#F27E3D');
      await resolve(game, null);
    } else if (got.item === 'rowline' || got.item === 'colline') {
      const cells = [];
      for (let i = 0; i < SIZE; i++) cells.push(got.item === 'rowline' ? [got.r, i] : [i, got.c]);
      beam(got.r, got.c, got.item === 'rowline' ? 'row' : 'col');
      await clearCells(game, cells, got.item === 'rowline' ? '↔ 가로줄 삭제' : '↕ 세로줄 삭제', ITEMS[got.item].color);
      await resolve(game, null);
    } else if (got.item === 'cross') {
      beam(got.r, got.c, 'row'); beam(got.r, got.c, 'col');
      const cells = [];
      for (let i = 0; i < SIZE; i++) { cells.push([got.r, i]); cells.push([i, got.c]); }
      await clearCells(game, cells, '✚ 십자', '#E0483C');
      await resolve(game, null);
    }
    if (G === game) hud();
  }

  /* 스테이지 목표 달성 → 화려한 클리어 축하 화면에서 멈춤. '다음 스테이지' 클릭시에만 넘어간다 */
  function showClear(game, pend) {
    const b = boardEl(); if (!b) return;
    const old = b.querySelector('.pg-clear'); if (old) old.remove();
    const el = document.createElement('div');
    el.className = 'pg-clear' + (pend.boss ? ' is-boss' : '');
    let confetti = '', stars = '';
    for (let i = 0; i < 70; i++) confetti += '<i style="left:' + (Math.random() * 100).toFixed(1) + '%;background:' + COLOR[rnd(6)] + ';animation-delay:' + (Math.random() * 1.6).toFixed(2) + 's;animation-duration:' + (1.8 + Math.random() * 1.8).toFixed(2) + 's;transform:rotate(' + rnd(360) + 'deg)"></i>';
    for (let i = 0; i < 26; i++) stars += '<s style="left:' + (Math.random() * 100).toFixed(1) + '%;top:' + (Math.random() * 100).toFixed(1) + '%;animation-delay:' + (Math.random() * 1.4).toFixed(2) + 's">✦</s>';
    el.innerHTML = '<div class="pg-clear-rays"></div><div class="pg-clear-stars">' + stars + '</div><div class="pg-clear-confetti">' + confetti + '</div>' +
      '<div class="pg-clear-card"><div class="pg-clear-trophy">🏆</div>' +
      '<div class="pg-clear-kicker">' + (pend.boss ? '👑 BOSS STAGE CLEAR 👑' : '✨ STAGE CLEAR ✨') + '</div>' +
      '<div class="pg-clear-title">스테이지 ' + pend.cleared + ' 클리어!</div>' +
      '<div class="pg-clear-score">' + fmt(game.score) + '점</div>' +
      '<div class="pg-clear-sub">시간 보너스 <b>+' + (pend.bonus / 1000) + '초</b> · ' + pend.parts.join(' · ') + '<br>' +
      '최고 ' + game.stageCombo + '연쇄 · 목숨 ' + lifeLabel(game) + (game.admin ? ' 무제한' : '') + '<br>다음 목표 ' + fmt(stageTarget(game.diff, pend.cleared + 1)) + '점</div>' +
      '<button class="pg-clear-next" data-act="pg-next-stage">다음 스테이지 ' + (pend.cleared + 1) + ' ▶</button>' +
      '<div class="pg-clear-hint">버튼을 눌러야 다음 스테이지로 넘어가요 · 그동안 시간은 멈춰 있어요</div></div>';
    b.appendChild(el);
    sndStage(); shake(true);
    try { if (navigator.vibrate) navigator.vibrate([60, 40, 60, 40, 140]); } catch (e) { /* 진동 없어도 진행 */ }
    const boom = () => { if (G !== game || !game.clearWait) return;
      for (let i = 0; i < 6; i++) fxBurst(rnd(SIZE), rnd(SIZE), COLOR[rnd(6)], 30, 2);
      fxRing(3, 3, '#FFD27A'); fxRing(rnd(SIZE), rnd(SIZE), '#fff'); };
    boom(); setTimeout(boom, 380); setTimeout(boom, 820);
    clearInterval(game.clearFx);
    game.clearFx = setInterval(boom, 1500);
  }
  function checkStage(game) {
    if (game.clearWait) return;
    const target = stageTarget(game.diff, game.stage);
    if (game.score - game.stageStart < target) { if (G === game) hud(); return; }
    const cleared = game.stage, boss = cleared % 5 === 0;
    const base = boss ? 25000 : 15000;
    const elapsed = Date.now() - (game.stageStartAt || Date.now());
    const fast = elapsed <= 30000 ? 5000 : elapsed <= 45000 ? 3000 : 0;
    const combo = (game.stageCombo || 0) >= 4 ? 4000 : (game.stageCombo || 0) >= 3 ? 2000 : 0;
    const bonus = base + fast + combo;
    const parts = ['기본 +' + (base / 1000) + '초'];
    if (fast) parts.push('빠른 클리어 +' + (fast / 1000) + '초');
    if (combo) parts.push('콤보 +' + (combo / 1000) + '초');
    game.pendingClear = { cleared: cleared, boss: boss, bonus: bonus, parts: parts, stageStartNext: game.stageStart + target };
    game.clearWait = true; clearTimeout(game.hintT); clearHint();
    const _st = A().state(), pp = P(_st);
    if (!_st.admin && cleared + 1 > pp.unlocked) { pp.unlocked = Math.min(STAGE_MAX, cleared + 1); A().save(); }
    if (G === game) { hud(); showClear(game, game.pendingClear); }
  }
  /* 다음 스테이지 버튼을 눌렀을 때만 진행 */
  function nextStage() {
    const game = G; if (!game || !game.clearWait || !game.pendingClear) return;
    const pend = game.pendingClear;
    game.pendingClear = null; game.clearWait = false;
    clearInterval(game.clearFx);
    const b = boardEl(); if (b) { const el = b.querySelector('.pg-clear'); if (el) el.remove(); }
    game.stage = pend.cleared + 1; game.stageStart = pend.stageStartNext;
    game.stageStartAt = Date.now(); game.stageCombo = 0; game.last = Date.now();
    game.score += pend.boss ? 1000 : 500;
    banner((game.stage % 5 === 0 ? '👑 보스 스테이지 ' : '스테이지 ') + game.stage + ' 시작!',
      '목표 ' + fmt(stageTarget(game.diff, game.stage)) + '점 · 시간 +' + (pend.bonus / 1000) + '초', 'is-stage');
    sndStage();
    for (let i = 0; i < 7; i++) fxBurst(rnd(SIZE), rnd(SIZE), COLOR[rnd(6)], 22, 1.6);
    addTime(game, pend.bonus, '스테이지 클리어');
    hud(); armHint();
    checkStage(game);   // 초과 점수로 다음 목표까지 채웠으면 다시 클리어 화면에서 클릭 대기
  }

  async function trySwap(a, b) {
    const game = G;
    if (!playing() || game.busy || game.clearWait) return;
    if (Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) !== 1) return;
    game.busy = true; clearMarks(); clearTimeout(game.hintT);
    const ta = game.g[a[0]][a[1]], tb = game.g[b[0]][b[1]];
    swapCells(game.g, a, b);
    place(game.els.get(ta.id), b[0], b[1]); place(game.els.get(tb.id), a[0], a[1]);
    await sleep(180);
    if (G !== game) return;
    if (!runs(game.g).length) {
      swapCells(game.g, a, b);
      place(game.els.get(ta.id), a[0], a[1]); place(game.els.get(tb.id), b[0], b[1]);
      tone(220, 0.1, 'sine', 0.04);
      await sleep(180);
    } else {
      game.moves++;
      await resolve(game, [a, b]);
      while (game.itemQ.length && G === game) await applyItem(game, game.itemQ.shift());
      checkStage(game);
    }
    if (G !== game) return;
    game.busy = false;
    if (game.clearWait) return;   // 클리어 화면 — 다음 스테이지 클릭 대기 (타이머 정지)
    if (game.left <= 0) { maybeFinish(); return; }
    armHint();
  }

  /* 아이템 타일을 누르면 바로 발동 — 줄 삭제·폭탄·십자·자석은 그 자리에서 터지고, 나머지는 효과만 적용 */
  async function activateItem(r, c) {
    const game = G; if (!playing() || game.busy || game.clearWait) return;
    const t = game.g[r][c]; if (!t || !t.item) return;
    game.busy = true; clearMarks();
    const got = { item: t.item, r: r, c: c }; t.item = '';
    const el = game.els.get(t.id);
    if (el) { el.classList.remove('has-item'); const badge = el.querySelector('.pg-item'); if (badge) badge.remove(); }
    await applyItem(game, got);
    while (game.itemQ.length && G === game) await applyItem(game, game.itemQ.shift());
    if (G !== game) return;
    checkStage(game);
    game.busy = false; hud();
    if (game.clearWait) return;
    armHint();
    if (game.left <= 0) maybeFinish();
  }
  function bindBoard(b) {
    let drag = null;
    const cellAt = e => { const q = b.getBoundingClientRect(); return [Math.min(SIZE - 1, Math.max(0, Math.floor((e.clientY - q.top) / q.height * SIZE))), Math.min(SIZE - 1, Math.max(0, Math.floor((e.clientX - q.left) / q.width * SIZE)))]; };
    b.addEventListener('pointerdown', e => {
      if (!playing() || G.busy || G.clearWait) return;
      clearHint(); armHint();
      drag = { cell: cellAt(e), x: e.clientX, y: e.clientY };
      try { b.setPointerCapture(e.pointerId); } catch (err) { /* 없어도 동작 */ }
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
      const tile = G.g[c[0]][c[1]];
      if (tile && tile.item && !(s && Math.abs(s[0] - c[0]) + Math.abs(s[1] - c[1]) === 1)) { activateItem(c[0], c[1]); return; }
      const same = s && s[0] === c[0] && s[1] === c[1];
      clearMarks();
      if (!same) { G.sel = c; const el = G.els.get(G.g[c[0]][c[1]].id); if (el) el.classList.add('is-sel'); }
    });
    b.addEventListener('pointercancel', () => { drag = null; });
  }

  function start() {
    const st = A().state(), p = P(st);
    if (playing()) return;
    audio();
    if (!premium(st)) {
      if (p.h <= 0) { A().toast('하트가 없어요 · ' + nextHeart(p) + ' 뒤에 1개가 채워져요', 'heart'); return; }
      if (p.h >= HEART_MAX) p.hAt = Date.now();
      p.h--;
    }
    stopGame();
    const d = DIFFS[p.diff];
    G = {
      g: newBoard(d.kinds), diff: p.diff, score: 0, maxCombo: 0, cleared: 0, moves: 0,
      left: d.time, timeCap: d.time, state: 'play', busy: false, sel: null, els: new Map(), admin: !!st.admin, clearWait: false, pendingClear: null, clearFx: 0,
      last: Date.now(), hintT: 0, iv: 0, stage: p.selStage || 1, stageStart: 0, lives: st.admin ? Infinity : 3, lifeBonus: 0,
      starUntil: 0, freezeUntil: 0, itemQ: [], sinceItem: 14, itemsGot: 0, stageStartAt: Date.now(), stageCombo: 0, dispLeft: null, dispRate: 20
    };
    /* 시작 판에 아이템 2개 미리 심어 재미를 바로 보여 준다 */
    G.g[rnd(SIZE)][rnd(SIZE)].item = 'clock';
    G.g[rnd(SIZE)][rnd(SIZE)].item = ITEM_KEYS[rnd(ITEM_KEYS.length)];
    A().save(); A().render();
    G.iv = setInterval(tick, 100);
    armHint();
    setTimeout(() => { if (playing()) banner((G.stage % 5 === 0 ? '보스 스테이지 ' : '스테이지 ') + G.stage, '목표 ' + fmt(stageTarget(G.diff, G.stage)) + '점 · ' + DIFFS[G.diff].label, 'is-stage'); }, 350);
  }
  function tick() {
    if (!playing()) return;
    const now = Date.now(), dt = Math.min(1000, Math.max(0, now - G.last)); G.last = now;
    if (G.clearWait) return;   // 클리어 축하 화면 동안 타이머 정지 — 다음 스테이지 클릭시에만 재개
    if (document.hidden || A().phone.querySelector('.sheet-backdrop, .ad')) return;
    if (!frozen()) G.left -= dt;
    if (G.dispLeft != null && G.dispLeft < G.left) G.dispLeft = Math.min(G.left, G.dispLeft + dt * (G.dispRate || 20));
    else G.dispLeft = G.left;
    hud();
    if (G.left <= 0 && !G.busy) maybeFinish();
  }
  function stopGame() { if (!G) return; clearInterval(G.iv); clearInterval(G.clearFx); clearTimeout(G.hintT); G = null; }
  function maybeFinish() {
    const game = G; if (!game || game.state !== 'play' || game.clearWait) return;
    if (game.admin || game.lives > 0) {                          // 목숨 부활 (관리자 무제한 · 소비자 기본 3 + 아이템 무제한 누적)
      if (!game.admin) game.lives--;
      game.dispLeft = 0; game.dispRate = 34; game.left = 20000; game.timeCap = Math.max(game.timeCap, 20000); game.last = Date.now();
      banner('♥ 목숨 사용!', '20초 더 플레이해요 · 남은 목숨 ' + (game.admin ? lifeLabel(game) + ' 무제한' : game.lives), 'is-life');
      sndStage(); shake(false); hud();
      return;
    }
    finish();
  }
  function finish() {
    const game = G; if (!game || game.state !== 'play') return;
    clearInterval(game.iv); clearTimeout(game.hintT);
    game.state = 'over'; game.left = 0;
    sndOver();
    const st = A().state(), p = P(st), best = game.score > p.best;
    p.plays++; if (best) p.best = game.score;
    if (!st.admin && game.stage > p.stageBest) p.stageBest = game.stage;
    if (!st.admin && game.stage > p.unlocked) p.unlocked = Math.min(STAGE_MAX, game.stage);
    p.items += game.itemsGot;
    game.newBest = best && game.score > 0;
    p.last = { score: game.score, combo: game.maxCombo, stage: game.stage, at: AT.dayKey() };
    if (game.score > 0) { p.q.push({ score: game.score, combo: game.maxCombo, moves: game.moves, at: AT.dayKey(), ref: 'g' + Date.now().toString(36) + rnd(1e6).toString(36) }); if (p.q.length > 20) p.q.splice(0, p.q.length - 20); }
    A().save(); A().render();
    if (window.ATSync && window.ATSync.now) setTimeout(() => window.ATSync.now(), 600);
  }

  /* ---------- 화면 ---------- */
  const hearts = (st, p) => premium(st) ? '<span class="pill pill--gold pill--xs">' + ic('heart', 'ic--xs') + ' 무제한</span>'
    : '<span class="pg-hearts" role="img" aria-label="하트 ' + p.h + '개">' + (p.h > HEART_MAX ? ic('heart', 'ic--s') + '<b>×' + p.h + '</b>' : Array.from({ length: HEART_MAX }, (_, i) => '<span class="' + (i < p.h ? '' : 'off') + '">' + ic('heart', 'ic--s') + '</span>').join('')) + '</span>';
  const diffChips = p => '<div class="pg-diffs" role="group" aria-label="난이도">' + Object.keys(DIFFS).map(k =>
    '<button class="pg-diff' + (p.diff === k ? ' is-on' : '') + '" data-act="pg-diff" data-d="' + k + '">' + DIFFS[k].label + '</button>').join('') + '</div>' +
    '<div class="cap">' + DIFFS[p.diff].desc + ' · 스테이지 목표를 채우면 시간 보너스</div>';
  const itemLegend = '<div class="pg-items">' + ITEM_KEYS.map(k =>
    '<span class="pg-legend"><b style="background:' + ITEMS[k].color + '">' + ITEMS[k].badge + '</b>' + ITEMS[k].name + ' · ' + ITEMS[k].desc + '</span>').join('') + '</div>';
  S.pang = function (st) {
    const p = P(st), play = playing(), over = !!G && G.state === 'over';
    let cover = '';
    if (over) {
      cover = '<div class="pg-cover" id="pgCover"><div class="label" style="color:#CFC9F5">시간 끝 · 스테이지 ' + G.stage + '까지</div><div class="num num--xl" id="pgFinal">' + fmt(G.score) + '</div>' +
        (G.newBest ? '<span class="pill pill--gold">' + ic('trophy', 'ic--xs') + ' 새 최고 기록</span>' : '<div class="cap">최고 ' + fmt(p.best) + '점 · 최고 스테이지 ' + p.stageBest + '</div>') +
        '<div class="cap">가장 긴 연쇄 ' + G.maxCombo + ' · 아이템 ' + G.itemsGot + '개 · 움직인 횟수 ' + G.moves + '</div>' +
        diffChips(p) +
        '<button class="btn btn--primary" data-act="pg-start">' + ic('refresh', 'ic--s') + ' 다시 하기</button>' +
        '<div class="btn-row" style="width:100%;max-width:240px"><button class="btn btn--cosmos btn--sm" data-go="pangrank">랭킹</button><button class="btn btn--cosmos btn--sm" data-act="pg-share">자랑하기</button></div></div>';
    } else if (!play) {
      const empty = !premium(st) && p.h <= 0;
      cover = '<div class="pg-cover" id="pgCover"><div class="h2">알지팡</div><div class="cap">같은 그림 3개 이상을 한 줄로!<br>스테이지 목표를 채우면 시간이 늘어나요.</div>' +
        '<div class="pill pill--cosmos">' + ic('trophy', 'ic--xs') + ' 내 최고 ' + fmt(p.best) + '점' + (p.stageBest ? ' · 스테이지 ' + p.stageBest : '') + '</div>' +
        diffChips(p) +
        '<button class="btn btn--cosmos btn--sm" data-go="pangstage">스테이지 선택 · 지금 ' + (p.selStage || 1) + '단계 (해금 ' + (st.admin ? STAGE_MAX : p.unlocked) + '/' + STAGE_MAX + ')</button>' +
        (empty ? '<div class="cap">하트가 없어요 · <b id="pgNext">' + nextHeart(p) + '</b> 뒤에 1개가 채워져요</div>'
          : '<button class="btn btn--primary" data-act="pg-start">' + ic('play', 'ic--s') + ' 스테이지 ' + (p.selStage || 1) + ' 시작 (하트 1개)</button>') +
        '<button class="btn btn--cosmos btn--sm" data-go="pangrank">이번 주 랭킹</button></div>';
    }
    return '<div class="screen">' + appbar({ title: '알지팡', eyebrow: '스테이지 그림 맞추기', right: play ? '<button class="iconbtn" data-act="pg-quit" aria-label="게임 그만두기">' + ic('x') + '</button>' : '<button class="iconbtn" data-go="pangrank" aria-label="랭킹">' + ic('trophy') + '</button>' }) +
      '<main class="content" style="gap:10px">' +
      '<div class="pg-hud"><div><div class="label">점수</div><div class="sc" id="pgScore">' + fmt(G ? G.score : 0) + '</div></div><div class="pill pill--muted" id="pgTime">' + (G ? Math.ceil(Math.max(0, G.left) / 1000) : Math.round(DIFFS[p.diff].time / 1000)) + '초</div><div style="display:flex;justify-content:flex-end">' + hearts(st, p) + '</div></div>' +
      '<div class="pg-sub"><span id="pgStage">' + (G ? (G.stage % 5 === 0 ? '보스 스테이지 ' : '스테이지 ') + G.stage : '스테이지 1') + '</span>' +
      '<span class="pg-target" id="pgTarget"><i style="transform:scaleX(0)"></i></span><span id="pgTargetLb">목표 0 / ' + fmt(stageTarget(p.diff, G ? G.stage : 1)) + '</span>' +
      '<span class="pg-lives" id="pgLives" aria-label="목숨">' + (st.admin ? (G ? lifeLabel(G) : '♥×∞') : G ? (G.lives ? '♥×' + G.lives : '<span class="off">♥×0</span>') : '♥×3') + '</span></div>' +
      '<div class="pg-fxtags" id="pgFx" style="display:none"></div>' +
      '<div class="pg-time"><i id="pgBar" style="transform:scaleX(' + (G ? Math.min(1, Math.max(0, G.left) / G.timeCap) : 1) + ')"></i></div>' +
      '<div class="pg-wrap"><div class="pg-board" role="application" aria-label="알지팡 판 · 이웃한 두 그림을 밀어서 바꿔요">' + '</div>' + cover + '</div>' +
      (play ? '<p class="cap" style="text-align:center">밀거나 두 칸을 눌러 바꿔요 · 아이템 배지를 누르면 바로 발동 (줄 삭제·폭탄)</p>'
        : '<div class="card card--soft" style="gap:6px"><div class="section-head"><span class="cap">지금까지 ' + fmt(p.plays) + '판 · 아이템 ' + fmt(p.items) + '개 획득</span><span class="cap">' + NAME.slice(0, DIFFS[p.diff].kinds).join(' · ') + '</span></div>' +
          '<p class="cap">소비자 기본 목숨 3개·관리자 무제한, 아이템 먹을 때마다 목숨 +1(증가 횟수 무제한, 관리자는 ♥×∞ +N 표시). 블록 4개 매치는 점수 ×2, 5개 이상은 ×4예요. 콤보는 무제한 — 3연쇄부터 시간 추가, 점수는 연쇄마다 곱절(×2·×4·×8…). 스테이지 클리어하면 축하 화면에서 멈추고 다음 스테이지 버튼을 눌러야 넘어가요(+15초, 보스 +25초).</p>' + itemLegend + '</div>') +
      '</main>' + (play ? '' : tabbar('pang')) + '</div>';
  };
  let nextIv = 0;
  X.after.pang = function (st, phone) {
    const b = phone.querySelector('.pg-board'); if (!b) return;
    bindBoard(b);
    if (G) mount();
    else { const g = newBoard(DIFFS[P(st).diff].kinds); g.forEach((row, r) => row.forEach((t, c) => { const el = tileEl(t); place(el, r, c); b.appendChild(el); })); fxMount(b); }
    clearInterval(nextIv);
    if (phone.querySelector('#pgNext')) nextIv = setInterval(() => {
      const el = A().phone.querySelector('#pgNext'), p = P(A().state());
      if (!el) { clearInterval(nextIv); return; }
      if (p.h > 0) { clearInterval(nextIv); if (A().canRedraw()) A().render(); } else el.textContent = nextHeart(p);
    }, 1000);
  };
  X.leave.pang = function () { clearInterval(nextIv); stopGame(); };
  X.back.push(function (st) {
    if (st.route !== 'pang' || !playing()) return false;
    X.acts['pg-quit'](); return true;
  });

  /* 스테이지 선택 — 100단계, 클리어하면 다음 단계 해금, 5단계마다 보스 */
  S.pangstage = function (st) {
    const p = P(st), unl = st.admin ? STAGE_MAX : p.unlocked;
    let cells = '';
    for (let n = 1; n <= STAGE_MAX; n++) {
      const locked = n > unl, boss = n % 5 === 0;
      cells += '<button class="pg-stage-cell' + (boss ? ' is-boss' : '') + (n === p.selStage ? ' is-on' : '') + (locked ? ' is-locked' : '') + '"' +
        (locked ? ' disabled aria-label="스테이지 ' + n + ' 잠김"' : ' data-act="pg-stage-pick" data-n="' + n + '" aria-label="스테이지 ' + n + ' 선택"') + '>' +
        (locked ? ic('lock', 'ic--s') : '<b>' + n + '</b>') + (boss ? '<span>보스</span>' : '') + '</button>';
    }
    const sel = p.selStage || 1;
    return '<div class="screen">' + appbar({ back: true, title: '스테이지 선택', eyebrow: '알지팡 · 해금 ' + unl + '/' + STAGE_MAX + (st.admin ? ' · 관리자 테스트' : '') }) +
      '<main class="content" style="gap:12px">' +
      '<div class="card card--cosmos"><div class="label" style="color:var(--cosmos-muted)">선택한 스테이지</div>' +
      '<div class="num num--lg" style="color:#fff">' + (sel % 5 === 0 ? '보스 ' : '') + sel + '단계</div>' +
      '<p class="cap" style="color:var(--cosmos-muted)">' + DIFFS[p.diff].label + ' 기준 목표 ' + fmt(stageTarget(p.diff, sel)) + '점 · 클리어하면 다음 스테이지 해금 + 시간 보너스' + (sel % 5 === 0 ? ' · 보스는 목표가 높고 보너스도 커요' : '') + '</p>' +
      '<button class="btn btn--primary" data-act="pg-stage-go">' + ic('play', 'ic--s') + ' 이 스테이지로 시작</button></div>' +
      '<div class="pg-stage-grid">' + cells + '</div>' +
      '<p class="cap">' + (st.admin ? '관리자 테스트 모드: 100단계 전부 열려 있어요. 원하는 단계를 눌러 바로 시작하세요.' : '잠긴 스테이지는 앞 단계를 클리어하면 열려요.') + ' 난이도는 단계가 오를수록 목표 점수가 높아져요.</p>' +
      '</main></div>';
  };

  S.pangrank = function (st) {
    const p = P(st), R = st.pangRank;
    const rows = R && Array.isArray(R.top) && R.top.length ? '<div class="list list--card">' + R.top.map((x, i) => '<div class="pg-rank' + (x.mine ? ' is-me' : '') + '"><span class="no">' + (i + 1) + '</span><span>' + AT.escHtml(x.nick) + (x.mine ? ' (나)' : '') + '</span><span class="pt">' + fmt(x.score) + '</span></div>').join('') + '</div>'
      : '<div class="empty-box">' + ic('trophy') + '<p class="body">' + (R && R.error ? '랭킹을 불러오지 못했어요. 연결되면 다시 보여 드려요.' : R ? '이번 주 첫 기록의 주인공이 되어 보세요.' : '랭킹을 불러오는 중…') + '</p></div>';
    return '<div class="screen">' + appbar({ back: true, title: '이번 주 랭킹', eyebrow: '알지팡' }) +
      '<main class="content" style="gap:12px"><div class="card card--cosmos"><div class="label" style="color:var(--cosmos-muted)">내 최고 점수</div><div class="section-head"><span class="num num--lg" style="color:#fff">' + fmt(p.best) + '점</span>' +
      (R && R.me && R.me.rank ? '<span class="pill pill--cosmos">이번 주 ' + R.me.rank + '위 · ' + fmt(R.me.score) + '점</span>' : '') + '</div>' +
      '<div class="cap" style="color:var(--cosmos-muted)">최고 스테이지 ' + p.stageBest + ' · 아이템 ' + fmt(p.items) + '개 획득 · ' + fmt(p.plays) + '판</div></div>' + rows +
      '<p class="cap">랭킹은 매주 월요일 0시에 새로 시작해요. 이름은 광장 › 내 이름에서 바꿀 수 있어요.</p></main></div>';
  };
  X.after.pangrank = function () {
    const sync = window.ATSync;
    const done = (r, err) => { const s = A().state(); if (s.route !== 'pangrank') return; s.pangRank = (err || !r) ? { error: true, top: [], at: Date.now() } : { top: (Array.isArray(r.top) ? r.top : []).slice(0, 50).map(x => ({ nick: String(x.nick || '').slice(0, 20), score: x.score | 0, mine: !!x.mine })), me: r.me && r.me.rank ? { rank: r.me.rank | 0, score: r.me.score | 0 } : null, at: Date.now() }; if (A().canRedraw()) A().render(); };
    const s = A().state();
    if (s.pangRank && s.pangRank.at && Date.now() - s.pangRank.at < 15000) return;
    if (!sync || !sync.call) { if (!s.pangRank || !s.pangRank.error) { s.pangRank = { error: true, top: [], at: Date.now() }; A().render(); } return; }
    sync.call('pang/top').then(r => done(r.j, !r.ok), () => done(null, true));
  };

  Object.assign(X.acts, {
    'pg-start': start,
    'pg-next-stage': nextStage,
    'pg-stage-pick': el => { const st = A().state(), p = P(st); const n = +el.dataset.n; if (n >= 1 && n <= (st.admin ? STAGE_MAX : p.unlocked)) { p.selStage = n; A().save(); A().render(); } },
    'pg-stage-go': () => { A().go('pang'); setTimeout(start, 60); },
    'pg-diff': el => { const p = P(A().state()); if (DIFFS[el.dataset.d]) { p.diff = el.dataset.d; A().save(); A().render(); } },
    'pg-quit': () => A().sheet('게임을 그만둘까요?', '지금 점수는 기록되지 않고, 쓴 하트는 돌아오지 않아요.', '그만두기', () => { stopGame(); A().render(); }, true),
    'pg-share': () => {
      const p = P(A().state()); if (!p.last) return;
      const txt = '알지팡 ' + fmt(p.last.score) + '점, 스테이지 ' + (p.last.stage || 1) + '까지! 가장 긴 연쇄 ' + p.last.combo + '. 내 최고 기록은 ' + fmt(p.best) + '점이에요.';
      if (window.ATSns) window.ATSns.compose('game', txt); else A().toast('광장 기능을 불러오지 못했어요', 'info');
    }
  });

  window.ATPang = {
    state: P, queue: st => P(st).q.slice(), ack: (st, ref) => { const p = P(st); p.q = p.q.filter(x => x.ref !== ref); },
    _: { runs: runs, plan: plan, settle: settle, findMove: findMove, newBoard: newBoard, shuffle: shuffle, mk: mk, game: () => G, swap: (a, b) => trySwap(a, b), mount: mount, finish: finish, stageTarget: stageTarget, DIFFS: DIFFS, ITEMS: ITEMS, SIZE: SIZE }
  };
})();
