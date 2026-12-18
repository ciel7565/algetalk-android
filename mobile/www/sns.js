/* 알지톡 광장 — 앱 안의 SNS (소원 후기 · 기도 인증 · 이름 · 알지팡 점수 · 자유글)

   · 글은 기존 소원클럽 목록(st.club)을 그대로 쓴다. 종류(kind)가 늘었고, 댓글·신고·내 글 지우기·바깥 공유가 생겼다.
   · 글쓰기는 연결이 없어도 된다(이 기기에 먼저 남기고 sync.js 가 올린다). 댓글·신고·지우기는 서버에 바로 보낸다.
   · 화면에 넣는 글은 모두 escape 한다. 서버도 꺾쇠·따옴표를 지우고 저장한다.
   · 바깥 공유: 기기 공유 창(되는 곳만) · 복사 · 문자 · X · 페이스북 · 밴드 · 라인 · 텔레그램 · 메일
     (카카오톡 직접 공유는 카카오 앱 키가 있어야 해서 넣지 않았다 — 복사·기기 공유로 보낼 수 있다)

   상태  st.club[{ sid, nick, cat, kind, text, cheers, cm(댓글 수), mine, t(쓴 시각 ms), days, plays }]
         st.sns = { nick, filter, draft:{kind,text}, postId, cache:{sid:{list,at}}, reported:[sid] } */
