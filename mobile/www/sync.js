/* 알지톡 서버 동기화 — app.js 다음에 읽는다. 앱(index.html · AT_APP)에서만 동작한다.
   올리는 것   소원 목록(문장·상태·횟수) · 전달 횟수(하루·누적) · 연속 기록 · 결제 기록 · 소원클럽 후기 · 응원
   올리지 않음 녹음한 목소리 — 기기에만 있다
   받는 것     회사 정보 · 상품 가격 · 도서 목록 · 소원클럽 글 · 공지 · 앱 버전 안내 · 내 프리미엄 · 내 서재
   인터넷이 없으면 그대로 쓰다가 다시 연결되면 밀린 것을 올린다 (같은 전달 묶음은 batch 번호로 한 번만 센다). */
(function () {
  'use strict';
  const APP = window.ATApp, AT = window.AT;
  if (!window.AT_APP || !APP || !AT || typeof fetch !== 'function') return;
  const BASE = String(window.AT_SERVER || '').replace(/\/+$/, '');
  if (!/^https?:\/\/[^\s"'<>]+$/.test(BASE)) return;
  const API = BASE + '/api/index.php?r=';
  const KEY = 'algetalk-sync-v1', VERSION = String(window.AT_VERSION || '0.0.0');
  const UA = navigator.userAgent || '';
  const PLATFORM = /Android/i.test(UA) ? 'android' : /iPhone|iPad|iPod/i.test(UA) ? 'ios' : 'web';
  const SYNC_MS = 60000, CONFIG_MS = 5 * 60000;
  const COVER = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/;
  let meta = loadMeta(), lastSt = APP.state(), busy = false, again = false, status = 'idle', blocked = false, lastConfigAt = 0, applied = '', soon = 0;

  /* ---------- 작은 도구 ---------- */
  function loadMeta() { try { const m = JSON.parse(localStorage.getItem(KEY) || 'null'); if (m && typeof m === 'object') return m; } catch (e) { /* 깨진 값 */ } return {}; }
  function saveMeta() { try { localStorage.setItem(KEY, JSON.stringify(meta)); } catch (e) { /* 저장 공간 부족 */ } }
  const st = () => APP.state();
  const clean = (v, max) => String(v == null ? '' : v).replace(/[<>"`\u0000-\u001f\u007f]/g, '').slice(0, max || 300);
  const int = (v, max) => Math.max(0, Math.min(max || 1e12, Math.floor(Number(v) || 0)));
  const httpsUrl = v => /^https:\/\/[^\s"'<>]{3,300}$/.test(String(v || '')) ? String(v) : '';
  function uuid() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    const b = crypto.getRandomValues(new Uint8Array(16)); b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
    const x = Array.from(b, v => v.toString(16).padStart(2, '0')).join('');
    return x.slice(0, 8) + '-' + x.slice(8, 12) + '-' + x.slice(12, 16) + '-' + x.slice(16, 20) + '-' + x.slice(20);
  }
  function cmpVer(a, b) {
    const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number);
    for (let i = 0; i < Math.max(x.length, y.length); i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return d > 0 ? 1 : -1; }
    return 0;
  }
  function refreshSafe() {                                   // 글을 쓰는 중·녹음 중에는 다시 그리지 않는다 (다음 화면 이동 때 반영)
    const a = document.activeElement;
    if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return;
    const r = st().route;
    if (r === 'splash' || r === 'record1' || r === 'record2') return;
    APP.refresh();
  }
  function setStatus(s) { const was = status; status = s; if (was !== s && st().route === 'settings') refreshSafe(); }

  async function call(route, body) {
    const ctl = typeof AbortController === 'function' ? new AbortController() : null;
    const timer = ctl ? setTimeout(() => ctl.abort(), 15000) : 0;
    const headers = {};
    if (body) headers['Content-Type'] = 'application/json';
    if (meta.token) headers.Authorization = 'Bearer ' + meta.token;
    try {
      const r = await fetch(API + route, { method: body ? 'POST' : 'GET', headers, body: body ? JSON.stringify(body) : undefined, signal: ctl ? ctl.signal : undefined, cache: 'no-store', credentials: 'omit' });
      let j = null;
      try { j = await r.json(); } catch (e) { /* JSON 이 아닌 응답 */ }
      if (r.status === 401 && meta.token) { meta.token = ''; meta.uid = 0; meta.pending = null; saveMeta(); }   // 서버에서 지워진 기기 → 다음에 새로 등록
      if (r.status === 403 && j && j.error === 'blocked') blocked = true;
      return { status: r.status, ok: !!(r.ok && j && j.ok), j: j || {} };
    } finally { if (timer) clearTimeout(timer); }
  }

  async function ensureToken() {
    if (meta.token) return true;
    const r = await call('auth/device', { platform: PLATFORM, appVersion: VERSION });
    if (!r.ok || !/^[a-f0-9]{64}$/.test(r.j.token || '')) return false;
    meta.token = r.j.token; meta.uid = int(r.j.uid); meta.ackTotal = 0; meta.pending = null; meta.wishHash = ''; meta.sentOrders = []; meta.cheers = {};
    saveMeta();
    return true;
  }

  /* ---------- 서버 → 앱 ---------- */
  function sanitizeConfig(j) {
    const c = j.company || {};
    const cats = AT.CATS || {};
    return {
      company: { supportEmail: /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(c.supportEmail || '') ? clean(c.supportEmail, 120) : '', youtubeUrl: httpsUrl(c.youtubeUrl),
        termsUrl: httpsUrl(c.termsUrl), privacyUrl: httpsUrl(c.privacyUrl), biz: (Array.isArray(c.biz) ? c.biz : []).slice(0, 12).filter(r => Array.isArray(r) && r[0] && r[1]).map(r => [clean(r[0], 30), clean(r[1], 120)]) },
      products: Object.keys(j.products || {}).reduce((o, k) => { const p = j.products[k] || {}; o[clean(k, 16)] = { name: clean(p.name, 80), price: int(p.price, 1e8), cycle: clean(p.cycle, 20), trial: int(p.trial, 90), desc: clean(p.desc, 200) }; return o; }, {}),
      books: (Array.isArray(j.books) ? j.books : []).slice(0, 200).map(b => {
        const o = { id: clean(b.id, 24), title: clean(b.title, 120), sub: clean(b.sub, 200), author: clean(b.author, 80), publisher: clean(b.publisher, 80), format: clean(b.format, 40),
          listPrice: int(b.listPrice, 1e8), price: int(b.price, 1e8), pages: int(b.pages, 1e5), preview: int(b.preview, 1000), desc: clean(b.desc, 4000),
          toc: (Array.isArray(b.toc) ? b.toc : []).slice(0, 80).map(t => clean(t, 120)), features: (Array.isArray(b.features) ? b.features : []).slice(0, 10).map(t => clean(t, 20)),
          status: ['sale', 'soon', 'private'].indexOf(b.status) >= 0 ? b.status : 'private', channel: clean(b.channel, 40), added: clean(b.added, 10), sales: int(b.sales) };
        if (typeof b.coverData === 'string' && b.coverData.length < 600000 && COVER.test(b.coverData)) o.coverData = b.coverData;
        else if (b.cover && window.AT_ASSETS && window.AT_ASSETS[b.cover]) o.cover = clean(b.cover, 40);
        return o;
      }).filter(b => b.id && b.title),
      club: (Array.isArray(j.club) ? j.club : []).slice(0, 60).map(p => ({ sid: int(p.sid), nick: p.mine ? '나' : clean(p.nick, 20), cat: cats[p.cat] ? p.cat : 'etc',
        days: int(p.days, 1e5), plays: int(p.plays), text: clean(p.text, 300), cheers: int(p.cheers) })).filter(p => p.sid && p.text),
      clubStats: j.clubStats ? { week: int(j.clubStats.week), total: int(j.clubStats.total) } : null,
      notice: j.notice && j.notice.active ? clean(j.notice.text, 200) : '',
      app: { minVersion: clean((j.app || {}).minVersion, 20), latestVersion: clean((j.app || {}).latestVersion, 20), androidUrl: httpsUrl((j.app || {}).androidUrl), iosUrl: httpsUrl((j.app || {}).iosUrl) }
    };
  }

  function applyConfig(cfg) {
    if (!cfg) return;
    const s = st();
    Object.assign(AT.COMPANY, cfg.company);
    Object.keys(cfg.products || {}).forEach(k => {
      const p = AT.PRODUCTS[k], q = cfg.products[k];
      if (!p || !q.name || !q.price) return;
      p.name = q.name; p.price = q.price; if (q.cycle) p.cycle = q.cycle; if (p.trial !== undefined) p.trial = q.trial; if (q.desc) p.desc = q.desc;
    });
    if (cfg.books && cfg.books.length) {                     // 산 책은 비공개로 바뀌어도 서재에 남긴다
      const list = cfg.books.map(b => Object.assign({}, b)), owned = new Set(s.library || []);
      (s.catalog || []).forEach(b => { if (owned.has(b.id) && !list.some(x => x.id === b.id)) list.push(Object.assign({}, b, { status: 'private' })); });
      s.catalog = list;
    }
    if (cfg.club) {
      const unsent = (s.club || []).filter(c => !c.sid && c.nick === '나');
      meta.cheers = meta.cheers || {};
      cfg.club.forEach(p => { meta.cheers[p.sid] = p.cheers; });
      s.club = unsent.concat(cfg.club.map(p => Object.assign({}, p)));
    }
    if (cfg.clubStats) s.clubStats = cfg.clubStats;
    const h = JSON.stringify([cfg.company, cfg.products, (cfg.books || []).map(b => [b.id, b.title, b.price, b.status, (b.coverData || '').length]), (cfg.club || []).map(p => [p.sid, p.cheers]), cfg.clubStats]);
    if (h !== applied) { applied = h; APP.save(); refreshSafe(); }
    if (cfg.notice && meta.noticeSeen !== cfg.notice) { meta.noticeSeen = cfg.notice; saveMeta(); APP.toast(cfg.notice, 'bell'); }
    versionNotice(cfg.app);
  }

  function applyMe(me) {
    if (!me) return;
    const s = st();
    let changed = false;
    if (!Array.isArray(s.library)) s.library = [];
    (Array.isArray(me.library) ? me.library : []).forEach(id => { id = clean(id, 24); if (id && s.library.indexOf(id) < 0) { s.library.push(id); changed = true; } });
    const unsentSub = (s.orders || []).some(o => o.type === 'sub' && (meta.sentOrders || []).indexOf(o.id) < 0);
    if (!unsentSub && !!me.premium !== !!s.user.premium) { s.user.premium = !!me.premium; changed = true; }   // 관리자가 켜고 끈 프리미엄·환불이 앱에 반영된다
    if (me.uid) meta.uid = int(me.uid);
    if (changed) { APP.save(); refreshSafe(); }
  }

  let banner = null;
  function versionNotice(a) {
    if (!a) return;
    const url = PLATFORM === 'ios' ? a.iosUrl : a.androidUrl;
    if (a.minVersion && cmpVer(VERSION, a.minVersion) < 0) {
      if (banner) return;
      banner = document.createElement('div');
      banner.setAttribute('role', 'alert');
      banner.id = 'updateBanner';
      banner.style.cssText = 'position:fixed;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom,0px));z-index:50;background:#1B1838;color:#fff;border-radius:16px;padding:14px 16px;display:flex;gap:12px;align-items:center;font-size:14px;line-height:1.45;box-shadow:0 8px 30px rgba(0,0,0,.3)';
      const t = document.createElement('div'); t.style.flex = '1'; t.textContent = '새 버전(' + a.minVersion + ' 이상)이 필요해요. 업데이트해야 서버와 이어져요.';
      banner.appendChild(t);
      if (url) {
        const b = document.createElement('button'); b.type = 'button'; b.textContent = '업데이트';
        b.style.cssText = 'height:38px;border:0;border-radius:10px;background:#7B6CFF;color:#fff;font-weight:700;padding:0 14px;flex:none';
        b.addEventListener('click', () => { location.href = url; });
        banner.appendChild(b);
      }
      document.body.appendChild(banner);
    } else if (a.latestVersion && cmpVer(VERSION, a.latestVersion) < 0 && meta.latestSeen !== a.latestVersion) {
      meta.latestSeen = a.latestVersion; saveMeta();
      APP.toast('새 버전 ' + a.latestVersion + '이 나왔어요', 'sparkle');
    }
  }

  /* ---------- 앱 → 서버 ---------- */
  async function pushOrders(s) {
    meta.sentOrders = meta.sentOrders || [];
    for (const o of (s.orders || []).slice().reverse()) {
      if (!o.id || meta.sentOrders.indexOf(o.id) >= 0) continue;
      if (!o.type) { meta.sentOrders.push(o.id); continue; }          // 0.10 이전 주문(종류 정보 없음)은 올리지 않는다
      const r = await call('orders', { clientRef: clean(o.id, 40), type: o.type, ref: clean(o.ref, 24), method: clean(o.method, 80) });
      if (r.ok || r.status === 422) { meta.sentOrders.push(o.id); if (r.ok) applyMe(r.j.me); }
      else if (r.status !== 429) throw new Error('order');
    }
    meta.sentOrders = meta.sentOrders.slice(-300);
    saveMeta();
  }

  async function pushPosts(s) {
    for (const c of (s.club || [])) {
      if (c.sid || c.nick !== '나') continue;
      if (!c.ref) { c.ref = 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); APP.save(); }
      const r = await call('club', { clientRef: c.ref, cat: c.cat, days: int(c.days), plays: int(c.plays), text: clean(c.text, 300) });
      if (r.ok && r.j.post) { c.sid = int(r.j.post.sid); meta.cheers = meta.cheers || {}; meta.cheers[c.sid] = int(r.j.post.cheers); c.cheers = Math.max(int(c.cheers), int(r.j.post.cheers)); APP.save(); saveMeta(); }
      else if (r.status === 422) { c.sid = -1; APP.save(); }        // 서버가 받지 않는 글 → 이 기기에만 남긴다
      else if (r.status !== 429) throw new Error('post');
    }
  }

  async function pushCheers(s) {
    meta.cheers = meta.cheers || {};
    for (const c of (s.club || [])) {
      if (!(c.sid > 0)) continue;
      const known = meta.cheers[c.sid];
      if (typeof known !== 'number' || !(c.cheers > known)) continue;
      const r = await call('club/cheer', { id: c.sid, n: Math.min(20, c.cheers - known) });
      if (r.ok) { meta.cheers[c.sid] = int(r.j.cheers); c.cheers = int(r.j.cheers); }
      else if (r.status === 404) meta.cheers[c.sid] = c.cheers;     // 지워진 글
      else throw new Error('cheer');
    }
    saveMeta();
  }

  async function pushState(s) {
    const body = { platform: PLATFORM, appVersion: VERSION, stats: { streak: int(s.streak, 1e5), best: int(s.bestStreak, 1e5) } };
    const wishes = (s.wishes || []).slice(0, 60).map(w => ({ id: int(w.id, 1e6), title: clean(w.title, 60), text: clean(w.text, 500), cat: clean(w.cat, 16), status: clean(w.status, 10),
      total: int(w.total), days: int(w.days, 1e5), started: clean(w.started, 10), window: w.window === 'day' ? 'day' : 'all', bgm: clean(w.bgm || 'none', 16) }));
    const wh = JSON.stringify(wishes);
    if (wh !== meta.wishHash) body.wishes = wishes;
    const total = int(s.totalPlays);
    if (typeof meta.ackTotal !== 'number') meta.ackTotal = 0;
    if (meta.ackTotal > total) meta.ackTotal = total;               // 기록이 줄었으면(초기화 등) 거기서부터 다시 센다
    if (!meta.pending && total > meta.ackTotal) {
      meta.pending = { batch: uuid(), delta: total - meta.ackTotal, day: clean(s.day, 10), today: int(s.todayPlays, 10800), total };
      saveMeta();
    }
    if (meta.pending) body.plays = { batch: meta.pending.batch, delta: meta.pending.delta, day: meta.pending.day, today: meta.pending.today };
    const r = await call('me/sync', body);
    if (r.ok) {
      if (meta.pending) { meta.ackTotal = meta.pending.total; meta.pending = null; }
      if (body.wishes) meta.wishHash = wh;
      saveMeta();
      applyMe(r.j.me);
      return;
    }
    if (r.status === 422 && meta.pending) { meta.pending = null; saveMeta(); }
    throw new Error('sync ' + r.status);
  }

  async function pullConfig() {
    const r = await call('config');
    if (!r.ok) throw new Error('config ' + r.status);
    meta.cfg = sanitizeConfig(r.j);
    lastConfigAt = Date.now();
    saveMeta();
    applyConfig(meta.cfg);
    applyMe(r.j.me);
  }

  /* 앱의 "모든 데이터 지우기" → 서버의 이 기기 데이터도 지우고, 다음에 새 기기로 등록한다 */
  async function onStateReplaced(s) {
    lastSt = s;
    if ((s.wishes || []).length || int(s.totalPlays)) return;
    if (meta.token) { try { await call('me/delete', {}); } catch (e) { /* 연결이 안 되면 서버 기록은 남는다 — 관리자 화면에서 지울 수 있다 */ } }
    meta = { cfg: meta.cfg, noticeSeen: meta.noticeSeen, latestSeen: meta.latestSeen };
    saveMeta();
    applied = '';
    applyConfig(meta.cfg);
  }

  async function syncNow(reason) {
    if (blocked) { setStatus('blocked'); return; }
    if (busy) { again = true; return; }
    busy = true;
    try {
      if (st() !== lastSt) await onStateReplaced(st());
      if (!(await ensureToken())) { setStatus(blocked ? 'blocked' : 'offline'); return; }
      const s = st();
      await pushOrders(s);
      await pushPosts(s);
      await pushCheers(s);
      await pushState(s);
      if (reason === 'start' || reason === 'act' || Date.now() - lastConfigAt > CONFIG_MS) await pullConfig();
      setStatus('ok');
    } catch (e) {
      setStatus(blocked ? 'blocked' : 'offline');
    } finally {
      busy = false;
      if (again) { again = false; setTimeout(() => syncNow('again'), 1000); }
    }
  }

  window.ATSync = {
    server: BASE,
    label: () => status === 'ok' ? '연결됨' + (meta.uid ? ' · 회원 #' + meta.uid : '')
      : status === 'blocked' ? '이용이 제한됐어요 · 문의하기로 연락해 주세요'
      : status === 'offline' ? '오프라인 · 연결되면 밀린 기록을 올려요' : '연결 중…',
    status: () => status,
    now: () => syncNow('manual')
  };

  /* ---------- 시작 ---------- */
  if (meta.cfg) { try { applyConfig(meta.cfg); } catch (e) { /* 캐시가 깨졌으면 무시 */ } }
  setTimeout(() => syncNow('start'), 400);
  setInterval(() => syncNow('tick'), SYNC_MS);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') syncNow('hide'); });
  window.addEventListener('online', () => syncNow('online'));
  document.addEventListener('click', e => {                   // 결제·인증·응원·초기화 직후에는 바로 올린다
    if (!e.target.closest || !e.target.closest('[data-act="pay"],[data-act="billing-auth"],[data-act="achieve"],[data-act="cheer"],[data-sheet="ok"]')) return;
    clearTimeout(soon); soon = setTimeout(() => syncNow('act'), 900);
  }, true);
})();
