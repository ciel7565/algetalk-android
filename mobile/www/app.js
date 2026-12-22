/* 알지톡 프로토타입 — 라우터 · 상태 · 상호작용 */
(function () {
  'use strict';
  const AT = window.AT, KEY = 'algetalk-proto-v5';   // admin.html과 같은 키를 공유한다 (도서 카탈로그·주문)
  const phone = document.getElementById('phone');
  let st = load() || (window.AT_APP ? AT.firstRunState() : AT.defaultState());   // 앱은 빈 상태로, 프로토타입은 샘플로 시작
  let recTimer = null, armTimer = null, toastTimer = null, cheerTimer = null, splashTimer = null;
  /* 실제 오디오 엔진(engine.js). 미지원 환경이면 prototype.html은 시뮬레이션, 앱 모드(AT_APP)는 안내만 한다 */
  const EN = window.ATEngine && window.ATEngine.supported() ? window.ATEngine : null;
  const APP = !!window.AT_APP;
  if (EN && st.settings && st.settings.muted) EN.setOutputMode('silent');   // 저장된 '소리 없이' 설정 복원
  /* 0.41.24 기능별 소리 설정 — 저장된 값 그대로 복원, 자동으로 풀리지 않고 사용자가 하나하나 바꾼다 */
  const SOUND_FEATS = [['loop','녹음 재생'],['listen','듣기·들어보기'],['bgm','배경음'],['pang','알지팡'],['talisman','기도부적'],['naming','작명 발음']];
  st.settings.sound = st.settings.sound || {};
  SOUND_FEATS.forEach(([k]) => { const v = st.settings.sound[k] || {}; st.settings.sound[k] = { on: v.on !== false, vol: Math.max(0, Math.min(100, +v.vol == null || isNaN(+v.vol) ? 100 : +v.vol)) }; });
  function applySoundSettings() { window.ATSoundSettings = JSON.parse(JSON.stringify(st.settings.sound));
    if (EN && EN.setFeatureSound) ['loop','listen','bgm'].forEach(k => EN.setFeatureSound(k, st.settings.sound[k]));
    window.__pgFeatureOff = !st.settings.sound.pang.on; window.__pgFeatureVol = st.settings.sound.pang.vol;
    if (window.__pgApplyAudio) window.__pgApplyAudio(); } /* 0.41.25 알지팡 설정 즉시 반영 */
  if (!st.settings.sound.pangFix25) { st.settings.sound.pangFix25 = true; st.settings.sound.pang = { on: true, vol: st.settings.sound.pang.vol > 0 ? st.settings.sound.pang.vol : 100 }; } /* 0.41.25 알지팡 무음 굳음 1회 복원 */
  applySoundSettings();
  /* 기능 모듈(부적·작명·알지팡·광장)이 끼워 넣은 화면 동작 — 연결점 설명은 screens.js "기능 모듈 연결점" */
  const X = window.ATX || { acts: {}, after: {}, leave: {}, cart: {}, pay: {}, hold: [], back: [], home: [] };
  const held = () => X.hold.some(f => { try { return !!f(st); } catch (e) { return false; } });
  const canRedraw = () => st.route !== 'splash' && !phone.querySelector('.sheet-backdrop, .ad, .ov-hold') && !held();

  function load() { try { const s = localStorage.getItem(KEY); const o = s ? JSON.parse(s) : null;
    if (!o || typeof o !== 'object' || !Array.isArray(o.wishes)) return null;
    const d = AT.defaultState(), st = Object.assign(d, o);
    ['user','settings','draft','week','family','manager','rec','ads','challenge','slots'].forEach(k => { st[k] = Object.assign({}, d[k], (o[k] && typeof o[k] === 'object') ? o[k] : {}); });
    st.wishes = o.wishes.filter(w => w && typeof w === 'object');
    st.wishes.forEach(w => { if (!Array.isArray(w.week) || w.week.length !== 7) w.week = [0,0,0,0,0,0,0]; w.today = +w.today || 0; w.total = +w.total || 0; }); /* 0.41.30 옛/서버 데이터에 week가 없으면 전달 틱·상세 화면이 죽었다 */
    if (!Array.isArray(st.history)) st.history = [];
    if (!Array.isArray(st.week.values) || st.week.values.length !== 7) st.week.values = d.week.values;
    st.route = 'splash'; return st; } catch (e) { return null; } }
  const clean = s => String(s == null ? '' : s).replace(/[<>"]/g, '');
  let saveT = 0;
  function saveNow() { if (saveT) clearTimeout(saveT); saveT = 0; try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { } }
  /* 잦은 save() 호출을 250ms 단위로 묶어 직렬화·쓰기 비용을 줄인다. 숨김/종료 시 즉시 flush. */
  function save() { if (!saveT) saveT = setTimeout(saveNow, 250); }
  document.addEventListener('visibilitychange', () => { if (document.hidden && saveT) { clearTimeout(saveT); saveNow(); } });
  window.addEventListener('pagehide', () => { if (saveT) { clearTimeout(saveT); saveNow(); } });

  /* ---------- 날짜 넘김: 오늘 횟수 초기화 · 주간 막대 밀기 · 연속 기록 판정 ----------
     연속 기록(스트릭) 하루 = 그날 DAY_GOAL(450번 = 1시간) 이상 전달. 채운 날은 streakDay 에 적어 둔다. */
  const DAY_GOAL = 450, RESTORE_GOAL = 900;                  // 하루 목표(연속 +1) · 끊긴 날 복구권으로 잇는 기준
  function shiftWeek(arr, n) { for (let i = 0; i < n; i++) { arr.shift(); arr.push(0); } }
  function rollover() {
    const now = new Date(), today = AT.dayKey(now);
    if (st.day === today) return false;
    const gap = st.day ? Math.round((Date.parse(today) - Date.parse(st.day)) / 864e5) : NaN;
    if (!(gap >= 1)) { st.day = today; return false; }                 // 처음이거나 기기 시각이 뒤로 감 → 오늘부터 센다
    const broken = !(gap === 1 && st.streakDay === st.day);           // 마지막 날 목표 미달이거나 하루 넘게 비움
    st.lostStreak = broken && st.streak > 0 ? st.streak : 0;          // 끊긴 기록은 돌아온 '오늘' 하루만 복구할 수 있다
    if (broken) st.streak = 0;
    st.idleDays = (st.todayPlays > 0 ? 0 : (st.idleDays || 0) + 1) + (gap - 1);
    const n = Math.min(gap, 7);
    if (st.week && Array.isArray(st.week.values)) { shiftWeek(st.week.values, n); st.week.labels = AT.weekLabels(now); st.week.today = 6; }
    st.wishes.forEach(w => { w.today = 0; if (Array.isArray(w.week)) shiftWeek(w.week, n); });
    st.todayPlays = 0; st.loopPct = 0; st.day = today;
    return true;
  }

  /* ---------- 배경음: 재생 중이고 프리미엄이면 켠다 (현재 소원의 배경음 → 없으면 설정의 배경음) ----------
     무료 사용자는 고른 배경음을 10초 미리 듣고 끝나면 '없음'으로 돌아간다.
     목소리 루프처럼 WebView 가 살아 있는 동안 이어진다 (화면 꺼짐 재생은 네이티브 작업 — HANDOFF 05 E). */
  const BGM_PREVIEW_MS = 10000;
  let bgmPreviewUntil = 0;
  function wantBgm() {
    if (!st.playing || st.route === 'homeidle' || st.route === 'splash' || !st.user.premium) return 'none';
    const w = st.wishes.find(x => x.id === st.currentWish);
    return (w && w.bgm && w.bgm !== 'none' ? w.bgm : st.settings.bgm) || 'none';
  }
  function syncBgm() {
    if (!EN || Date.now() < bgmPreviewUntil) return;
    /* 0.41.13 녹음마다 자기 배경음·자기 볼륨으로 따로 재생 */
    if (!st.playing || st.route === 'homeidle' || st.route === 'splash' || !st.user.premium) { if (EN.syncBgms) EN.syncBgms([]); else EN.stopBgm(); return; }
    const list = playingWishes().filter(w => w.bgm && w.bgm !== 'none').map(w => ({ key: 'wish:' + w.id, name: w.bgm, vol: wishVol(w) }));
    if (!list.length && st.settings.bgm && st.settings.bgm !== 'none') list.push({ key: 'main', name: st.settings.bgm, vol: st.settings.volume });
    if (EN.syncBgms) EN.syncBgms(list); else if (list.length) EN.startBgm(list[0].name); else EN.stopBgm();
  }
  function previewBgm(name) {
    if (!EN) return;
    bgmPreviewUntil = Date.now() + BGM_PREVIEW_MS; EN.startBgm(name, 'preview');
    toast('미리듣기 10초 · 계속 들으려면 프리미엄 (7일 무료)', 'music');
    setTimeout(() => {
      bgmPreviewUntil = 0;
      if (!st.user.premium && st.settings.bgm === name) { st.settings.bgm = 'none'; render(); }
      syncBgm();
    }, BGM_PREVIEW_MS);
  }

  /* ---------- 렌더 ---------- */
  /* 화면 전환: 다른 화면으로 갈 때만 들어오는 효과를 준다 (앞=오른쪽에서, 뒤=왼쪽에서, 탭=살짝 바뀜).
     같은 화면을 다시 그릴 때(스위치·선택·틱)는 효과 없이 스크롤 위치를 그대로 둔다. */
  let navDir = null, rendered = null;
  const scrollMem = {};                                      // 화면별 스크롤 위치 — 뒤로 오면 보던 곳으로
  const contentEl = () => phone.querySelector('.content');
  function render() {
    const fn = AT.screens[st.route] || AT.screens.home;
    const same = rendered === st.route, keepScroll = same && contentEl() ? contentEl().scrollTop : 0;
    const keepToast = phone.querySelector('.toast');
    if (rendered && !same && X.leave[rendered]) { try { X.leave[rendered](st); } catch (e) { /* 떠나는 화면 정리 실패는 화면 이동을 막지 않는다 */ } }
    phone.innerHTML = fn(st);
    if (keepToast) phone.appendChild(keepToast);
    const sc = phone.querySelector('.screen'); if (sc && navDir && !same) sc.classList.add('enter-' + navDir);
    if (keepScroll && contentEl()) contentEl().scrollTop = keepScroll;
    navDir = null; rendered = st.route;
    afterRender(); save(); syncBgm();
    document.querySelectorAll('[data-jump]').forEach(b => b.classList.toggle('is-on', b.dataset.jump === st.route));
  }
  function afterRender() {
    if (X.after[st.route]) X.after[st.route](st, phone);
    if (st.route === 'splash') {
      clearTimeout(splashTimer);
      splashTimer = setTimeout(() => { if (st.route === 'splash') go(st.loggedOut ? 'signin' : (st.onboarded ? 'home' : 'onboarding1')); }, 700);
    }
    if (st.route === 'record1') {
      const ta = phone.querySelector('#wishText'), len = phone.querySelector('#wishLen'), btn = phone.querySelector('[data-go="record2"]');
      if (ta) ta.addEventListener('input', () => { st.draft.text = clean(ta.value); len.textContent = ta.value.length; btn.disabled = ta.value.trim().length < 1; save(); });
    }
    if (st.route === 'language') {
      const inp = phone.querySelector('#langSearch');
      if (inp) inp.addEventListener('input', () => { st.langQuery = clean(inp.value); const pos = inp.selectionStart; render(); const i2 = phone.querySelector('#langSearch'); if (i2) { i2.focus(); try { i2.setSelectionRange(pos, pos); } catch (e) { } } });
    }
    if (st.route === 'achieved') {
      const ta = phone.querySelector('#reviewText');
      if (ta) { ta.value = st.reviewDraft || ''; ta.addEventListener('input', () => { st.reviewDraft = clean(ta.value); }); }
      const fi = phone.querySelector('input[data-photo]');
      if (fi) fi.addEventListener('change', () => {
        const f = fi.files && fi.files[0]; if (!f) return;
        shrinkPhoto(f).then(u => { st.photos = st.photos || {}; st.photos[fi.dataset.photo] = u; render(); toast('인증 사진을 넣었어요', 'image'); }, () => toast('사진을 읽지 못했어요', 'info'));
      });
    }
    if (st.route === 'numbers') {
      ['#birthY', '#birthM', '#birthD'].forEach(sel => { const el = phone.querySelector(sel); if (!el) return;
        el.addEventListener('change', () => {
          const y = +(phone.querySelector('#birthY') || {}).value, m = +(phone.querySelector('#birthM') || {}).value, d = +(phone.querySelector('#birthD') || {}).value;
          if (y && m && d) { const dd = Math.min(d, new Date(y, m, 0).getDate()); st.num.birth = y + '-' + String(m).padStart(2, '0') + '-' + String(dd).padStart(2, '0'); save(); render(); }
          else if (y && m) { const keep = st.num.birth; st.num.birth = y + '-' + String(m).padStart(2, '0') + '-01'; render();
            const dEl = phone.querySelector('#birthD'); if (dEl) dEl.value = ''; st.num.birth = keep; save(); }
        }); });
      const ph = phone.querySelector('#phoneIn'); if (ph) ph.addEventListener('keydown', e => { if (e.key === 'Enter') acts['num-check'](); });
    }
    if (st.route === 'roadmap') phone.querySelectorAll('.rm-ta').forEach(ta => ta.addEventListener('input', () => { st.roadmap[ta.id.replace('rm-', '')] = clean(ta.value); save(); }));
    if (st.route === 'reader') { const b = st.bookId || 'b1'; st.readPct = st.readPct || {}; st.readPct[b] = Math.max(st.readPct[b] || 0, Math.round(((+st.chapter || 0) + 1) / 13 * 100)); }
  }
  function go(route, extra, how) {                           // how === 'tab': 아래 탭 — 맨 위 화면이라 뒤로가기 기록을 비운다
    if (!AT.screens[route]) return;
    const changed = route !== st.route;
    if (changed && contentEl()) scrollMem[st.route] = contentEl().scrollTop;
    if (how === 'tab') st.history = [];
    else if (changed && st.route !== 'splash') { st.history.push(st.route); if (st.history.length > 40) st.history.shift(); }
    navDir = changed && st.route !== 'splash' ? (how === 'tab' ? 'tab' : 'fwd') : null;
    clearTimeout(splashTimer);
    Object.assign(st, extra || {});
    st.route = route;
    if (route === 'record1') { st.pendingWishId = null; st.pendingDraftKey = null; st.rerecordId = null; st.rec = { phase: 'ready', t: 0 }; st.draft.dur = 0; st.draft.real = false; if (EN) EN.cancelRecording(); }
    if (route === 'record3' && st.rec.phase !== 'arm' && (st.history[st.history.length - 1] === 'record2' || st.rec.phase !== 'done')) { st.rec = { phase: 'ready', t: 0 }; st.draft.dur = 0; st.draft.real = false; }
    if (route === 'record3' && st.rec.phase === 'arm') { st.draft.dur = 0; st.draft.real = false; }
    // 녹음 화면을 벗어나면 마이크를 반드시 정리한다
    if (route !== 'record3' && recTimer) { stopRecTimer(); if (EN) EN.cancelRecording(); }
    if (route !== 'record3') { stopArmTimer(); if (st.rec.phase === 'arm') st.rec = { phase: 'ready', t: 0 }; }
    if (route !== 'record3' && st.rec.phase === 'rec') st.rec = { phase: 'ready', t: 0 };
    if (route === 'language') st.langQuery = '';
    if (route === 'volume' && EN && EN.deviceVolume) { st._devVol = EN.deviceVolume(); st._devComp = EN.deviceComp ? EN.deviceComp() : 1; }
    if (st.rerecordId && ['record3', 'playsetup', 'volume', 'faq', 'unlock'].indexOf(route) < 0) st.rerecordId = null;   // 다시 녹음 흐름을 벗어남
    if (route === 'reader' && extra && extra.bookId && extra.bookId !== st.lastBook) { st.chapter = 0; st.lastBook = extra.bookId; } /* 0.41.30 st.route 대입 뒤 비교라 항상 거짓이던 조건 수정 — 다른 책을 열면 첫 장부터 */
    stopRecTimer();
    render();
    if (changed && contentEl()) contentEl().scrollTop = 0;
    /* 0.41.8: 15초 뒤 시작(arm)이면 카운트다운, 그 밖에는 진입 즉시 녹음 시작 */
    if (route === 'record3' && st.rec.phase === 'arm') startArmCountdown();
    else if (route === 'record3' && st.rec.phase === 'ready' && EN) setTimeout(() => { if (st.route === 'record3' && st.rec.phase === 'ready') beginRecording(); }, 30);
  }
  function back() {
    stopRecTimer(); stopArmTimer(); if (st.rec.phase === 'arm') st.rec = { phase: 'ready', t: 0 }; st.route = st.history.pop() || 'home'; navDir = 'back'; render();
    if (contentEl()) contentEl().scrollTop = scrollMem[st.route] || 0;
  }

  /* ---------- 토스트 / 시트 / 광고 ---------- */
  function toast(msg, icon) {
    const old = phone.querySelector('.toast'); if (old) old.remove();
    const el = document.createElement('div'); el.className = 'toast'; el.setAttribute('role', 'status');
    el.innerHTML = (icon ? AT.ic(icon, 'ic--s') : '') + '<span></span>';
    el.lastChild.textContent = msg == null ? '' : String(msg);                 // 서버 안내·사용자가 적은 글이 섞여도 글자로만 보인다
    phone.appendChild(el); clearTimeout(toastTimer); toastTimer = setTimeout(() => el.remove(), 2600);
  }
  function sheet(title, body, confirmLabel, onConfirm, danger) {
    const bd = document.createElement('div'); bd.className = 'sheet-backdrop';
    bd.innerHTML = '<div class="sheet" role="dialog" aria-modal="true" aria-label="' + title + '"><div class="grab"></div><h2 class="h2">' + title + '</h2><p class="body" style="color:var(--ink-2)">' + body + '</p>' +
      '<button class="btn ' + (danger ? 'btn--dark' : 'btn--primary') + '" data-sheet="ok">' + confirmLabel + '</button><button class="btn btn--ghost" data-sheet="cancel">취소</button></div>';
    bd.addEventListener('click', e => {
      const b = e.target.closest('[data-sheet]');
      if (b && b.dataset.sheet === 'ok') { bd.remove(); onConfirm(); }
      else if (b || e.target === bd) bd.remove();
    });
    phone.appendChild(bd);
  }
  /* 고르는 창: opts = [[값, 제목, 설명?], …]. 지금 값에 체크 표시, 고르면 닫고 onPick(값) */
  function choiceSheet(title, opts, cur, onPick, note) {
    const bd = document.createElement('div'); bd.className = 'sheet-backdrop';
    bd.innerHTML = '<div class="sheet" role="dialog" aria-modal="true" aria-label="' + title + '"><div class="grab"></div><h2 class="h2">' + title + '</h2>' + (note ? '<p class="cap" style="margin:0">' + note + '</p>' : '') +
      '<div class="list list--card" role="radiogroup">' + opts.map(o => '<button class="pick" role="radio" aria-checked="' + (o[0] === cur) + '" data-pick="' + o[0] + '"><span class="row-main"><span class="row-title">' + o[1] + '</span>' + (o[2] ? '<span class="row-sub">' + o[2] + '</span>' : '') + '</span>' + (o[0] === cur ? AT.ic('check', 'ic--s') : '') + '</button>').join('') + '</div>' +
      '<button class="btn btn--ghost" data-sheet="cancel">닫기</button></div>';
    bd.addEventListener('click', e => {
      const p = e.target.closest('[data-pick]');
      if (p) { bd.remove(); onPick(p.dataset.pick); return; }
      if (e.target.closest('[data-sheet]') || e.target === bd) bd.remove();
    });
    phone.appendChild(bd);
  }
  function openUrl(url) { if (/^mailto:|^tel:/.test(url) || window.Capacitor) location.href = url; else window.open(url, '_blank', 'noopener'); }
  const BGM_OPTS = () => Object.keys(AT.BGM_LABEL).map(k => [k, AT.BGM_LABEL[k], k === 'none' ? '' : st.user.premium ? '' : '10초 미리듣기 · 프리미엄']);
  /* 사진을 긴 변 640px JPEG 로 줄여 data URL 로 — 저장 공간(localStorage)을 아낀다 */
  function shrinkPhoto(file) {
    return new Promise((res, rej) => {
      const url = URL.createObjectURL(file), img = new Image();
      img.onload = () => { const k = Math.min(1, 640 / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(img.width * k)); c.height = Math.max(1, Math.round(img.height * k)); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); res(c.toDataURL('image/jpeg', 0.82)); };
      img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('image')); };
      img.src = url;
    });
  }
  function cheerBurst(ms) {
    st.genieState = 'cheer'; render(); clearTimeout(cheerTimer);
    cheerTimer = setTimeout(() => { st.genieState = st.playing ? 'idle' : 'sleep'; if (st.route === 'home') render(); }, ms || 1800);
  }
  function showAd() { toast('광고 기능은 준비 중입니다', 'info'); }
  function afterUnlock() { if (st.rec.phase === 'done') go('playsetup'); else go('wishes'); }

  /* ---------- 상태 변경 ---------- */
  function setPath(path, val) {
    if (path === 'sleep') {                                  // 수면 타이머: 고른 순간부터 m분 뒤 재생을 멈춘다 (프리미엄)
      const m = +val;
      // 결제 연동 전까지 수면 재생도 무료 개방
      startSleep(m); return;
    }
    const parts = path.split('.'); let o = st; for (let i = 0; i < parts.length - 1; i++) o = o[parts[i]];
    const k = parts[parts.length - 1];
    if (path === 'settings.volume') { o[k] = Math.max(-20, Math.min(0, +val)); return; }
    if (val === undefined) o[k] = !o[k];
    else if (val === '1' || val === '0') o[k] = val === '1';
    else o[k] = val;
    if (path === 'settings.reminder' && val === 'custom') toast('시간 선택기는 실제 앱에서 열려요', 'clock');
    if (!st.user.premium && (path === 'draft.bgm' || path === 'settings.bgm')) { if (val !== 'none') previewBgm(val); else { bgmPreviewUntil = 0; if (EN) EN.stopBgm(); } }
    else if (!st.user.premium && path === 'draft.sleep' && st.draft.sleep) { st.draft.sleep = false; toast('프리미엄 기능이에요 · 7일 무료 체험으로 열 수 있어요', 'sparkle'); }
    if (path === 'user.autoLang' && st.user.autoLang) st.user.lang = 'ko';
  }
  function playingWishes() { return st.wishes.filter(w => w.status === 'playing'); }
  function syncKeepAlive() {
    const want = !!(st.playing && (!st.settings || st.settings.backgroundPlay !== false) && playingWishes().length);
    try { const b = window.ATNativeAudio; if (b && b.setKeepAlive) b.setKeepAlive(want); } catch (e) { }
  }
  function ensureCurrent() {                                 // 지금 소원이 없어지거나 꺼지면 다른 재생 중 소원으로 — 하나도 없으면 재생을 멈춘다
    const cur = st.wishes.find(w => w.id === st.currentWish);
    if (!cur || cur.status !== 'playing') { const p = playingWishes()[0]; st.currentWish = p ? p.id : (st.wishes[0] ? st.wishes[0].id : null); }
    if (!st.wishes.length) st.playing = false;
  }
  const freshDraft = () => ({ cat: 'money', text: AT.TEMPLATES.money, dur: 0, silent: false,   /* 0.41.12 무가청은 눌렀을 때만 */ bgm: 'none', sleep: false, window: st.settings.window || 'all' });
  /* 다시 녹음: 그 소원 문장으로 녹음 → 보내면 새 소원 대신 그 소원의 목소리만 바꾼다 (누적 기록 유지) */
  function startRerecord(w) {
    st.pendingWishId = null; st.pendingDraftKey = null;
    st.rerecordId = w.id;
    st.draft = { cat: w.cat, text: w.text, dur: 0, silent: w.silent, bgm: w.bgm || 'none', sleep: false, window: w.window || 'all' };
    st.rec = { phase: 'ready', t: 0 };
    go('record3');
  }
  function startDuplicate(w) {
    const blockMsg = recLimitBlock(); if (blockMsg) { toast(blockMsg, 'lock'); return; }
    st.rerecordId = null; st.pendingWishId = null; st.pendingDraftKey = null;
    st.draft = { cat: w.cat, text: w.text, dur: 0, real: false, silent: w.silent, bgm: w.bgm || 'none', sleep: false, window: w.window || 'all', vol: w.vol };
    st.rec = { phase: 'ready', t: 0 };
    go('record3'); toast('같은 소원을 새로 녹음해요 · 기존 녹음은 그대로 남아요', 'mic');
  }
  function replaceVoice() {
    const w = st.wishes.find(x => x.id === st.rerecordId); st.rerecordId = null;
    if (!w) { go('wishes'); return; }
    w.dur = st.draft.dur || w.dur; w.silent = st.draft.silent; w.bgm = st.draft.bgm; w.window = st.draft.window === 'day' ? 'day' : 'all';
    w.audio = !!(EN && st.draft.real);
    if (w.audio) EN.commitDraft(w.id, st.draft.draftKey).then(ok => { if (!ok) w.audio = false; save(); }).catch(() => { });
    if (st.draft.sleep && st.user.premium) startSleep(30);
    st.rec = { phase: 'ready', t: 0 }; st.draft = freshDraft();
    while (st.history.length && ['record3', 'playsetup', 'volume', 'faq', 'wishdetail'].indexOf(st.history[st.history.length - 1]) >= 0) st.history.pop();
    st.detailId = w.id; st.route = 'wishdetail'; navDir = 'back'; render();
    toast('"' + w.title + '" 목소리를 바꿨어요 · 기록은 그대로예요', 'check');
  }
  function askDelete(w) {
    sheet('"' + w.title + '" 삭제', '녹음과 누적 ' + AT.fmt(w.total) + '번 기록이 함께 지워져요. 슬롯은 다시 쓸 수 있어요.', '삭제', () => {
      if (EN) EN.removeWish(w.id).catch(() => { });
      st.wishes = st.wishes.filter(x => x.id !== w.id); if (!st.user.premium) st.slots.used = Math.max(0, st.slots.used - 1);
      ensureCurrent(); st.history = st.history.filter(r => r !== 'wishdetail'); st.route = 'wishes'; navDir = 'back'; render(); toast('삭제했어요', 'trash');
    }, true);
  }
  const esc = v => String(v).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function infoSheet(title, html) {                          // 읽기만 하는 창 (닫기 하나). data-url 이 있는 줄은 링크로 연다
    const bd = document.createElement('div'); bd.className = 'sheet-backdrop';
    bd.innerHTML = '<div class="sheet" role="dialog" aria-modal="true" aria-label="' + title + '"><div class="grab"></div><h2 class="h2">' + title + '</h2>' + html + '<button class="btn btn--ghost" data-sheet="cancel">닫기</button></div>';
    bd.addEventListener('click', e => { const u = e.target.closest('[data-url]'); if (u) { openUrl(u.dataset.url); return; } if (e.target.closest('[data-sheet]') || e.target === bd) bd.remove(); });
    phone.appendChild(bd);
  }
  /* 0.41.7 기본 녹음 10개 · 추가 녹음은 관리자 채우기/구독으로 확장 (0=무제한, 관리자 본인 항상 무제한) */
  const REC_DEFAULT = 10;
  const SUB_PLANS = { free: { name: '기본', limit: 10 }, premium: { name: '프리미엄 구독', limit: 100 }, unlimited: { name: '무제한 구독', limit: 0 } };
  function subFor(acct) { const sb = (st.subs && typeof st.subs === 'object') ? st.subs[acct] : null; return (sb && SUB_PLANS[sb.plan]) ? sb : null; }
  function recLimitFor(acct) {
    if (acct === 'admin') return 0;
    const L = (st.recLimits && typeof st.recLimits === 'object') ? st.recLimits : {};
    let base = (acct in L) ? +L[acct] : ('default' in L ? +L.default : REC_DEFAULT);
    if (!isFinite(base) || base < 0) base = REC_DEFAULT;
    if (base === 0) return 0;                                  // 관리자가 무제한으로 설정 (0.41.10: Math.max가 0을 덮던 버그 수정)
    base = Math.max(100, Math.floor(base));   /* 0.41.10 녹음 파일 최대 100개까지 — 옛 설정값(1·2·3 등)이 남아 3개째부터 막히지 않게 */
    const sb = subFor(acct);
    if (sb) { if (sb.plan === 'unlimited') return 0; base = Math.max(base, SUB_PLANS[sb.plan].limit); }
    return base;
  }
  function recCountFor(acct) {
    if ((st.account || 'guest') === acct) return (st.wishes || []).length;
    const b = st.memberData && st.memberData[acct];
    return (b && Array.isArray(b.wishes)) ? b.wishes.length : 0;
  }
  function recLimitBlock() {   // 막히면 안내 문구, 아니면 ''
    if (st.admin || st.rerecordId) return '';
    const lim = recLimitFor(st.account || 'guest');
    if (lim && (st.wishes || []).length >= lim) return '기본 녹음 ' + lim + '개를 다 채웠어요 · 구독하거나 관리자가 갯수를 늘려주면 더 녹음할 수 있어요';
    return '';
  }
  window.ATRecLimit = { for: recLimitFor, count: recCountFor, sub: subFor, plans: SUB_PLANS, defaultLimit: REC_DEFAULT };
  function stopArmTimer() { if (armTimer) { clearInterval(armTimer); armTimer = null; } }
  function startArmCountdown() {
    stopArmTimer();
    const endAt = Date.now() + 15000; st.rec.arm = 15;
    armTimer = setInterval(() => {
      if (st.route !== 'record3' || st.rec.phase !== 'arm') { stopArmTimer(); return; }
      const left = Math.max(0, (endAt - Date.now()) / 1000); st.rec.arm = left;
      const el = phone.querySelector('#armNum'); if (el) el.textContent = Math.ceil(left);
      if (left <= 0) { stopArmTimer(); st.rec = { phase: 'ready', t: 0 }; beginRecording(); }
    }, 100);
  }
  function beginRecording() {
    stopArmTimer();   /* 바로 녹음: 카운트다운 중이어도 즉시 시작 (0.41.8) */
    const blockMsg = recLimitBlock(); if (blockMsg) { toast(blockMsg, 'lock'); st.rec = { phase: 'ready', t: 0 }; render(); return; }
    if (!EN) return;
    if (st.rec.phase === 'rec' || st.rec.phase === 'saving' || st.rec.phase === 'starting') return;
    const clickAt = Date.now(); st.rec = { phase: 'starting', t: 0, wall0: clickAt, pausedMs: 0 }; render(); paintRec(0);
    EN.stop();
    EN.startRecording().then(() => {
      if (st.route !== 'record3') { EN.cancelRecording(); return; }
      st.micOk = true;                                     // 권한 허용됨 — 첫 녹음 안내는 이제 보이지 않는다
      st.rec = { phase: 'rec', t: Math.max(0, (Date.now() - clickAt) / 1000), real: true, paused: false, wall0: clickAt, pausedMs: 0 }; render(); paintRec(EN.level());
      stopRecTimer();
      let stallTicks = 0;
      recTimer = setInterval(() => {
        if (st.route !== 'record3' || st.rec.phase !== 'rec') { stopRecTimer(); return; }
        if (!EN.isRecording()) { stopRec(); return; }
        if (EN.ensureRunning) EN.ensureRunning();          // 0.41.6: 컨텍스트가 잠들면 깨운다(타이머 멈춤 방지)
        const before = st.rec.t || 0;
        const wallT = st.rec.wall0 ? Math.max(0, (Date.now() - st.rec.wall0 - (st.rec.pausedMs || 0) - (st.rec.paused && st.rec.pauseAt ? Date.now() - st.rec.pauseAt : 0)) / 1000) : 0;
        st.rec.t = +Math.max(EN.elapsed(), wallT).toFixed(1);   // 길이 상한 없음 · 벽시계 기준이라 멈추지 않는다
        if (!st.rec.paused && st.rec.t <= before) { if (++stallTicks > 20) { st.rec.t = +(before + 0.1).toFixed(1); } } else stallTicks = 0;
        st.rec.paused = EN.isPaused ? EN.isPaused() : false;
        paintRec(EN.level());
      }, 100);
    }, err => {
      const denied = err && (err.name === 'NotAllowedError' || err.name === 'SecurityError');
      if (st.route !== 'record3') return;
      if (denied || (err && err.name === 'NotSupportedError') || APP) { st.rec = { phase: 'denied', t: 0 }; render(); return; }
      st.rec = { phase: 'ready', t: 0 }; render();
      toast('마이크를 열 수 없어요 · 다시 눌러 주세요', 'mic');
    });
  }
  function stopRecTimer() { if (recTimer) { clearInterval(recTimer); recTimer = null; } }
  function stopRec() {
    if (st.rec.phase !== 'rec') return;
    /* 0.41.15 시작 직후 같은 자리 버튼 연타로 0.0초 녹음이 저장되지 않게 최소 0.7초는 담는다 */
    if (!st.rec.paused && (st.rec.t || 0) < 0.7) { toast('조금 더 말씀해 주세요 · 녹음 중이에요', 'mic'); return; }
    stopRecTimer();
    if (st.rec.real) {
      if (!EN.isRecording()) { st.rec = { phase: 'ready', t: 0 }; render(); toast('녹음이 중단됐어요 · 다시 눌러 주세요', 'mic'); return; }
      st.rec.phase = 'saving'; render();
      let settled = false;
      const saveTimeout = setTimeout(() => { if (!settled && st.rec.phase === 'saving') { settled = true; st.rec = { phase: 'ready', t: 0 }; render(); toast('저장이 오래 걸려요 · 다시 녹음해 주세요', 'mic'); } }, Math.max(10000, (st.rec.t || 0) * 1000));   /* 긴 녹음도 저장 시간 보장 */
      EN.stopRecording().then(r => { if (settled) return; settled = true; clearTimeout(saveTimeout);
        st.rec = { phase: 'done', t: r.raw, trim: r.trimmed }; st.draft.dur = r.dur; st.draft.real = true; st.draft.draftKey = r.draftKey || null;
        registerPendingWish();   /* 0.41.11: 녹음 끝내기 즉시 목록 등록+파일 확정 — 보내기를 안 눌러도 목록에 남고 들을 수 있다 */
        render();
        toast('녹음 완료 · 목록에 저장했어요', 'check');
      }, err => { if (settled) return; settled = true; clearTimeout(saveTimeout);
        const quiet = err && (err.message === 'no-voice' || err.name === 'NoSamplesError'); if (quiet) toast('녹음이 담기지 않았어요 · 마이크 가까이서 다시 눌러 주세요', 'mic');     // 무음: 녹음 화면 안내(말풍선)로 알려 준다
        st.rec = quiet ? { phase: 'ready', t: 0, hint: 'no-voice' } : { phase: 'ready', t: 0 }; render();
        if (!quiet) toast('녹음을 저장하지 못했어요', 'info');
      });
      return;
    }
    st.rec.phase = 'done'; st.draft.dur = Math.max(1.5, +(st.rec.t - 0.6).toFixed(1)); st.draft.real = false; render(); toast('녹음 완료(시뮬레이션) · 소리는 저장되지 않았어요', 'check');
  }
  function simRecStart() {
    st.rec = { phase: 'rec', t: 0 }; render();
    recTimer = setInterval(() => {
      st.rec.t = +(st.rec.t + 0.1).toFixed(1);   /* 녹음 길이 무제한 */
      paintRec(Math.random());
    }, 100);
  }
  function paintRec(lvl) {
    const t = Math.max(0, st.rec.t || 0);
    const mm = String(Math.floor(t / 60)).padStart(2, '0'), ss = (t % 60).toFixed(1).padStart(4, '0');
    const el = phone.querySelector('#recTime'); if (el) el.textContent = mm + ':' + ss;
    const bar = phone.querySelector('#recBar'); if (bar) bar.style.width = Math.min(100, (t % 60) / 60 * 100) + '%';
    const left = phone.querySelector('#recLeft');
    if (left) left.textContent = st.rec.paused ? '일시정지 · ' + mm + ':' + ss + ' 까지 담았어요' : '녹음 중 · 길이 제한 없어요';
    const wv = phone.querySelector('.wave'); if (wv) wv.querySelectorAll('i').forEach(i => { i.style.height = (12 + lvl * 88 * (0.55 + Math.random() * 0.45)) + '%'; });
  }
  function playCurrent() { playAllPlaying(); }
  /* 0.41.9: 켜진 녹음을 최대 100개까지 동시에 재생. 녹음마다 자기 볼륨, 무가청 해면 전부 들림 */
  function playAllPlaying() {
    if (!EN || EN.isRecording()) return;
    playingWishes().slice(0, 100).forEach(w => {   /* 0.41.10: audio 플래그만 믿지 않는다 — 파일이 있으면 재생하고 플래그 복원 */
      const v = (typeof w.vol === 'number') ? w.vol : st.settings.volume;
      EN.playWish(w.id, v, !!(st.settings.muted || w.silent))   /* 무가청을 누른 녹음만 소리 0·공명 주파수 재생 */.then(ok => { if (ok && !w.audio) { w.audio = true; save(); } }).catch(() => { });
    });
  }
  function wishVol(w) { return (w && typeof w.vol === 'number') ? w.vol : st.settings.volume; }
  /* 0.41.18 내 소원 목록에서 무가청 해제하고 재생하면 모든 녹음본이 각각 자기 볼륨으로 재생된다 */
  function playAllAudible() {
    if (EN && EN.clearExternalMute) EN.clearExternalMute(); /* 0.41.20 명시적 해제 시 쌓인 외부 음소거 전부 해제 */
    if (EN && EN.ensureRunning) EN.ensureRunning();
    st.settings.muted = false; st.settings.silent = false; if (st.draft) st.draft.silent = false;
    if (EN && EN.setOutputMode) EN.setOutputMode('audible');
    st.wishes.forEach(w => { if (w.status !== 'done') { w.status = 'playing'; w.silent = false; } });
    st.playing = true; nextPlayAt = Date.now() + 8000; st.loopPct = 0;
    playAllPlaying(); syncKeepAlive(); syncBgm();
  }
  /* 볼륨을 조절하면 그 소원만 그 볼륨으로 짧게 들려준다 — 폰 볼륨과 무관한 앱 볼륨을 귀로 확인 */
  let volPreviewTimer = null;
  function previewWishVol(w) {
    const vi = AT.volInfo(wishVol(w));
    if (!EN || !w.audio) { toast('"' + w.title + '" ' + vi.v + ' (' + vi.hzText + ' Hz)', 'waves'); return; }
    /* 0.41.13 볼륨 미리듣기는 듣기 전용 채널 — 다른 녹음 재생을 끊지 않고 이 녹음 볼륨만 따로 들려준다 */
    if (EN.listenWish) EN.listenWish(w.id, wishVol(w)).catch(() => { }); else EN.playWish(w.id, wishVol(w), false, true).catch(() => { });
    toast('"' + w.title + '" ' + vi.v + ' · ' + vi.hzText + ' Hz 로 들려드려요', 'waves');
    clearTimeout(volPreviewTimer);
    volPreviewTimer = setTimeout(() => { if (canRedraw()) render(); }, 3000);
  }
  function registerPendingWish() {
    /* 0.41.12: 이전 녹음의 pendingWishId가 남아 있으면 새 녹음이 목록에 안 들어가던 버그 —
       같은 draft일 때만 건너뛰고, 새 녹음이면 반드시 새로 등록한다(최대 100개). */
    if (st.pendingWishId && st.pendingDraftKey && st.pendingDraftKey === st.draft.draftKey) return;
    st.pendingWishId = null;
    if (st.rerecordId) {
      const w = st.wishes.find(x => x.id === st.rerecordId); if (!w) return;
      w.dur = st.draft.dur || w.dur; w.audio = true; st.pendingWishId = w.id; st.pendingDraftKey = st.draft.draftKey || null;
      if (EN) EN.commitDraft(w.id, st.draft.draftKey).then(ok => { if (!ok) w.audio = false; saveNow(); }).catch(() => { });
      saveNow(); return;
    }
    const id = Math.max(Date.now(), st.wishes.reduce((m, w) => Math.max(m, w.id), 0) + 1);
    const cat = st.draft.cat === 'free' ? 'etc' : st.draft.cat;
    let title = st.draft.text.replace(/^나는\s*/, '').replace(/[^가-힣a-zA-Z0-9]/g, '').slice(0, 3) || '새소원';
    const dupN = st.wishes.filter(w => w.text === st.draft.text).length;
    if (dupN) title = title + ' ' + (dupN + 1);
    st.wishes.unshift({ id, title, text: st.draft.text, cat, status: 'playing', total: 0, days: 1, today: 0, dur: st.draft.dur || 6.4, started: AT.dayKey().replace(/-/g, '.'), silent: st.draft.silent, bgm: st.draft.bgm, window: st.draft.window === 'day' ? 'day' : 'all', week: [0,0,0,0,0,0,0], vol: (typeof st.draft.vol === 'number' ? st.draft.vol : undefined), audio: !!(EN && st.draft.real) });
    if (!st.user.premium) st.slots.used++;
    st.pendingWishId = id; st.pendingDraftKey = st.draft.draftKey || null; st.currentWish = id;
    if (EN && st.draft.real) EN.commitDraft(id, st.draft.draftKey).then(ok => {
      const w = st.wishes.find(x => x.id === id); if (w) w.audio = !!ok;
      saveNow(); if (ok && st.playing) playAllPlaying();
    }).catch(() => { });
    saveNow();   /* 목록 등록을 즉시 저장 — 앱을 바로 닫아도 남는다 */
  }
  function addWish() {
    if (st.pendingWishId) {
      const w = st.wishes.find(x => x.id === st.pendingWishId);
      const wasRerecord = !!st.rerecordId;
      if (w) { w.silent = st.draft.silent; w.bgm = st.draft.bgm; w.window = st.draft.window === 'day' ? 'day' : 'all'; if (typeof st.draft.vol === 'number') w.vol = st.draft.vol; }
      if (st.draft.sleep && st.user.premium) startSleep(30);
      st.pendingWishId = null; st.rerecordId = null; st.rec = { phase: 'ready', t: 0 }; st.draft = freshDraft();
      st.playing = true; st.loopPct = 0; syncKeepAlive(); saveNow();
      go('home'); st.history = []; toast(wasRerecord ? '목소리를 바꿨어요 · 기록은 그대로예요' : '우주로 보냈어요 · 지금부터 8초마다 전달돼요', 'sparkle'); cheerBurst(2200);
      return;
    }
    if (st.rerecordId) { replaceVoice(); return; }
    const blockMsg = recLimitBlock(); if (blockMsg) { toast(blockMsg, 'lock'); return; }
    const id = Math.max(Date.now(), st.wishes.reduce((m, w) => Math.max(m, w.id), 0) + 1);   // 중복 녹음·삭제 후에도 오디오 키가 겹치지 않게   // 소원이 하나도 없으면 1번부터
    const cat = st.draft.cat === 'free' ? 'etc' : st.draft.cat;
    let title = st.draft.text.replace(/^나는\s*/, '').replace(/[^가-힣a-zA-Z0-9]/g, '').slice(0, 3) || '새소원';
    const dupN = st.wishes.filter(w => w.text === st.draft.text).length;
    if (dupN) title = title + ' ' + (dupN + 1);   // 같은 소원 중복 녹음 구분
    st.wishes.unshift({ id, title, text: st.draft.text, cat, status: 'playing', total: 0, days: 1, today: 0, dur: st.draft.dur || 6.4, started: AT.dayKey().replace(/-/g, '.'), silent: st.draft.silent, bgm: st.draft.bgm, window: st.draft.window === 'day' ? 'day' : 'all', week: [0, 0, 0, 0, 0, 0, 0], vol: (typeof st.draft.vol === 'number' ? st.draft.vol : undefined) });
    if (st.draft.sleep && st.user.premium) startSleep(30);   // 재생 설정의 "수면 재생" = 지금부터 30분 뒤 자동 종료
    if (!st.user.premium) st.slots.used++;
    st.wishes[0].audio = !!(EN && st.draft.real);
    if (st.wishes[0].audio) EN.commitDraft(id, st.draft.draftKey).then(ok => {
      if (!ok) st.wishes.forEach(w => { if (w.id === id) w.audio = false; });
      else if (st.playing) playAllPlaying();
      save();
    }).catch(() => { });
    st.currentWish = id; st.rec = { phase: 'ready', t: 0 };
    st.draft = freshDraft();
    st.playing = true; st.loopPct = 0; syncKeepAlive();
    go('home'); st.history = []; toast('우주로 보냈어요 · 지금부터 8초마다 전달돼요', 'sparkle'); cheerBurst(2200);
  }

  /* ---------- 통합 로그인 ----------
     로그인 화면은 하나다. 별도 관리자 로그인 입구는 없다 (소비자가 따로 시도할 수 없게).
     일반 계정 로그인은 연동 준비 중 안내만 표시하고, 관리자 계정으로 로그인하면
     관리자 모드(모든 기능 무제한 무료)가 켜진다. 표시는 관리자 본인에게만 보인다.
     변경한 비밀번호는 해시(SHA-256+솔트)로만 기기에 저장한다. */
  const ADMIN_KEY = 'algetalk-admin-v1';
  async function adminHash(pw, salt) {
    const data = new TextEncoder().encode(salt + ':' + pw);
    if (window.crypto && crypto.subtle) {
      const buf = await crypto.subtle.digest('SHA-256', data);
      return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
    }
    let h = 5381; const s = salt + ':' + pw;
    for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
    return 'fnv' + h.toString(16);
  }
  /* 회원별 녹음 보관: 소원·기록을 계정별로 나눠 저장해 로그아웃/재로그인해도 유지되고 다른 회원과 섞이지 않는다 */
  const BUCKET_FIELDS = ['wishes', 'currentWish', 'todayPlays', 'totalPlays', 'streak', 'bestStreak', 'achievedCount', 'playing', 'slots'];
  function bucketSnapshot() { const o = {}; BUCKET_FIELDS.forEach(k => { o[k] = st[k]; }); return JSON.parse(JSON.stringify(o)); }
  function bucketFresh() { return { wishes: [], currentWish: null, todayPlays: 0, totalPlays: 0, streak: 0, bestStreak: 0, achievedCount: 0, playing: false, slots: { owned: 1, used: 0 } }; }
  function bucketApply(o) { const b = Object.assign(bucketFresh(), o || {}); BUCKET_FIELDS.forEach(k => { st[k] = b[k]; }); if (!Array.isArray(st.wishes)) st.wishes = []; }
  function switchAccount(next) {
    st.memberData = (st.memberData && typeof st.memberData === 'object') ? st.memberData : {};
    const cur = st.account || 'guest';
    st.memberData[cur] = bucketSnapshot();
    if (next !== cur) {
      if (st.memberData[next]) bucketApply(st.memberData[next]);
      else if (next !== 'guest' && st.memberData.guest && st.memberData.guest.wishes && st.memberData.guest.wishes.length) {
        bucketApply(st.memberData.guest); st.memberData.guest = bucketFresh();   // 로그인 전 녹음은 회원 기록으로 이어받는다(삭제 안 됨)
      } else bucketApply(bucketFresh());
    }
    st.account = next;
    if (EN && EN.setAccount) EN.setAccount(next);
  }
  function adminStored() { try { return JSON.parse(localStorage.getItem(ADMIN_KEY) || 'null'); } catch (e) { return null; } }
  async function adminVerify(pw) {
    const rec = adminStored();
    if (!rec || !rec.hash) return pw === 'admin1234';
    return (await adminHash(pw, rec.salt || '')) === rec.hash;
  }
  function adminSheet(mode) {
    if (mode !== 'change' && st.admin) { toast('이미 로그인되어 있어요', 'shield'); return; }
    const oldSheet = phone.querySelector('.sheet-backdrop[data-login-sheet]'); if (oldSheet) oldSheet.remove();
    const bd = document.createElement('div'); bd.className = 'sheet-backdrop'; bd.dataset.loginSheet = '1';
    const isChange = mode === 'change';
    if (isChange && !st.admin) { toast('로그인 후 이용할 수 있어요', 'info'); return; }
    bd.innerHTML = '<div class="sheet" role="dialog" aria-modal="true"><div class="grab"></div>' +
      '<h2 class="h2">' + (isChange ? '비밀번호 변경' : '로그인') + '</h2>' +
      '<p class="cap" style="margin:0">' + (isChange ? '현재 비밀번호를 확인한 뒤 새 비밀번호로 바꿔요. 새 비밀번호는 해시로만 이 기기에 저장돼요.' : '아이디와 비밀번호를 입력해 주세요. 지금은 로그인 없이도 모든 기능을 무료로 쓸 수 있어요.') + '</p>' +
      (isChange ? '' : '<div class="field"><label>아이디</label><input class="input" id="admId" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="아이디"></div>') +
      '<div class="field"><label>' + (isChange ? '현재 비밀번호' : '비밀번호') + '</label><input class="input" id="admPw" type="password" autocomplete="current-password"></div>' +
      (isChange ? '<div class="field"><label>새 비밀번호 (4자 이상)</label><input class="input" id="admPw2" type="password" autocomplete="new-password"></div>' : '') +
      '<button class="btn btn--primary" id="admOk">' + (isChange ? '비밀번호 변경' : '로그인') + '</button>' +
      '<button class="btn btn--ghost" data-sheet="cancel">취소</button></div>';
    let busy = false;
    async function submit() {
      if (busy) return;
      const okBtn = bd.querySelector('#admOk');
      const pwEl = bd.querySelector('#admPw'), pw = pwEl ? pwEl.value : '';
      busy = true; if (okBtn) { okBtn.disabled = true; okBtn.textContent = '확인 중…'; }
      try {
        if (isChange) {
          const pw2 = bd.querySelector('#admPw2').value;
          if (!(await adminVerify(pw))) { toast('현재 비밀번호가 맞지 않아요', 'info'); return; }
          if (pw2.length < 4) { toast('새 비밀번호는 4자 이상으로 정해 주세요', 'info'); return; }
          const salt = Math.random().toString(36).slice(2, 10);
          const rec = JSON.stringify({ salt: salt, hash: await adminHash(pw2, salt) });
          localStorage.setItem(ADMIN_KEY, rec);
          if (localStorage.getItem(ADMIN_KEY) !== rec) { toast('비밀번호를 저장하지 못했어요', 'info'); return; }
          bd.remove(); toast('비밀번호를 바꿨어요', 'check'); return;
        }
        const idEl = bd.querySelector('#admId');
        const id = idEl ? idEl.value.trim().toLowerCase() : '';
        if (!id || !pw) { toast('아이디와 비밀번호를 입력해 주세요', 'info'); if (!id && idEl) idEl.focus(); else if (pwEl) pwEl.focus(); return; }
        if (id === 'admin') {
          if (!(await adminVerify(pw))) { toast('아이디 또는 비밀번호가 맞지 않아요', 'info'); if (pwEl) { pwEl.value = ''; pwEl.focus(); } return; }
          switchAccount('admin'); st.admin = true; applyAdminUnlock(); st.loggedOut = false; st.onboarded = true; bd.remove(); go('home'); st.history = []; saveNow();
          toast('관리자 모드로 로그인했어요 · 모든 기능 무제한 무료', 'shield');
          return;
        }
        if (pwEl) pwEl.value = '';
        toast('로그인 기능은 준비 중입니다 · 지금은 로그인 없이 모든 기능을 무료로 쓸 수 있어요', 'info');
      } catch (err) {
        toast('로그인 중 오류가 생겼어요 · 다시 시도해 주세요', 'info');
      } finally {
        busy = false;
        if (okBtn && bd.isConnected) { okBtn.disabled = false; okBtn.textContent = isChange ? '비밀번호 변경' : '로그인'; }
      }
    }
    bd.addEventListener('click', e => {
      if (e.target === bd || e.target.closest('[data-sheet]')) { if (!busy) bd.remove(); return; }
      if (e.target.closest('#admOk')) submit();
    });
    bd.addEventListener('keydown', e => {
      if (e.key !== 'Enter') return;
      e.preventDefault();
      if (e.target.id === 'admId') { const pwEl = bd.querySelector('#admPw'); if (pwEl) pwEl.focus(); return; }
      if (e.target.id === 'admPw' && isChange) { const pw2 = bd.querySelector('#admPw2'); if (pw2) { pw2.focus(); return; } }
      submit();
    });
    phone.appendChild(bd);
    const first = bd.querySelector(isChange ? '#admPw' : '#admId'); if (first) first.focus();
  }
  function adminLogout() {
    if (!st.admin) { toast('로그인되어 있지 않아요', 'info'); return; }
    switchAccount('guest'); st.admin = false; st.user.premium = false; st.loggedOut = true; st.onboarded = false; st.playing = false;
    const open = phone.querySelector('.sheet-backdrop[data-login-sheet]'); if (open) open.remove();
    go('signin'); st.history = []; saveNow();
    toast('로그아웃했어요', 'user');
  }
  function applyAdminUnlock() { if (!st.admin) return; st.user.premium = true; st.user.manager = true; } /* 0.41.22 관리자 전 기능 해금: 프리미엄·매니저·녹음 무제한·작명·기도·쇼핑·알지팡 전부 */
  applyAdminUnlock();   // 관리자 모드 유지 (앱 재시작 시에도)
  st.account = st.admin ? 'admin' : 'guest'; if (EN && EN.setAccount) EN.setAccount(st.account);

  const acts = {
    back, noop: () => toast('이 동작은 실제 앱에서 이어져요', 'info'),
    'login-id': () => adminSheet('login'),
    'admin-change': () => adminSheet('change'),
    'admin-logout': adminLogout,
    login: () => toast('로그인 기능은 준비 중입니다 · 지금은 로그인 없이 모든 기능을 무료로 쓸 수 있어요', 'info'),
    'guest-start': () => { const returning = st.loggedOut || (st.wishes && st.wishes.length) || st.totalPlays > 0; st.onboarded = true; st.loggedOut = false; toast('환영해요, 주인님', 'sparkle'); go(returning ? 'home' : 'reminder'); if (returning) { st.history = []; saveNow(); } },
    verify: () => toast('본인인증 기능은 준비 중입니다 · 인증 없이도 모든 기능을 무료로 쓸 수 있어요', 'info'),
    'splash-skip': () => go(st.loggedOut ? 'signin' : (st.onboarded ? 'home' : 'onboarding1')),
    relight: () => { st.idleDays = 0; st.playing = true; st.genieState = 'idle'; st.history = st.history.filter(r => r !== 'homeidle'); st.route = 'home'; render();
      toast(st.lostStreak > 0 && st.challenge.restoreLeft > 0 ? '램프를 켰어요 · 오늘 ' + AT.fmt(RESTORE_GOAL) + '번을 넘기면 ' + st.lostStreak + '일 스트릭이 복구돼요' : '램프를 켰어요 · 다시 8초마다 전달해요', 'lamp'); cheerBurst(2000); },
    campaign: (el) => { const c = AT.CAMPAIGNS[el.dataset.key || st.campaign]; if (!c) return; st.draft.cat = c.cat; st.draft.text = AT.TEMPLATES[c.cat]; go('record1'); toast(c.eyebrow + ' 템플릿을 가져왔어요', 'sparkle'); },
    'family-record': () => { st.draft.cat = 'cheer'; st.draft.text = AT.TEMPLATES.cheer; go('record1'); toast('응원 소원은 자녀의 플레이리스트에서 재생돼요', 'heart'); },
    'copy-code': (el) => { const v = el.dataset.val; try { navigator.clipboard.writeText(v).then(() => toast(v + ' 복사했어요', 'copy'), () => toast(v, 'copy')); } catch (e) { toast(v, 'copy'); } },
    'snd-toggle': (el) => { const k = el.dataset.k, f = st.settings.sound[k]; if (!f) return; f.on = !f.on; applySoundSettings(); saveNow(); render(); },
    'snd-vol': (el) => { const k = el.dataset.k, f = st.settings.sound[k]; if (!f) return; f.vol = Math.max(0, Math.min(100, f.vol + (+el.dataset.d || 0))); applySoundSettings(); saveNow(); render(); },
    'vol-dec': () => { st.settings.volume = Math.max(-20, st.settings.volume - 1); render(); },
    'vol-inc': () => { st.settings.volume = Math.min(0, st.settings.volume + 1); render(); },
    'vol-apply': () => { const vi = AT.volInfo(st.settings.volume); st.settings.silent = vi.silent; st.draft.silent = vi.silent;
      // 소원별 볼륨을 따로 정한 소원은 건드리지 않는다. 아직 정하지 않은 소원에만 전역값을 적용.
      st.wishes.forEach(w => { if (typeof w.vol !== 'number') { w.silent = vi.silent; } });
      back(); toast('기본 볼륨 ' + vi.v + ' · ' + vi.hzText + ' Hz로 재생해요' + (vi.res ? ' · 지구 공명 구간' : ''), 'waves'); },
    // 소원 하나의 볼륨만 올리고 내린다 (다른 소원은 그대로)
    // 소원 하나의 볼륨만 올리고 내린다 (다른 소원은 그대로). 조절하면 그 소리를 그 볼륨으로 바로 들려준다.
    'wish-vol-dec': (el) => { const w = st.wishes.find(x => x.id === +el.dataset.id); if (!w) return;
      w.vol = Math.max(-20, wishVol(w) - 1);
      render(); if (EN && EN.setLiveVolume) EN.setLiveVolume(w.id, wishVol(w)); previewWishVol(w); },
    'wish-vol-inc': (el) => { const w = st.wishes.find(x => x.id === +el.dataset.id); if (!w) return;
      w.vol = Math.min(0, wishVol(w) + 1);
      render(); if (EN && EN.setLiveVolume) EN.setLiveVolume(w.id, wishVol(w)); previewWishVol(w); },
    'wish-vol-reset': (el) => { const w = st.wishes.find(x => x.id === +el.dataset.id); if (!w) return;
      delete w.vol; render(); if (EN && EN.setLiveVolume) EN.setLiveVolume(w.id, wishVol(w)); toast('기본 볼륨을 따르게 했어요', 'check'); },
    'draft-vol-dec': () => { st.draft.vol = Math.max(-20, ((typeof st.draft.vol === 'number') ? st.draft.vol : st.settings.volume) - 1); render(); },
    'draft-vol-inc': () => { st.draft.vol = Math.min(0, ((typeof st.draft.vol === 'number') ? st.draft.vol : st.settings.volume) + 1); render(); },
    'draft-vol-reset': () => { delete st.draft.vol; render(); toast('기본 볼륨을 따르게 했어요', 'check'); },
    // 기기 볼륨과 분리: 앱 안에서 '소리 없이 카운트만' 모드 (OS 볼륨은 웹에서 못 바꾼다)
    // 앱 나가기 — 재생·배경음을 먼저 멈추고 나서 앱을 닫는다 (백그라운드 재생 방지)
    'exit-app': () => {
      if (EN) { try { EN.stopAll(); EN.stopBgm(); } catch (e) { } }
      st.playing = false; save();
      const C = window.Capacitor;
      if (C && C.Plugins && C.Plugins.App && C.Plugins.App.exitApp) { C.Plugins.App.exitApp(); return; }
      if (window.ATNative && window.ATNative.exit) { window.ATNative.exit(); return; }
      toast('재생을 멈췄어요 · 실제 앱에서는 바로 닫혀요', 'moon');
    },
    'output-mode': () => { if (!EN) { toast('이 기기에서는 설정할 수 없어요', 'info'); return; }
      if (!st.settings.muted && playingWishes().length && playingWishes().every(w => w.silent)) { playAllAudible(); render(); save(); toast('무가청 꺼짐 · 모든 녹음 목소리가 들려요', 'waves'); return; } /* 0.41.20 꺼짐인데 개별 무가청으로 무음이던 케이스 */
      const next = (EN.getOutputMode && EN.getOutputMode() === 'silent') ? 'audible' : 'silent';
      EN.setOutputMode(next); st.settings.muted = (next === 'silent');
      if (next === 'audible') playAllAudible();   /* 0.41.18 무가청 해제 시 모든 녹음 각각 재생 */
      render();
      save(); toast(next === 'silent' ? '무가청 켜짐 · 소리 0으로 재생, 전달 카운트는 계속 쌓여요' : '무가청 꺼짐 · 내 녹음 목소리가 들려요', next === 'silent' ? 'moon' : 'waves'); },
    'faq-toggle': (el) => { const i = +el.dataset.i; st.faqOpen = st.faqOpen === i ? -1 : i; render(); },
    'mgr-apply': () => toast('알지 매니저 신청은 준비 중입니다', 'info'),
    'toggle-play': () => { st.playing = !st.playing; st.genieState = st.playing ? 'idle' : 'sleep'; if (st.playing) { nextPlayAt = Date.now() + 8000; st.loopPct = 0; playCurrent(); acquireWakeLock(); } else { if (EN) EN.stopAll(); releaseWakeLock(); } syncKeepAlive(); save(); render(); toast(st.playing ? (st.settings.muted ? '소리 없이 8초마다 전달해요' : '재생을 이어가요') : '일시정지 · 스트릭은 오늘 자정까지 유지돼요', st.playing ? 'play' : 'pause'); },
    'genie-tap': () => { st.genieMsg = (st.genieMsg + 1) % 5; cheerBurst(1400); },
    'rec-delay15': () => { const bm = recLimitBlock(); if (bm) { toast(bm, 'lock'); return; }
      st.rec = { phase: 'arm', t: 0, arm: 15 }; go('record3'); },
    'rec-now': () => { const bm = recLimitBlock(); if (bm) { toast(bm, 'lock'); return; }
      stopArmTimer(); st.rec = { phase: 'ready', t: 0 }; go('record3'); },
    'rec-start': () => { const bm = recLimitBlock(); if (bm) { toast(bm, 'lock'); return; }
      stopArmTimer();   // 카운트다운 중 '바로 녹음하기' — 기다리지 않고 즉시 시작
      if (st.rec.phase === 'arm') st.rec = { phase: 'ready', t: 0 };
      if (!EN) { if (APP) { toast('이 기기에서는 녹음을 쓸 수 없어요', 'mic'); return; } simRecStart(); return; }
      beginRecording();   // 버튼 클릭 즉시 녹음 시작
    },
    'rec-pause': () => {
      if (!EN || st.rec.phase !== 'rec') return;
      EN.pauseRecording(); st.rec.paused = true; st.rec.pauseAt = Date.now(); render();
      toast('잠시 멈췄어요 · 준비되면 이어서 녹음해요', 'pause');
    },
    'rec-resume': () => {
      if (!EN || st.rec.phase !== 'rec') return;
      EN.resumeRecording(); if (st.rec.pauseAt) st.rec.pausedMs = (st.rec.pausedMs || 0) + (Date.now() - st.rec.pauseAt); st.rec.pauseAt = 0; st.rec.paused = false; render();
      toast('이어서 녹음해요 · 길이 제한 없어요', 'mic');
    },
    'rec-stop': stopRec,
    'rec-next': () => {   // 0.41.6: 녹음 중에도 '다음' 가능 — 끝내고 저장되면 재생 설정으로
      if (st.rec.phase === 'done') { go('playsetup'); return; }
      if (st.rec.phase === 'rec') { stopRec(); const iv = setInterval(() => { if (st.rec.phase === 'done') { clearInterval(iv); go('playsetup'); } else if (st.rec.phase !== 'saving') clearInterval(iv); }, 150); setTimeout(() => clearInterval(iv), 11000); return; }
      toast(st.rec.phase === 'arm' ? '바로 녹음하기를 누르면 즉시 시작해요' : '먼저 녹음을 끝내 주세요', 'mic');
    },
    'rec-redo': () => { if (EN) EN.stop(); if (EN) EN.cancelRecording();
      if (st.pendingWishId && !st.rerecordId) { const pid = st.pendingWishId; st.wishes = st.wishes.filter(x => x.id !== pid); if (!st.user.premium) st.slots.used = Math.max(0, st.slots.used - 1); if (EN) EN.removeWish(pid).catch(() => { }); ensureCurrent(); }
      st.pendingWishId = null; st.draft.draftKey = null; st.draft.real = false; saveNow();
      st.rec = { phase: 'ready', t: 0 }; render(); if (EN) beginRecording(); },
    'setup-play': () => { acts['rec-play'](); if (st.route==='playsetup') render(); },
    'rec-play': () => {
      if (!EN) { toast('재생하지 못했어요', 'info'); return; }
      /* 0.41.24 들어보기 중복 클릭 방지 — 재생 중 재클릭·폴백으로 두 번 들리지 않게 한 번만 재생 */
      if (st._recPlayBusy && EN.listenActive && EN.listenActive()) return;
      st._recPlayBusy = true; setTimeout(() => { st._recPlayBusy = false; }, 1200);
      /* 0.41.24 들어보기는 듣기 채널에서 한 번만 — 다른 녹음·전역 무가청·볼륨 설정을 해제하지 않는다 */
      if (EN.ensureRunning) EN.ensureRunning();
      /* 0.41.13 들어보기 무음 수정: draft → 등록된 녹음 → 최근 녹음 순으로 찾고,
         이 녹음 볼륨으로 듣되 너무 작으면 -12까지 올려 확실히 들리게 한다. 듣기 전용 채널이라 다른 재생과 따로. */
      const dv = Math.max(-6, (typeof st.draft.vol === 'number' ? st.draft.vol : st.settings.volume)); /* 0.41.14 들어보기 확실히 들리게 */
      const tryListen = id => id ? (EN.listenWish ? EN.listenWish(id, dv) : EN.playWish(id, dv, false, true)) : Promise.resolve(false);
      EN.preview(st.draft.draftKey, dv)
        .then(ok => ok || tryListen(st.pendingWishId))
        .then(ok => ok || tryListen(st.wishes[0] && st.wishes[0].id))
        .then(ok => toast(ok ? '재생 중 · 한 번만 들려요' : '들을 녹음이 없어요 · 다시 녹음해 주세요', ok ? 'play' : 'info'), () => toast('재생하지 못했어요', 'info'));
    },
    send: () => addWish(),   // 결제 연동 전까지 슬롯 제한 없이 무료 개방
    listen: (el) => {                                        // 0.41.12 듣기를 누르면 무가청이 해제되고 내 목소리가 들린다
      const w = st.wishes.find(x => x.id === +el.dataset.id); if (!w) return;
      if (!EN) { toast('녹음이 없는 소원이에요 · 다시 녹음하면 들을 수 있어요', 'mic'); return; }
      /* 0.41.24 녹음 상세 듣기 버튼도 클릭 한 번에 재생 한 번만 — 재생 중 재클릭 무시 */
      if (st._listenBusyId === w.id && EN.listenActive && EN.listenActive()) return;
      st._listenBusyId = w.id; setTimeout(() => { if (st._listenBusyId === w.id) st._listenBusyId = null; }, 1200);
      /* 0.41.24 듣기는 듣기 전용 채널에서 한 번만 재생 — 이 녹음의 무가청·전역 설정·다른 기능 볼륨을 해제/변경하지 않는다 */
      (EN.listenWish ? EN.listenWish(w.id, Math.max(-6, wishVol(w))) : EN.playWish(w.id, Math.max(-6, wishVol(w)), false, true)).then(ok => { if (ok && !w.audio) { w.audio = true; saveNow(); } if (!ok) toast('녹음 파일을 찾지 못했어요 · 다시 녹음해 주세요', 'mic'); }).catch(() => toast('재생하지 못했어요', 'info'));
      toast('"' + w.title + '" 녹음을 들려 드려요', 'play');
    },
    'wish-more': (el) => {
      const w = st.wishes.find(x => x.id === +el.dataset.id); if (!w) return;
      const opts = [['duplicate', '같은 소원 또 녹음', '새 녹음이 하나 더 생기고 기존 녹음도 남아요'], ['rerecord', '다시 녹음하기', '같은 문장으로 목소리만 바꿔요 · 기록은 그대로'], ['delete', '소원 삭제', '녹음과 기록이 함께 지워져요']];
      choiceSheet('"' + w.title + '"', opts, null, v => { if (v === 'duplicate') startDuplicate(w); else if (v === 'rerecord') startRerecord(w); else askDelete(w); });
    },
    'wish-silent': (el) => {
      const w = st.wishes.find(x => x.id === +el.dataset.id); if (!w) return;
      w.silent = !w.silent;
      if (EN && EN.setLiveSilent) EN.setLiveSilent(w.id, w.silent); if (!w.silent) playAllPlaying(); /* 0.41.24 이 녹음만 해제, 다른 설정은 그대로 */
      save(); render(); toast(w.silent ? '무가청으로 재생해요 · 소리 0, 전달 횟수는 계속 쌓여요' : '무가청 해제 · 모든 녹음이 각각 재생돼요', 'waves');
    },
    'wish-bgm': (el) => {
      const w = st.wishes.find(x => x.id === +el.dataset.id); if (!w) return;
      choiceSheet('배경음', BGM_OPTS(), w.bgm || 'none', v => { w.bgm = v; render(); if (!st.user.premium && v !== 'none') previewBgm(v); }, '이 소원이 재생될 때 함께 흘러요');
    },
    'wish-order': (el) => {
      const w = st.wishes.find(x => x.id === +el.dataset.id); if (!w) return;
      const play = playingWishes(), idx = play.findIndex(x => x.id === w.id);
      if (idx < 0) { toast('재생 중인 소원만 순서를 바꿀 수 있어요', 'info'); return; }
      choiceSheet('재생 순서', play.map((x, i) => [String(i + 1), (i + 1) + '번째', x.id === w.id ? '지금 자리' : x.title]), String(idx + 1), v => {
        const to = +v - 1; if (to === idx) return;
        const slots = []; st.wishes.forEach((x, i) => { if (x.status === 'playing') slots.push(i); });
        play.splice(to, 0, play.splice(idx, 1)[0]); slots.forEach((si, k) => { st.wishes[si] = play[k]; });
        render(); toast('"' + w.title + '" ' + (to + 1) + '번째로 옮겼어요', 'check');
      }, '우주 플레이어의 이전·다음이 이 순서로 돌아요');
    },
    rerecord: (el) => { const w = st.wishes.find(x => x.id === +el.dataset.id); if (w) startRerecord(w); },
    duplicate: (el) => { const w = st.wishes.find(x => x.id === +el.dataset.id); if (w) startDuplicate(w); },
    'notif-settings': () => { try { const b = window.ATNativeAudio; if (b && b.openNotificationSettings) { b.openNotificationSettings(); return; } } catch (e) { } toast('알림을 꺼도 백그라운드 재생은 계속돼요', 'bell'); },
    'set-window': () => choiceSheet('재생 시간대', [['all', '하루 종일', '앱이 켜져 있으면 언제나 전달'], ['day', '07–23시', '밤 11시부터 아침 7시까지는 쉬어요']], st.settings.window === 'day' ? 'day' : 'all',
      v => { st.settings.window = v; st.draft.window = v; render(); }, '새로 보내는 소원의 기본값이에요. 이미 보낸 소원은 그대로예요.'),
    'set-bgm': () => choiceSheet('배경음', BGM_OPTS(), st.settings.bgm || 'none', v => { setPath('settings.bgm', v); render(); }, '소원마다 따로 고르지 않으면 이 소리가 흘러요'),
    'open-url': (el) => openUrl(el.dataset.url),
    'biz-info': () => infoSheet('사업자정보', '<div class="card" style="gap:6px">' + (AT.COMPANY.biz || []).map(r => '<div class="rc"><span>' + esc(r[0]) + '</span><b>' + esc(r[1]) + '</b></div>').join('') + '</div>'),
    terms: () => infoSheet('이용약관 · 개인정보처리방침', '<div class="list list--card">' + [['이용약관', AT.COMPANY.termsUrl], ['개인정보처리방침', AT.COMPANY.privacyUrl]].filter(r => r[1]).map(r => '<button class="pick" data-url="' + esc(r[1]) + '"><span class="row-main"><span class="row-title">' + r[0] + '</span></span>' + AT.ic('chevR', 'ic--s') + '</button>').join('') + '</div>'),
    restock: (el) => { const id = el.dataset.book; st.restock = st.restock || {}; st.restock[id] = !st.restock[id]; render(); toast(st.restock[id] ? '입고되면 알려드릴게요' : '입고 알림을 껐어요', 'bell'); },
    'font-size': () => { st.readerSize = ((st.readerSize || 0) + 1) % 3; render(); toast('글자 크기 · ' + ['보통', '크게', '아주 크게'][st.readerSize], 'edit'); },
    'cheer-toggle': (el) => {
      const c = st.family.cheers[+el.dataset.i]; if (!c) return;
      c.status = c.status === 'paused' ? 'playing' : 'paused'; render(); toast(c.status === 'paused' ? '응원 소원을 잠시 멈췄어요' : '응원 소원을 다시 켰어요', c.status === 'paused' ? 'pause' : 'play');
    },
    payouts: () => { const m = st.manager; infoSheet('정산 내역', '<div class="card" style="gap:6px"><div class="rc"><span>다음 정산</span><b>' + esc(m.nextPayout) + '</b></div><div class="rc"><span>정산 예정 금액</span><b>' + AT.fmt(m.payout) + '원</b></div><div class="rc"><span>정산율</span><b>' + m.rate + '%</b></div></div><p class="cap" style="margin:0">지난 정산은 첫 정산이 끝나면 여기에 쌓여요.</p>'); },
    'watch-ad': () => toast('광고 기능은 준비 중입니다 · 지금은 슬롯 제한 없이 무료로 쓸 수 있어요', 'info'),
    /* 결제 — 실제 결제 연동 전까지 구매·구독·카드 등록을 제공하지 않는다 (준비 중 안내만) */
    'buy-single': () => toast('결제 기능은 준비 중입니다 · 지금은 모든 기능을 무료로 쓸 수 있어요', 'info'),
    'buy-book': (el) => { const id = (el && el.dataset.book) || st.bookId || 'b1'; st.shopCart = Array.isArray(st.shopCart) ? st.shopCart : []; if (!st.shopCart.some(x => x && x.kind === 'book' && String(x.id) === String(id))) st.shopCart.push({ kind: 'book', id: String(id), qty: 1 }); save(); go('shoporder'); },
    subscribe: () => toast('결제 준비 중입니다 · 결제 연동 전에는 관리자가 구독을 부여해 드려요', 'info'),
    pay: () => toast('결제 기능은 준비 중입니다', 'info'),
    'billing-auth': () => toast('카드 등록 기능은 준비 중입니다', 'info'),
    /* 행운의 전화번호 */
    'num-decade': (el) => { const dec = +el.dataset.val; const p = /^(\d{4})-(\d{2})-(\d{2})$/.exec(st.num.birth || '');
      const m = p ? +p[2] : 1, d = p ? Math.min(+p[3], new Date(dec, m, 0).getDate()) : 1;
      st.num.birth = dec + '-' + String(m).padStart(2, '0') + '-' + String(d).padStart(2, '0'); save(); render();
      toast(dec + '년대로 맞췄어요. 해·월·일을 눌러서 정확히 골라 주세요', 'sparkle'); },
    'num-calc': () => { const y = +(phone.querySelector('#birthY') || {}).value, m = +(phone.querySelector('#birthM') || {}).value, d = +(phone.querySelector('#birthD') || {}).value;
      if (y && m && d) st.num.birth = y + '-' + String(m).padStart(2, '0') + '-' + String(Math.min(d, new Date(y, m, 0).getDate())).padStart(2, '0');
      render(); const bs = AT.birthSuri(st.num.birth); if (bs) toast('생년월일 수리 ' + bs.key + ' · ' + bs.name.split('(')[0], 'sparkle'); else toast('생년월일 8자리를 넣어주세요', 'info'); },
    'num-purpose': (el) => { const p = AT.PURPOSES[el.dataset.val]; if (!p) return; st.num.purpose = el.dataset.val; st.num.target = p[2][0]; render(); },
    'num-reroll': () => { st.num.seed = (st.num.seed || 1) + 1; render(); toast('다른 번호 5개를 뽑았어요', 'refresh'); },
    'num-check': () => { const ph = phone.querySelector('#phoneIn'); const v = ph ? ph.value : ''; const r = AT.phoneSuri(v); if (!r) { toast('010-0000-0000 형식으로 넣어주세요', 'info'); return; } st.num.myPhone = clean(v); render(); toast(AT.fmtPhone(v) + ' → ' + r.key + ' ' + r.name.split('(')[0] + ' · ' + r.read[1], 'phone'); },
    /* 로드맵 → 녹음 */
    'roadmap-apply': () => { phone.querySelectorAll('.rm-ta').forEach(ta => { st.roadmap[ta.id.replace('rm-', '')] = clean(ta.value); }); const a = (st.roadmap.action || '').trim(); if (!a) { toast('4번 행동 에너지에 녹음할 문장을 적어주세요', 'edit'); const ta = phone.querySelector('#rm-action'); if (ta) ta.focus(); return; } st.draft.cat = 'free'; st.draft.text = a; st.history = st.history.filter(r => r !== 'roadmap'); go('record1'); toast('로드맵 4번 문장을 가져왔어요', 'check'); },
    pause: (el) => { const w = st.wishes.find(x => x.id === +el.dataset.id); if (!w) return; w.status = 'paused'; w.last = '방금'; if (EN && EN.stopWish) EN.stopWish(w.id); ensureCurrent(); save(); render(); toast('"' + w.title + '" 일시정지', 'pause'); },
    resume: (el) => { const w = st.wishes.find(x => x.id === +el.dataset.id); if (!w) return; st.currentWish = w.id; w.status='playing'; st.playing=true; playAllPlaying(); syncKeepAlive(); saveNow(); render(); toast('다시 켰어요 · 다른 설정은 그대로예요', 'play'); }, /* 0.41.24 자동 해제 없음 · 0.41.30 백그라운드 유지 서비스도 함께 켠다 */
    'play-all-audible': () => { playAllAudible(); save(); render(); toast('무가청 해제 · 모든 녹음이 각각 재생돼요', 'play'); },
    'toggle-wish': (el) => { const w = st.wishes.find(x => x.id === +el.dataset.id); if (!w) return; w.status = w.status === 'playing' ? 'paused' : 'playing'; if (w.status === 'paused') { w.last = '방금'; if (EN && EN.stopWish) EN.stopWish(w.id); } else { st.playing = true; st.currentWish = w.id; nextPlayAt = Date.now() + 8000; playAllPlaying(); } ensureCurrent(); syncKeepAlive(); save(); render(); },
    'delete-ask': (el) => { const w = st.wishes.find(x => x.id === +el.dataset.id); if (w) askDelete(w); },
    achieve: (el) => {
      const w = st.wishes.find(x => x.id === +el.dataset.id); if (!w) return; w.status = 'done'; w.doneAt = dotDate(0); st.achievedCount++; ensureCurrent(); /* 0.41.30 달성 날짜 하드코딩(2026.10) 수정 */
      if (st.shareClub !== false) st.club.unshift({ nick: '나', cat: w.cat, days: w.days, plays: w.total, text: (st.reviewDraft || '').trim() || w.days + '일 동안 매일 보냈더니 정말 이루어졌어요.', cheers: 0 });
      st.reviewDraft = ''; st.history = st.history.filter(r => r !== 'achieved' && r !== 'wishdetail'); go('club'); toast('축하해요! 소원클럽에 공유했어요', 'sparkle');
    },
    cheer: (el) => { const c = st.club[+el.dataset.i]; if (!c) return; c.cheers++; render(); },
    'club-copy': (el) => { const c = el.dataset.cat; st.draft.cat = AT.TEMPLATES[c] !== undefined ? c : 'free'; st.draft.text = AT.TEMPLATES[c] || ''; go('record1'); toast('템플릿을 가져왔어요 · 내 말로 고쳐보세요', 'edit'); },
    'apply-fix': (el) => { st.draft.text = el.dataset.fixed; render(); toast('문장을 바꿨어요', 'check'); },
    'pick-lang': (el) => { const l = AT.LANGS.find(x => x[0] === el.dataset.val); if (!l) return; st.user.lang = l[0]; st.user.autoLang = false; st.langQuery = ''; toast(l[1] + '로 설정했어요 · 프로토타입 UI는 한국어로 표시돼요', 'globe'); back(); },
    prev: () => rotate(-1), next: () => rotate(1),
    share: () => toast(st.route === 'manager' ? '추천 링크를 카카오톡·메시지로 공유해요 (실제 앱)' : '이번 주 리포트를 이미지로 공유해요 (실제 앱)', 'share'),
    reset: () => APP ? sheet('모든 데이터 지우기', '녹음한 목소리, 소원, 전달 기록과 설정이 이 기기에서 모두 지워지고, 서버에 올린 소원·기록도 함께 지워져요. 산 부적 묶음·저장한 이름·게임 기록도 사라져요. 되돌릴 수 없어요.', '모두 지우기', () => {
      if (EN) { EN.stop(); EN.stopBgm(); EN.reset().catch(() => { }); }
      st = AT.firstRunState(); rendered = null; render(); toast('모두 지웠어요', 'trash');
    }, true) : sheet('프로토타입 초기화', '샘플 데이터와 진행 상태를 처음으로 되돌려요.', '초기화', () => { if (EN) { EN.stop(); EN.reset().catch(() => { }); } st = AT.defaultState(); st.route = 'home'; render(); toast('초기화했어요', 'refresh'); }, true)
  };
  function nowHM() { const d = new Date(); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }
  function dotDate(addDays) { const d = new Date(); d.setDate(d.getDate() + (addDays || 0)); return AT.dayKey(d).replace(/-/g, '.'); }   // 결제 기록용 오늘(+n일) 날짜
  function rotate(d) { const p = playingWishes(); if (p.length < 2) { toast('순환할 다른 소원이 없어요', 'info'); return; } let i = p.findIndex(w => w.id === st.currentWish); i = (i + d + p.length) % p.length; st.currentWish = p[i].id; st.loopPct = 0; render(); }

  /* ---------- 첫 화면·탭 스와이프 ----------
     온보딩 1→2→로그인, 홈 등 주요 탭 좌우 이동. 입력·버튼·칩·탭바·시트·알지팡 판 위와
     세로 스크롤에서는 동작하지 않는다. */
  const SWIPE_TABS = ['home', 'tal', 'naming', 'pang', 'fortune', 'sns'];
  function swipeTarget(route, dir) {           // dir: -1 왼쪽으로 밀기(다음), +1 오른쪽으로 밀기(이전)
    const flow = { onboarding1: [null, 'onboarding2'], onboarding2: ['onboarding1', 'signin'], signin: ['onboarding2', null], reminder: ['signin', null] };
    if (flow[route]) return dir < 0 ? flow[route][1] : flow[route][0];
    const i = SWIPE_TABS.indexOf(route);
    if (i < 0 || route === 'pang') return null;   // 알지팡은 판 조작과 겹쳐 제외
    const j = i + (dir < 0 ? 1 : -1);
    return (j >= 0 && j < SWIPE_TABS.length) ? SWIPE_TABS[j] : null;
  }
  let swipeStart = null;
  phone.addEventListener('touchstart', e => {
    if (!e.touches || e.touches.length !== 1) { swipeStart = null; return; }
    if (e.target.closest('input,textarea,select,button,.tabbar,.subnav,.chips,.sheet-backdrop,.pang-board,[data-no-swipe]')) { swipeStart = null; return; }
    const t = e.touches[0];
    swipeStart = { x: t.clientX, y: t.clientY, at: Date.now(), route: st.route };
  }, { passive: true });
  phone.addEventListener('touchend', e => {
    if (!swipeStart || !e.changedTouches || !e.changedTouches.length) { swipeStart = null; return; }
    const t = e.changedTouches[0], dx = t.clientX - swipeStart.x, dy = t.clientY - swipeStart.y;
    const dt = Date.now() - swipeStart.at, route = swipeStart.route;
    swipeStart = null;
    if (route !== st.route || dt > 700) return;
    if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    const target = swipeTarget(route, dx < 0 ? -1 : 1);
    if (target) go(target, null, SWIPE_TABS.indexOf(target) >= 0 && SWIPE_TABS.indexOf(route) >= 0 ? 'tab' : null);
  }, { passive: true });
  phone.addEventListener('touchcancel', () => { swipeStart = null; }, { passive: true });

  /* ---------- 이벤트 ---------- */
  phone.addEventListener('click', e => {
    const t = e.target.closest('[data-go],[data-act],[data-tpl],[data-set]'); if (!t || !phone.contains(t)) return;
    if (t.dataset.tpl !== undefined) { st.draft.cat = t.dataset.tpl; st.draft.text = AT.TEMPLATES[t.dataset.tpl]; render(); if (t.dataset.tpl === 'free') { const ta = phone.querySelector('#wishText'); if (ta) ta.focus(); } return; }
    if (t.dataset.set) { setPath(t.dataset.set, t.dataset.val); render(); return; }
    if (t.dataset.go) { const extra = {}; if (t.dataset.id) extra.detailId = +t.dataset.id; if (t.dataset.book) extra.bookId = t.dataset.book; go(t.dataset.go, extra, t.closest('.tabbar, .subnav') ? 'tab' : null); return; }
    const fn = acts[t.dataset.act] || X.acts[t.dataset.act]; if (fn) fn(t);
  });
  phone.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('[role="button"]')) e.target.click(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !e.target.matches('input,textarea')) back(); });
  document.querySelectorAll('[data-jump]').forEach(b => b.addEventListener('click', () => { st.history = []; if (b.dataset.jump === 'wishdetail' || b.dataset.jump === 'achieved') st.detailId = 1; if (b.dataset.jump === 'bookdetail' || b.dataset.jump === 'reader') st.bookId = st.bookId || 'b1'; if (b.dataset.jump === 'checkout' && !st.cart) st.cart = { type: 'book', id: 'b1' }; go(b.dataset.jump); closeSide(); }));
  const resetBtn = document.getElementById('restart'); if (resetBtn) resetBtn.addEventListener('click', () => { if (EN) { EN.stop(); EN.reset().catch(() => { }); } st = AT.defaultState(); render(); closeSide(); });
  const side = document.getElementById('side'), sideBtn = document.getElementById('sideToggle');
  function closeSide() { if (side) side.classList.remove('is-open'); }
  if (sideBtn) sideBtn.addEventListener('click', () => side.classList.toggle('is-open'));

  /* ---------- 수면 타이머 ---------- */
  function startSleep(m) {
    st.settings.sleep = m > 0; if (m > 0) st.settings.sleepMin = m;
    st.sleepUntil = m > 0 ? Date.now() + m * 60000 : 0;
  }
  function endSleep() {
    const was = st.playing;
    st.sleepUntil = 0; st.settings.sleep = false;
    if (was) { st.playing = false; st.genieState = 'sleep'; if (EN) EN.stop(); }
    save();
    if (canRedraw()) render(); else syncBgm();
    if (was) toast('수면 타이머가 끝나 재생을 멈췄어요', 'moon');
  }

  /* ---------- 재생 틱 (8초 루프 = 전달 1회) ----------
     시각 기준(nextPlayAt)으로 계산해 setInterval 지연·백그라운드 스로틀에도 간격이 밀리지 않는다.
     화면이 꺼지거나 앱이 백그라운드로 가면 WebView 타이머가 늦어질 수 있다 — 그 사이 횟수는
     지어내지 않고, 돌아왔을 때 1회 재생·카운트 후 다음 8초를 다시 잡는다(정직한 카운트). */
  let lastRest = null;                                       // 직전 틱이 쉬는 시간이었는지 — 바뀔 때만 화면을 다시 그린다
  let nextPlayAt = 0, wakeLock = null;
  function acquireWakeLock() {
    try {
      if (navigator.wakeLock && !wakeLock && !document.hidden)
        navigator.wakeLock.request('screen').then(w => { wakeLock = w; w.addEventListener('release', () => { wakeLock = null; }); }).catch(() => { });
    } catch (e) { }
  }
  function releaseWakeLock() { try { if (wakeLock) wakeLock.release(); } catch (e) { } wakeLock = null; }
  document.addEventListener('visibilitychange', () => {
    /* 0.41.18 백그라운드에서도 쉬지 않고 재생 — 숨겨질 때 포그라운드 서비스 유지+재생 재확인, 돌아오면 이어서 */
    if (st.playing) { syncKeepAlive(); playAllPlaying(); }
    if (!document.hidden && st.playing) acquireWakeLock();
  });
  function deliverOnce(n) {
    n = Math.max(1, n | 0);   /* 0.41.18 백그라운드에서 틱이 늦어도 루프는 계속 돌았으므로 지난 8초 주기만큼 전달 */
    st.todayPlays += n; st.totalPlays += n;
    if (st.todayPlays >= DAY_GOAL && st.streakDay !== st.day) {
      st.streak = (st.streak || 0) + 1; st.bestStreak = Math.max(st.bestStreak || 0, st.streak); st.streakDay = st.day;
      toast('오늘 ' + DAY_GOAL + '번 달성 · 연속 ' + st.streak + '일째예요', 'flame'); if (st.route === 'home') cheerBurst(1800);
    }
    if (st.lostStreak > 0 && st.todayPlays >= RESTORE_GOAL && st.challenge && st.challenge.restoreLeft > 0) {
      st.streak = st.lostStreak + (st.streakDay === st.day ? 1 : 0); st.bestStreak = Math.max(st.bestStreak || 0, st.streak);
      st.lostStreak = 0; st.challenge.restoreLeft--;
      toast('복구권을 썼어요 · 연속 ' + st.streak + '일째로 이어가요', 'refresh'); if (st.route === 'home') cheerBurst(2200);
    }
    const pw = playingWishes().slice(0, 100);   // 동시 재생 최대 100개, 전부 전달 카운트
    pw.forEach(w => { w.today += n; w.total += n; w.week[6] += n; });
    playAllPlaying();
    if (pw.length > 1) { const i = pw.findIndex(x => x.id === st.currentWish); st.currentWish = pw[(i + 1) % pw.length].id; }
    st.week.values[6] += n;
    const c = phone.querySelector('#countNum'); if (c) c.textContent = AT.fmt(st.todayPlays);
    const cc = phone.querySelector('#cosmosCount'); if (cc) cc.textContent = AT.fmt(st.todayPlays);
    save();
  }
  let tickN = 0;
  setInterval(() => {
    tickN++;
    /* 재생 중이 아니면 1초에 한 번만 날짜·수면 확인 (DOM 조회 생략) */
    if (!st.playing && tickN % 4 !== 0) return;
    if (rollover()) { save(); if (canRedraw()) render(); }   // 자정을 넘김
    if (st.sleepUntil && Date.now() >= st.sleepUntil) endSleep();
    const statusEl = phone.querySelector('#silentStatus');
    if (!st.playing || st.route === 'homeidle' || st.route === 'splash' || !playingWishes().length) {
      if (statusEl) statusEl.textContent = st.playing ? '전달할 소원이 없어요 · 소원을 켜 주세요' : '일시정지 중 · 램프를 켜면 소리 없이 8초마다 전달해요';
      return;
    }
    /* 0.41.18 시간대·10,800번 목표와 상관없이 쉬지 않고 계속 전달한다 (목표는 표시일 뿐 멈춤 조건이 아님) */
    const now = Date.now();
    if (tickN % 8 === 0 && EN && EN.ensureWishes) EN.ensureWishes(playingWishes().slice(0, 100).map(w => ({ id: w.id, vol: (typeof w.vol === 'number' ? w.vol : st.settings.volume), silent: !!(st.settings.muted || w.silent) }))); /* 0.41.21 2초마다 빠진 녹음만 다시 시작해 전부 동시 재생 보장 */
    if (!nextPlayAt) nextPlayAt = now + 8000;
    if (now >= nextPlayAt) {
      const cycles = Math.floor((now - nextPlayAt) / 8000) + 1;
      deliverOnce(cycles);
      nextPlayAt += cycles * 8000;
    }
    st.loopPct = Math.max(0, Math.min(1, 1 - (nextPlayAt - now) / 8000));
    if (statusEl) statusEl.textContent = (st.settings.muted ? '소리 없이 재생 중' : '재생 중') + ' · 다음 전달까지 ' + Math.max(1, Math.ceil((nextPlayAt - now) / 1000)) + '초 · 오늘 ' + AT.fmt(st.todayPlays) + ' / ' + AT.fmt(st.goal || 10800) + '번' + (st.todayPlays >= (st.goal || 10800) ? ' · 목표 달성 후에도 계속 전달 중' : '');
    const lr = phone.querySelector('#loopRing'); if (lr) lr.setAttribute('stroke-dashoffset', (2 * Math.PI * 60 * (1 - st.loopPct)).toFixed(1));
    const wv = phone.querySelector('.card .wave:not(.wave--idle), .wave--cosmos'); if (wv) wv.querySelectorAll('i').forEach((i, k) => { if (k % 3 === Math.floor(st.loopPct * 8) % 3) i.style.height = (20 + Math.random() * 75) + '%'; });
  }, 250);

  /* ---------- 네이티브 셸 훅 (android-lite MainActivity, Capacitor backButton) ---------- */
  window.ATApp = {
    go: go, back: back, state: () => st, save: saveNow, toast: toast,
    sheet: sheet, choiceSheet: choiceSheet, _swipeTarget: swipeTarget, _adminLogout: adminLogout, _switchAccount: switchAccount, render: render, cheerBurst: cheerBurst, showAd: showAd, openUrl: openUrl, canRedraw: canRedraw, phone: phone,
    refresh: function () { if (canRedraw()) render(); },   // 서버 동기화(sync.js)가 새 값을 받은 뒤 다시 그린다
    handleBack: function () {
      if (phone.querySelector('.ov-hold')) return true;      // 부적을 태우는 중에는 뒤로가기를 받지 않는다
      const ov = phone.querySelector('.sheet-backdrop, .ad, .dosa-full-ov'); if (ov) { ov.remove(); return true; }
      if (st.route === 'splash') return true;
      for (const f of X.back) { try { if (f(st)) return true; } catch (e) { /* 모듈 오류는 기본 뒤로가기로 */ } }
      if (st.history.length) { back(); return true; }
      if (st.route !== 'home' && st.onboarded) { st.route = 'home'; navDir = 'back'; render(); return true; }
      if (!st.onboarded && st.history.length === 0) return true;
      // 홈에서는 한 번에 나가지 않는다 — 2초 안에 한 번 더 눌러야 종료
      if (Date.now() - (window.__atBackAt || 0) > 2000) { window.__atBackAt = Date.now(); toast('한 번 더 누르면 앱이 종료돼요', 'info'); return true; }
      window.__atBackAt = 0;
      if (EN) { try { EN.stopAll(); EN.stopBgm(); } catch (e) { } }
      st.playing = false; save();
      const C = window.Capacitor;
      if (C && C.Plugins && C.Plugins.App && C.Plugins.App.exitApp) { C.Plugins.App.exitApp(); return true; }
      return false;
    },
    pause: function () { if (st.playing && (!st.settings || st.settings.backgroundPlay !== false)) { syncKeepAlive(); return; } if (EN) { EN.stop(); EN.stopBgm(); } },
    stopFromNotification: function () { st.playing = false; st.genieState = 'sleep'; if (EN) { EN.stopAll(); EN.stopBgm(); } releaseWakeLock(); syncKeepAlive(); save(); if (canRedraw()) render(); },
    // 다른 앱이 소리를 내서 오디오 포커스를 잃었을 때 — 재생을 멈춘 상태로 둔다
    onFocusLost: function () { /* 다른 앱 소리와 연동하지 않는다 — 포커스를 잃어도 재생 유지 */ }
  };

  rollover();
  render();
})();