(function () {
  'use strict';
  const AT = window.AT, X = window.ATX;
  if (!AT || !X) return;
  const S = AT.screens, ic = AT.ic, esc = AT.escHtml, fmt = AT.fmt, appbar = AT.appbar, tabbar = AT.tabbar;
  const A = () => window.ATApp;
  const KIND = { wish: ['소원 후기', 'gold'], pray: ['기도 인증', 'red'], name: ['이름', 'accent'], game: ['알지팡', 'green'], free: ['자유', 'muted'] };
  const WRITE = ['free', 'pray', 'name', 'game'];              // 소원 후기는 "소원 이룸"에서만 올라온다
  const MAX = 300, CMAX = 200;
  const clean = (v, max) => String(v == null ? '' : v).replace(/[<>"'`\\]/g, '').replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, '').slice(0, max);
  const COLORS = ['#5B3FE0', '#D9453D', '#1F9D61', '#C9861B', '#2F6FDE', '#B0418F', '#4B5563'];
  const hue = s0 => { const s = String(s0 || ''); let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return COLORS[h % COLORS.length]; };
  const avatar = nick0 => { const nick = String(nick0 || ''); return '<span class="sn-av" style="background:' + hue(nick) + '" aria-hidden="true">' + esc(nick === '나' ? '나' : nick.replace(/^주인님\s*/, '').slice(0, 1) || '주') + '</span>'; };
  /* 실명 마스킹: 본인인증 후 실명으로 등록돼도 화면에는 가려서 보인다.
     2자: 전* / 3자: 전**웅? 규칙: 첫 글자 + * + 마지막 글자 (전찬웅→전*웅), 4자 이상: 첫 글자+**+마지막 글자.
     이미 마스킹된 이름(하늘**)과 '나'는 그대로. 광장 이름(닉네임)도 같은 규칙으로 가린다. */
  const maskName = v => {
    const n = String(v || '').trim(); if (!n || n === '나' || n.indexOf('*') >= 0) return n;
    const ch = Array.from(n.replace(/^주인님\s*/, ''));
    if (ch.length <= 1) return n;
    if (ch.length === 2) return ch[0] + '*';
    if (ch.length === 3) return ch[0] + '*' + ch[2];
    return ch[0] + '**' + ch[ch.length - 1];
  };
  window.ATMaskName = maskName;
  /* 로그인 게이트: 글·댓글 등록은 로그인 상태에서만. 로그인은 통합 로그인 하나로만 하며
     비로그인 시 로그인 안내로 유도한다 (가짜 인증 금지). */
  const loggedIn = st => !!(st && st.admin);
  function loginGate() {
    const A = window.ATApp;
    if (A && A.sheet) A.sheet('로그인 후 등록할 수 있어요', '광장 글과 댓글은 로그인한 분만 등록할 수 있어요. 본인인증으로 등록한 실명은 가려서(예: 전*웅) 표시돼요.', '로그인', () => {
      const b = document.createElement('button'); b.dataset.act = 'login-id'; b.style.display = 'none';
      document.getElementById('phone').appendChild(b); b.click(); b.remove();
    });
    else if (A) A.toast('로그인 후 등록할 수 있어요', 'info');
    return false;
  }
  function ago(t) {
    if (!t) return '';
    const s = Math.max(0, Math.floor((Date.now() - t) / 1000));
    if (s < 60) return '방금';
    if (s < 3600) return Math.floor(s / 60) + '분 전';
    if (s < 86400) return Math.floor(s / 3600) + '시간 전';
    if (s < 86400 * 7) return Math.floor(s / 86400) + '일 전';
    return AT.dayKey(new Date(t)).replace(/-/g, '.');
  }

  function N(st) {
    if (!st.sns || typeof st.sns !== 'object') st.sns = {};
    const n = st.sns;
    if (typeof n.nick !== 'string') n.nick = '';
    /* 0.39.3 닉네임 규칙: 띄어쓰기·특수문자·욕설·음란단어 닉네임은 저장돼 있어도 지운다.
       관리자·운영자 닉네임은 관리자만 가능 — 관리자가 정한 것(nickAdmin)은 로그아웃해도 남기고, 소비자가 가진 것은 지운다 */
    if (n.nick && window.ATNickCheck && window.ATNickCheck(n.nick, !!(st.admin || n.nickAdmin))) { n.nick = ''; n.nickAdmin = false; n.nickSent = true; }
    if (n.filter !== 'all' && !KIND[n.filter]) n.filter = 'all';
    if (!n.draft || typeof n.draft !== 'object') n.draft = { kind: 'free', text: '' };
    if (!n.cache || typeof n.cache !== 'object') n.cache = {};
    if (!Array.isArray(n.reported)) n.reported = [];
    if (!Array.isArray(st.club)) st.club = [];
    // 서버 번호도 없고 내 글도 아닌 글은 앱에 처음 들어 있는 보기 글뿐이다 → 「예시」로 밝힌다 (0.11 에서 저장해 둔 상태에도 붙인다)
    st.club.forEach(c => { if (c && c.sample == null && !(c.sid > 0) && !c.mine && c.nick !== '나' && !c.ref) c.sample = true; });
    return n;
  }
  const kindOf = c => KIND[c.kind] ? c.kind : 'wish';
  const mine = c => !!c.mine || c.nick === '나';
  const visible = (st, n) => st.club.map((c, i) => ({ c: c, i: i })).filter(x => !x.c.hid && !(x.c.sid > 0 && n.reported.indexOf(x.c.sid) >= 0) && (n.filter === 'all' || kindOf(x.c) === n.filter));
  const server = () => window.ATSync && window.ATSync.call ? window.ATSync : null;
  /* 올릴 수 없는 내용 — 링크(광고·피싱)와 전화번호(개인 정보). 서버(lib/migrate.php 의 at_text_block)와 같은 규칙이고, 막는 곳은 서버다. 여기서는 미리 알려 줄 뿐. */
  const blocked = t => /https?:\/\/|www\.|[a-z0-9-]+\.[a-z]{2,}\/|[a-z0-9-]{2,}\.(com|net|org|kr|co|io|me|xyz|shop|site|link|info|biz|ly|gg|to)(?![a-z0-9-])/i.test(t) ? '링크는 올릴 수 없어요'
    : /01[016789][\s.\-]?\d{3,4}[\s.\-]?\d{4}/.test(t) ? '전화번호 같은 개인 정보는 올릴 수 없어요' : '';

  /* ---------- 글 카드 ---------- */
  function card(st, x, full) {
    const c = x.c, k = kindOf(c), me = mine(c), nick = me ? (N(st).nick || '나') : c.nick;
    const sub = k === 'wish' && (c.days || c.plays) ? (c.days | 0) + '일 재생 · ' + fmt(c.plays | 0) + '번 전달' : '';
    const meta = [ago(c.t), sub, c.sid > 0 || !me ? '' : c.sid === -1 ? '이 기기에만 있어요' : '올리는 중…'].filter(Boolean).join(' · ');
    return '<article class="card sn-post" data-i="' + x.i + '"><div class="card-head">' + avatar(me ? '나' : c.nick) + '<div class="row-main"><div class="row-title">' + esc(maskName(nick)) + (me ? ' <span class="pill pill--xs pill--outline">내 글</span>' : '') + (c.sample === true && !me ? ' <span class="pill pill--xs pill--muted sn-sample">예시</span>' : '') + '</div><div class="sn-meta">' + esc(meta) + '</div></div>' +
      '<span class="pill pill--xs pill--' + KIND[k][1] + '">' + KIND[k][0] + (k === 'wish' && AT.CATS[c.cat] ? ' · ' + AT.CATS[c.cat][0] : '') + '</span></div>' +
      '<p class="sn-text"' + (full ? '' : ' data-act="sn-open" data-i="' + x.i + '" role="button" tabindex="0"') + '>' + esc(c.text) + '</p>' +
      '<div class="sn-acts"><button class="btn btn--xs btn--outline" data-act="cheer" data-i="' + x.i + '" aria-label="응원 ' + (c.cheers | 0) + '개">' + ic('heart', 'ic--xs') + ' 응원 ' + fmt(c.cheers | 0) + '</button>' +
      (full ? '' : '<button class="btn btn--xs btn--outline" data-act="sn-open" data-i="' + x.i + '" aria-label="댓글 ' + (c.cm | 0) + '개">' + ic('comment', 'ic--xs') + ' 댓글 ' + fmt(c.cm | 0) + '</button>') +
      '<button class="btn btn--xs btn--outline" data-act="sn-share" data-i="' + x.i + '">' + ic('share', 'ic--xs') + ' 공유</button>' +
      (k === 'wish' && !me ? '<button class="btn btn--xs btn--secondary" data-act="club-copy" data-cat="' + esc(c.cat) + '">나도 녹음</button>' : '') +
      '<button class="btn btn--xs btn--ghost" data-act="sn-more" data-i="' + x.i + '" aria-label="더보기" style="margin-left:auto">' + ic('more', 'ic--s') + '</button></div></article>';
  }

  /* ---------- 광장 (피드) ---------- */
  S.sns = function (st) {
    const n = N(st), list = visible(st, n), cs = st.clubStats;
    const chip = (k, l) => '<button class="chip' + (n.filter === k ? ' is-on' : '') + '" data-set="sns.filter" data-val="' + k + '">' + l + '</button>';
    return '<div class="screen">' + appbar({ title: '광장', eyebrow: '함께 나누는 이야기', right: '<button class="iconbtn" data-go="mypage" aria-label="마이페이지">' + ic('user') + '</button>' }) +
      '<main class="content" style="gap:12px;padding-bottom:96px">' +
      '<div class="card card--cosmos"><div class="label" style="color:var(--cosmos-muted)">이번 주 올라온 이야기</div><div class="section-head"><span class="num num--lg" style="color:#fff">' + (cs ? fmt(cs.week) : fmt(st.club.length)) + '개</span><span class="pill pill--cosmos">' + ic('sparkle', 'ic--xs') + ' 누적 ' + (cs ? fmt(cs.total) : fmt(st.club.length)) + '개</span></div></div>' +
      '<div class="chips chips--scroll">' + chip('all', '전체') + Object.keys(KIND).map(k => chip(k, KIND[k][0])).join('') + '</div>' +
      (list.some(x => x.c.sample === true) ? '<p class="cap sn-note">「예시」는 운영자가 넣어 둔 보기 글이에요. 실제 회원의 후기가 아니에요.</p>' : '') +
      (list.length ? list.map(x => card(st, x)).join('') : '<div class="empty-box">' + ic('chat') + '<p class="body">아직 글이 없어요.<br>첫 이야기를 남겨 보세요.</p></div>') +
      '</main><button class="sn-fab" data-act="sn-write" aria-label="글쓰기">' + ic('edit') + '</button>' + tabbar('sns') + '</div>';
  };
  S.club = function (st) { N(st).filter = 'wish'; return S.sns(st); };          // 예전 소원클럽 주소 → 광장의 소원 후기

  /* ---------- 글쓰기 ---------- */
  S.snswrite = function (st) {
    const n = N(st), d = n.draft, kind = WRITE.indexOf(d.kind) >= 0 ? d.kind : 'free';
    return '<div class="screen">' + appbar({ back: true, title: '글쓰기', eyebrow: '광장' }) +
      '<main class="content" style="gap:12px">' +
      '<div class="field"><label>종류</label><div class="chips">' + WRITE.map(k => '<button class="chip' + (kind === k ? ' is-on' : '') + '" data-act="sn-kind" data-k="' + k + '" aria-pressed="' + (kind === k) + '">' + KIND[k][0] + '</button>').join('') + '</div></div>' +
      '<div class="field"><label for="snText">내용</label><textarea class="textarea" id="snText" maxlength="' + MAX + '" placeholder="오늘의 기도, 지은 이름, 알지팡 점수, 나누고 싶은 이야기를 적어 주세요" style="min-height:170px;font-size:16px">' + esc(d.text || '') + '</textarea><div class="count"><span id="snLen">' + (d.text || '').length + '</span> / ' + MAX + '</div></div>' +
      '<div class="card card--soft"><div class="label">함께 지켜요</div><ul class="bul" style="font-size:13px"><li>전화번호·주소·계좌 같은 개인 정보는 적지 않아요.</li><li>링크(인터넷 주소)와 전화번호가 든 글은 올라가지 않아요.</li><li>남을 깎아내리거나 광고하는 글은 숨겨질 수 있어요.</li><li>올린 글은 ⋯ 에서 지울 수 있어요.</li></ul></div>' +
      '</main><div class="cta"><button class="btn btn--primary" id="snPost" data-act="sn-post"' + ((d.text || '').trim().length >= 2 ? '' : ' disabled') + '>' + ic('send', 'ic--s') + ' 올리기</button></div></div>';
  };
  X.after.snswrite = function (st, phone) {
    const ta = phone.querySelector('#snText'), len = phone.querySelector('#snLen'), btn = phone.querySelector('#snPost');
    if (!ta) return;
    ta.addEventListener('input', () => { const n = N(A().state()); n.draft.text = clean(ta.value, MAX); len.textContent = ta.value.length; btn.disabled = ta.value.trim().length < 2; });
  };

  /* ---------- 글 하나 + 댓글 ---------- */
  function findPost(st) {
    const n = N(st), id = n.postId;
    const i = st.club.findIndex(c => id && (c.sid > 0 ? 's' + c.sid : c.ref ? 'r' + c.ref : '') === id);
    return i >= 0 ? { c: st.club[i], i: i } : null;
  }
  S.snspost = function (st) {
    const n = N(st), x = findPost(st);
    if (!x) return '<div class="screen">' + appbar({ back: true, title: '글' }) + '<main class="content content--center" style="justify-content:center"><div class="empty-box">' + ic('chat') + '<p class="body">지워졌거나 찾을 수 없는 글이에요.</p></div></main></div>';
    const sid = x.c.sid > 0 ? x.c.sid : 0, cache = sid ? n.cache[sid] : null, list = cache && Array.isArray(cache.list) ? cache.list : null;
    const cm = !sid ? '<p class="cap" style="text-align:center;padding:12px">글이 서버에 올라간 뒤 댓글을 쓸 수 있어요.</p>'
      : !list ? '<p class="cap" id="snLoading" style="text-align:center;padding:12px">' + (cache && cache.error ? '댓글을 불러오지 못했어요. 연결을 확인해 주세요.' : '댓글을 불러오는 중…') + '</p>'
        : list.length ? '<div class="list list--card">' + list.map(c => '<div class="sn-cmt">' + avatar(c.mine ? '나' : c.nick) + '<div class="row-main"><div class="sn-meta"><b style="color:var(--ink)">' + esc(maskName(c.mine ? (n.nick || '나') : c.nick)) + '</b> · ' + esc(ago(c.t)) + '</div><p class="sn-text" style="font-size:14px">' + esc(c.text) + '</p></div>' +
          (c.mine ? '<button class="btn btn--xs btn--ghost" data-act="sn-cdel" data-id="' + (c.id | 0) + '" aria-label="내 댓글 지우기">' + ic('trash', 'ic--s') + '</button>' : '') + '</div>').join('') + '</div>'
          : '<p class="cap" style="text-align:center;padding:12px">첫 댓글을 남겨 보세요.</p>';
    return '<div class="screen">' + appbar({ back: true, title: KIND[kindOf(x.c)][0], eyebrow: '광장' }) +
      '<main class="content" style="gap:12px">' + card(st, x, true) + '<div class="section-head"><h3 class="h3">댓글 ' + fmt(list ? list.length : (x.c.cm | 0)) + '</h3></div>' + cm + '</main>' +
      (sid ? '<div class="sn-inputbar"><textarea class="input" id="snCmt" rows="1" maxlength="' + CMAX + '" placeholder="따뜻한 한마디" aria-label="댓글 쓰기"></textarea><button class="iconbtn" data-act="sn-csend" aria-label="댓글 올리기">' + ic('send') + '</button></div>' : '') + '</div>';
  };
  function loadComments(sid, force) {
    const st = A().state(), n = N(st), c = n.cache[sid], sv = server();
    if (!force && c && c.at && Date.now() - c.at < 20000) return;
    if (!sv) { n.cache[sid] = { error: true, at: Date.now() }; if (A().canRedraw()) A().render(); return; }
    n.cache[sid] = Object.assign({}, c, { at: Date.now() });
    sv.call('club/comments', null, { id: sid }).then(r => {
      const s2 = A().state(), n2 = N(s2);
      if (r.ok && Array.isArray(r.j.comments)) {
        n2.cache[sid] = { at: Date.now(), list: r.j.comments.slice(0, 200).map(x => ({ id: x.id | 0, nick: clean(x.nick, 20) || '주인님', text: clean(x.text, CMAX), mine: !!x.mine, t: Date.now() - Math.max(0, x.age | 0) * 1000 })) };
        const p = s2.club.find(q => q.sid === sid); if (p) p.cm = n2.cache[sid].list.length;
      } else n2.cache[sid] = { error: true, at: Date.now() };
      const keys = Object.keys(n2.cache); if (keys.length > 30) keys.slice(0, keys.length - 30).forEach(k => delete n2.cache[k]);
      if (s2.route === 'snspost' && A().canRedraw() && !(A().phone.querySelector('#snCmt') || {}).value) A().render();
    }, () => { N(A().state()).cache[sid] = { error: true, at: Date.now() }; if (A().state().route === 'snspost' && A().canRedraw()) A().render(); });
  }
  X.after.snspost = function (st) { const x = findPost(st); if (x && x.c.sid > 0) loadComments(x.c.sid); };
  X.after.club = function () { /* 피드는 sync.js 가 받아 온 목록을 그대로 그린다 */ };

  /* ---------- 창: 이름 바꾸기 · 더보기 · 공유 ---------- */
  function panel(title, inner, onMount) {
    const bd = document.createElement('div'); bd.className = 'sheet-backdrop';
    bd.innerHTML = '<div class="sheet" role="dialog" aria-modal="true" aria-label="' + esc(title) + '"><div class="grab"></div><h2 class="h2">' + esc(title) + '</h2>' + inner + '<button class="btn btn--ghost" data-sheet="cancel">닫기</button></div>';
    bd.addEventListener('click', e => { if (e.target === bd || e.target.closest('[data-sheet="cancel"]')) bd.remove(); });
    A().phone.appendChild(bd);
    if (onMount) onMount(bd);
    return bd;
  }
  function shareText(c) { const base = window.AT_SERVER ? window.AT_SERVER + '/app/' : ''; return c.text + '\n— 알지톡 광장' + (base ? '\n' + base : ''); }
  function copy(text) {
    const done = () => A().toast('복사했어요 · 원하는 곳에 붙여 넣으세요', 'copy');
    const fallback = () => { const ta = document.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;left:-9999px;top:0'; document.body.appendChild(ta); ta.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (e) { ok = false; } ta.remove(); if (ok) done(); else A().toast('복사하지 못했어요 · 글을 길게 눌러 복사해 주세요', 'info'); };
    try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fallback); else fallback(); } catch (e) { fallback(); }
  }
  function shareSheet(c) {
    const text = shareText(c), e = encodeURIComponent, url = window.AT_SERVER ? window.AT_SERVER + '/app/' : '';
    const links = [['copy', '복사', 'copy', ''], ['sms', '문자', 'phone', 'sms:?&body=' + e(text)], ['x', 'X', 'send', 'https://x.com/intent/post?text=' + e(text)],
      ['fb', '페이스북', 'users', url ? 'https://www.facebook.com/sharer/sharer.php?u=' + e(url) + '&quote=' + e(c.text) : ''], ['band', '밴드', 'chat', 'https://band.us/plugin/share?body=' + e(text) + (url ? '&route=' + e(url) : '')],
      ['line', '라인', 'comment', 'https://line.me/R/share?text=' + e(text)], ['tg', '텔레그램', 'send', url ? 'https://t.me/share/url?url=' + e(url) + '&text=' + e(c.text) : ''], ['mail', '메일', 'mail', 'mailto:?subject=' + e('알지톡 광장에서 온 이야기') + '&body=' + e(text)]]
      .filter(l => l[0] === 'copy' || l[3]);
    const native = typeof navigator.share === 'function';
    panel('공유하기', '<p class="body" style="color:var(--ink-2);white-space:pre-wrap;max-height:96px;overflow:auto">' + esc(c.text) + '</p>' +
      (native ? '<button class="btn btn--primary" data-sh="native">' + ic('share', 'ic--s') + ' 다른 앱으로 보내기</button>' : '') +
      '<div class="share-grid">' + links.map(l => '<button class="share-b" data-sh="' + l[0] + '"><span class="row-ic">' + ic(l[2]) + '</span>' + l[1] + '</button>').join('') + '</div>',
    bd => bd.addEventListener('click', ev => {
      const b = ev.target.closest('[data-sh]'); if (!b) return;
      const k = b.dataset.sh; bd.remove();
      if (k === 'native') { navigator.share({ text: text }).catch(() => { /* 사용자가 닫음 */ }); return; }
      if (k === 'copy') { copy(text); return; }
      const l = links.find(q => q[0] === k); if (l) A().openUrl(l[3]);
    }));
  }
  function nickSheet() {
    const n = N(A().state());
    const isAdmin = !!A().state().admin;
    panel('광장에서 쓸 이름', '<p class="cap">글·댓글·알지팡 랭킹에 보여요. 2~12자, 한글·영문·숫자만 쓸 수 있고 띄어쓰기·특수문자·욕설·음란단어·중복 닉네임은 등록할 수 없어요.' + (isAdmin ? ' 관리자·운영자 들어간 닉네임은 관리자만 쓸 수 있어요.' : ' 관리자·운영자 들어간 닉네임은 소비자(일반 회원)는 등록할 수 없어요.') + '</p><input class="input" id="snNick" maxlength="12" value="' + esc(n.nick) + '" placeholder="예) 새벽기도" autocomplete="off" spellcheck="false"><div class="cap" id="snNickMsg" aria-live="polite"></div><div class="btn-row"><button class="btn btn--cosmos" data-nick-check>중복 확인</button><button class="btn btn--primary" data-nick-ok>저장</button></div>',
      bd => {
        const inp = bd.querySelector('#snNick'), msg = bd.querySelector('#snNickMsg');
        const read = () => String(inp.value || '').trim();   /* 0.39.3 띄어쓰기·특수문자는 몰래 지우지 않고 거부해 알려 준다 */
        const valid = v => {
          const why = window.ATNickCheck ? window.ATNickCheck(v, !!A().state().admin) : '';
          if (why) { msg.textContent = why; A().toast(why, 'info'); return false; }
          return true;
        };
        const checkDup = async v => {   /* true=사용 가능, false=중복/불가, null=확인 불가(오프라인) */
          const sv = server(); if (!sv) return null;
          try {
            const r = await sv.call('me/nickcheck&nick=' + encodeURIComponent(v));
            if (r.ok && r.j) return !!r.j.available;
            return null;
          } catch (e) { return null; }
        };
        inp.addEventListener('input', () => { msg.textContent = ''; });
        bd.querySelector('[data-nick-check]').addEventListener('click', async () => {
          const v = read(); if (!valid(v)) return;
          if (window.ATNickReserved && window.ATNickReserved(v)) { msg.textContent = '✅ 관리자 전용 닉네임이에요. 관리자만 쓸 수 있어요.'; return; }
          msg.textContent = '중복 확인 중…';
          const ok = await checkDup(v);
          msg.textContent = ok === true ? '✅ 사용할 수 있는 닉네임이에요.' : ok === false ? '❌ 이미 사용 중인 닉네임이에요. 다른 닉네임을 적어 주세요.' : '연결되면 중복을 확인할 수 있어요. 저장할 때 다시 확인해요.';
        });
        bd.querySelector('[data-nick-ok]').addEventListener('click', async () => {
          const v = read(); if (!valid(v)) return;
          const reserved = !!(window.ATNickReserved && window.ATNickReserved(v));   /* 관리자 전용 닉네임은 서버 소비자 등록으로 보내지 않는다 */
          if (!reserved) {
            msg.textContent = '중복 확인 중…';
            const ok = await checkDup(v);
            if (ok === false) { msg.textContent = '❌ 이미 사용 중인 닉네임이에요. 다른 닉네임을 적어 주세요.'; A().toast('이미 사용 중인 닉네임이에요', 'info'); return; }
          }
          const st = A().state(), nn = N(st); nn.nick = v; nn.nickAdmin = reserved; nn.nickSent = reserved;
          /* 0.39.4 이름 변경 시 알지팡 랭킹 본인 기록·등록 대기도 함께 바꾼다(옛 이름 잔류 방지) */
          if (st.pang) { (st.pang.infRank || []).forEach(x => { x.mine = true; x.nick = v; }); (st.pang.infQ || []).forEach(x => { x.nick = v; });
            if (st.pang.infSharedBy) Object.keys(st.pang.infSharedBy).forEach(k => { const R = st.pang.infSharedBy[k]; if (R && Array.isArray(R.top)) R.top.forEach(x => { if (x.mine) x.nick = v; }); }); }
          A().save(); bd.remove(); A().render(); A().toast('이름을 ' + v + '(으)로 바꿨어요', 'check');
          if (reserved) return;
          const sv = server(); if (sv) sv.call('me/nick', { nick: v }).then(r => {
            const cur = N(A().state());
            if (r.ok) { cur.nickSent = true; A().save(); }
            else if (r.status === 409) { if (cur.nick === v) cur.nick = ''; cur.nickSent = true; A().save(); A().render(); A().toast('이미 사용 중인 닉네임이라 등록되지 않았어요', 'info'); }
            else if (r.status === 422) A().toast((r.j && r.j.message) || '쓸 수 없는 이름이에요', 'info');
          }, () => { /* 연결되면 sync.js 가 다시 보낸다(서버가 중복이면 거부) */ });
        });
      });
  }
  function removeLocal(i) { const st = A().state(); st.club.splice(i, 1); A().save(); if (st.route === 'snspost') A().back(); else A().render(); }

  /* ---------- 동작 ---------- */
  Object.assign(X.acts, {
    'sn-write': () => { if (!loggedIn(A().state())) { loginGate(); return; } const n = N(A().state()); if (WRITE.indexOf(n.draft.kind) < 0) n.draft.kind = 'free'; A().go('snswrite'); },
    'sn-kind': el => { const n = N(A().state()), ta = A().phone.querySelector('#snText'); if (ta) n.draft.text = clean(ta.value, MAX); n.draft.kind = WRITE.indexOf(el.dataset.k) >= 0 ? el.dataset.k : 'free'; A().render(); },
    'sn-post': () => { if (!loggedIn(A().state())) { loginGate(); return; }
      const st = A().state(), n = N(st), ta = A().phone.querySelector('#snText'), text = clean(ta ? ta.value : n.draft.text, MAX).trim();
      if (text.length < 2) { A().toast('두 글자 이상 적어 주세요', 'info'); return; }
      const why = blocked(text); if (why) { A().toast(why, 'info'); return; }
      const mineToday = st.club.filter(c => mine(c) && c.t && Date.now() - c.t < 86400000).length;
      if (mineToday >= 10) { A().toast('하루에 10개까지 올릴 수 있어요', 'info'); return; }
      st.club.unshift({ nick: '나', mine: true, kind: WRITE.indexOf(n.draft.kind) >= 0 ? n.draft.kind : 'free', cat: 'free', days: 0, plays: 0, text: text, cheers: 0, cm: 0, t: Date.now(), ref: 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6) });
      n.draft = { kind: 'free', text: '' }; n.filter = 'all';
      st.history = st.history.filter(r => r !== 'snswrite');
      A().go('sns'); A().toast('광장에 올렸어요', 'sparkle');
    },
    'sn-open': el => { const st = A().state(), c = st.club[+el.dataset.i]; if (!c) return; if (!c.ref && !(c.sid > 0)) { c.ref = 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); } N(st).postId = c.sid > 0 ? 's' + c.sid : 'r' + c.ref; A().go('snspost'); },
    'sn-share': el => { const c = A().state().club[+el.dataset.i]; if (c) shareSheet(c); },
    'sn-nick': nickSheet,
    'sn-more': el => {
      const st = A().state(), i = +el.dataset.i, c = st.club[i]; if (!c) return;
      const me = mine(c);
      panel('글 더보기', '<div class="list list--card">' + (me ? '<button class="pick" data-m="del"><span class="row-main"><span class="row-title" style="color:var(--red-ink)">내 글 지우기</span><span class="row-sub">광장에서 사라지고 되돌릴 수 없어요</span></span></button>'
        : '<button class="pick" data-m="report"><span class="row-main"><span class="row-title">신고하고 숨기기</span><span class="row-sub">운영자가 확인하고, 내 화면에서는 바로 숨겨요</span></span></button>') +
        '<button class="pick" data-m="share"><span class="row-main"><span class="row-title">공유하기</span></span></button></div>',
      bd => bd.addEventListener('click', ev => {
        const b = ev.target.closest('[data-m]'); if (!b) return;
        bd.remove();
        if (b.dataset.m === 'share') { shareSheet(c); return; }
        if (b.dataset.m === 'report') {
          const n = N(A().state());
          if (c.sid > 0) { if (n.reported.indexOf(c.sid) < 0) n.reported.push(c.sid); if (n.reported.length > 300) n.reported.splice(0, n.reported.length - 300); const sv = server(); if (sv) sv.call('club/report', { id: c.sid }).catch(() => { /* 내 화면에서는 이미 숨겼다 */ }); } else c.hid = 1;
          A().save(); if (A().state().route === 'snspost') A().back(); else A().render(); A().toast('신고했어요 · 이 글은 더 보이지 않아요', 'flag');
          return;
        }
        A().sheet('글을 지울까요?', '광장에서 사라지고 되돌릴 수 없어요.', '지우기', () => {
          const s2 = A().state(), j = s2.club.indexOf(c); if (j < 0) return;
          if (!(c.sid > 0)) { removeLocal(j); A().toast('지웠어요', 'trash'); return; }
          const sv = server(); if (!sv) { A().toast('연결된 뒤에 지울 수 있어요', 'info'); return; }
          sv.call('club/delete', { id: c.sid }).then(r => { if (r.ok || r.status === 404) { removeLocal(A().state().club.indexOf(c)); A().toast('지웠어요', 'trash'); } else A().toast((r.j && r.j.message) || '지우지 못했어요', 'info'); }, () => A().toast('연결을 확인해 주세요', 'info'));
        }, true);
      }));
    },
    'sn-csend': () => { if (!loggedIn(A().state())) { loginGate(); return; }
      const st = A().state(), x = findPost(st), ta = A().phone.querySelector('#snCmt'), text = clean(ta ? ta.value : '', CMAX).trim(), sv = server();
      if (!x || !(x.c.sid > 0)) return;
      if (text.length < 1) { A().toast('댓글을 적어 주세요', 'info'); return; }
      const why = blocked(text); if (why) { A().toast(why, 'info'); return; }
      if (!sv) { A().toast('연결된 뒤에 댓글을 쓸 수 있어요', 'info'); return; }
      ta.disabled = true;
      sv.call('club/comment', { id: x.c.sid, text: text }).then(r => {
        if (r.ok) { ta.value = ''; x.c.cm = (x.c.cm | 0) + 1; loadComments(x.c.sid, true); }
        else { ta.disabled = false; A().toast((r.j && r.j.message) || '댓글을 올리지 못했어요', 'info'); }
      }, () => { ta.disabled = false; A().toast('연결을 확인해 주세요', 'info'); });
    },
    'sn-cdel': el => {
      const st = A().state(), x = findPost(st), sv = server(), id = +el.dataset.id; if (!x || !sv) return;
      sv.call('club/comment/delete', { id: id }).then(r => { if (r.ok || r.status === 404) { x.c.cm = Math.max(0, (x.c.cm | 0) - 1); loadComments(x.c.sid, true); A().toast('댓글을 지웠어요', 'trash'); } }, () => A().toast('연결을 확인해 주세요', 'info'));
    }
  });

  window.ATSns = {
    state: N, kinds: Object.keys(KIND),
    /* 다른 기능에서 "광장에 남기기": 종류와 글을 채워 글쓰기 화면을 연다 */
    compose: (kind, text) => { const n = N(A().state()); n.draft = { kind: WRITE.indexOf(kind) >= 0 ? kind : 'free', text: clean(text, MAX) }; A().go('snswrite'); }
  };
})();
