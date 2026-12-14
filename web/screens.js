/* 알지톡 — 화면 템플릿 + 지니(알지) 캐릭터 + 아이콘. 프로토타입(app.js)과 설계서(spec.html)가 공유한다. */
window.AT = (function () {
  'use strict';

  /* ---------------- 아이콘 (24×24 stroke) ---------------- */
  const FILLED = new Set(['play', 'pause', 'stop', 'grip']);
  const ICONS = {
    home: '<path d="M3 11l9-8 9 8v9a2 2 0 0 1-2 2h-4v-6h-6v6H5a2 2 0 0 1-2-2z"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3M8 21h8"/>',
    star: '<path d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.2l1.1-6.2L3 9.6l6.2-.9z"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    flame: '<path d="M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-6 1-9z"/>',
    play: '<path d="M7 4l13 8-13 8z"/>',
    pause: '<rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>',
    stop: '<rect x="6" y="6" width="12" height="12" rx="2"/>',
    chevR: '<path d="M9 5l7 7-7 7"/>', chevL: '<path d="M15 5l-7 7 7 7"/>', chevD: '<path d="M5 9l7 7 7-7"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    check: '<path d="M4 12l5 5L20 7"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    more: '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
    sliders: '<path d="M4 6h10M18 6h2M4 12h2M10 12h10M4 18h8M16 18h4"/><circle cx="16" cy="6" r="2"/><circle cx="8" cy="12" r="2"/><circle cx="14" cy="18" r="2"/>',
    bell: '<path d="M6 16v-5a6 6 0 0 1 12 0v5l2 2H4zM10 20a2 2 0 0 0 4 0"/>',
    moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    volx: '<path d="M4 9v6h4l5 4V5L8 9zM17 9l4 6M21 9l-4 6"/>',
    sparkle: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 17l.8 2.2L22 20l-2.2.8L19 23l-.8-2.2L16 20l2.2-.8z"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
    share: '<path d="M12 3v12M8 7l4-4 4 4M5 13v6h14v-6"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/>',
    grip: '<circle cx="9" cy="6" r="1.4"/><circle cx="15" cy="6" r="1.4"/><circle cx="9" cy="12" r="1.4"/><circle cx="15" cy="12" r="1.4"/><circle cx="9" cy="18" r="1.4"/><circle cx="15" cy="18" r="1.4"/>',
    skipB: '<path d="M19 5l-10 7 10 7zM5 5v14"/>', skipF: '<path d="M5 5l10 7-10 7zM19 5v14"/>',
    music: '<path d="M9 18V6l11-2v12"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
    refresh: '<path d="M20 11a8 8 0 0 0-14.5-4M4 13a8 8 0 0 0 14.5 4M4 4v5h5M20 20v-5h-5"/>',
    shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>',
    card: '<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M3 10h18M7 15h4"/>',
    headset: '<path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="3" y="14" width="4" height="6" rx="1.5"/><rect x="17" y="14" width="4" height="6" rx="1.5"/>',
    book: '<path d="M4 4h7a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H4zM20 4h-7a3 3 0 0 0-3 3v13a2 2 0 0 1 2-2h8z"/>',
    video: '<rect x="3" y="6" width="13" height="12" rx="2"/><path d="M16 10l5-3v10l-5-3"/>',
    building: '<rect x="4" y="3" width="16" height="18" rx="1"/><path d="M9 8h2M13 8h2M9 12h2M13 12h2M9 16h2M13 16h2"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
    edit: '<path d="M4 20h4l10-10-4-4L4 16zM13 7l4 4"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    phone: '<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>',
    chat: '<path d="M4 5h16v10H9l-5 4z"/>',
    coin: '<circle cx="12" cy="12" r="8"/><path d="M12 8v8M9.5 10h3.5a1.5 1.5 0 0 1 0 3H10a1.5 1.5 0 0 0 0 3h4"/>',
    heart: '<path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z"/>',
    activity: '<path d="M3 12h4l3-7 4 14 3-7h4"/>',
    cap: '<path d="M2 9l10-4 10 4-10 4z"/><path d="M6 11v5c0 1.5 3 3 6 3s6-1.5 6-3v-5"/>',
    briefcase: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5h6v2M3 12h18"/>',
    gift: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M5 12v8h14v-8M12 8v12M12 8c-2 0-4-1-4-3s3-2 4 3c1-5 4-5 4-3s-2 3-4 3"/>',
    trophy: '<path d="M8 4h8v6a4 4 0 0 1-8 0zM6 6H4v2a3 3 0 0 0 3 3M18 6h2v2a3 3 0 0 1-3 3M12 14v4M8 20h8"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    ad: '<path d="M3 10v4h3l7 4V6l-7 4zM17 9a4 4 0 0 1 0 6"/>',
    loop: '<path d="M17 2l4 4-4 4M3 11V8a2 2 0 0 1 2-2h16M7 22l-4-4 4-4M21 13v3a2 2 0 0 1-2 2H3"/>',
    rain: '<path d="M7 15a4 4 0 0 1 .5-8A5 5 0 0 1 17 8a3.5 3.5 0 0 1 0 7z"/><path d="M8 18v2M12 18v2M16 18v2"/>',
    waves: '<path d="M2 12c2-2 4-2 6 0s4 2 6 0 4-2 6 0M2 17c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
    lamp: '<path d="M5 14c0-3 3-5 7-5s7 2 7 5-3 5-7 5-7-2-7-5z"/><path d="M12 9V6M10 6h4M19 14h2M3 14h2"/>',
    talis: '<rect x="7" y="2.5" width="10" height="19" rx="1.5"/><path d="M10 7h4M12 7v4M10 14c1.5-1.5 2.5 1.5 4 0M10 17.5h4"/>',
    brush: '<path d="M14.5 3.5l6 6-8.5 8.5H6v-6z"/><path d="M6 18c-1 1.5-2 2-3 2 1-1 1-2 1.2-3.2M12.5 5.5l6 6"/>',
    game: '<rect x="3" y="3" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="2"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="2"/><path d="M17.25 13.5l1.2 2.4 2.55.4-1.85 1.8.45 2.6-2.35-1.25-2.35 1.25.45-2.6-1.85-1.8 2.55-.4z"/>',
    flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
    send: '<path d="M21 3L10 14M21 3l-7 18-4-7-7-4z"/>',
    crown: '<path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z"/>',
    bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
    hourglass: '<path d="M6 3h12M6 21h12M7 3c0 5 5 5 5 9s-5 4-5 9M17 3c0 5-5 5-5 9s5 4 5 9"/>',
    comment: '<path d="M4 5h16v11H9l-5 4z"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2 20a7 7 0 0 1 14 0M16 4.5a3.5 3.5 0 0 1 0 7M22 20a7 7 0 0 0-5-6.7"/>',
    copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a1 1 0 0 1 1-1h10"/>',
    wallet: '<path d="M3 7a2 2 0 0 1 2-2h13v4H5a2 2 0 0 1-2-2z"/><path d="M3 7v11a2 2 0 0 0 2 2h16V9H5"/><circle cx="17" cy="14.5" r="1.3"/>',
    trend: '<path d="M3 17l6-6 4 4 8-8M15 7h6v6"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1.5 1.5M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1.5-1.5"/>'
  };
  function ic(n, cls) {
    const f = FILLED.has(n) ? ' fill="currentColor" stroke="none"' : '';
    return '<svg class="ic ' + (cls || '') + '" viewBox="0 0 24 24" aria-hidden="true"' + f + '>' + (ICONS[n] || '') + '</svg>';
  }

  /* ---------------- 알지 (지니) ---------------- */
  const STAR = 'M0 -6 L1.6 -1.6 L6 0 L1.6 1.6 L0 6 L-1.6 1.6 L-6 0 L-1.6 -1.6 Z';
  function genie(state, cls) {
    state = state || 'idle';
    return '<svg class="genie genie--' + state + ' ' + (cls || '') + '" viewBox="0 0 200 240" role="img" aria-label="알지 — 알지톡의 램프 지니 (' + state + ')">' +
      '<defs>' +
      '<radialGradient id="gBody" cx="36%" cy="28%" r="78%"><stop offset="0" stop-color="#D6CBFF"/><stop offset=".42" stop-color="#8F72F7"/><stop offset="1" stop-color="#4A2FD0"/></radialGradient>' +
      '<linearGradient id="gTail" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8B6CF6"/><stop offset=".7" stop-color="#8B6CF6" stop-opacity=".5"/><stop offset="1" stop-color="#8B6CF6" stop-opacity="0"/></linearGradient>' +
      '<linearGradient id="gGold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE38F"/><stop offset=".55" stop-color="#E3AD45"/><stop offset="1" stop-color="#9E6708"/></linearGradient>' +
      '<radialGradient id="gHalo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#9F86FF" stop-opacity=".9"/><stop offset="1" stop-color="#9F86FF" stop-opacity="0"/></radialGradient>' +
      '</defs>' +
      '<ellipse class="g-shadow" cx="100" cy="233" rx="42" ry="5" fill="#5B3FE0" opacity=".18"/>' +
      '<circle class="g-glow" cx="100" cy="112" r="80" fill="url(#gHalo)" opacity=".25"/>' +
      '<g class="g-lamp">' +
      '<path d="M58 214C62 204 80 199 100 199s38 5 42 15c-4 10-22 15-42 15s-38-5-42-15z" fill="url(#gGold)"/>' +
      '<path d="M60 211c-10 0-18-5-21-11l8-2c4 6 8 9 14 9z" fill="url(#gGold)"/>' +
      '<path d="M141 211c10-2 14 6 6 12" fill="none" stroke="url(#gGold)" stroke-width="4" stroke-linecap="round"/>' +
      '<ellipse cx="100" cy="200" rx="20" ry="4.5" fill="#F6CF6F"/><circle cx="100" cy="196" r="3.2" fill="#FFE38F"/>' +
      '<path d="M70 214q30-8 60 0" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="2"/>' +
      '</g>' +
      '<g class="g-float">' +
      '<g class="g-tail"><path d="M44 201c-8-17 14-35 38-41 12-3 26-3 36 1-6 17-24 23-34 29-12 6-26 12-40 11z" fill="url(#gTail)" opacity=".92"/><path d="M52 198c-2-12 14-24 32-28" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="2" stroke-linecap="round"/></g>' +
      '<ellipse cx="100" cy="134" rx="35" ry="31" fill="url(#gBody)"/>' +
      '<ellipse cx="87" cy="118" rx="12" ry="7" fill="#fff" opacity=".28"/>' +
      '<path d="M68 141q32 11 64 0" fill="none" stroke="url(#gGold)" stroke-width="6" stroke-linecap="round"/>' +
      '<g class="g-armL"><path d="M70 125c-16 6-22 18-14 30" fill="none" stroke="#7B5CF0" stroke-width="12" stroke-linecap="round"/><path d="M52 147l13 4" stroke="url(#gGold)" stroke-width="5" stroke-linecap="round"/><circle cx="56" cy="158" r="9" fill="#8F72F7"/><circle cx="53" cy="155" r="3" fill="#fff" opacity=".3"/></g>' +
      '<g class="g-armR"><path d="M130 125c16 6 22 18 14 30" fill="none" stroke="#7B5CF0" stroke-width="12" stroke-linecap="round"/><path d="M148 147l-13 4" stroke="url(#gGold)" stroke-width="5" stroke-linecap="round"/><circle cx="144" cy="158" r="9" fill="#8F72F7"/><circle cx="141" cy="155" r="3" fill="#fff" opacity=".3"/><path class="finger" d="M146 151l4-12" stroke="#8F72F7" stroke-width="6" stroke-linecap="round"/></g>' +
      '<g class="g-head">' +
      '<path d="M62 78l-12-5 7 13z" fill="#6A4BE8"/><path d="M138 78l12-5-7 13z" fill="#6A4BE8"/>' +
      '<circle cx="100" cy="82" r="37" fill="url(#gBody)"/><ellipse cx="86" cy="62" rx="11" ry="6" fill="#fff" opacity=".3"/>' +
      '<path d="M101 46c-3-13 12-20 17-10 2 5-4 9-8 6" fill="none" stroke="#6A4BE8" stroke-width="4" stroke-linecap="round"/>' +
      '<g transform="translate(122 33)"><path class="spark" d="' + STAR + '" fill="#FFD86B" transform="scale(.8)"/></g>' +
      '<g class="g-brows"><path d="M78 68q8-5 16 0" fill="none" stroke="#3B2A99" stroke-width="2.6" stroke-linecap="round"/><path d="M106 68q8-5 16 0" fill="none" stroke="#3B2A99" stroke-width="2.6" stroke-linecap="round"/></g>' +
      '<g class="eye eye--l"><g class="eye-open"><ellipse cx="86" cy="82" rx="7" ry="8.5" fill="#fff"/><circle cx="87.5" cy="83.5" r="4.2" fill="#1B1833"/><circle cx="89.3" cy="80.6" r="1.6" fill="#fff"/></g><path class="eye-happy" d="M79 85q7-9 14 0" fill="none" stroke="#1B1833" stroke-width="2.8" stroke-linecap="round"/><path class="eye-closed" d="M79 83q7 6 14 0" fill="none" stroke="#3B2A99" stroke-width="2.6" stroke-linecap="round"/></g>' +
      '<g class="eye eye--r"><g class="eye-open"><ellipse cx="114" cy="82" rx="7" ry="8.5" fill="#fff"/><circle cx="115.5" cy="83.5" r="4.2" fill="#1B1833"/><circle cx="117.3" cy="80.6" r="1.6" fill="#fff"/></g><path class="eye-happy" d="M107 85q7-9 14 0" fill="none" stroke="#1B1833" stroke-width="2.8" stroke-linecap="round"/><path class="eye-closed" d="M107 83q7 6 14 0" fill="none" stroke="#3B2A99" stroke-width="2.6" stroke-linecap="round"/></g>' +
      '<ellipse cx="77" cy="95" rx="6.5" ry="3.8" fill="#FF9BB3" opacity=".55"/><ellipse cx="123" cy="95" rx="6.5" ry="3.8" fill="#FF9BB3" opacity=".55"/>' +
      '<path class="mouth-smile" d="M91 99q9 8 18 0" fill="none" stroke="#3B2A99" stroke-width="2.8" stroke-linecap="round"/>' +
      '<path class="mouth-open" d="M89 98q11 16 22 0z" fill="#3B2A99"/><path class="mouth-open" d="M95 104q5 5 10 0z" fill="#FF8AA8"/>' +
      '<circle class="mouth-o" cx="100" cy="100" r="3.2" fill="#3B2A99"/>' +
      '<path class="mouth-flat" d="M94 100h12" stroke="#3B2A99" stroke-width="2.6" stroke-linecap="round"/>' +
      '</g>' +
      '<g transform="translate(44 70)"><path class="spark" d="' + STAR + '" fill="#FFD86B"/></g>' +
      '<g transform="translate(160 62)"><path class="spark spark--2" d="' + STAR + '" fill="#FFD86B" transform="scale(.8)"/></g>' +
      '<g transform="translate(152 172)"><path class="spark spark--3" d="' + STAR + '" fill="#FFD86B" transform="scale(.7)"/></g>' +
      '<g class="rings"><circle cx="160" cy="84" r="12"/><circle cx="160" cy="84" r="12"/><circle cx="160" cy="84" r="12"/></g>' +
      '<text class="zzz" x="136" y="50" font-size="16" font-weight="700" fill="#8B6CF6">z z z</text>' +
      '</g></svg>';
  }

  /* ---------------- 빅토리악수 로고 — (주)알라딘톡 공식 로고 (assets.js의 벡터 패스) ----------------
     "전세계인 모두가 자신이 하는 일에서 승리하라"는 메시지. currentColor를 쓰므로 어느 배경에서든 글자색을 따라간다. */
  function logo(cls, label) {
    const A = window.AT_ASSETS || {};
    return '<svg class="logo ' + (cls || '') + '" viewBox="' + (A.logoVB || '0 0 100 100') + '" role="img" aria-label="' + (label || '빅토리악수 — 알라딘톡 로고') + '"><path fill="currentColor" fill-rule="evenodd" d="' + (A.logoD || '') + '"/></svg>';
  }
  function brand(cls) { return '<span class="brand-mark ' + (cls || '') + '">' + logo('logo--s') + '<span>알지톡</span></span>'; }

  /* ---------------- 데이터 ---------------- */
  /* 분야: '돈'에 치우치지 않도록 합격·면접·다이어트·신년·응원을 같은 무게로 둔다. 순서가 곧 칩 순서. */
  const BGM_LABEL = { none: '없음', rain: '빗소리', waves: '파도', cosmos: '우주' };
  /* 회사·지원 정보 — 비어 있는 항목은 설정에 "준비 중"으로 보이고 눌리지 않는다.
     index.html 에서 window.AT_COMPANY = { supportEmail, youtubeUrl, termsUrl, privacyUrl, biz: [['상호', '…'], …] } 로 채운다 (HANDOFF 07) */
  const COMPANY = Object.assign({ supportEmail: '', youtubeUrl: '', termsUrl: '', privacyUrl: '', biz: null }, window.AT_COMPANY || {});
  const POLICY_URL = window.AT_POLICY_URL || {};
  if (!COMPANY.termsUrl && POLICY_URL.terms) COMPANY.termsUrl = POLICY_URL.terms;
  if (!COMPANY.privacyUrl && POLICY_URL.privacy) COMPANY.privacyUrl = POLICY_URL.privacy;
  /* 무료 출시판(config.js AT_FREE): 결제·광고·로그인 시뮬레이션 화면을 숨긴다 */
  const FREE = !!window.AT_FREE;
  const CATS = { exam: ['합격', 'cap'], interview: ['면접', 'briefcase'], diet: ['다이어트', 'activity'], money: ['돈', 'coin'], health: ['건강', 'activity'], love: ['사랑', 'heart'], career: ['커리어', 'briefcase'], home: ['집', 'home'], newyear: ['신년', 'sparkle'], cheer: ['응원', 'heart'], etc: ['기타', 'edit'] };
  const TEMPLATES = {
    exam: '나는 2026년 11월 19일 수능에서 목표한 1등급을 받고 있다',
    interview: '나는 면접장에서 차분하게, 자신 있게 말하고 있다',
    diet: '나는 2027년 1월 1일 5kg 가벼운 몸으로 새해를 맞고 있다',
    money: '나는 2027년 3월 안에 현금 1억을 갖고 있다',
    health: '나는 매일 아침 가볍고 건강한 몸으로 일어난다',
    love: '나는 2026년 안에 서로 아끼는 사람과 함께하고 있다',
    career: '나는 2027년 6월 팀장으로 승진해 인정받고 있다',
    home: '나는 2026년 12월 한강이 보이는 새 집에 살고 있다',
    newyear: '나는 2027년, 계획한 일을 매일 하나씩 해내고 있다',
    cheer: '하늘아, 너는 매일 조금씩 더 단단해지고 있다',
    free: ''
  };
  /* 시즌 캠페인: 홈 배너와 템플릿 기본값을 달력으로 바꾼다. 10월 기준 샘플은 수능. */
  const CAMPAIGNS = {
    csat: { cat: 'exam', eyebrow: '시즌 캠페인 · 수능 D-36', title: '합격 확언, 같이 보내요', sub: '이번 주 1,284명이 합격 소원을 전달 중', months: [9, 10, 11] },
    newyear: { cat: 'newyear', eyebrow: '시즌 캠페인 · 신년 소원', title: '2027년 소원, 1월 1일 전에 녹음', sub: '12월 말~1월 초 소원 검색 정점', months: [12, 1] },
    diet: { cat: 'diet', eyebrow: '시즌 캠페인 · 새해 몸', title: '가벼운 몸, 매일 10,800번', sub: '1~3월 다이어트 소원 집중', months: [1, 2, 3] },
    interview: { cat: 'interview', eyebrow: '시즌 캠페인 · 공채 면접', title: '면접 자신감 확언', sub: '상·하반기 공채 시즌', months: [3, 4, 9, 10] }
  };
  /* 이번 달 시즌 캠페인: 고른 캠페인(st.campaign)이 제철이면 그것, 아니면 이번 달에 해당하는 첫 캠페인. 없으면 카드 없음 */
  function seasonCampaign(st, d) {
    const m = (d || new Date()).getMonth() + 1, inSeason = k => CAMPAIGNS[k] && CAMPAIGNS[k].months.indexOf(m) >= 0;
    const key = inSeason(st.campaign) ? st.campaign : Object.keys(CAMPAIGNS).find(inSeason);
    return key ? Object.assign({ key: key }, CAMPAIGNS[key]) : null;
  }
  /* 볼륨 ↔ 주파수 환산표 (알지톡 기준). 볼륨 0 = 19.9 Hz, -12 ~ -13 = 7.83 Hz 지구 공명 구간.
     제품이 정한 환산 스케일이며 실측값이 있으면 이 표만 바꾸면 된다. */
  const VOL_MIN = -20, VOL_MAX = 0;
  const VOL_HZ = { 0: 19.9, '-1': 18.9, '-2': 17.9, '-3': 16.9, '-4': 15.9, '-5': 14.9, '-6': 13.9, '-7': 12.9, '-8': 11.9, '-9': 10.9, '-10': 9.9, '-11': 8.9, '-12': 7.9, '-13': 7.8, '-14': 6.8, '-15': 5.9, '-16': 4.9, '-17': 3.9, '-18': 2.9, '-19': 2.0, '-20': 1.0 };
  const RESONANCE = { hz: 7.83, from: -13, to: -12, label: '지구 공명 주파수' };
  function volInfo(v) {
    v = Math.max(VOL_MIN, Math.min(VOL_MAX, Math.round(+v)));
    const hz = VOL_HZ[String(v)], res = v >= RESONANCE.from && v <= RESONANCE.to;
    return { v, hz, hzText: res ? RESONANCE.hz.toFixed(2) : hz.toFixed(1), pct: Math.round((v - VOL_MIN) / (VOL_MAX - VOL_MIN) * 100), db: v, res, silent: v <= RESONANCE.to };
  }
  /* FAQ — 알지톡의 원리. 숫자는 세계관의 계산식 그대로 */
  const FAQ = [
    ['왜 소리를 0 이하, 마이너스 볼륨으로 재생하나요?', '지구가 우주와 교감하며 우주 에너지를 받아들이는 최적의 주파수를 알지톡은 <b>7.83 Hz</b>로 봅니다. 녹음한 소원이 이 주파수대와 공명하도록, 들리는 소리가 아니라 <b>마이너스 볼륨</b>으로 재생하는 녹음 앱이 필요했어요. 그래서 알지톡의 기본 재생은 "소리 0 이하"예요.'],
    ['볼륨 -12나 -13이 왜 7.83 Hz인가요?', '알지톡의 볼륨 0은 <b>19.9 Hz</b> 기준이에요. 여기서 볼륨을 한 칸씩 내리면 주파수 환산값도 함께 내려가고, <b>-12 ~ -13 구간</b>에서 지구의 주파수인 <b>7.83 Hz</b>에 맞춰져요. 볼륨·주파수 화면에서 Hz, %, dB 중 익숙한 단위로 보면서 맞출 수 있어요. 기본값은 -12예요.'],
    ['하루 10,800번은 어떻게 나온 숫자인가요?', '하루는 <b>86,400초</b>예요. 1초에 한 번 외치면 하루 86,400번이 되고, 내 소원은 <b>8초에 한 번</b> 재생되니까 86,400 ÷ 8 = <b>10,800번</b>. 하루 종일 켜두면 우주를 향해 소원을 약 1만 번 외치는 원리예요. 홈의 숫자가 바로 오늘 몇 번 외쳤는지예요.'],
    ['소리가 전혀 안 들리는데 정말 재생되고 있나요?', '네. 무가청(마이너스 볼륨) 재생도 8초마다 한 번씩 전달 횟수가 올라가요. 홈의 금색 링이 8초에 한 바퀴 돌고, 우주 플레이어의 파형이 움직이면 재생 중이에요. 화면을 꺼도, 다른 앱을 써도 계속돼요.'],
    ['스트릭은 어떻게 이어지나요?', '하루에 <b>450번(약 1시간)</b> 이상 전달되면 그날이 채워져요. 21:00까지 450번이 안 되면 지니가 한 번 알려드려요. 놓친 날은 복구권(주 1회)으로, 다음 날 900번 이상 재생하면 되살아나요.'],
    ['배터리나 데이터를 많이 쓰나요?', '8초짜리 녹음을 기기 안에서 반복하는 것이라 데이터는 쓰지 않아요. 배터리는 음악 앱을 무음으로 켜둔 정도예요. 안드로이드는 설정에서 배터리 최적화 예외를 허용해야 백그라운드가 끊기지 않아요.'],
    ['효과를 보장하나요?', '알지톡은 소원을 매일 반복하는 <b>습관을 돕는 도구</b>예요. 7.83 Hz와 10,800번은 알지톡의 원리이자 세계관이고, 과학적·의학적 효과를 보장하진 않아요. 대신 매일 몇 번 보냈는지, 며칠 이어졌는지는 숫자로 정직하게 보여드려요. 이루어진 소원은 소원클럽에서 실제 후기로 확인할 수 있어요.']
  ];
  /* 지니 말투 푸시 카피 — 알림·온보딩·마일스톤에 같은 페르소나 */
  const PUSH = {
    start: ['주인님, 오늘 소원 전달이 아직 시작 전이에요', '램프를 켜면 10,800번을 향해 출발해요'],
    streak: ['주인님, 21일 스트릭이 2시간 뒤에 끊겨요', '지금 켜면 450번까지 금방이에요'],
    idle3: ['지니가 기다리고 있어요', '램프가 3일째 꺼져 있어요. 켜기만 하면 이어가요'],
    day7: ['7일째예요, 주인님', '일주일을 채운 사람은 10명 중 3명뿐이에요'],
    day21: ['21일, 습관의 문턱을 넘었어요', '이제부터는 제가 매일 깨워드릴게요'],
    done66: [window.AT_FREE ? '66일 완주! 성취 배지를 받았어요' : '66일 완주! 프리미엄 1개월을 열어뒀어요', '소원클럽에 자랑하러 가요'],
    family: ['엄마의 응원 소원이 도착했어요', '오늘부터 플레이리스트에서 함께 재생돼요'],
    trial: ['무료 체험이 내일 끝나요', '계속 쓸지 지금 정해도 늦지 않아요'],
    newyear: ['2027년 소원, 아직 안 적었어요?', '1월 1일 전에 녹음하면 신년 배지를 드려요']
  };

  /* ---------------- 책방 · 결제 상품 ----------------
     도서는 관리자(admin.html)에서 등록·수정한다. 아래는 저자 원고(첨부 HWP·PPTX)에서 옮긴 기본 카탈로그.
     전자책 가격은 국내 자기계발 전자책 시세(종이책 정가의 60~70%)로 잡은 가칭. */
  const BOOKS = [
    { id: 'b1', title: '주인님 소원을 녹음하세요', sub: '꿈을 이루기 위해 기본적으로 알아야 할 지침과 실행방법', author: '안해수 (일초도사)', publisher: '알지톡 출판사', format: '전자책 · EPUB/PDF', pages: 93, listPrice: 14000, price: 9800, status: 'sale', cover: 'cover1', added: '2026.10.15', sales: 312, preview: 2,
      desc: '꿈을 찾고, 목표를 정하고, 녹음으로 우주에 전달하기까지. 7.83 Hz와 하루 10,800번의 원리, ANSWER 법칙, 녹음하기 좋은 시간, 로드맵과 APPLE TREE까지 소원 녹음을 제대로 하는 법을 담은 안해수 저자의 가이드.',
      toc: ['주인님, 소원을 녹음하세요', 'STEP 1. 꿈을 꾸다 · 꿈을 찾아내는 방법', 'STEP 2. 목표를 설정한다', '사람은 영과 육체와 이름과 숫자의 범주에서 살아간다', 'STEP 3. 목표를 녹음하다', '꿈을 이루는 녹음기 알지톡이란?', 'STEP 4. ANSWER 법칙으로 녹음하는 방법', '녹음하기 좋은 시간과 재생방법', 'STEP 5. 성공하는 사람과 실패하는 사람', 'STEP 6. 메모장에 꿈과 목표를 작성하는 조언', 'STEP 7. 꿈과 목표를 이루기 위해 기록하는 로드맵', 'STEP 8. APPLE TREE SYSTEM', '일초도사 안해수의 어록'],
      features: ['roadmap', 'volume', 'numbers'] },
    { id: 'b2', title: '실사구시 생활역학비급서', sub: 'I CHING 64 · 이름으로 알아보는 건강법 · 재복있는 전화번호 구성법', author: '일초도사 안해수', publisher: '알지톡 출판사', format: '전자책 · PDF', pages: 163, listPrice: 0, price: 0, status: 'private', added: '2026.10.15', sales: 0, preview: 0,
      desc: '8진법 수리로 전화번호·비밀번호·번지의 길흉을 보는 법과 64괘 풀이.',
      note: '저자 지침: "제자 분들만을 위해 집필 · 타인에게 배포하지 마시고". 판매 여부와 가격은 저자 확정 전까지 비공개.',
      toc: ['당신은 어떤 숫자와 함께 세상을 살고 있나요', '8진법의 구성 원리', '운명을 예측하는 숫자로 전환하는 방법', '숫자로 운명을 보는 방법 · 새로운 전화번호를 구성하는 방법', '숫자의 의미 1부터 8까지', '64괘 풀이 (전화번호 · 소원 · 재물 · 사업 · 직장)'],
      features: ['numbers'] },
    { id: 'b3', title: '꿈을 이루는 녹음의 비밀', sub: '꿈을 이루기 위한 알지톡 녹음방법', author: '안해수', publisher: '알지톡 출판사', format: '전자책 · EPUB', pages: 0, listPrice: 0, price: 0, status: 'soon', added: '—', sales: 0, preview: 0, desc: '종이책으로 출간된 전작. 전자책 변환 후 입고 예정.', toc: [], features: [] },
    { id: 'b4', title: 'I CHING 64', sub: '숫자로 운명을 알아보는 생활속의 역경학', author: '안해수', publisher: '알지톡 출판사', format: '전자책 · PDF', pages: 0, listPrice: 0, price: 0, status: 'soon', added: '—', sales: 0, preview: 0, desc: '64괘 전체 풀이. 숫자로 운명을 보는 생활 역경학.', toc: [], features: ['numbers'] }
  ];
  /* 토스페이먼츠로 받는 상품. sub = 빌링키 자동결제(구독), once = 결제위젯 일시불 */
  const PRODUCTS = {
    month: { id: 'month', name: '알지톡 프리미엄 · 월간', price: 9900, kind: 'sub', cycle: '매월', trial: 7 },
    year: { id: 'year', name: '알지톡 프리미엄 · 연간', price: 79000, kind: 'sub', cycle: '매년', trial: 7 },
    single: { id: 'single', name: '단품 소원권 20개', price: 50000, kind: 'once', desc: '구독 없이 평생 보관 · 개당 2,500원' }
  };

  /* ---------------- 생년월일 → 전화번호 수리 (8진법) ----------------
     출처: 《실사구시 생활역학비급서》(일초도사 안해수) "운명을 예측하는 숫자로 전환하는 방법".
     1) 010·지역번호는 빼고 앞 4자리 / 뒤 4자리로 나눈다  2) 각각 자릿수를 더한다  3) 8의 배수를 빼고 남은 수(0이면 8)
     4) 앞·뒤 순서를 바꾼다 → "X-Y"가 64괘 중 하나.  예) 010-1234-6789 → 2-6 → 6-2 수택절, 010-6559-3000 → 1-3 → 3-1 화천대유
     규칙: 8자리 중 5나 6이 하나는 있어야 하고, 15·51·16·61·25·52·26·62가 연달아 오면 재물이 샌다.
     생년월일은 책의 '-' 분리 규칙(357-74 → 357 / 74)을 적용해 1985-03-12 → 앞 1985 / 뒤 0312로 본다 (저자 확정 필요 — 설계서 G-14). */
  const HEX = {
    '1-1': '건위천(乾爲天)', '1-2': '천택이(天澤履)', '1-3': '천화동인(天火同人)', '1-4': '천뢰무망(天雷无妄)', '1-5': '천풍구(天風姤)', '1-6': '천수송(天水訟)', '1-7': '천산둔(天山遯)', '1-8': '천지비(天地否)',
    '2-1': '택천쾌(澤天夬)', '2-2': '태위택(兌爲澤)', '2-3': '택화혁(澤火革)', '2-4': '택뢰수(澤雷隨)', '2-5': '택풍대과(澤風大過)', '2-6': '택수곤(澤水困)', '2-7': '택산함(澤山咸)', '2-8': '택지췌(澤地萃)',
    '3-1': '화천대유(火天大有)', '3-2': '화택규(火澤睽)', '3-3': '이위화(離爲火)', '3-4': '화뢰서합(火雷噬嗑)', '3-5': '화풍정(火風鼎)', '3-6': '화수미제(火水未濟)', '3-7': '화산여(火山旅)', '3-8': '화지진(火地晉)',
    '4-1': '뢰천대장(雷天大壯)', '4-2': '뢰택귀매(雷澤歸妹)', '4-3': '뢰화풍(雷火豊)', '4-4': '진위뢰(震爲雷)', '4-5': '뢰풍항(雷風恒)', '4-6': '뢰수해(雷水解)', '4-7': '뢰산소과(雷山小過)', '4-8': '뢰지예(雷地豫)',
    '5-1': '풍천소축(風天小畜)', '5-2': '풍택중부(風澤中孚)', '5-3': '풍화가인(風火家人)', '5-4': '풍뢰익(風雷益)', '5-5': '손위풍(巽爲風)', '5-6': '풍수환(風水渙)', '5-7': '풍산점(風山漸)', '5-8': '풍지관(風地觀)',
    '6-1': '수천수(水天需)', '6-2': '수택절(水澤節)', '6-3': '수화기제(水火旣濟)', '6-4': '수뢰둔(水雷屯)', '6-5': '수풍정(水風井)', '6-6': '감위수(坎爲水)', '6-7': '수산건(水山蹇)', '6-8': '수지비(水地比)',
    '7-1': '산천대축(山天大畜)', '7-2': '산택손(山澤損)', '7-3': '산화비(山火賁)', '7-4': '산뢰이(山雷頤)', '7-5': '산풍고(山風蠱)', '7-6': '산수몽(山水蒙)', '7-7': '간위산(艮爲山)', '7-8': '산지박(山地剝)',
    '8-1': '지천태(地天泰)', '8-2': '지택임(地澤臨)', '8-3': '지화명이(地火明夷)', '8-4': '지뢰복(地雷復)', '8-5': '지풍승(地風升)', '8-6': '지수사(地水師)', '8-7': '지산겸(地山謙)', '8-8': '곤위지(坤爲地)'
  };
  /* 숫자 1~8의 상징 (책 "숫자의 의미" 첫 줄들) */
  const TRI = { 1: ['하늘', '天', '강건한 정신 · 황금 · 주권자 · 아버지'], 2: ['연못', '澤', '소녀 · 애인 · 친구 · 입과 혀'], 3: ['불', '火', '문서 · 화폐 · 심장 · 남쪽'], 4: ['우레', '雷', '장남 · 상속자 · 큰 길 · 목소리'], 5: ['바람', '風', '장녀 · 가정주부 · 과수원 · 호흡기'], 6: ['물', '水', '중년남자 · 법률가 · 강과 호수 · 혈관'], 7: ['산', '山', '소년 · 문지기 · 집과 문 · 묘지'], 8: ['땅', '地', '어머니 · 백성 · 평야와 논밭 · 마을'] };
  /* 64괘 전화번호 풀이 — 《실사구시 생활역학비급서》(안해수) 각 괘의 'X-Y: 전화번호' 항목을 그대로 요약. [등급(3 아주 좋음·2 좋은 편·1 보통·0 주의), 책의 한 줄 평가, 풀이 앞부분] */
  const PHONE64 = {
    '1-1': [0, '좋고 나쁨이 극명하다', '정직한 일은 좋으며, 정직하지 못한 일은 나쁘게 작용한다 그러나 대체로 좋지 않으며 초기에만 좋고 시간이 흐름에 따라 점차 나 빠지니 오래 사용하지 않는 것이 좋겠다'],
    '1-2': [0, '위험이 많다', '통화할 때마다 상대편의 기에 눌려 주도권을 빼앗기거나 빌려준 돈을 받지 못한다 또한 사고를 당하여 신변에 이상이 생길 수도 있으니 전화통화를 할 때에는 주변을 예의 주시하는 것이 낫겠다'],
    '1-3': [3, '아주 좋다', '전화통화의 주도권을 쥐게 되니 모든 일에 대길하다 통화 할 때 마다 여러 사람들의 호응을 얻어내니 모든 결정의 주도권을 잡게 되며 마음속에 계획한 모든 일이 순조롭게 처리된다 동업은 해도 좋다'],
    '1-4': [0, '극히 좋지 않다', '어떠한 일이나 결정이든 상대가 인정해주지 않으니 자신의 생각이나 계획을 말하는 것은 나쁘다 어차피 상대에게 주도권이 있으니 상대방의 말에 휘둘리게 된다 단 여자가 사용하면 좋다 희망이 없다'],
    '1-5': [0, '극히 나쁘다', '사업계획 등을 전화로 언급하는 것은 좋은 정보를 빼앗기게 된다 주도권이 상대방에게 있고 전화번호가 나빠 여러 가지 일로 사고를 당하 게 된다 단 여자가 음식점 사장이거나 업체를 운영하면 여자에게는 좋다'],
    '1-6': [0, '나쁘다', '그러나 분쟁을 해결하는 직종인 법관, 변호사, 특허, 민원처리 관련 직종에는 좋다 일반인들은 하는 일마다 분쟁이 지속되고 관재구설과 종사에 휘말리게 된다 상대방과 다툴 일이 생기니 좋지 않다'],
    '1-7': [0, '나쁘다', '그러나 해결사처럼 문제를 해결하는 직종인 탐정, 군인, 경찰, 정육점, 도축장 등의 직종은 좋다 그러나 일반인들은 하는 일들이 오리무중으로 된다 상대편과 불편한 관계가 되니 사용하지 않는 것이 낫겠다'],
    '1-8': [0, '극히 나쁘다', '상대편과 의사소통이 전혀 되지 않는다 사업상의 모든 거래나 계약은 성사되지 않는다 그러므로 어떤 직종이라 하더라도 맞지 않으며 앞이 꽉 막힌 형국이며, 극히 나쁘니, 사용하지 않는 것이 낫겠다'],
    '2-1': [1, '보통이다', '상대방과 통화 시 빠른 결정을 해야 하는 순간에 힘을 발휘하며, 통화의 주도권을 쥐고 있으므로, 결정권은 대체로 자기 자신에게 있다 빠른 판단을 하는 직업이 유리하다 경매사, 판사 등의 직종에 길하겠다'],
    '2-2': [2, '좋은 편이다', '특히 상대방과 통화 시, 상담을 해주는 입장에 있으므로 상대가 함부로 대하지 못한다 상대가 진심이든 가식이든 서로 즐거운 통화가 가능하며, 주로 상담계 통인, 민원상담사, 입시전문가, 학원, 학교, 학생은 길하다'],
    '2-3': [1, '보통이다', '상대방과 통화 시, 불현듯 좋은 아이디어가 생각 나게 된다 그러나 상대에게 언급하지 않는 것이 낫다 그동안 고민하던 일이 해결될 수도 있고 더 복잡해 질 수도 있다'],
    '2-4': [1, '나쁜 편이다', '전화 통화 시 상대편에게 주도권이 주어지니 상대가 하고자 하는 대로 순종하게 되며, 자칫 농락을 당할 수도 있다 그러므로 상황에 따라 잘 적응하고 대처해야 한다 법과 질서를 지키는 직업은 아주 길하다'],
    '2-5': [0, '극히 나쁘다', '상대방과 통화 중 난처한 입장에 처하거나 능력 밖의 일을 맡게 될 수도 있다 또한 작은 화를 피하려다 도리어 큰 화가 닥치며, 말조심하지 않으면 허점만 노출되고, 자칫 몸을 다칠 수도 있다'],
    '2-6': [0, '극히 나쁘다', '상대에게 모든 주도권이 주어져 있으니, 상대가 모든 것을 결정한다 아무리 좋은 아이디어라 할지라도 상대가 믿어주지 않으니 되는 일이 하나도 없다 농사나 조경, 원예, 화원계통의 직업은 길하다'],
    '2-7': [3, '아주 좋은 편이다', '상대와 통화 시 자신의 계획이나 의사가 관철되므로, 모든 일이 순조롭게 풀리니 통화의 주도권을 쥐게 된다 또한 지성이면 감천이라 주변의 도움을 많이 받고 결혼상담소 등 음양교감을 하는 직종이 길하다'],
    '2-8': [3, '아주 좋다', '전화통화의 주도권이 자신에게 있으며 통화하는 모든 내용이 상대방의 호응을 얻어 협심단결하게 되지 못할 것이 없다 흩어진 사람을 모은 직업인, 정당, 집단, 계모임, 동창회, 농수산업 직종이 길하다'],
    '3-1': [3, '아주 좋다', '모든 일이 대길하고 영토 확장 (번성함) 전화통화의 모든 주도권을 잡으니 안 될 일이 없다 또한, 하는 일마다 성사되니 모든 일이 일사천리로 진행된다'],
    '3-2': [0, '아주 나쁘다', '상대방에게 주도권을 빼앗기게 되니, 제아무리 좋은 계획과 뜻이 있어도 반대의견에 부딪히게 된다 하는 일마다 장해를 받으니 모든 계획이 마음먹은 대로 진행되지 않는다 건강조심. 가정에 이상이 생긴다 쓰다'],
    '3-3': [1, '보통이다', '전화 통화 시 자신의 의견이 강하면 상대가 약하게 나오고 상대가 강하면 자신이 강하므로 신중하게 사용하면 좋을 수도 있다 전기, 전차, 통신 등 불과 연관된 직종은 아주 길하겠다 참고 견디면 좋다'],
    '3-4': [2, '좋은 편이다', '전화의 주도권이 자신에게 있으므로 말로 상담을 해주거나 문제를 해결 하는 데는 좋은 편이나, 상대와 의견 충돌로 인하여 가끔 다투게 되니 주의해야 하며 접객업이나 말로 하는 직업, 요식업 등에 길하다'],
    '3-5': [1, '나쁜 편이다', '전화통화 중 상대와 의견일치가 되고 협력이 되어야 하나 순조롭지 못하다 말을 가려서 해야 하고, 결정의 주도권을 상대에게 일임한다면 오히려 좋게 진행된다'],
    '3-6': [0, '극히 나쁘다', '전화 통화 중 상대에게 속 시원한 해답을 듣지 못한다 전화통화로는 자신의 뜻을 전달하기 역부족이다 속이 답답하고 애매모호하여 순조롭게 진행되지 않으니 전화번호를 바 꾸는 것이 상책이다'],
    '3-7': [2, '좋다', '상대방과의 통화에서 배신을 당하거나 결별의 고통이 생길 수도 있으나 주도권은 자신에게 있으니 결정하기에 달렸다 출장이 잦거나 스포츠, 여행계통에 좋고 운동기구, 운수업, 여관 숙박업에 길하다'],
    '3-8': [3, '아주 좋다', '상대방과 통화 시, 통화의 주도권이 자신에게 있으며 원하는 일들이 일사 천리로 처리된다 그러나 상대에게 공손하게 처신하지 않으면 화가 있겠다 운수업이나 물류 유통계통의 직종이 길하다'],
    '4-1': [3, '처음은 고생이 많으나 결국에는 좋다', '상대방과 전화통화를 하면서 자신의 주장이 너무 강하여 상대가 인정해 주지 않을 수도 있으나 전반적으로 고생과 노력의 결실이 좋으며, 전기, 전자, 통신 등 불 관련 직종에 길하다 차번호는 충돌이 많다'],
    '4-2': [0, '극히 나쁘다', '전화는 상대편에게 모든 주도권이 있으므로 자신이 뜻하고자 하는 모든 일이 어긋나니 해가 많다 인덕이 없어 매사불성된다'],
    '4-3': [3, '아주 좋다', '전화통화의 주도권을 쥐고 있어서 모든 일이 노력만 한다면 가능하게 되니 넉넉한 결실이 예상된다 토지, 건물, 건설, 언론, 출판, 문화 등의 직종에 대길하게 작용한다 전자, 통신,전기 분야 대길. 차번호만 나쁘다'],
    '4-4': [0, '조금 나쁘다', '상대방에게 주도권이 주어지니 자주 변동이 되어 갈피를 잡기 어렵다 항상 손재수가 있으므로 매사에 신중한 대처가 요구된다'],
    '4-5': [2, '좋은 편이다', '전화통화시 상대와 공평하게 통화하므로 평균치의 실적이 예상된다 항상 똑같은 평범한 일이라도 작은 노력을 하면 자신의 뜻이 받아들 여지고 좋은 성과가 생기니 무난하겠다'],
    '4-6': [3, '아주 좋다', '전화통화시 통화의 주도권을 쥐고 있으니 마음속 에 품고 있는 일들이 모두 다 해결되게 된다 좀 더 적극적으로 추진하면 큰 실익이 있다 법무사, 변호사, 해결사, 중개업 등 해결해주는 직종이 특히 길하다'],
    '4-7': [0, '극히 나쁘다', '전화 통화 시 상대방에게 주도권이 쥐어지니 모든 통화 시 과한 반대에 부딪힌다 또한 작은 화를 피하려다 큰 화를 당하게 되고 모든 일이 이루어지지 않으며 관재수와 신병이 올 수도 있다'],
    '4-8': [3, '아주 좋다', '전화통화의 모든 주도권을 쥐고 있으며, 통화 시 상대방의 본심을 미리 판단할 수 있는 지혜가 생긴다 시대를 내다보고 예측하는 점, 무당, 역술인, 여론조사, 예언가 등의 직종이 길하다'],
    '5-1': [3, '처음은 나쁘나 결말이 좋다', '전화통화 시 계획한 일이 성사 될 듯하나, 무위로 끝난다 일이 잘 진행되지 않아 답답하다 해서 상대편과 다투면 안 된다 제아무리 고통이 심하고 어려워도 인내로 버티면 일이 풀리기 시작한다'],
    '5-2': [1, '나쁜 편이다', '전화통화의 주도권이 상대방에게 쥐어진다 통화 시 일이 그럴듯해 보이고 진정성이 있어 보이나 그것은 겉보기일 뿐 실상은 실속이 전혀 없다 전구, 도자기, 빈병 등, 속이 텅 빈 것을 취급 하는 업종은 길하다'],
    '5-3': [0, '가정용은 좋고 그 외는 아주 나쁘다', '전화통화 시 보호 본능이 발동하여 타인과 다툼이 심하게 되고 그렇다 해서 불리한 입장은 아니다 자신을 보호하는 것은 좋으나 그 외에는 나쁘다 가정에 사용함은 좋고 사업장에는 나쁘다'],
    '5-4': [3, '아주 좋다', '소망을 이룬다 모든 것을 이롭게 한다 전화통화의 모든 주도권을 쥐게 된다 하는 일마다 일이 성취되고 증가하니 목적을 이루게 된다 상대방과 협력하여 진행하면 큰 성공을 하게 되는 이로운 전화번호이다'],
    '5-5': [0, '극히 나쁘다', '모든 전화의 주도권이 상대방에게 쥐어지며, 상대방이 원하는 대로 따르 게 되며 작은 손해를 피하려다 더 큰 손해를 보는 형국으로 매사에 자시 의 뜻대로 되는 일이 없다 전화번호를 바꾸는 것이 현명하다'],
    '5-6': [0, '극히 나쁘다', '물같이 흩어진다 재물이 나간다 통화의 모든 주도권이 상대에게 있으며 하고자 하는 모든 일이 산산조각 나듯이 흩어진다 특히 사업가는 재물이 물이 빠져나가듯이 흩어진다 연예인이나 인기관리 업종에만 길하다'],
    '5-7': [2, '좋은 편이다', '막히는 것이 없고 점점 대길해진다 전화통화시 주도권을 쥐고 있으므로 막힘이 없고 점진적으로 모든 상황이 나아진다 급하지 않고 성실하게 일하다보면 큰 성공을 거두게 된다'],
    '5-8': [2, '좋은 편이다', '전화의 주도권을 쥐고 있으나 너무 빠른 판단에 의한 언행은 좋지 않으니 삼가야 하고, 상대의 의도나 목적을 파악할 수 있고 예측할 수 있다 일기예보관, 점술업 등 미래를 예측하는 직종은 길하다'],
    '6-1': [2, '처음에는 나쁘지만, 시간이 지남에 따라 좋아진다', '전화통화시 자신의 뜻이 관철되지 않고 어려움이 많으나, 포기하지 않 으면 노력한 보람을 얻는다 요식업, 혼수용품점, 슈퍼마켓, 장의용품 등 손님을 기다리는 직종이 길 하다'],
    '6-2': [0, '처음은 좋으나 나중은 나쁘다', '전화의 주도권이 상대방에게 쥐어져 있다 내 생각과 뜻이 받아들여지지 않으니 답답하고 또 답답하다 간혹 좋은 일은 생기나 한때 뿐, 결과가 나쁘다 예절관계를 교육하는 직종만 길하다 가다가 막히고 가다가 막힌다'],
    '6-3': [2, '좋은 편이다', '모든 일이 완성된 상태로 통화 시에 좋은 일이나 나쁜 일이나 매듭이 지어 지고 완성된다 조급하게만 행동하지 않으면 아주 좋다 심리상담사. 소비자보호원 등 근심걱정을 해결해주는 직종이 길하다'],
    '6-4': [1, '보통이다', '전화의 주도권이 상대에게 쥐어져 있으나, 끈기 있게 불굴의 노력으로 대처하면 일이 풀릴 수도 있게 된다 승객을 상대하는 역이나 터미널, 택시기사, 기사식당, 군·경 부대 등의 사용은 길하다'],
    '6-5': [2, '약간 좋은 편이다', '전화통화시 주도권을 쥐고 있으므로 아무리 어렵다 해도 포기하지 말고 끝까지 노력한다면 일말의 뜻을 성취할 수 있다 먹는 장사, 물장사, 정수기, 세차장, 호텔업 등 물을 사용하는 직종에 길하다'],
    '6-6': [0, '극히 나쁘다', '전화통화의 모든 주도권은 상대방에게 있고, 난관을 극복하려해도 더 큰 문제가 발생하게 되니 큰 어려움에 처한다 특히 상대방을 믿으면 안 된다 요식업과 물장사 외에는 모두 불길하며 곤란에 봉착한다'],
    '6-7': [0, '아주 나쁘다', '일이 잘 풀리지 않고 성사가 안된다 전화통화의 모든 주도권이 상대방에게 쥐어 진다 통화마다 원하는 것을 관철시킬 수 없으며, 많은 장애에 봉착하게 되니 고통이 심하다'],
    '6-8': [3, '아주 좋다', '전화통화의 주도권이 자신에게 주어지니 뜻하는 모든 일이 순조롭게 진행된다 또한 상대방의 도움을 받아 대성공을 거둘 수 있으니 다른 사람보다 한걸음 앞서 행동해야 한다 일사불란 하게 하는 일이 뜻대로 된다 대길하다'],
    '7-1': [3, '아주 좋다', '전화통화의 모든 주도권이 자신에게 쥐어진다 처음에는 신고하며 손해를 보나 참고 견디면 큰 결실을 보게 되며, 통화 시 원하는 방향대로 차근차근 진행된다 작은 것이 쌓이면 크게 되듯이 크게 이루게 된다'],
    '7-2': [1, '보통이다', '전화통화의 주도권이 상대방에게 쥐어진다 전화통화시마다 상대방에게 양보하거나 금전은 손해를 보게 된다 돈 보다는 명예를 얻게 되니 손해는 아니다 현금유통, 금융업, 보증업 등은 큰 손해를 보게 된다'],
    '7-3': [2, '괜찮은 편이다', '전화통화시 자신이 원하는 방향으로 진행된다 그것이 상상력을 발휘하거나 어떤 제품에 아이디어를 보태는 것은 잘 된다 일을 꾸미고 변화를 추구하는 직업은 좋다'],
    '7-4': [3, '고생이 뒤따르지만 결국 아주 좋게 된다', '전화의 주도권이 자신에게 있으며, 통화시 상대를 돌봐 주어야 하는 일이 발생하나, 그로 인해 목적을 달성하니 좋다 음식점, 이미용, 보육원 등 양육계통이 직종에 길하다 그러므로 참고 견디면 좋다'],
    '7-5': [0, '극히 나쁘다', '전화통화의 주도권이 상대방에게 쥐어진다 자신이 원하는 모든 일들에 장애가 생기고 무시당하여 일이 올바르게 진행되지 않는다 임상병리사, 정화조 관련업, 환경미화원 등의 직종에만 길하다 상당한 돈을 버나 지출이 많다'],
    '7-6': [0, '극히 나쁘다', '전화통화의 모든 주도권이 상대방에게 쥐어 진다 상대방의 계략에 당할 수 있으며, 자신의 소망은 상대방에게 무시당하니 손실이 많다'],
    '7-7': [0, '극히 나쁘다', '전화통화의 주도권이 상대방에게 있다 하고자 하는 모든 일이 무시당하고 저지당하게 된다 통화하다 상대방의 계략에 걸려들어 난감한 상황에 처하고, 사고를 조심 해야 한다 전원식당이나 공원묘지에만 길하다'],
    '7-8': [0, '매우 나쁘다', '전화통화의 주도권이 상대방에게 있다 통화 중 상대방의 계략에 빠져 극복하지 못한다 자신이 원하는 것이 모두 막혀 답답하니 되는 일이 없다 정화조, 공동묘지, 납골당 등의 직종만 길하다'],
    '8-1': [3, '아주 좋다', '대길한 기운이 작용. 소원성취. 전화통화의 모든 주도권을 쥐고 있으므로 원하는 모든 일이 순조롭게 성취된다'],
    '8-2': [3, '매우 좋다', '전화통화의 모든 주도권을 쥐고 있으면, 자신이 하고자 하는 일에 상대가 호응하고 순종하니 만사가 순조롭게 진행되고, 큰 결실을 맺으니 성심으 로 임해야 겠다 새로운 시도에 좋다'],
    '8-3': [0, '처음은 좋으나, 점점 나빠져 아주 안 좋다', '전화통화의 주도 권이 상대방에게 쥐여 있다 초기에 급하게 성사할 일은 가능성이 있으나 모든 일이 잘 풀리지 않고 형벌,손재,망신,범법조심. 항상 중상모략에 빠지며, 눈앞이 깜깜하다 경찰, 법조계의 직종만 길하다'],
    '8-4': [2, '좋은 편이다', '전화통화의 주도권을 쥐게 된다 미온적인 것보다는 적극적으로 추진하게 되면 대부분 상대편에게 좋은 호응을 얻게 되고 뜻을 이루게 된다 남을 믿지 말고 착실히 일을 해라.모든 직종에 길하나 특히 접객업 계통이 길하다'],
    '8-5': [3, '가장 좋다', '전화통화의 주도권을 쥐게 된다 자신이 계획한 모든 것을 상대방이 협조하며, 아주 작은 노력으로 큰 대업을 성취하게 된다 가장 무난하며 발전하는 일에는 최상의 에너지가 있어 아주 좋다'],
    '8-6': [1, '나쁜 편이다', '전화통화의 주도권이 상대방에게 주어진다 자신의 뜻이 관철되기 어려 우며 상대편과 잦은 다툼이 예상되므로 항상 마음이 안정되지 않고 어 려움에 처한다'],
    '8-7': [2, '좋은 편이다', '전화통화의 주도권이 상대방에게 있으나, 자신의 욕심을 드러내지 않고 상대가 원하는 것을 받아들이고 도움을 준다면 좋은 결과로 되돌아온다 그러므로 성급히 하지 말라, 침착하게 기다리면 뜻한 바를 이룬다'],
    '8-8': [3, '아주 좋다', '전화통화의 주도권을 쥐게 된다 자신의 일이나 타인의 일이나 모두 이로우며, 가급적 상대방을 보호해 주고 돕는다면 진심이 통하여 더욱 좋게 된다 땅 장사, 투기사업 등 부동산 계통이 길하다']
  };
  /* 목적별 추천 괘 — PHONE64의 '아주 좋다' 등급 중, 풀이 본문이 그 목적을 직접 말하는 괘만 골랐다 (저자 확정 전 가칭) */
  const PURPOSES = {
    money: ['재물', 'coin', ['3-1', '8-5', '5-4', '1-3', '8-1']],
    biz: ['사업 · 거래', 'briefcase', ['8-1', '2-8', '3-8', '4-3', '6-8']],
    exam: ['합격 · 명예', 'cap', ['1-3', '7-1', '4-5', '8-2']],
    love: ['인연 · 결혼', 'heart', ['2-7', '2-8', '8-8']],
    solve: ['막힌 일 해결', 'refresh', ['4-6', '6-3', '4-8']]
  };
  const mod8 = n => { const r = n % 8; return r === 0 ? 8 : r; };
  const dsum = s => String(s).replace(/\D/g, '').split('').reduce((a, c) => a + +c, 0);
  const hexPage = (x, y) => 28 + 2 * ((x - 1) * 8 + (y - 1));          // I CHING 64 수록 쪽 (책 목차 기준)
  function suri(front, back) {
    const fs = dsum(front), bs = dsum(back), a = mod8(fs), b = mod8(bs), key = b + '-' + a;
    return { front: String(front), back: String(back), fs, bs, a, b, raw: a + '-' + b, key, name: HEX[key], page: hexPage(b, a), read: PHONE64[key] };
  }
  const BAD_PAIRS = ['15', '51', '16', '61', '25', '52', '26', '62'];
  function checkRules(d8) {
    const bad = []; for (let i = 0; i < d8.length - 1; i++) { const p = d8.slice(i, i + 2); if (BAD_PAIRS.indexOf(p) >= 0 && bad.indexOf(p) < 0) bad.push(p); }
    const has56 = /[56]/.test(d8); return { has56, bad, pass: has56 && !bad.length };
  }
  function phoneParts(num) {
    let d = String(num || '').replace(/\D/g, '');
    if (d.length >= 9) d = d.replace(/^0(10|11|16|17|18|19|70|00|2|[3-6]\d)/, '');   // 식별·지역번호(010, 02, 031…)는 누구나 쓰므로 제외
    if (d.length === 8) return [d.slice(0, 4), d.slice(4)];
    if (d.length === 7) return [d.slice(0, 3), d.slice(3)];
    return null;
  }
  function phoneSuri(num) { const p = phoneParts(num); return p ? Object.assign(suri(p[0], p[1]), { rules: checkRules(p[0] + p[1]) }) : null; }
  function birthSuri(ymd) { const d = String(ymd || '').replace(/\D/g, ''); return d.length === 8 ? suri(d.slice(0, 4), d.slice(4)) : null; }
  function rng(seed) { let s = (seed >>> 0) || 1; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  /* 목표 괘 'X-Y'(교차 후)를 만드는 010 번호 생성: 앞 4자리 합 ≡ Y, 뒤 4자리 합 ≡ X (mod 8). 가운데 4자리를 유지할 수도 있다. */
  function genPhones(key, o) {
    o = o || {}; const x = +key.split('-')[0], y = +key.split('-')[1], r = rng(o.seed || 7), n = o.n || 6, out = [], seen = {};
    const group = (target, first) => { for (let t = 0; t < 300; t++) { let s = ''; for (let i = 0; i < 4; i++) { const lo = i === 0 && first ? 2 : 0; s += String(lo + Math.floor(r() * (10 - lo))); } if (mod8(dsum(s)) === target) return s; } return null; };
    if (o.keepFront && mod8(dsum(o.keepFront)) !== y) return { list: [], blocked: true, keyAlt: Object.keys(HEX).filter(k => +k.split('-')[1] === mod8(dsum(o.keepFront))) };
    let guard = 0;
    while (out.length < n && guard++ < 3000) {
      const f = o.keepFront || group(y, true), b = group(x, false); if (!f || !b) continue;
      const d8 = f + b; if (seen[d8]) continue; const rules = checkRules(d8); if (!rules.pass) continue;
      seen[d8] = 1; out.push({ num: '010-' + f + '-' + b, front: f, back: b, s: suri(f, b), rules });
    }
    return { list: out, blocked: false };
  }
  const fmtPhone = d => { d = String(d || '').replace(/\D/g, ''); return d.length === 11 ? d.slice(0, 3) + '-' + d.slice(3, 7) + '-' + d.slice(7) : d; };

  const LANGS = [
    ['ko', '한국어', 'Korean'], ['en', 'English', 'English'], ['ja', '日本語', 'Japanese'], ['zh-CN', '中文（简体）', 'Chinese, Simplified'], ['zh-TW', '中文（繁體）', 'Chinese, Traditional'],
    ['es', 'Español', 'Spanish'], ['fr', 'Français', 'French'], ['de', 'Deutsch', 'German'], ['pt-BR', 'Português (Brasil)', 'Portuguese'], ['it', 'Italiano', 'Italian'],
    ['ru', 'Русский', 'Russian'], ['ar', 'العربية', 'Arabic · RTL'], ['hi', 'हिन्दी', 'Hindi'], ['bn', 'বাংলা', 'Bengali'], ['id', 'Bahasa Indonesia', 'Indonesian'],
    ['ms', 'Bahasa Melayu', 'Malay'], ['vi', 'Tiếng Việt', 'Vietnamese'], ['th', 'ไทย', 'Thai'], ['fil', 'Filipino', 'Filipino'], ['tr', 'Türkçe', 'Turkish'],
    ['nl', 'Nederlands', 'Dutch'], ['pl', 'Polski', 'Polish'], ['uk', 'Українська', 'Ukrainian'], ['cs', 'Čeština', 'Czech'], ['sv', 'Svenska', 'Swedish'],
    ['no', 'Norsk', 'Norwegian'], ['da', 'Dansk', 'Danish'], ['fi', 'Suomi', 'Finnish'], ['el', 'Ελληνικά', 'Greek'], ['he', 'עברית', 'Hebrew · RTL'],
    ['fa', 'فارسی', 'Persian · RTL'], ['ur', 'اردو', 'Urdu · RTL'], ['ta', 'தமிழ்', 'Tamil'], ['te', 'తెలుగు', 'Telugu'], ['mr', 'मराठी', 'Marathi'],
    ['gu', 'ગુજરાતી', 'Gujarati'], ['pa', 'ਪੰਜਾਬੀ', 'Punjabi'], ['sw', 'Kiswahili', 'Swahili'], ['mn', 'Монгол', 'Mongolian'], ['uz', 'Oʻzbek', 'Uzbek'],
    ['kk', 'Қазақ тілі', 'Kazakh'], ['ro', 'Română', 'Romanian'], ['hu', 'Magyar', 'Hungarian'], ['bg', 'Български', 'Bulgarian'], ['hr', 'Hrvatski', 'Croatian'],
    ['sr', 'Српски', 'Serbian'], ['sk', 'Slovenčina', 'Slovak'], ['lt', 'Lietuvių', 'Lithuanian'], ['lv', 'Latviešu', 'Latvian'], ['et', 'Eesti', 'Estonian'],
    ['ka', 'ქართული', 'Georgian'], ['hy', 'Հայերեն', 'Armenian'], ['ne', 'नेपाली', 'Nepali'], ['si', 'සිංහල', 'Sinhala'], ['my', 'မြန်မာ', 'Burmese'],
    ['km', 'ខ្មែរ', 'Khmer'], ['lo', 'ລາວ', 'Lao'], ['af', 'Afrikaans', 'Afrikaans'], ['am', 'አማርኛ', 'Amharic'], ['sq', 'Shqip', 'Albanian']
  ];
  const NATIVE_COACH = new Set(['ko', 'en', 'ja', 'zh-CN', 'zh-TW', 'es', 'ar']);

  function defaultState() {
    return {
      route: 'splash', history: [],
      user: { name: '주인님', premium: false, minor: false, manager: false, lang: 'ko', autoLang: true, joined: '2026.09' },
      streak: 21, bestStreak: 21, todayPlays: 4812, goal: 10800, playing: true, loopPct: 0.42, totalPlays: 29175, achievedCount: 1,
      idleDays: 0, campaign: 'csat',
      currentWish: 1, genieState: 'idle', genieMsg: 0,
      family: { code: 'FAM-2K7Q', linked: [{ name: '하늘', role: '자녀', since: '2026.10.02', plays: 3120 }], cheers: [{ text: TEMPLATES.cheer, total: 8420, days: 12, status: 'playing' }] },
      manager: { level: 2, rate: 30, active: 48, newThisMonth: 9, churned: 4, retention: 91, code: 'ALGE-7182', perMonth: 2079, perYear: 1382, payout: 99800, nextPayout: '11월 10일', recent: [['김*', '월간', '2일 전'], ['이*', '연간', '4일 전'], ['박*', '월간', '6일 전']] },
      week: { labels: ['목', '금', '토', '일', '월', '화', '수'], values: [3120, 3610, 2980, 4150, 3420, 3700, 4812], today: 6 },
      wishes: [
        { id: 1, title: '현금 1억', text: '나는 2027년 3월 안에 현금 1억을 갖고 있다', cat: 'money', status: 'playing', total: 14203, days: 21, today: 4812, dur: 6.4, started: '2026.09.24', silent: true, bgm: 'none', week: [2900, 3100, 2600, 3500, 2900, 3200, 4812] },
        { id: 2, title: '건강한 몸', text: '나는 매일 아침 가볍고 건강한 몸으로 일어난다', cat: 'health', status: 'playing', total: 9870, days: 12, today: 3110, dur: 5.8, started: '2026.10.03', silent: true, bgm: 'none', week: [1200, 1600, 1500, 1900, 1700, 1800, 3110] },
        { id: 3, title: '새 집 이사', text: '나는 2026년 12월 한강이 보이는 새 집에 살고 있다', cat: 'home', status: 'paused', total: 2210, days: 5, today: 0, dur: 7.1, started: '2026.10.06', last: '3일 전', silent: true, bgm: 'none', week: [600, 800, 810, 0, 0, 0, 0] },
        { id: 4, title: '시험 합격', text: '나는 2027년 1월 시험에 합격해 축하를 받고 있다', cat: 'exam', status: 'playing', total: 5102, days: 7, today: 1900, dur: 6.9, started: '2026.10.08', silent: true, bgm: 'none', week: [0, 0, 500, 900, 800, 1000, 1900] },
        { id: 5, title: '새 노트북', text: '나는 새 노트북으로 매일 곡을 만들고 있다', cat: 'etc', status: 'done', total: 11060, days: 34, today: 0, dur: 5.2, started: '2026.07.10', doneAt: '2026.08', silent: true, bgm: 'none', week: [0, 0, 0, 0, 0, 0, 0] }
      ],
      slots: { owned: 5, used: 5 },
      draft: { cat: 'exam', text: TEMPLATES.exam, dur: 0, silent: true, bgm: 'none', sleep: false, window: 'all' },
      rec: { phase: 'ready', t: 0 },
      ads: { watched: 1, need: 3 },
      challenge: { day: 21, total: 66, restored: [9], restoreLeft: 1 },
      settings: { silent: true, volume: -12, bgm: 'none', sleep: false, sleepMin: 30, window: 'all', reminder: '07:00', streakAlert: true, challengeAlert: true },
      volUnit: 'hz', faqOpen: 0,
      plan: 'year',
      catalog: BOOKS.map(b => Object.assign({}, b)), library: [], orders: [], cart: null,
      pay: { method: 'card', cardCo: 'kb', agree: true },
      num: { birth: '1992-11-20', purpose: 'money', target: '3-1', myPhone: '', keepFront: false, seed: 1 },
      roadmap: { seed: '', ego: '', will: '', action: '' },
      // 아래 5개는 화면을 채우려고 지어낸 보기 글이다(실제 회원 후기가 아님). sample 표시가 있으면 앱이 「예시」라고 밝힌다. 실제 운영 전에 관리자 › 광장에서 지운다.
      club: [
        { nick: '하늘**', cat: 'interview', days: 94, plays: 38200, text: '3개월 재생했더니 면접에서 떨지 않게 됐어요. 합격 통보 받은 날 울었습니다.', cheers: 128, sample: true },
        { nick: '별**', cat: 'diet', days: 40, plays: 16100, text: '40일 동안 아침마다 틀어뒀더니 야식 생각이 줄었어요. 3kg 빠졌고 요요 없음.', cheers: 87, sample: true },
        { nick: '민*', cat: 'money', days: 66, plays: 27040, text: '66일 완주하고 2주 뒤에 밀린 정산금이 들어왔어요. 우연이라도 좋아요.', cheers: 96, sample: true },
        { nick: '도윤**', cat: 'exam', days: 120, plays: 51300, text: '수능 D-120부터 매일. 시험장에서 손이 안 떨린 건 처음이었어요.', cheers: 142, sample: true },
        { nick: '초록**', cat: 'health', days: 40, plays: 15800, text: '아침에 일어나는 게 덜 괴로워요. 무가청인데 신기하게 마음이 편해요.', cheers: 54, sample: true }
      ]
    };
  }

  /* 날짜: 기기 시각 기준 'YYYY-MM-DD' 키와 '12월 8일 화요일' 표기 */
  const DOW = ['일', '월', '화', '수', '목', '금', '토'];
  const pad2 = n => String(n).padStart(2, '0');
  function dayKey(d) { d = d || new Date(); return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function todayLabel(d) { d = d || new Date(); return (d.getMonth() + 1) + '월 ' + d.getDate() + '일 ' + DOW[d.getDay()] + '요일'; }
  function weekLabels(d) { const out = []; for (let i = 6; i >= 0; i--) out.push(DOW[(d.getDay() - i + 7) % 7]); return out; }
  const hhmm = t => { const d = new Date(t); return pad2(d.getHours()) + ':' + pad2(d.getMinutes()); };
  const dotDay = n => { const d = new Date(); d.setDate(d.getDate() + (n || 0)); return dayKey(d).replace(/-/g, '.'); };   // 오늘(+n일) 2026.12.15 꼴
  /* 조사: 마지막 글자의 받침으로 고른다 — josa('합격', '이/가') → '이'. 끝의 문장부호·말줄임표는 건너뛰고,
     숫자는 읽는 소리(영·일·이·삼…)로 본다. '으로/로' 는 ㄹ 받침이면 '로'. 한글·숫자로 끝나지 않으면 '이(가)' 겹표기 */
  function josa(word, pair) {
    const [a, b] = pair.split('/'), s = String(word).replace(/[^가-힣0-9A-Za-z]+$/, ''), ch = s.slice(-1);
    let jong = -1;
    if (/[가-힣]/.test(ch)) jong = (ch.charCodeAt(0) - 0xAC00) % 28;
    else if (/[0-9]/.test(ch)) jong = [21, 8, 0, 16, 0, 0, 1, 8, 8, 0][+ch];   // 영 일 이 삼 사 오 육 칠 팔 구
    if (jong < 0) return a + '(' + b + ')';
    if (a === '으로') return jong === 0 || jong === 8 ? b : a;
    return jong ? a : b;
  }
  /* 재생 시간대 'day' = 07–23시. 그 밖은 쉬는 시간이라 전달하지 않는다 ('all' 이거나 값이 없으면 하루 종일) */
  const DAY_WINDOW = [7, 23];
  function inPlayWindow(w, d) { if (!w || w.window !== 'day') return true; const h = (d || new Date()).getHours(); return h >= DAY_WINDOW[0] && h < DAY_WINDOW[1]; }

  /* 앱 첫 실행 상태 — 샘플 소원·숫자 없이 시작한다. 설계서·프로토타입(prototype.html)은 defaultState 의 샘플을 그대로 쓴다.
     무료 소원 슬롯은 1개로 시작(첫 소원은 광고 없이 보낼 수 있게) — 이후 광고 3개·단품·구독으로 늘린다. */
  function firstRunState() {
    const s = defaultState(), now = new Date();
    Object.assign(s, {
      streak: 0, bestStreak: 0, todayPlays: 0, totalPlays: 0, playing: false, loopPct: 0, achievedCount: 0,
      currentWish: null, genieState: 'idle', wishes: [], slots: { owned: 1, used: 0 }, ads: { watched: 0, need: 3 },
      challenge: { day: 0, total: 66, restored: [], restoreLeft: 1 },
      family: { code: s.family.code, linked: [], cheers: [] },
      week: { labels: weekLabels(now), values: [0, 0, 0, 0, 0, 0, 0], today: 6 },
      draft: { cat: 'money', text: TEMPLATES.money, dur: 0, silent: true, bgm: 'none', sleep: false, window: 'all' },   // 날짜가 박힌 시즌 템플릿 대신
      campaign: null,                                    // 시즌 캠페인은 홈이 이번 달로 고른다 (seasonCampaign)
      day: dayKey(now)
    });
    s.user.joined = now.getFullYear() + '.' + pad2(now.getMonth() + 1);
    return s;
  }

  /* ---------------- 기능 모듈 연결점 ----------------
     부적(talisman.js) · 작명(naming.js) · 알지팡(pang.js) · 광장(sns.js)은 screens.js 뒤 · app.js 앞에 읽히고, 여기에 화면·동작을 끼워 넣는다.
       acts[이름](el)        data-act 동작          after[화면](st, phone)  화면을 그린 직후
       leave[화면](st)       화면을 떠나기 직전     cart[종류](st, cart)    결제 화면에 보일 상품 정보
       pay[종류](st, cart)   결제 승인 뒤 할 일     hold[]                  true 면 지금은 다시 그리지 않는다 (게임·태우는 중)
       back[]                true 면 뒤로가기를 여기서 처리했다          home[]                  홈에 끼울 카드(html) */
  const X = window.ATX = window.ATX || { acts: {}, after: {}, leave: {}, cart: {}, pay: {}, hold: [], back: [], home: [] };
  const xhome = st => X.home.map(f => { try { return f(st) || ''; } catch (e) { return ''; } }).join('');

  /* ---------------- 작은 조립 도구 ---------------- */
  const fmt = n => Math.round(n).toLocaleString('ko-KR');
  function appbar(o) {
    return '<header class="appbar' + (o.center ? ' appbar--center' : '') + '">' +
      (o.back ? '<button class="iconbtn iconbtn--ghost" data-act="back" aria-label="뒤로">' + ic('chevL') + '</button>' : '') +
      '<div style="flex:1;min-width:0">' + (o.eyebrow ? '<div class="eyebrow">' + o.eyebrow + '</div>' : '') + (o.title ? '<h1>' + o.title + '</h1>' : '') + '</div>' +
      (o.right || '') + '</header>';
  }
  const closeBtn = '<button class="iconbtn iconbtn--ghost" data-go="home" aria-label="닫기">' + ic('x') + '</button>';
  /* 아래 탭 5개 = 기능 묶음 (소원 녹음 · 기도부적 · 한글이름 · 알지팡 · 광장).
     소원 묶음 안의 화면(홈·녹음·내 소원·성장)은 위쪽 줄(subnav)로 오간다. */
  const WISH_TABS = ['home', 'record1', 'wishes', 'growth'];
  function tabbar(active) {
    const tabs = [['home', '소원', 'home'], ['tal', '부적', 'talis'], ['naming', '작명', 'brush'], ['pang', '알지팡', 'game'], ['sns', '광장', 'chat']];
    const cur = WISH_TABS.indexOf(active) >= 0 ? 'home' : active;
    return '<nav class="tabbar tabbar--5" aria-label="주요 탭">' + tabs.map(t => '<button class="tab' + (cur === t[0] ? ' is-active' : '') + '" data-go="' + t[0] + '"' + (cur === t[0] ? ' aria-current="page"' : '') + '>' + ic(t[2]) + '<span>' + t[1] + '</span></button>').join('') + '</nav>';
  }
  function subnav(active) {
    const tabs = [['home', '홈'], ['record1', '녹음'], ['wishes', '내 소원'], ['growth', '성장']];
    return '<nav class="subnav" aria-label="소원 메뉴">' + tabs.map(t => '<button class="subnav-b' + (active === t[0] ? ' is-on' : '') + '" data-go="' + t[0] + '"' + (active === t[0] ? ' aria-current="page"' : '') + '>' + t[1] + '</button>').join('') + '</nav>';
  }
  function wave(n, seed, cls, h) {
    let s = ''; for (let i = 0; i < n; i++) { const v = 25 + Math.abs(Math.sin(i * 1.7 + seed)) * 70; s += '<i style="height:' + Math.round(v) + '%"></i>'; }
    return '<div class="wave ' + (cls || '') + '"' + (h ? ' style="height:' + h + 'px"' : '') + ' aria-hidden="true">' + s + '</div>';
  }
  function bars(values, labels, today) {
    const max = Math.max.apply(null, values) || 1;
    return '<div class="bars" role="img" aria-label="최근 7일 재생 횟수">' + values.map((v, i) => '<div class="b' + (i === today ? ' is-today' : '') + '"><i style="height:' + Math.max(4, Math.round(v / max * 100)) + '%"></i><span>' + labels[i] + '</span></div>').join('') + '</div>';
  }
  function stars(n) {
    let s = ''; for (let i = 0; i < n; i++) { const x = (i * 37 + 11) % 100, y = (i * 53 + 7) % 100; s += '<i style="left:' + x + '%;top:' + y + '%"></i>'; }
    return '<div class="stars" aria-hidden="true">' + s + '</div>';
  }
  function pillStatus(w) {
    if (w.status === 'playing') return '<span class="pill pill--green">' + ic('play', 'ic--xs') + ' 재생 중</span>';
    if (w.status === 'paused') return '<span class="pill pill--muted">' + ic('pause', 'ic--xs') + ' 정지됨</span>';
    return '<span class="pill pill--gold">' + ic('sparkle', 'ic--xs') + ' 이루어짐</span>';
  }
  function row(icon, title, sub, right, attrs) {
    return '<div class="row' + (attrs ? ' row--tap' : '') + '"' + (attrs || '') + '>' + (icon ? '<span class="row-ic">' + ic(icon) + '</span>' : '') +
      '<div class="row-main"><div class="row-title">' + title + '</div>' + (sub ? '<div class="row-sub">' + sub + '</div>' : '') + '</div>' + (right || '') + '</div>';
  }
  const chev = '<span class="row-val">' + ic('chevR', 'ic--s') + '</span>';
  const attr = v => String(v).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  /* 아직 채워지지 않은 정보 줄: 눌리지 않고 "준비 중"으로 보인다 (빈 버튼 대신) */
  function soonRow(icon, title) { return '<div class="row row--soon" aria-disabled="true">' + (icon ? '<span class="row-ic">' + ic(icon) + '</span>' : '') + '<div class="row-main"><div class="row-title">' + title + '</div></div><span class="row-val">준비 중</span></div>'; }
  function linkRow(icon, title, sub, url) { return url ? row(icon, title, attr(sub || ''), chev, ' data-act="open-url" data-url="' + attr(url) + '"') : soonRow(icon, title); }
  function toggle(on, attr, label) { return '<button class="toggle' + (on ? ' is-on' : '') + '" role="switch" aria-checked="' + (on ? 'true' : 'false') + '" aria-label="' + label + '" ' + (attr || '') + '></button>'; }
  const ok = '<span class="ok">' + ic('check') + '</span>';

  /* 문장 점검 (ANSWER 코치 2/3) */
  function checkText(t) {
    t = (t || '').trim();
    const res = [];
    const neg = /않|없|못 |안 |싫/.test(t);
    res.push(neg ? { ok: false, label: '부정어가 있어요', fix: '원하는 상태를 그대로 말해요. "빚이 없다" → "통장에 여유가 있다"' } : { ok: true, label: '긍정형 문장이에요' });
    const wish = /싶|될 것|할 것|겠|바란다|해주세요|기를/.test(t);
    if (wish) { const fixed = t.replace(/되고 싶다/g, '되어 있다').replace(/(\S+)고 싶다/g, '$1고 있다').replace(/바란다/g, '있다'); res.push({ ok: false, label: '아직 바라는 말투예요', fix: '"' + fixed + '"로 바꿔볼까요?', fixed }); }
    else res.push({ ok: true, label: '이미 이루어진 확언이에요' });
    const when = t.match(/(\d{4}년\s?\d{0,2}월?|\d{1,2}월\s?안에|올해|내년|매일|매일 아침|오늘|이번 \S+|까지)/);
    res.push(when ? { ok: true, label: '기한이 있어요 (' + when[0].trim() + ')' } : { ok: false, label: '언제까지인지 없어요', fix: '예: "2027년 3월 안에", "매일 아침"' });
    const num = t.match(/(\d[\d,]*\s?(억|만원|만 원|천|kg|개|명|점|권|회|등급|등)|1억|한 명|첫)/);
    res.push(num ? { ok: true, label: '구체적이에요 (' + num[0].trim() + ')' } : { ok: false, label: '숫자나 구체적 대상이 있으면 더 또렷해요', fix: '예: "현금 1억", "5kg", "1등급"' });
    return res;
  }

  /* ---------------- 화면 ---------------- */
  const S = {};
  /* 홈 지니 말풍선 — 숫자는 샘플이 아니라 지금 상태에서 읽는다 */
  const bubbleMsgs = [
    st => st.todayPlays > 0 ? '오늘도 <b>' + fmt(st.todayPlays) + '번</b> 보냈어요. 이대로 켜두기만 하면 돼요.' : '오늘 첫 전달을 기다리고 있어요. 켜두기만 하면 돼요.',
    st => st.streak > 1 ? st.streak + '일째예요. 습관이 거의 몸에 붙었어요.' : '오늘부터 하루하루 쌓아 가요. 켜두기만 하면 돼요.',
    st => { const w = st.wishes.find(x => x.id === st.currentWish) || st.wishes[0]; return w && w.total > 0 ? '"' + w.title + '", 우주가 벌써 <b>' + fmt(w.total) + '번</b> 들었어요.' : '우주가 8초마다 주인님 소원을 듣고 있어요.'; },
    () => '잠들 때도 틀어두면 꿈에서도 들려요. 수면 재생 써볼래요?',
    () => '소원은 이미 이루어진 문장으로. 기억하죠?'
  ];

  /* 푸시 알림 목업 — 지니 말투 카피를 그대로 보여준다 */
  function pushCard(key, when) {
    const p = PUSH[key];
    return '<div class="push" role="img" aria-label="알림 미리보기"><span class="push-ic">' + ic('lamp') + '</span><div class="push-main"><div class="push-head"><b>알지톡</b><span>' + (when || '지금') + '</span></div><div class="push-title">' + p[0] + '</div><div class="push-body">' + p[1] + '</div></div></div>';
  }

  S.splash = function (st) {
    return '<div class="screen screen--splash" data-act="splash-skip" role="button" tabindex="0" aria-label="알지톡 시작">' + stars(40) +
      '<main class="content content--center content--cosmos" style="justify-content:center;gap:0;position:relative;background:transparent">' +
      '<div class="splash-glow" aria-hidden="true"></div>' +
      '<div class="genie-wrap" style="margin-bottom:8px">' + genie('idle') + '</div>' +
      '<div class="splash-logo">' + logo('logo--splash') + '</div>' +
      '<div class="splash-mark">알지톡</div>' +
      '<div class="splash-slogan">무의식 확언 습관 엔진</div>' +
      '<p class="cap" style="color:var(--cosmos-muted);margin-top:14px">하루 10,800번, 소리 없이 우주로</p>' +
      '<div class="splash-bar" aria-hidden="true"><i></i></div></main>' +
      '<div class="cta" style="background:transparent;position:relative"><p class="cap" style="text-align:center;color:var(--cosmos-muted)">램프를 켜는 중… 화면을 누르면 바로 시작</p><p class="cap" style="text-align:center;color:var(--cosmos-muted);opacity:.7;margin-top:6px">(주)알라딘톡 · 빅토리악수</p></div></div>';
  };

  S.onboarding1 = function (st) {
    return '<div class="screen">' +
      '<header class="appbar"><div class="spacer"></div><button class="chip" data-go="language">' + ic('globe') + ' 한국어 · 자동 감지</button></header>' +
      '<main class="content content--center" style="justify-content:center;gap:18px">' +
      '<div class="genie-wrap"><div class="bubble">주인님, 소원을 들려주세요</div>' + genie('coach') + '</div>' +
      '<h1 class="h1">말한 소원은<br>하루 10,800번 우주로 가요</h1>' +
      '<p class="lead">8초 녹음 한 번이면 알지가 하루 종일, 소리 없이 반복해요. 남은 건 매일 켜두는 것뿐이에요.</p>' +
      '<div class="dots" aria-label="1/3"><i class="is-on"></i><i></i><i></i></div></main>' +
      '<div class="cta"><button class="btn btn--primary" data-go="onboarding2">시작하기</button><button class="btn btn--ghost" data-go="signin">이미 계정이 있어요</button></div></div>';
  };

  S.onboarding2 = function (st) {
    const step = (i, t, b) => '<div class="card"><div class="card-head"><span class="row-ic">' + ic(i) + '</span><h3 class="h3">' + t + '</h3></div><p class="body" style="color:var(--ink-2)">' + b + '</p></div>';
    return '<div class="screen">' + appbar({ back: true }) +
      '<main class="content" style="gap:12px"><h1 class="h1">이렇게 작동해요</h1>' +
      step('mic', '1. 내 목소리로 소원을 녹음해요', '알지가 문장을 함께 다듬어요. 8초면 충분해요.') +
      step('volx', '2. 소리 0 이하, 7.83 Hz로 하루 종일 반복', '볼륨 -12(지구 공명 7.83 Hz)로 8초마다 한 번씩. 하루 86,400초를 꽉 채우면 10,800번이에요. <button class="link" data-go="faq">원리 더 보기</button>') +
      step('flame', '3. 21일이 습관을, 66일이 소원을', '하루 1시간(450번)만 켜두면 스트릭이 이어져요. 66일을 채우면 ' + (FREE ? '성취 배지를 드려요.' : '프리미엄 1개월을 드려요.')) +
      '<div class="genie-row" style="margin-top:4px">' + genie('coach') + '<div class="bubble bubble--left">소원이 이루어지면 꼭 알려주세요. 소원클럽에 자랑하러 가요!</div></div>' +
      '<div class="spacer"></div><div class="dots" aria-label="2/3"><i></i><i class="is-on"></i><i></i></div></main>' +
      '<div class="cta"><button class="btn btn--primary" data-go="signin">다음</button></div></div>';
  };

  S.signin = function (st) {
    if (FREE) return consentScreen(st);
    return '<div class="screen">' + appbar({ back: true }) +
      '<main class="content content--center" style="gap:12px"><div class="genie-wrap genie-wrap--sm">' + genie('idle') + '</div>' +
      '<h1 class="h1">3초 만에 시작하기</h1><p class="lead">가입하면 바로 첫 소원을 녹음할 수 있어요.</p>' +
      '<div style="display:flex;flex-direction:column;gap:10px;width:100%;margin-top:4px">' +
      '<button class="btn btn--kakao" data-act="login">' + ic('chat') + ' 카카오로 계속하기</button>' +
      '<button class="btn btn--apple" data-act="login">Apple로 계속하기</button>' +
      '<button class="btn btn--google" data-act="login">Google로 계속하기</button>' +
      '<button class="btn btn--outline" data-act="login">' + ic('phone') + ' 전화번호로 계속하기</button></div>' +
      '<div class="card card--gold" style="width:100%;text-align:left;flex-direction:row;align-items:center;gap:12px"><span class="row-ic" style="background:#fff;color:var(--gold-ink)">' + ic('shield') + '</span>' +
      '<div class="row-main"><div class="row-title">18세 미만이신가요?</div><div class="row-sub" style="color:var(--gold-ink)">본인인증하면 체험 소원 1개가 무료로 열려요</div></div><button class="btn btn--xs btn--dark" data-go="verify18">인증하기</button></div>' +
      '<p class="cap">계속하면 <u>이용약관</u>과 <u>개인정보처리방침</u>에 동의하게 돼요.</p>' +
      '<div class="dots" aria-label="3/3"><i></i><i></i><i class="is-on"></i></div></main></div>';
  };

  /* 무료판 시작 화면 — 개인정보를 받기 전에 약관을 보여주고 체크박스로 동의를 받는다 (원스토어 검증 가이드 · 개인정보 보호).
     계정 없이 이 기기에서 바로 쓴다. 필수 두 항목에 모두 동의해야 시작 버튼이 켜진다. */
  function consentScreen(st) {
    const c = st.consent || {}, all = !!(c.terms && c.privacy && c.mic);
    const box = (k, label, view) => '<div class="row" style="gap:10px"><label class="toss-agree" style="flex:1;padding:0"><input type="checkbox"' + (c[k] ? ' checked' : '') + ' data-set="consent.' + k + '"><span>' + label + '</span></label>' +
      (view ? '<button class="btn btn--xs btn--outline" data-act="policy" data-key="' + view + '">보기</button>' : '') + '</div>';
    return '<div class="screen">' + appbar({ back: true }) +
      '<main class="content" style="gap:12px"><div class="genie-wrap genie-wrap--sm">' + genie('idle') + '</div>' +
      '<h1 class="h1">시작하기 전에 확인해 주세요</h1><p class="lead">알지톡은 가입 없이 무료로 써요. 녹음과 소원은 이 기기에 저장돼요.</p>' +
      '<div class="card" style="gap:0">' +
      '<div class="row" style="gap:10px"><label class="toss-agree" style="flex:1;padding:0"><input type="checkbox"' + (all ? ' checked' : '') + ' data-act="consent-all"><span><b>모두 동의</b></span></label></div>' +
      box('terms', '[필수] 이용약관 동의', 'terms') +
      box('privacy', '[필수] 개인정보 수집·이용 동의', 'privacy') +
      box('mic', '[필수] 마이크로 내 목소리를 녹음하는 것에 동의', '') + '</div>' +
      '<div class="card card--soft" style="gap:4px"><div class="row-title">수집하는 정보</div><div class="row-sub">녹음한 목소리, 소원 문장, 재생 횟수와 설정 · 소원 녹음과 재생에만 써요. 자세한 내용은 개인정보처리방침에서 볼 수 있어요.</div></div>' +
      '<div class="spacer"></div></main>' +
      '<div class="cta"><button class="btn btn--primary" data-act="consent-start"' + (c.terms && c.privacy && c.mic ? '' : ' disabled') + '>동의하고 시작하기</button></div></div>';
  }

  /* 이용약관 · 개인정보처리방침 — 앱에 넣어 둔 사본(policy.js)을 보여준다. 인터넷이 없어도 열린다 */
  S.policy = function (st) {
    const all = window.AT_POLICY || {}, p = all[st.policyKey] || all.terms || { title: '이용약관', html: '' };
    const url = (POLICY_URL || {})[st.policyKey];
    return '<div class="screen">' + appbar({ back: true, title: p.title }) +
      '<main class="content policy" style="gap:8px">' + p.html +
      (url ? '<button class="link" data-act="open-url" data-url="' + attr(url) + '">웹에서 보기</button>' : '') + '<div style="height:12px"></div></main></div>';
  };

  S.verify18 = function (st) {
    return '<div class="screen">' + appbar({ back: true, title: '18세 미만 체험 소원' }) +
      '<main class="content" style="gap:12px">' +
      '<div class="genie-row">' + genie('coach') + '<div class="bubble bubble--left">결제도 광고도 없이 <b>체험 소원 1개</b>를 열어드려요. 본인인증만 하면 돼요.</div></div>' +
      '<div class="card"><div class="label">체험 소원에 포함</div>' +
      '<div class="check">' + ok + '소원 1개 녹음 · 무가청 재생</div><div class="check">' + ok + '21일 스트릭 · 66일 챌린지 참여</div><div class="check">' + ok + '성장 리포트 · 소원클럽 읽기</div></div>' +
      '<div class="card card--soft" style="gap:0"><div class="h3" style="padding-bottom:6px">인증 방식</div>' +
      row('phone', '휴대폰 본인인증', '통신사 인증 · 약 30초', chev, ' data-act="verify"') + row('shield', 'PASS 앱 인증', 'PASS 앱이 설치되어 있어야 해요', chev, ' data-act="verify"') + '</div>' +
      '<div class="card card--soft" style="flex-direction:row;align-items:center;gap:12px" data-go="family"><span class="row-ic">' + ic('users') + '</span><div class="row-main"><div class="row-title">보호자와 함께 시작</div><div class="row-sub">가족 초대 코드를 넣으면 보호자가 보낸 응원 소원이 플레이리스트에 함께 재생돼요</div></div>' + ic('chevR', 'ic--s') + '</div>' +
      '<p class="cap">만 14세 미만은 보호자 동의가 함께 필요해요. 인증 정보는 나이 확인에만 쓰고 보관하지 않아요.</p><div class="spacer"></div></main>' +
      '<div class="cta"><button class="btn btn--primary" data-act="verify">휴대폰 본인인증 하기</button><button class="btn btn--ghost" data-act="back">나중에 할게요</button></div></div>';
  };

  S.reminder = function (st) {
    const r = st.settings.reminder;
    const chip = (v, l, i) => '<button class="chip' + (r === v ? ' is-on' : '') + '" data-set="settings.reminder" data-val="' + v + '">' + (i ? ic(i) : '') + ' ' + l + '</button>';
    return '<div class="screen">' + appbar({ back: true, eyebrow: '시작 설정', title: '매일 몇 시에 소원을 보낼까요?' }) +
      '<main class="content" style="gap:12px">' +
      '<div class="genie-row">' + genie('coach') + '<div class="bubble bubble--left">앱을 열지 않아도 정한 시간에 제가 깨어나 재생을 시작할게요.</div></div>' +
      '<div class="chips">' + chip('07:00', '아침 07:00', 'sun') + chip('08:30', '출근길 08:30') + chip('22:00', '밤 22:00', 'moon') + chip('custom', '직접 설정', 'clock') + '</div>' +
      '<div><div class="label" style="margin-bottom:6px">이렇게 알려드려요 · 지니 말투로</div>' + pushCard('start', r === 'custom' ? '07:00' : r) + '</div>' +
      '<div class="list list--card">' +
      row('mic', '마이크', '소원 녹음에 필요해요', toggle(true, '', '마이크 허용')) +
      row('bell', '알림', '재생 시작 · 스트릭이 끊길 것 같을 때', toggle(true, '', '알림 허용')) +
      row('loop', '백그라운드 재생', '화면을 꺼도 소원이 계속 전달돼요', toggle(true, '', '백그라운드 재생 허용')) + '</div>' +
      '<p class="cap">모두 나중에 설정에서 바꿀 수 있어요.</p><div class="spacer"></div></main>' +
      '<div class="cta"><button class="btn btn--primary" data-go="record1">설정 완료 · 첫 소원 녹음하기</button></div></div>';
  };

  /* 06a 홈 · 첫 소원 전 — 소원이 하나도 없을 때. 무엇을 하면 되는지 3단계로 보여 주고 녹음으로 바로 보낸다 */
  function homeEmpty(st) {
    const steps = [['edit', '문장 고르기', '템플릿에서 고르거나 내 말로 써요'], ['mic', '8초 녹음', '앞뒤 무음은 알아서 잘라 드려요'], ['moon', '소리 없이 재생', '앱을 켜 두면 8초마다 한 번씩 전달돼요']];
    return '<div class="screen">' +
      '<header class="appbar"><span class="logo-btn" role="img" aria-label="알지톡 · 빅토리악수">' + logo('logo--bar') + '</span><div style="flex:1;min-width:0"><div class="eyebrow">' + todayLabel() + '</div><h1>주인님, 첫 소원을 들려주세요</h1></div></header>' + subnav('home') +
      '<main class="content content--center" style="gap:14px">' +
      '<div class="genie-wrap genie-wrap--sm"><div class="bubble">소원을 한 문장으로 녹음해 주세요. 제가 소리 없이 하루 ' + fmt(st.goal) + '번 우주로 보낼게요.</div>' + genie('coach') + '</div>' +
      '<ol class="firststeps">' + steps.map((s, i) => '<li class="firststep"><span class="firststep-n" aria-hidden="true">' + (i + 1) + '</span><span class="row-ic">' + ic(s[0]) + '</span><div class="row-main"><div class="row-title">' + s[1] + '</div><div class="row-sub">' + s[2] + '</div></div></li>').join('') + '</ol>' +
      '<button class="btn btn--primary" id="firstWish" style="width:100%" data-go="record1">' + ic('mic', 'ic--s') + ' 첫 소원 녹음하기</button>' +
      '<p class="cap">녹음은 이 기기에만 저장돼요.</p>' +
      '</main>' + tabbar('home') + '</div>';
  }
  S.home = function (st) {
    if (!st.wishes.length) return homeEmpty(st);
    const w = st.wishes.find(x => x.id === st.currentWish) || st.wishes[0];
    const idle = st.idleDays >= 3;                     // 이탈 신호: 3일 재생 없음 → 램프 꺼짐 상태
    const playing = st.playing && !idle;
    const rest = playing && !inPlayWindow(w);           // 07–23시 소원의 밤 시간: 재생은 켜져 있지만 전달은 쉰다
    const pct = Math.min(1, st.todayPlays / st.goal), C = 2 * Math.PI * 70, C2 = 2 * Math.PI * 60;
    const next = st.wishes.find(x => x.status === 'playing' && x.id !== w.id);
    const secs = st.todayPlays * 8, hh = Math.floor(secs / 3600), mm = Math.floor(secs % 3600 / 60);
    const msg = idle ? st.idleDays + '일 동안 조용했어요. 램프만 켜면 바로 이어가요. 스트릭은 복구권으로 살릴 수 있어요.' : (st.customMsg || bubbleMsgs[(st.genieMsg || 0) % bubbleMsgs.length](st));
    const cp = seasonCampaign(st);
    const campaign = cp ? '<div class="card card--accent card--tap" style="width:100%;text-align:left;flex-direction:row;align-items:center;gap:12px" data-act="campaign" data-key="' + cp.key + '"><span class="row-ic" style="background:var(--accent);color:#fff">' + ic(CATS[cp.cat][1]) + '</span><div class="row-main"><div class="eyebrow" style="color:var(--accent)">' + cp.eyebrow + '</div><div class="row-title">' + cp.title + '</div><div class="row-sub">' + cp.sub + '</div></div>' + ic('chevR', 'ic--s') + '</div>' : '';
    return '<div class="screen' + (idle ? ' screen--idle' : '') + '">' +
      '<header class="appbar"><span class="logo-btn" role="img" aria-label="알지톡 · 빅토리악수">' + logo('logo--bar') + '</span><div style="flex:1;min-width:0"><div class="eyebrow">' + todayLabel() + '</div><h1>' + (idle ? '주인님, 램프가 ' + st.idleDays + '일째 꺼져 있어요' : '주인님, 소원이 전달되고 있어요') + '</h1></div><button class="iconbtn" data-go="settings" aria-label="설정">' + ic('sliders') + '</button></header>' + subnav('home') +
      '<main class="content content--center" style="gap:12px">' +
      (idle ? '<div class="pill pill--muted pill--lg">' + ic('flame', 'ic--s') + ' 스트릭 0일 · 복구권 ' + st.challenge.restoreLeft + '개</div>' : '<div class="pill pill--gold pill--lg">' + ic('flame', 'ic--s') + ' ' + st.streak + '일 연속 재생 중</div>') +
      '<div class="genie-wrap genie-wrap--sm" role="button" tabindex="0" data-act="genie-tap" aria-label="알지에게 말 걸기"><div class="bubble" id="genieBubble">' + msg + '</div>' + genie(idle ? 'sleep' : st.genieState) + '</div>' +
      '<div class="ring' + (playing && !rest ? ' ring--playing' : '') + (idle ? ' ring--off' : '') + '"><svg viewBox="0 0 160 160" aria-hidden="true"><circle class="track" cx="80" cy="80" r="70"/><circle class="prog" cx="80" cy="80" r="70" stroke-dasharray="' + C.toFixed(1) + '" stroke-dashoffset="' + (C * (1 - (idle ? 0 : pct))).toFixed(1) + '"/><circle class="loop" id="loopRing" cx="80" cy="80" r="60" stroke-dasharray="' + C2.toFixed(1) + '" stroke-dashoffset="' + (C2 * (1 - (idle ? 0 : st.loopPct))).toFixed(1) + '"/></svg>' +
      '<button class="core" data-act="' + (idle ? 'relight' : 'toggle-play') + '" aria-label="' + (idle ? '램프 켜기' : playing ? '일시정지' : '재생') + '">' + ic(idle ? 'lamp' : playing ? 'pause' : 'play') + '</button></div>' +
      (idle ?
        '<div class="stat" style="align-items:center"><span class="cap">오늘 우주에 전달된 소원</span><span class="num num--lg"><span class="muted" id="countNum">0</span><span class="muted" style="font-size:16px;font-weight:500"> / ' + fmt(st.goal) + '번</span></span><span class="cap">램프를 켜면 8초마다 다시 쌓여요</span></div>' +
        '<button class="btn btn--primary" style="width:100%" data-act="relight">' + ic('lamp', 'ic--s') + ' 램프 켜기 · 재생 이어가기</button>' +
        (st.lostStreak > 0 && st.challenge.restoreLeft > 0 ? '<div class="card card--gold" style="width:100%;text-align:left;flex-direction:row;align-items:center;gap:12px"><span class="row-ic" style="background:#fff;color:var(--gold-ink)">' + ic('refresh') + '</span><div class="row-main"><div class="row-title">' + st.lostStreak + '일 스트릭, 오늘 되살릴 수 있어요</div><div class="row-sub" style="color:var(--gold-ink)">복구권 ' + st.challenge.restoreLeft + '개 · 오늘 900번(2시간) 이상 재생하면 복구</div></div></div>' : '') +
        '<div><div class="label" style="margin-bottom:6px;text-align:left">이 상태에서 보낸 알림</div>' + pushCard('idle3', '어제 20:00') + '</div>'
        :
        '<div class="stat" style="align-items:center"><span class="cap">오늘 우주에 전달된 소원</span><span class="num num--lg"><span class="accent" id="countNum">' + fmt(st.todayPlays) + '</span><span class="muted" style="font-size:16px;font-weight:500"> / ' + fmt(st.goal) + '번</span></span><span class="cap">재생 시간 ' + hh + '시간 ' + mm + '분 · 목표까지 ' + fmt(st.goal - st.todayPlays) + '번</span></div>' +
        '<div class="card card--tap" style="width:100%;text-align:left" data-go="player"><div class="card-head">' + (rest ? '<span class="pill pill--muted">' + ic('moon', 'ic--xs') + ' 쉬는 시간 · ' + pad2(DAY_WINDOW[0]) + '시에 다시</span>' : playing ? '<span class="pill pill--green">' + ic('play', 'ic--xs') + ' 재생 중</span>' : '<span class="pill pill--muted">' + ic('pause', 'ic--xs') + ' 일시정지</span>') + '<span class="cap">볼륨 ' + st.settings.volume + ' · ' + volInfo(st.settings.volume).hzText + ' Hz · 8초 루프</span></div>' +
        '<p class="quote">"' + w.text + '"</p>' + wave(28, 2, playing ? '' : 'wave--idle', 32) +
        '<div class="section-head"><span class="cap">' + (next ? '다음: ' + next.title + ' · ' : '') + st.wishes.filter(x => x.status === 'playing').length + '개 소원 순환 중</span><span class="link">우주 플레이어 ' + ic('chevR', 'ic--xs') + '</span></div></div>' +
        campaign +
        '<div class="card card--soft card--tap" style="width:100%;flex-direction:row;align-items:center;gap:12px;text-align:left" data-go="challenge"><span class="row-ic" style="background:var(--gold-soft);color:var(--gold-ink)">' + ic('trophy') + '</span><div class="row-main"><div class="row-title">66일 챌린지 · ' + st.challenge.day + '/66일</div><div class="row-sub">오늘 조건 달성 · 내일 ' + st.settings.reminder + '에 이어서</div></div>' + ic('chevR', 'ic--s') + '</div>' +
        xhome(st) +
        '<div class="tools"><div class="tool" data-go="roadmap" role="button" tabindex="0"><span class="row-ic">' + ic('edit') + '</span><div class="row-title">꿈 로드맵</div><div class="row-sub">녹음 전에 4칸으로 정리</div></div><div class="tool" data-go="numbers" role="button" tabindex="0"><span class="row-ic">' + ic('phone') + '</span><div class="row-title">행운의 전화번호</div><div class="row-sub">생년월일 수리로 추천</div></div></div>') +
      '</main>' + tabbar('home') + '</div>';
  };
  /* 06b 홈 · 램프 꺼짐 (3일 이탈) — 같은 화면의 상태 변형. 설계서·캔버스용 별도 라우트 */
  S.homeidle = function (st) { return S.home(Object.assign({}, st, { idleDays: 3, playing: false, todayPlays: 0, streak: 0 })); };

  S.record1 = function (st) {
    const d = st.draft;
    const chips = Object.keys(TEMPLATES).map(k => '<button class="chip' + (d.cat === k ? ' is-on' : '') + '" data-tpl="' + k + '">' + ic(k === 'free' ? 'edit' : CATS[k][1]) + ' ' + (k === 'free' ? '직접 쓰기' : CATS[k][0]) + '</button>').join('');
    const slotWarn = st.slots.used >= st.slots.owned && !st.user.premium ? '<div class="card card--gold" style="flex-direction:row;align-items:center;gap:12px"><span class="row-ic" style="background:#fff;color:var(--gold-ink)">' + ic('lock') + '</span><div class="row-main"><div class="row-title">슬롯 ' + st.slots.used + '/' + st.slots.owned + ' 사용 중</div><div class="row-sub" style="color:var(--gold-ink)">녹음은 지금 해두고, 보낼 때 슬롯을 열면 돼요</div></div></div>' : '';
    return '<div class="screen">' + appbar({ back: true, eyebrow: '녹음 · 1/3', title: '소원 문장 만들기', right: closeBtn }) +
      '<main class="content" style="gap:12px"><div class="steps"><b>① 문장</b><span>›</span>② 점검<span>›</span>③ 녹음</div>' +
      '<div class="genie-row">' + genie('coach') + '<div class="bubble bubble--left">소원은 <b>이미 이루어진 것처럼</b>, <b>언제까지</b>인지 함께 말해요. 템플릿으로 시작해볼까요? <button class="link" data-go="roadmap">로드맵으로 먼저 정리</button></div></div>' +
      '<div class="chips chips--scroll" role="group" aria-label="템플릿">' + chips + '</div>' +
      '<div class="field"><label for="wishText">내 소원 문장</label><textarea class="textarea" id="wishText" maxlength="40" placeholder="나는 … 하고 있다">' + d.text + '</textarea>' +
      '<div class="section-head"><span class="cap">8초 안에 읽을 수 있는 길이가 좋아요</span><span class="cap"><b id="wishLen">' + d.text.length + '</b>/40</span></div></div>' +
      slotWarn +
      '<div class="card card--soft"><div class="label">잘 쓴 예</div><p class="body">"나는 <b>2027년 3월 안에</b> 현금 <b>1억</b>을 <b>갖고 있다</b>"</p><p class="cap">기한 + 구체적 숫자 + 현재완료형. 셋이 들어가면 알지가 바로 통과시켜요.</p></div></main>' +
      '<div class="cta"><button class="btn btn--primary" data-go="record2"' + (d.text.trim().length < 4 ? ' disabled' : '') + '>문장 점검하기</button></div>' + '</div>';
  };

  S.record2 = function (st) {
    const t = st.draft.text, res = checkText(t), passed = res.filter(r => r.ok).length;
    const items = res.map(r => '<div class="check"><span class="ok' + (r.ok ? '' : ' warn') + '">' + ic(r.ok ? 'check' : 'info') + '</span><div style="flex:1"><div>' + r.label + '</div>' + (r.fix ? '<div class="cap" style="margin-top:2px">' + r.fix + (r.fixed ? ' <button class="link" data-act="apply-fix" data-fixed="' + r.fixed.replace(/"/g, '&quot;') + '">바꾸기</button>' : '') + '</div>' : '') + '</div></div>').join('');
    const msg = passed === 4 ? '좋아요! 읽을 때 <b>"감사하게"</b>를 붙이면 감정이 실려요. 녹음할 때만 덧붙여도 돼요.' : '거의 다 됐어요. 노란 항목만 손보면 우주가 더 또렷하게 들어요.';
    return '<div class="screen">' + appbar({ back: true, eyebrow: '녹음 · 2/3', title: 'ANSWER 코치', right: closeBtn }) +
      '<main class="content" style="gap:12px"><div class="steps">① 문장<span>›</span><b>② 점검</b><span>›</span>③ 녹음</div>' +
      '<div class="card card--accent"><div class="label" style="color:var(--accent-soft-ink)">내 소원</div><p class="quote">"' + t + '"</p></div>' +
      '<div class="card"><div class="card-head"><h3 class="h3">알지의 점검</h3><span class="pill ' + (passed === 4 ? 'pill--green' : 'pill--gold') + '">' + passed + '/4 통과</span></div>' + items + '</div>' +
      '<div class="genie-row">' + genie(passed === 4 ? 'cheer' : 'coach') + '<div class="bubble bubble--left">' + msg + '</div></div>' +
      '<p class="cap">저자의 ANSWER 법칙을 실시간 코칭으로 옮겼어요. 점검 기준은 책의 원칙을 따라요.</p></main>' +
      '<div class="cta"><button class="btn btn--primary" data-go="record3">이 문장으로 녹음하기</button><button class="btn btn--ghost" data-act="back">문장 고치기</button></div></div>';
  };

  S.record3 = function (st) {
    const p = st.rec.phase, t = st.rec.t, text = st.draft.text, denied = p === 'denied';
    const bubble = denied ? '마이크가 꺼져 있으면 주인님 목소리를 들을 수 없어요.' :
      p === 'ready' ? (st.rec.hint === 'no-voice' ? '목소리가 작게 들렸어요. 휴대폰을 입 가까이 대고 다시 말해 볼까요?' : '준비되면 버튼을 눌러요. 제가 듣고 있을게요.') :
      p === 'rec' ? '듣고 있어요… 천천히, 또렷하게.' : '완벽해요! 한번 들어볼까요?';
    const tt = t.toFixed(1).split('.');
    const notice = denied ? '<div class="card card--soft" style="width:100%;text-align:left;flex-direction:row;align-items:flex-start;gap:12px" role="alert"><span class="row-ic" style="background:var(--red-soft,#FDECEC);color:var(--red)">' + ic('mic') + '</span><div class="row-main"><div class="row-title">마이크가 꺼져 있어요</div><div class="row-sub">녹음하려면 마이크 권한이 필요해요. 휴대폰 설정에서 알지톡 › 권한 › 마이크를 허용한 뒤 다시 시도해 주세요.</div></div></div>' :
      p === 'ready' && !st.micOk ? '<p class="cap" style="display:flex;gap:6px;align-items:center;justify-content:center;margin:0">' + ic('lock', 'ic--xs') + ' 처음 누르면 마이크 권한을 물어요 · 녹음은 이 기기에만 저장돼요</p>' : '';
    const ctrl = denied ? '<button class="btn btn--primary" style="width:100%" data-act="rec-start">' + ic('refresh', 'ic--s') + ' 다시 시도</button>' :
      p === 'ready' ? '<button class="btn" style="width:84px;height:84px;border-radius:50%;background:var(--red);color:#fff" data-act="rec-start" aria-label="녹음 시작">' + ic('mic') + '</button>' :
      p === 'rec' ? '<button class="btn rec-pulse" style="width:84px;height:84px;border-radius:50%;background:var(--red);color:#fff" data-act="rec-stop" aria-label="녹음 중지">' + ic('stop') + '</button>' :
        '<div class="btn-row" style="width:100%"><button class="btn btn--outline" data-act="rec-play">' + ic('play', 'ic--s') + ' 들어보기</button><button class="btn btn--outline" data-act="rec-redo">' + ic('refresh', 'ic--s') + ' 다시 녹음</button></div>';
    return '<div class="screen">' + appbar({ back: true, eyebrow: '녹음 · 3/3', title: '소원 녹음', right: closeBtn }) +
      '<main class="content content--center" style="gap:12px"><div class="steps">① 문장<span>›</span>② 점검<span>›</span><b>③ 녹음</b></div>' +
      '<div class="card" style="width:100%"><p class="quote" style="font-size:20px;text-align:center">"' + text + '"</p><p class="cap" style="text-align:center">평소 말하듯, 또렷하게. 끝에 "감사하게"를 붙여도 좋아요.</p></div>' +
      '<div class="genie-wrap genie-wrap--sm"><div class="bubble">' + bubble + '</div>' + genie(p === 'rec' ? 'listen' : p === 'done' ? 'cheer' : 'idle') + '</div>' +
      (denied ? '' :                                     // 권한이 꺼져 있으면 타이머·파형은 의미가 없다 — 안내와 다시 시도만
        (p === 'ready' ? wave(22, 1, 'wave--idle') : wave(22, t, '')) +
        '<div class="stat" style="align-items:center"><span class="num num--md" id="recTime">00:0' + tt[0] + '.' + tt[1] + '</span><span class="cap" id="recLeft">최대 8초' + (p === 'done' ? ' · 앞뒤 무음 ' + (st.rec.trim != null ? (+st.rec.trim).toFixed(1) : '0.6') + '초 제거됨' : ' · 남은 ' + (8 - Math.floor(t)) + '초') + '</span></div>' +
        '<div class="bar" style="width:100%"><i id="recBar" style="width:' + Math.min(100, t / 8 * 100) + '%"></i></div>') + notice + ctrl +
      (denied ? '' : '<div class="row" style="width:100%;border:0;padding:6px 0 0"><div class="row-main" style="text-align:left"><div class="row-title">앞뒤 무음 자동 제거</div><div class="row-sub">8초 루프에 딱 맞게 다듬어요</div></div>' + toggle(true, '', '무음 자동 제거') + '</div>') + '</main>' +
      '<div class="cta"><button class="btn btn--primary" data-go="playsetup"' + (p !== 'done' ? ' disabled' : '') + '>다음 · 재생 설정</button></div></div>';
  };

  S.playsetup = function (st) {
    const d = st.draft, full = st.slots.used >= st.slots.owned && !st.user.premium && !st.rerecordId;   // 다시 녹음은 슬롯을 쓰지 않는다
    const bgm = BGM_LABEL;
    const slotCard = full ?
      '<div class="card card--gold" style="flex-direction:row;align-items:center;gap:12px"><span class="row-ic" style="background:#fff;color:var(--gold-ink)">' + ic('lock') + '</span><div class="row-main"><div class="row-title">슬롯 ' + st.slots.used + '/' + st.slots.owned + ' 사용 중</div><div class="row-sub" style="color:var(--gold-ink)">광고 3개 · 프리미엄 · 단품 20개 중 하나로 열어요</div></div></div>' :
      '<div class="card card--green" style="flex-direction:row;align-items:center;gap:12px"><span class="row-ic" style="background:#fff;color:var(--green-ink)">' + ic('check') + '</span><div class="row-main"><div class="row-title">' + (st.user.premium ? (FREE ? '슬롯 무제한' : '프리미엄 · 슬롯 무제한') : '슬롯 ' + (st.slots.owned - st.slots.used) + '개 남음') + '</div><div class="row-sub" style="color:var(--green-ink)">보내면 바로 재생이 시작돼요</div></div></div>';
    return '<div class="screen">' + appbar({ back: true, title: '재생 설정', right: closeBtn }) +
      '<main class="content" style="gap:12px">' +
      '<div class="card card--accent"><div class="card-head"><div class="label" style="color:var(--accent-soft-ink)">녹음 완료 · ' + (d.dur || 6.4).toFixed(1) + '초</div><span class="pill pill--accent">' + ic('loop', 'ic--xs') + ' 8초 루프</span></div><p class="quote">"' + d.text + '"</p>' + wave(28, 3, '', 32) + '</div>' +
      '<div class="list list--card">' +
      row('volx', '무가청 모드', '볼륨 -12 이하(7.83 Hz)로 재생해요. 전달 횟수는 똑같이 쌓여요', toggle(d.silent, 'data-set="draft.silent"', '무가청 모드')) +
      row('waves', '볼륨 · 주파수', '알지톡 볼륨 ' + st.settings.volume + ' = ' + volInfo(st.settings.volume).hzText + ' Hz' + (volInfo(st.settings.volume).res ? ' · 지구 공명 구간' : ''), chev, ' data-go="volume"') +
      '<div class="row"><span class="row-ic">' + ic('music') + '</span><div class="row-main"><div class="row-title">배경음 ' + (st.user.premium ? '' : '<span class="pill pill--gold" style="height:20px;font-size:10.5px;padding:0 6px">프리미엄</span>') + '</div><div class="chips" style="margin-top:6px">' +
      Object.keys(bgm).map(k => '<button class="chip' + (d.bgm === k ? ' is-on' : '') + '" style="height:32px;font-size:12.5px" data-set="draft.bgm" data-val="' + k + '">' + bgm[k] + '</button>').join('') + '</div></div></div>' +
      row('moon', '수면 재생 ' + (st.user.premium ? '' : '<span class="pill pill--gold" style="height:20px;font-size:10.5px;padding:0 6px">프리미엄</span>'), '잠들면 30분 뒤 자동 종료', toggle(d.sleep, 'data-set="draft.sleep"', '수면 재생')) +
      '<div class="row"><span class="row-ic">' + ic('clock') + '</span><div class="row-main"><div class="row-title">재생 시간대</div></div><div class="seg" style="width:170px"><button class="' + (d.window === 'all' ? 'is-on' : '') + '" data-set="draft.window" data-val="all">하루 종일</button><button class="' + (d.window === 'day' ? 'is-on' : '') + '" data-set="draft.window" data-val="day">07–23시</button></div></div>' +
      '</div>' + slotCard + '</main>' +
      '<div class="cta"><button class="btn btn--primary" data-act="send">' + ic('sparkle', 'ic--s') + (st.rerecordId ? ' 이 목소리로 바꾸기' : ' 우주로 보내기') + '</button></div></div>';
  };

  S.wishes = function (st) {
    const f = st.wishFilter || 'all';
    const list = st.wishes.filter(w => f === 'all' || w.status === f);
    const cnt = s => st.wishes.filter(w => w.status === s).length;
    const chip = (k, l) => '<button class="chip' + (f === k ? ' is-on' : '') + '" data-set="wishFilter" data-val="' + k + '">' + l + '</button>';
    const cards = list.map(w => '<div class="card card--tap" data-go="wishdetail" data-id="' + w.id + '">' +
      '<div class="card-head"><span class="muted" aria-hidden="true">' + ic('grip', 'ic--s') + '</span><h3 class="h3" style="flex:1">' + w.title + '</h3>' + pillStatus(w) + '</div>' +
      '<p class="body" style="color:var(--ink-2)">"' + w.text + '"</p>' +
      '<div class="section-head"><span class="cap">' + (w.status === 'done' ? w.doneAt + ' 달성 · 성취 보관함' : w.status === 'paused' ? '마지막 재생 ' + w.last + ' · 누적 ' + fmt(w.total) + '번' : '누적 ' + fmt(w.total) + '번 전달 · ' + w.days + '일째') + '</span>' +
      (w.status === 'playing' ? '<button class="btn btn--xs btn--secondary" data-act="pause" data-id="' + w.id + '">일시정지</button>' : w.status === 'paused' ? '<button class="btn btn--xs btn--primary" data-act="resume" data-id="' + w.id + '">다시 켜기</button>' : '<button class="btn btn--xs btn--gold" data-act="listen" data-id="' + w.id + '">' + ic('mic', 'ic--xs') + ' 듣기</button>') + '</div></div>').join('');
    return '<div class="screen">' + appbar({ title: '내 소원', eyebrow: '플레이리스트', right: '<button class="iconbtn" data-go="record1" aria-label="새 소원 녹음">' + ic('plus') + '</button>' }) + subnav('wishes') +
      '<main class="content" style="gap:12px">' +
      '<div class="section-head"><span class="cap">' + (st.user.premium ? (FREE ? '슬롯 무제한' : '프리미엄 · 슬롯 무제한') : '슬롯 ' + st.slots.used + '/' + st.slots.owned + ' 사용 중') + ' · 재생 순서대로 순환해요</span>' + (st.user.premium ? '' : '<button class="link" data-go="unlock">슬롯 추가</button>') + '</div>' +
      '<div class="chips chips--scroll">' + chip('all', '전체 ' + st.wishes.length) + chip('playing', '재생 중 ' + cnt('playing')) + chip('paused', '정지됨 ' + cnt('paused')) + chip('done', '이루어짐 ' + cnt('done')) + '</div>' +
      (cards || '<div class="card card--soft" style="align-items:center;text-align:center;padding:24px"><div class="genie-wrap genie-wrap--xs">' + genie('idle') + '</div><p class="body">아직 여기엔 소원이 없어요.</p></div>') +
      '<button class="btn btn--outline" data-go="record1">' + ic('plus', 'ic--s') + ' 새 소원 녹음</button></main>' + tabbar('wishes') + '</div>';
  };

  /* 소원이 필요한 화면인데 소원이 없을 때(첫 실행·모두 삭제) — 녹음으로 안내한다 */
  function noWish(title) {
    return '<div class="screen">' + appbar({ back: true, title: title }) +
      '<main class="content content--center" style="justify-content:center;gap:14px">' +
      '<div class="genie-wrap genie-wrap--sm"><div class="bubble">아직 보낸 소원이 없어요. 한 문장만 녹음하면 여기서 볼 수 있어요.</div>' + genie('coach') + '</div>' +
      '<button class="btn btn--primary" style="width:100%" data-go="record1">' + ic('mic', 'ic--s') + ' 소원 녹음하기</button></main></div>';
  }
  S.wishdetail = function (st) {
    const w = st.wishes.find(x => x.id === st.detailId) || st.wishes[0];
    if (!w) return noWish('소원 상세');
    const avg = Math.round(w.week.reduce((a, b) => a + b, 0) / 7);
    const play = st.wishes.filter(x => x.status === 'playing'), pos = play.findIndex(x => x.id === w.id), id = ' data-id="' + w.id + '"';
    return '<div class="screen">' + appbar({ back: true, title: w.title, eyebrow: CATS[w.cat][0] + ' · ' + w.started + ' 녹음', right: '<button class="iconbtn iconbtn--ghost" aria-label="더보기" data-act="wish-more"' + id + '>' + ic('more') + '</button>' }) +
      '<main class="content" style="gap:12px">' +
      '<div class="card card--accent"><div class="card-head">' + pillStatus(w) + '<span class="cap">' + (w.silent ? '무가청' : '들리게') + ' · 8초 루프 · ' + w.dur.toFixed(1) + '초</span></div><p class="quote">"' + w.text + '"</p><div class="section-head">' + wave(22, w.id, '', 32) + '<button class="btn btn--xs btn--dark" data-act="listen"' + id + '>' + ic('play', 'ic--xs') + ' 듣기</button></div></div>' +
      '<div class="stats"><div class="card"><span class="num num--md">' + fmt(w.total) + '</span><span class="cap">누적 전달</span></div><div class="card"><span class="num num--md">' + w.days + '일</span><span class="cap">재생 일수</span></div><div class="card"><span class="num num--md">' + fmt(w.today) + '</span><span class="cap">오늘 전달</span></div></div>' +
      '<div class="card"><div class="section-head"><h3 class="h3">최근 7일</h3><span class="cap">일 평균 ' + fmt(avg) + '번</span></div>' + bars(w.week, st.week.labels, 6) + '</div>' +
      '<div class="list list--card">' +
      row('play', '재생', w.status === 'playing' ? '플레이리스트 순환에 포함' : '지금은 꺼져 있어요', toggle(w.status === 'playing', 'data-act="toggle-wish" data-id="' + w.id + '"', '재생')) +
      row('volx', '무가청 모드', '볼륨 ' + st.settings.volume + ' · ' + volInfo(st.settings.volume).hzText + ' Hz · 전달 횟수는 동일', toggle(w.silent, 'data-act="wish-silent"' + id, '무가청 모드')) +
      row('waves', '볼륨 · 주파수', '0 = 19.9 Hz · -12 ~ -13 = 7.83 Hz', chev, ' data-go="volume"') +
      row('music', '배경음', BGM_LABEL[w.bgm || 'none'] + (st.user.premium ? '' : ' · 프리미엄'), chev, ' data-act="wish-bgm"' + id) +
      row('grip', '재생 순서', pos >= 0 ? (pos + 1) + '번째 · 재생 중 ' + play.length + '개' : '재생이 꺼져 있어요', chev, ' data-act="wish-order"' + id) + '</div>' +
      (w.status !== 'done' ? '<button class="btn btn--gold" data-go="achieved">' + ic('sparkle', 'ic--s') + ' 이루어졌어요!</button>' : '<div class="card card--gold"><div class="label" style="color:var(--gold-ink)">달성 인증</div><p class="body">' + w.doneAt + ' 달성 · 소원클럽에 공개됨</p></div>') +
      '<div class="btn-row"><button class="btn btn--outline btn--sm" style="flex:1" data-act="rerecord"' + id + '>' + ic('mic', 'ic--s') + ' 다시 녹음</button><button class="btn btn--danger btn--sm" style="flex:1" data-act="delete-ask" data-id="' + w.id + '">' + ic('trash', 'ic--s') + ' 삭제</button></div></main></div>';
  };

  S.player = function (st) {
    const w = st.wishes.find(x => x.id === st.currentWish) || st.wishes[0];
    if (!w) return noWish('우주 플레이어');
    const next = st.wishes.find(x => x.status === 'playing' && x.id !== w.id);
    const sleep = st.settings.sleep, mins = st.settings.sleepMin;
    const bgm = st.settings.bgm;
    const chipS = (v, l, i) => '<button class="chip chip--cosmos' + (v === (sleep ? mins : 0) ? ' is-on' : '') + '" data-set="sleep" data-val="' + v + '">' + (i ? ic(i) : '') + ' ' + l + '</button>';
    const chipB = (v, l, i) => '<button class="chip chip--cosmos' + (bgm === v ? ' is-on' : '') + '" data-set="settings.bgm" data-val="' + v + '">' + ic(i) + ' ' + l + '</button>';
    return '<div class="screen" style="background:var(--cosmos)">' + stars(34) +
      '<header class="appbar" style="color:var(--cosmos-ink);position:relative"><button class="iconbtn btn--cosmos" style="border-color:rgba(255,255,255,.18);background:rgba(255,255,255,.1);color:#fff" data-act="back" aria-label="닫기">' + ic('chevD') + '</button><div style="flex:1;text-align:center"><div class="eyebrow" style="color:var(--cosmos-muted)">우주 플레이어</div></div><span class="pill pill--cosmos">' + ic('volx', 'ic--xs') + ' 무가청</span></header>' +
      '<main class="content content--cosmos content--center" style="justify-content:center;gap:14px;position:relative;background:transparent">' +
      '<div class="genie-wrap genie-wrap--sm">' + genie(sleep ? 'sleep' : st.playing ? 'idle' : 'sleep') + '</div>' +
      '<div class="cosmos-count" id="cosmosCount">' + fmt(st.todayPlays) + '</div><div class="cap" style="color:var(--cosmos-muted)">오늘 우주에 전달된 소원 · 목표 ' + fmt(st.goal) + '</div>' +
      '<p class="quote" style="color:#fff;text-align:center;font-size:18px">"' + w.text + '"</p>' + wave(30, 5, st.playing ? 'wave--cosmos' : 'wave--cosmos', 40) +
      '<div class="ticker' + (st.playing ? '' : ' is-paused') + '" aria-label="하루 10,800번 쓰기"><div class="ticker-track"><span>' + w.text + '</span><span aria-hidden="true">' + w.text + '</span></div><div class="ticker-cap">하루 10,800번 쓰기 · 소리 없이 글로도 지나가요</div></div>' +
      '<div class="chips" style="justify-content:center">' + chipS(30, '30분 후 종료', 'moon') + chipS(60, '1시간') + chipS(0, '끄지 않기') + '</div>' +
      (st.sleepUntil ? '<p class="cap" style="color:var(--cosmos-muted);text-align:center;margin:0">' + hhmm(st.sleepUntil) + '에 재생을 멈춰요</p>' : '') +
      '<div class="chips" style="justify-content:center">' + chipB('none', '배경음 없음', 'music') + chipB('rain', '빗소리', 'rain') + chipB('waves', '파도', 'waves') + '</div></main>' +
      '<div class="cta" style="background:transparent;position:relative"><div class="pctrl"><button class="side" data-act="prev" aria-label="이전 소원">' + ic('skipB') + '</button><button class="big" data-act="toggle-play" aria-label="' + (st.playing ? '일시정지' : '재생') + '">' + ic(st.playing ? 'pause' : 'play') + '</button><button class="side" data-act="next" aria-label="다음 소원">' + ic('skipF') + '</button></div>' +
      '<p class="cap" style="text-align:center;color:var(--cosmos-muted)">' + st.wishes.filter(x => x.status === 'playing').length + '개 소원 순환 중' + (next ? ' · 다음: ' + next.title : '') + ' · 화면을 꺼도 계속돼요</p></div></div>';
  };

  S.unlock = function (st) {
    const a = st.ads, left = a.need - a.watched;
    const dots = '<div class="dots" style="justify-content:flex-start" aria-label="광고 ' + a.watched + '/' + a.need + '">' + [0, 1, 2].map(i => '<i class="' + (i < a.watched ? 'is-on' : '') + '"></i>').join('') + '</div>';
    return '<div class="screen">' + appbar({ back: true, title: '소원 슬롯 열기', right: closeBtn }) +
      '<main class="content" style="gap:12px">' +
      '<div class="genie-row">' + genie('coach') + '<div class="bubble bubble--left">슬롯이 가득 찼어요. 셋 중 편한 걸로 열어요. <b>어떤 방법이든 전달 횟수는 똑같아요.</b></div></div>' +
      '<div class="card card--selected"><div class="card-head"><span class="row-ic">' + ic('ad') + '</span><div class="row-main"><div class="row-title">광고 3개 보고 1개 무료</div><div class="row-sub">15초 광고 · 하루 1개까지</div></div><span class="pill pill--accent">' + a.watched + '/' + a.need + '</span></div>' + dots +
      '<button class="btn btn--primary btn--sm" style="width:100%" data-act="watch-ad">' + ic('play', 'ic--xs') + ' 광고 보기 · ' + left + '개 남음</button></div>' +
      '<div class="card card--tap" data-go="paywall"><div class="card-head"><span class="row-ic" style="background:var(--accent);color:#fff">' + ic('sparkle') + '</span><div class="row-main"><div class="row-title">프리미엄 · 슬롯 무제한</div><div class="row-sub">배경음 · 수면 재생 · 광고 없음</div></div><span class="row-val">월 9,900원 ' + ic('chevR', 'ic--s') + '</span></div></div>' +
      '<div class="card card--tap" data-act="buy-single"><div class="card-head"><span class="row-ic" style="background:var(--gold-soft);color:var(--gold-ink)">' + ic('gift') + '</span><div class="row-main"><div class="row-title">단품 · 소원 20개 50,000원</div><div class="row-sub">구독 없이 평생 보관 · 개당 2,500원 · 토스 일시불</div></div>' + chev + '</div></div>' +
      '<p class="cap">18세 미만은 본인인증 후 체험 소원 1개가 무료예요. <button class="link" data-go="verify18">인증하기</button></p></main></div>';
  };

  /* 성장 화면의 광장 미리보기 한 줄. 글이 하나도 없을 수 있고(운영자가 모두 지움·숨김), 남이 쓴 글이므로 글자로만 넣는다.
     서버 번호도 없고 내 글도 아닌 글은 앱에 처음 들어 있는 보기 글이다 → 「예시」라고 밝힌다 */
  function clubTeaser(st) {
    const rep = (st.sns && Array.isArray(st.sns.reported)) ? st.sns.reported : [];
    const c = (Array.isArray(st.club) ? st.club : []).filter(x => x && typeof x.text === 'string' && x.text && !x.hid && !(x.sid > 0 && rep.indexOf(x.sid) >= 0))[0];
    if (!c) return '<div class="card card--soft card--tap" data-go="sns"><div class="label">광장</div><p class="body">아직 올라온 이야기가 없어요. 첫 글을 남겨 보세요.</p><span class="link">광장 가기 ' + ic('chevR', 'ic--xs') + '</span></div>';
    const me = !!c.mine || c.nick === '나', sample = c.sample === true || (c.sample == null && !(c.sid > 0) && !me && !c.ref);
    return '<div class="card card--soft card--tap" data-go="club"><div class="label">소원클럽 후기' + (sample ? ' · 예시' : '') + '</div><p class="body">"' + escHtml(c.text.split('.')[0]) + '" — ' + escHtml(me ? '나' : c.nick) + '</p><span class="link">후기 더 보기 ' + ic('chevR', 'ic--xs') + '</span></div>';
  }

  S.growth = function (st) {
    const sum = st.week.values.reduce((a, b) => a + b, 0);
    const done = st.wishes.find(w => w.status === 'done');
    return '<div class="screen">' + appbar({ title: '성장', eyebrow: '습관과 성취', right: '<button class="iconbtn" aria-label="공유" data-act="share">' + ic('share') + '</button>' }) + subnav('growth') +
      '<main class="content" style="gap:12px">' +
      '<div class="card"><div class="section-head"><h3 class="h3">이번 주 재생 리포트</h3><span class="pill pill--accent">주 ' + fmt(sum) + '번</span></div>' + bars(st.week.values, st.week.labels, st.week.today) + '<span class="cap">일 평균 ' + fmt(sum / 7) + '번 · 지난주보다 12% 늘었어요</span></div>' +
      '<div class="stats"><div class="card"><span class="num num--md">' + fmt(st.totalPlays) + '</span><span class="cap">누적 전달</span></div><div class="card"><span class="num num--md">' + st.bestStreak + '일</span><span class="cap">최장 스트릭</span></div><div class="card"><span class="num num--md">' + st.achievedCount + '개</span><span class="cap">이룬 소원</span></div></div>' +
      '<div class="card card--gold card--tap" data-go="challenge"><div class="card-head"><span class="row-ic" style="background:#fff;color:var(--gold-ink)">' + ic('trophy') + '</span><div class="row-main"><div class="row-title">66일 습관 챌린지</div><div class="row-sub" style="color:var(--gold-ink)">' + st.challenge.day + '일째 · D-' + (66 - st.challenge.day) + ' · 완주 시 ' + (FREE ? '성취 배지' : '프리미엄 1개월') + '</div></div>' + ic('chevR', 'ic--s') + '</div><div class="bar bar--gold"><i style="width:' + Math.round(st.challenge.day / 66 * 100) + '%"></i></div></div>' +
      '<div class="card card--tap" data-go="wishdetail" data-id="' + (done ? done.id : 5) + '"><div class="card-head"><span class="row-ic">' + ic('sparkle') + '</span><div class="row-main"><div class="row-title">이루어진 소원 ' + st.achievedCount + '개</div><div class="row-sub">' + (done ? '"' + done.title + '" · ' + done.doneAt + ' 달성 인증' : '첫 소원을 이뤄보세요') + '</div></div>' + ic('chevR', 'ic--s') + '</div></div>' +
      clubTeaser(st) +
      '</main>' + tabbar('growth') + '</div>';
  };

  S.challenge = function (st) {
    const c = st.challenge; let cells = '';
    for (let i = 1; i <= 66; i++) { const cls = i < c.day ? (c.restored.indexOf(i) >= 0 ? 'r' : 'd') : i === c.day ? 't' : ''; cells += '<i class="' + cls + '" title="' + i + '일"></i>'; }
    return '<div class="screen">' + appbar({ back: true, title: '66일 습관 챌린지' }) +
      '<main class="content" style="gap:12px">' +
      '<div class="card card--gold"><div class="section-head"><span class="num num--lg">' + c.day + '<span style="font-size:16px;font-weight:500"> / 66일</span></span><span class="pill pill--gold">D-' + (66 - c.day) + '</span></div><div class="bar bar--gold"><i style="width:' + Math.round(c.day / 66 * 100) + '%"></i></div><p class="cap" style="color:var(--gold-ink)">습관이 자동이 되기까지 평균 66일(UCL 연구). 완주하면 ' + (FREE ? '성취 배지를' : '프리미엄 1개월을') + ' 드려요.</p></div>' +
      '<div class="card"><div class="section-head"><h3 class="h3">66일 지도</h3><span class="cap">복구권 ' + c.restoreLeft + '개 남음</span></div><div class="cal" role="img" aria-label="66일 달력">' + cells + '</div>' +
      '<div class="legend"><span><i class="d"></i>성공</span><span><i class="t"></i>오늘</span><span><i class="m"></i>놓침</span><span><i class="r"></i>복구</span></div></div>' +
      '<div class="list list--card">' +
      row('check', '하루 450번(1시간) 이상 전달', '오늘 ' + fmt(st.todayPlays) + '번 · 조건 달성', '<span class="pill pill--green">완료</span>') +
      row('refresh', '놓친 날 복구권', '주 1회 · 다음 날 900번 이상 재생하면 복구', '<span class="row-val">' + c.restoreLeft + '개</span>') +
      row('gift', '완주 보상', FREE ? '성취 배지' : '프리미엄 1개월 + 성취 배지', '') + '</div>' +
      '<div class="genie-row">' + genie('cheer') + '<div class="bubble bubble--left">21일이면 이미 습관의 문턱을 넘었어요. 나머지는 제가 매일 깨워드릴게요.</div></div></main>' +
      '<div class="cta"><button class="btn btn--primary" data-go="home">오늘 재생 이어가기</button></div></div>';
  };

  S.achieved = function (st) {
    const w = st.wishes.find(x => x.id === st.detailId) || st.wishes[0];
    if (!w) return noWish('소원 달성 인증');
    const photo = (st.photos || {})[w.id];                // 이 기기에서 고른 인증 사진 (작게 줄인 JPEG)
    return '<div class="screen">' + appbar({ back: true, title: '소원 달성 인증', right: closeBtn }) +
      '<main class="content content--center" style="gap:12px">' +
      '<div class="genie-wrap genie-wrap--sm"><div class="bubble">주인님, 해냈어요! 우주가 <b>' + fmt(w.total) + '번</b> 들은 소원이에요.</div>' + genie('cheer') + '</div>' +
      '<h1 class="h1">"' + w.title + '"' + josa(w.title, '이/가') + ' 이루어졌어요</h1>' +
      '<div class="chips" style="justify-content:center"><span class="pill pill--outline">' + w.days + '일 재생</span><span class="pill pill--outline">' + fmt(w.total) + '번 전달</span><span class="pill pill--outline">' + w.started + ' 시작</span></div>' +
      '<label class="card card--soft card--tap" style="width:100%;align-items:center;gap:4px;border:1.5px dashed var(--line)">' + (photo ? '<img class="proof-photo" src="' + photo + '" alt="인증 사진">' : ic('image')) + '<span class="body">' + (photo ? '사진 바꾸기' : '사진 추가 (선택)') + '</span><span class="cap">인증 사진은 소원클럽에 흐리게 표시돼요</span><input type="file" accept="image/*" data-photo="' + w.id + '" hidden></label>' +
      '<div class="field" style="width:100%;text-align:left"><label for="reviewText">한 줄 후기</label><textarea class="textarea" id="reviewText" style="min-height:84px;font-size:15px" placeholder="예: 66일 완주하고 2주 뒤에 밀린 정산금이 들어왔어요"></textarea></div>' +
      '<div class="seg" style="width:100%"><button class="' + (st.shareClub !== false ? 'is-on' : '') + '" data-set="shareClub" data-val="1">소원클럽에 공개</button><button class="' + (st.shareClub === false ? 'is-on' : '') + '" data-set="shareClub" data-val="0">나만 보기</button></div>' +
      '<div class="row" style="width:100%;border:0;padding:4px 0"><span class="row-ic">' + ic('mic') + '</span><div class="row-main" style="text-align:left"><div class="row-title">성취 보관함에 녹음 보관</div><div class="row-sub">이룬 소원의 목소리를 다시 들을 수 있어요</div></div>' + toggle(true, '', '성취 보관') + '</div></main>' +
      '<div class="cta"><button class="btn btn--gold" data-act="achieve" data-id="' + w.id + '">' + ic('sparkle', 'ic--s') + ' 인증하고 소원클럽에 공유</button></div></div>';
  };

  const escHtml = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  S.club = function (st) {
    const f = st.clubFilter || 'all';
    const cs = st.clubStats;                                  // 서버에서 받은 숫자 (없으면 샘플 숫자)
    const chip = (k, l) => '<button class="chip' + (f === k ? ' is-on' : '') + '" data-set="clubFilter" data-val="' + k + '">' + l + '</button>';
    const cards = st.club.filter(c => f === 'all' || c.cat === f).map((c, i) => '<div class="card">' +
      '<div class="card-head"><span class="row-ic" style="border-radius:50%">' + ic('user') + '</span><div class="row-main"><div class="row-title">' + c.nick + ' <span class="pill pill--accent" style="height:20px;font-size:10.5px;padding:0 6px">' + CATS[c.cat][0] + '</span></div><div class="row-sub">' + c.days + '일 재생 · ' + fmt(c.plays) + '번 전달</div></div><span class="pill pill--gold">' + ic('sparkle', 'ic--xs') + ' 이룸</span></div>' +
      '<p class="body">"' + escHtml(c.text) + '"</p>' +
      '<div class="section-head"><button class="btn btn--xs btn--outline" data-act="cheer" data-i="' + i + '">' + ic('heart', 'ic--xs') + ' 응원 ' + c.cheers + '</button><button class="btn btn--xs btn--secondary" data-act="club-copy" data-cat="' + c.cat + '">나도 이 소원 녹음하기</button></div></div>').join('');
    return '<div class="screen">' + appbar({ back: true, title: '소원클럽', eyebrow: '이루어진 소원들' }) +
      '<main class="content" style="gap:12px">' +
      '<div class="card card--cosmos"><div class="label" style="color:var(--cosmos-muted)">이번 주 이루어진 소원</div><div class="section-head"><span class="num num--lg" style="color:#fff">' + (cs ? fmt(cs.week) : '128') + '개</span><span class="pill pill--cosmos">' + ic('sparkle', 'ic--xs') + ' 누적 ' + (cs ? fmt(cs.total) : '2,431') + '개</span></div></div>' +
      '<div class="chips chips--scroll">' + chip('all', '전체') + chip('exam', '합격') + chip('interview', '면접') + chip('diet', '다이어트') + chip('money', '돈') + chip('health', '건강') + chip('love', '사랑') + chip('career', '커리어') + '</div>' +
      (cards || '<p class="cap" style="text-align:center;padding:20px">이 분야 후기는 아직 없어요. 첫 번째가 되어보세요.</p>') + '</main></div>';
  };

  S.paywall = function (st) {
    const c = '<span style="color:var(--green-ink)">' + ic('check', 'ic--s') + '</span>', pro = c;
    const rows = [['소원 슬롯', '광고·단품으로 추가', '무제한'], ['무가청 재생', c, pro], ['배경음 (빗소리·파도·우주)', '–', pro], ['수면 재생 · 자동 종료', '–', pro], ['66일 챌린지', c, pro], ['성취 보관함', '1개', '무제한'], ['광고', '있음', '없음']];
    return '<div class="screen">' + appbar({ back: true, title: '알지톡 프리미엄', right: closeBtn }) +
      '<main class="content" style="gap:12px">' +
      '<div class="genie-wrap genie-wrap--sm"><div class="bubble">슬롯 걱정 없이, 잠들 때까지. 프리미엄은 <b>7일 무료</b>로 시작해요.</div>' + genie('cheer') + '</div>' +
      '<div class="card ' + (st.plan === 'year' ? 'card--selected' : 'card--tap') + '" data-set="plan" data-val="year"><div class="card-head"><div class="row-main"><div class="row-title">연간 79,000원</div><div class="row-sub">월 6,583원 · 33% 절약</div></div><span class="pill pill--accent">인기</span></div></div>' +
      '<div class="card ' + (st.plan === 'month' ? 'card--selected' : 'card--tap') + '" data-set="plan" data-val="month"><div class="card-head"><div class="row-main"><div class="row-title">월간 9,900원</div><div class="row-sub">언제든 해지</div></div></div></div>' +
      '<div class="card" style="padding:0;overflow:hidden"><div class="table"><div class="th">기능</div><div class="th">무료</div><div class="th pro">프리미엄</div>' + rows.map(r => '<div>' + r[0] + '</div><div class="muted">' + r[1] + '</div><div class="pro">' + r[2] + '</div>').join('') + '</div></div>' +
      '<div class="card card--soft card--tap" data-act="buy-single"><div class="card-head"><span class="row-ic" style="background:var(--gold-soft);color:var(--gold-ink)">' + ic('gift') + '</span><div class="row-main"><div class="row-title">구독 대신 단품으로</div><div class="row-sub">소원 20개 50,000원 · 평생 보관 · 배경음·수면 재생은 미포함</div></div>' + chev + '</div></div>' +
      '<p class="cap">무료 체험 종료 1일 전에 알려드려요. 체험 후 토스페이먼츠 자동결제(빌링)로 청구되고, 해지는 설정 › 구독 관리에서 언제든.</p></main>' +
      '<div class="cta"><button class="btn btn--primary" data-act="subscribe">' + ic('card', 'ic--s') + ' 7일 무료로 시작 · 카드 등록</button></div></div>';
  };

  S.settings = function (st) {
    const s = st.settings, lang = LANGS.find(l => l[0] === st.user.lang) || LANGS[0];
    const sec = (l, inner) => '<div class="section"><div class="label">' + l + '</div><div class="list list--card">' + inner + '</div></div>';
    return '<div class="screen">' + appbar({ back: true, title: '설정' }) +
      '<main class="content" style="gap:14px">' +
      '<div class="card" style="flex-direction:row;align-items:center;gap:12px"><span class="row-ic" style="width:48px;height:48px;border-radius:50%">' + ic('user') + '</span><div class="row-main"><div class="row-title">' + st.user.name + ' <span class="pill ' + (st.user.premium ? 'pill--accent' : 'pill--muted') + '" style="height:20px;font-size:10.5px;padding:0 6px">' + (FREE ? '무료 · 모든 기능' : st.user.premium ? '프리미엄' : '무료') + '</span></div><div class="row-sub">' + st.user.joined + ' 가입 · 소원 ' + st.wishes.length + '개 · 스트릭 ' + st.streak + '일</div></div>' + (st.user.premium ? '' : '<button class="btn btn--xs btn--secondary" data-go="paywall">프리미엄</button>') + '</div>' +
      sec('재생', row('volx', '기본 무가청 모드', '새 소원에 기본 적용', toggle(s.silent, 'data-set="settings.silent"', '기본 무가청')) + row('waves', '볼륨 · 주파수', (volInfo(s.volume).res ? '지구 공명 구간' : '공명 구간 밖'), '<span class="row-val">' + s.volume + ' · ' + volInfo(s.volume).hzText + ' Hz ' + ic('chevR', 'ic--s') + '</span>', ' data-go="volume"') + row('clock', '재생 시간대', '새 소원 기본값', '<span class="row-val">' + (s.window === 'day' ? '07–23시' : '하루 종일') + ' ' + ic('chevR', 'ic--s') + '</span>', ' data-act="set-window"') + row('music', '배경음', st.user.premium ? '소원마다 따로 고르지 않으면 이 소리' : '프리미엄', '<span class="row-val">' + (BGM_LABEL[s.bgm] || '없음') + ' ' + ic('chevR', 'ic--s') + '</span>', ' data-act="set-bgm"') + row('sun', '재생 시작 알림', '', '<span class="row-val">' + s.reminder + ' ' + ic('chevR', 'ic--s') + '</span>', ' data-go="reminder"')) +
      sec('알림', row('bell', '스트릭 위험 알림', '21:00까지 450번 미만이면 알려요', toggle(s.streakAlert, 'data-set="settings.streakAlert"', '스트릭 위험 알림')) + row('trophy', '챌린지 리마인더', '', toggle(s.challengeAlert, 'data-set="settings.challengeAlert"', '챌린지 리마인더'))) +
      sec('언어', row('globe', '앱 언어', st.user.autoLang ? '기기 언어 자동 적용' : '직접 선택', '<span class="row-val">' + lang[1] + ' ' + ic('chevR', 'ic--s') + '</span>', ' data-go="language"')) +
      (FREE ? '' : sec('결제', row('card', '구독 관리', st.user.premium ? ((st.orders || []).find(o => o.kind === 'sub') ? '다음 결제 ' + (st.orders || []).find(o => o.kind === 'sub').next : '프리미엄 이용 중') : '무료 플랜', chev, ' data-go="paywall"') + row('gift', '단품 소원권', '', '<span class="row-val">' + Math.max(0, st.slots.owned - st.slots.used) + '개 남음</span>') + (st.orders && st.orders.length ? row('clock', '결제 이력', '최근 ' + st.orders[0].name + ' · ' + fmt(st.orders[0].amount) + '원', chev, ' data-go="paydone"') : row('clock', '결제 이력', '아직 결제 내역이 없어요', '')))) +
      sec('소원 도구', row('edit', '꿈 로드맵', '씨앗 → 자아 → 의지 → 행동, 녹음 전에 정리', chev, ' data-go="roadmap"') + row('phone', '행운의 전화번호', '생년월일 수리로 번호 추천 · 내 번호 검사', chev, ' data-go="numbers"') + row('waves', '볼륨 · 주파수', '7.83 Hz 공명 구간 맞추기', chev, ' data-go="volume"')) +
      (FREE ? '' : sec('스토어', row('book', '전자책', (st.library || []).length ? '구매한 책 ' + st.library.length + '권 · 내 서재' : '알지톡 출판사 전자책', '<span class="row-val">' + ((st.library || []).length ? '서재' : '책방') + ' ' + ic('chevR', 'ic--s') + '</span>', ' data-go="' + ((st.library || []).length ? 'library' : 'store') + '"'))) +
      sec('지원', row('info', '알지톡의 원리 · FAQ', '왜 7.83 Hz인지, 10,800번은 어떻게 나오는지', chev, ' data-go="faq"') + linkRow('headset', '문의하기', COMPANY.supportEmail, COMPANY.supportEmail && 'mailto:' + COMPANY.supportEmail + '?subject=' + encodeURIComponent('알지톡 문의')) + linkRow('video', '유튜브 채널', COMPANY.youtubeUrl && '알지톡 채널', COMPANY.youtubeUrl)) +
      (FREE ? '' : sec('가족 · 매니저', row('users', '가족 응원', st.family.linked.length ? st.family.linked[0].name + ' 연결됨 · 응원 소원 ' + st.family.cheers.length + '개 재생 중' : '자녀·가족에게 응원 소원 보내기', chev, ' data-go="family"') + row('wallet', '알지 매니저', st.user.manager ? '활성 구독자 ' + st.manager.active + '명 · 이번 달 정산 ' + fmt(st.manager.payout) + '원' : '구독자를 늘리면 매달 정산 · 신청하기', chev, ' data-go="' + (st.user.manager ? 'manager' : 'managerapply') + '"'))) +
      sec('정보', '<div class="row"><span class="row-ic" style="background:var(--cosmos);color:#fff">' + logo('logo--row') + '</span><div class="row-main"><div class="row-title">(주)알라딘톡 · 빅토리악수</div><div class="row-sub">전세계인 모두가 자신이 하는 일에서 승리하라 · aladintalk.com</div></div></div>' + (COMPANY.biz && COMPANY.biz.length ? row('building', '사업자정보', '', chev, ' data-act="biz-info"') : soonRow('building', '사업자정보')) +
      (FREE || COMPANY.termsUrl || COMPANY.privacyUrl ? row('info', '이용약관 · 개인정보처리방침', '', chev, ' data-act="terms"') : soonRow('info', '이용약관 · 개인정보처리방침')) + row('sparkle', '버전', '', '<span class="row-val">' + escHtml(window.AT_VERSION || '0.12.0') + '</span>') + (window.ATSync ? row('refresh', '서버 동기화', escHtml(window.ATSync.label()), '') : '')) +
      '<button class="btn btn--danger" data-act="reset">' + (window.AT_APP ? '모든 데이터 지우기' : '프로토타입 데이터 초기화') + '</button><div style="height:8px"></div></main></div>';
  };

  /* 22 가족 응원 — 보호자가 자녀 플레이리스트에 응원 소원을 넣는다. 자녀의 소원 내용은 보호자에게 보이지 않는다. */
  S.family = function (st) {
    const f = st.family;
    const linked = f.linked.map(l => '<div class="row"><span class="row-ic" style="border-radius:50%">' + ic('user') + '</span><div class="row-main"><div class="row-title">' + l.name + ' <span class="pill pill--accent" style="height:20px;font-size:10.5px;padding:0 6px">' + l.role + '</span></div><div class="row-sub">' + l.since + ' 연결 · 오늘 ' + fmt(l.plays) + '번 전달 중</div></div><span class="pill pill--green">' + ic('check', 'ic--xs') + ' 연결됨</span></div>').join('');
    const cheers = f.cheers.map((c, i) => '<div class="card"><div class="card-head">' + (c.status === 'paused' ? '<span class="pill pill--muted">' + ic('pause', 'ic--xs') + ' 일시정지됨</span>' : '<span class="pill pill--green">' + ic('play', 'ic--xs') + ' 자녀 플레이리스트에서 재생 중</span>') + '<span class="cap">' + c.days + '일째</span></div><p class="quote">"' + c.text + '"</p><div class="section-head"><span class="cap">누적 ' + fmt(c.total) + '번 · 무가청</span><button class="btn btn--xs btn--secondary" data-act="cheer-toggle" data-i="' + i + '">' + (c.status === 'paused' ? '다시 켜기' : '일시정지') + '</button></div></div>').join('');
    return '<div class="screen">' + appbar({ back: true, title: '가족 응원', eyebrow: '응원 소원 · 가족 플레이리스트' }) +
      '<main class="content" style="gap:12px">' +
      '<div class="genie-row">' + genie('coach') + '<div class="bubble bubble--left">주인님 목소리가 자녀의 하루에 <b>10,800번</b> 들어가요. 소원이 아니라 <b>응원</b>을 녹음해요.</div></div>' +
      '<div class="list list--card">' + (linked || '<p class="cap" style="padding:14px 0">아직 연결된 가족이 없어요.</p>') + '</div>' +
      '<div class="section-head"><h3 class="h3">내가 보낸 응원 소원</h3><span class="cap">' + f.cheers.length + '개</span></div>' + cheers +
      '<button class="btn btn--primary" data-act="family-record">' + ic('mic', 'ic--s') + ' 응원 소원 녹음하기</button>' +
      '<div class="card card--soft"><div class="card-head"><span class="row-ic">' + ic('link') + '</span><div class="row-main"><div class="row-title">가족 초대 코드</div><div class="row-sub">자녀 앱 설정 › 가족 응원에서 입력 · 자녀가 수락해야 연결돼요</div></div></div><div class="section-head"><span class="num" style="font-size:20px;letter-spacing:.06em;white-space:nowrap">' + f.code + '</span><button class="btn btn--xs btn--outline" data-act="copy-code" data-val="' + f.code + '">' + ic('copy', 'ic--xs') + ' 복사</button></div></div>' +
      '<div class="card card--gold" style="flex-direction:row;align-items:center;gap:12px"><span class="row-ic" style="background:#fff;color:var(--gold-ink)">' + ic('shield') + '</span><div class="row-main"><div class="row-title">자녀의 소원은 보이지 않아요</div><div class="row-sub" style="color:var(--gold-ink)">보호자는 응원 소원의 재생 통계만 봐요. 만 14세 미만은 보호자 동의로 가입돼요.</div></div></div>' +
      '</main></div>';
  };

  /* 23 매니저 신청 — 구 앱 '매니저신청'을 추천 수익 프로그램 신청으로 */
  S.managerapply = function (st) {
    const m = st.manager, ch = st.mgrChannel || 'youtube';
    const chip = (k, l, i) => '<button class="chip' + (ch === k ? ' is-on' : '') + '" data-set="mgrChannel" data-val="' + k + '">' + ic(i) + ' ' + l + '</button>';
    return '<div class="screen">' + appbar({ back: true, title: '알지 매니저 신청', eyebrow: '구독자를 늘리면 매달 정산' }) +
      '<main class="content" style="gap:12px">' +
      '<div class="card card--cosmos"><div class="label" style="color:var(--cosmos-muted)">추천한 구독자가 구독을 유지하는 동안, 매달</div><div class="section-head"><span class="num num--lg" style="color:#fff">' + fmt(m.perMonth) + '원<span style="font-size:14px;font-weight:500;color:var(--cosmos-muted)"> / 구독자 · 월</span></span><span class="pill pill--cosmos">가칭</span></div><p class="cap" style="color:var(--cosmos-muted)">월 9,900원 구독 → 스토어 수수료 제외 순매출 6,930원 × 30%. 일회성이 아니라 <b style="color:#fff">유지되는 동안 계속</b> 쌓여요.</p></div>' +
      '<div class="card"><div class="section-head"><h3 class="h3">등급별 정산율</h3><span class="cap">활성 구독자 기준</span></div>' +
      '<div class="tiers"><div class="tier"><b>Lv.1</b><span>1–29명</span><em>25%</em></div><div class="tier is-on"><b>Lv.2</b><span>30–99명</span><em>30%</em></div><div class="tier"><b>Lv.3</b><span>100명+</span><em>35%</em></div></div>' +
      '<p class="cap">예: 활성 구독자 50명 × ' + fmt(m.perMonth) + '원 = 월 ' + fmt(m.perMonth * 50) + '원. 평균 8개월 유지 가정 시 구독자 1명당 ' + fmt(m.perMonth * 8) + '원.</p></div>' +
      '<div class="list list--card">' + row('check', '직접 추천 1단계만 정산', '하위 매니저 모집 수당 없음 (다단계 해당 안 됨)', '') + row('calendar', '매월 10일 정산', '최소 정산액 30,000원 · 세금계산서/원천징수', '') + row('link', '전용 추천 코드 · 링크', '가입 즉시 발급, 유튜브·블로그·강의에 붙여요', '') + '</div>' +
      '<div class="field"><label for="mgrName">이름</label><input class="input" id="mgrName" placeholder="홍길동"></div>' +
      '<div class="field"><label for="mgrPhone">연락처</label><input class="input" id="mgrPhone" inputmode="tel" placeholder="010-0000-0000"></div>' +
      '<div class="field"><label>주요 활동 채널</label><div class="chips">' + chip('youtube', '유튜브', 'video') + chip('insta', '인스타·블로그', 'image') + chip('class', '오프라인 강의', 'users') + chip('etc', '기타', 'edit') + '</div></div>' +
      '<p class="cap">신청 후 1–2일 안에 심사 결과를 알려드려요. 이용약관의 매니저 조항에 동의하게 돼요.</p></main>' +
      '<div class="cta"><button class="btn btn--primary" data-act="mgr-apply">매니저 신청하기</button></div></div>';
  };

  /* 24 알지 매니저 대시보드 — LTV 구조: 월 구독 유지 × 정산율 */
  S.manager = function (st) {
    const m = st.manager;
    const recent = m.recent.map(r => '<div class="row"><span class="row-ic" style="border-radius:50%">' + ic('user') + '</span><div class="row-main"><div class="row-title">' + r[0] + ' <span class="pill pill--accent" style="height:20px;font-size:10.5px;padding:0 6px">' + r[1] + '</span></div><div class="row-sub">' + r[2] + ' 구독 시작 · 매달 ' + fmt(r[1] === '연간' ? m.perYear : m.perMonth) + '원</div></div></div>').join('');
    return '<div class="screen">' + appbar({ back: true, title: '알지 매니저', eyebrow: 'Lv.' + m.level + ' · 정산율 ' + m.rate + '%', right: '<button class="iconbtn" aria-label="정산 내역" data-act="payouts">' + ic('wallet') + '</button>' }) +
      '<main class="content" style="gap:12px">' +
      '<div class="card card--cosmos"><div class="label" style="color:var(--cosmos-muted)">이번 달 예상 정산 · ' + m.nextPayout + ' 지급</div><div class="section-head"><span class="num num--lg" style="color:#fff">' + fmt(m.payout) + '원</span><span class="pill pill--cosmos">' + ic('trend', 'ic--xs') + ' +' + m.newThisMonth + '명</span></div><p class="cap" style="color:var(--cosmos-muted)">활성 구독자 ' + m.active + '명이 유지되는 동안 매달 반복돼요</p></div>' +
      '<div class="stats"><div class="card"><span class="num num--md">' + m.active + '명</span><span class="cap">활성 구독자</span></div><div class="card"><span class="num num--md">' + m.retention + '%</span><span class="cap">3개월 유지율</span></div><div class="card"><span class="num num--md">' + fmt(m.active * m.perMonth * 8 / 10000) + '만</span><span class="cap">8개월 예상 수익</span></div></div>' +
      '<div class="card"><div class="section-head"><h3 class="h3">다음 등급까지</h3><span class="cap">Lv.3 · 100명 · 35%</span></div><div class="bar"><i style="width:' + Math.round(m.active / 100 * 100) + '%"></i></div><span class="cap">' + (100 - m.active) + '명 더 모으면 정산율이 30% → 35%로 올라요</span></div>' +
      '<div class="card card--accent"><div class="card-head"><span class="row-ic" style="background:var(--accent);color:#fff">' + ic('link') + '</span><div class="row-main"><div class="row-title">내 추천 코드</div><div class="row-sub">가입 시 입력 또는 링크로 바로 연결</div></div></div><div class="section-head" style="flex-wrap:wrap;gap:8px"><span class="num" style="font-size:20px;letter-spacing:.06em;white-space:nowrap">' + m.code + '</span><div class="btn-row" style="width:auto;flex:none"><button class="btn btn--xs btn--outline" style="white-space:nowrap" data-act="copy-code" data-val="' + m.code + '">' + ic('copy', 'ic--xs') + ' 복사</button><button class="btn btn--xs btn--primary" style="white-space:nowrap" data-act="share">' + ic('share', 'ic--xs') + ' 공유</button></div></div></div>' +
      '<div class="section-head"><h3 class="h3">최근 구독 시작</h3><span class="cap">이번 달 +' + m.newThisMonth + ' · 해지 ' + m.churned + '</span></div><div class="list list--card">' + recent + '</div>' +
      '<p class="cap">정산액 = 활성 구독자 × 월 환산 순매출(월간 6,930원 · 연간 4,608원) × 정산율. 모든 금액은 가칭·샘플이에요.</p></main></div>';
  };

  /* 26 볼륨 · 주파수 — 알지톡 볼륨(0~-20) ↔ 일반 단위(%·dB) ↔ Hz 환산이 한 화면에서 연동 */
  S.volume = function (st) {
    const vi = volInfo(st.settings.volume), unit = st.volUnit || 'hz';
    const big = unit === 'hz' ? vi.hzText + '<span class="unit">Hz</span>' : unit === 'pct' ? vi.pct + '<span class="unit">%</span>' : vi.db + '<span class="unit">dB</span>';
    const seg = ['hz', 'Hz', 'pct', '일반 %', 'db', 'dB'];
    const segHtml = '<div class="seg" style="width:100%">' + [0, 2, 4].map(i => '<button class="' + (unit === seg[i] ? 'is-on' : '') + '" data-set="volUnit" data-val="' + seg[i] + '">' + seg[i + 1] + '</button>').join('') + '</div>';
    const ticks = []; for (let v = VOL_MAX; v >= VOL_MIN; v--) { const t = volInfo(v); ticks.push('<i class="' + (t.res ? 'res' : '') + (v === vi.v ? ' cur' : '') + '" title="볼륨 ' + v + ' · ' + t.hzText + ' Hz"></i>'); }
    const preset = (v, l) => { const t = volInfo(v); return '<button class="chip' + (vi.v === v ? ' is-on' : '') + '" data-set="settings.volume" data-val="' + v + '">' + l + ' · ' + t.hzText + ' Hz</button>'; };
    const rows = [0, -6, -12, -13, -20].map(v => { const t = volInfo(v); return '<div' + (t.res ? ' class="res"' : '') + '>' + v + (t.res ? ' ★' : '') + '</div><div>' + t.pct + '% · ' + t.db + ' dB</div><div>' + t.hzText + ' Hz' + (t.res ? ' · 공명' : v === 0 ? ' · 기준' : '') + '</div>'; }).join('');
    return '<div class="screen">' + appbar({ back: true, title: '볼륨 · 주파수', eyebrow: '무가청 재생 설정', right: closeBtn }) +
      '<main class="content" style="gap:12px">' +
      '<div class="card card--cosmos" style="align-items:center;text-align:center;gap:6px"><div class="label" style="color:var(--cosmos-muted)">지금 재생 주파수 환산</div><div class="hz-big">' + big + '</div>' +
      (vi.res ? '<span class="pill pill--cosmos">' + ic('waves', 'ic--xs') + ' ' + RESONANCE.label + ' 7.83 Hz 구간</span>' : '<span class="pill pill--cosmos" style="opacity:.8">' + ic('info', 'ic--xs') + ' 공명 구간 밖 · -12로 맞춰보세요</span>') +
      '<p class="cap" style="color:var(--cosmos-muted)">알지톡 볼륨 ' + vi.v + ' · 일반 볼륨 ' + vi.pct + '% (' + vi.db + ' dB) · ' + vi.hzText + ' Hz</p></div>' +
      segHtml +
      '<div class="card"><div class="section-head"><h3 class="h3">알지톡 볼륨</h3><span class="cap">0 = 19.9 Hz · -20 = 최저</span></div>' +
      '<div class="stepper"><button class="btn btn--outline" data-act="vol-dec" aria-label="볼륨 내리기"' + (vi.v <= VOL_MIN ? ' disabled' : '') + '>−</button><div class="stepper-val"><b>' + vi.v + '</b><span>' + vi.hzText + ' Hz</span></div><button class="btn btn--outline" data-act="vol-inc" aria-label="볼륨 올리기"' + (vi.v >= VOL_MAX ? ' disabled' : '') + '>+</button></div>' +
      '<div class="volscale" role="img" aria-label="볼륨 눈금 0부터 -20, 공명 구간 -12에서 -13">' + ticks.join('') + '</div><div class="section-head"><span class="cap">0 · 19.9 Hz</span><span class="cap" style="color:var(--accent);font-weight:600">-12 ~ -13 · 7.83 Hz</span><span class="cap">-20</span></div></div>' +
      '<div class="chips chips--scroll">' + preset(0, '0 기준') + preset(-6, '-6') + preset(-12, '-12 공명') + preset(-13, '-13 공명') + preset(-20, '-20 최저') + '</div>' +
      '<div class="genie-row">' + genie(vi.res ? 'cheer' : 'coach') + '<div class="bubble bubble--left">' + (vi.res ? '딱 맞았어요. 이 볼륨이면 제가 <b>7.83 Hz</b>로 우주에 보내요. 들리지 않아도 전달 횟수는 똑같이 쌓여요.' : '소리를 줄이는 게 아니라 <b>주파수를 맞추는</b> 거예요. -12에 두면 지구 공명 구간이에요.') + '</div></div>' +
      '<div class="card" style="padding:0;overflow:hidden"><div class="table table--3"><div class="th">알지톡 볼륨</div><div class="th">일반 단위</div><div class="th">주파수</div>' + rows + '</div></div>' +
      '<p class="cap">환산표는 알지톡 기준이에요. 기기 볼륨과 별개로 앱 안에서만 적용되고, 새 소원과 재생 중인 소원 모두에 바로 반영돼요. <button class="link" data-go="faq">왜 7.83 Hz인가요?</button></p></main>' +
      '<div class="cta"><button class="btn btn--primary" data-act="vol-apply">이 볼륨으로 재생 · ' + vi.v + ' (' + vi.hzText + ' Hz)</button></div></div>';
  };

  /* 27 FAQ — 알지톡의 원리. 아코디언, 정적 렌더(설계서·캔버스)에서는 전부 펼침 */
  S.faq = function (st) {
    const open = st.faqOpen;
    const items = FAQ.map((f, i) => { const on = open === 'all' || open === i; return '<div class="faq' + (on ? ' is-open' : '') + '"><button class="faq-q" data-act="faq-toggle" data-i="' + i + '" aria-expanded="' + (on ? 'true' : 'false') + '"><span>' + f[0] + '</span>' + ic('chevD', 'ic--s') + '</button>' + (on ? '<div class="faq-a">' + f[1] + '</div>' : '') + '</div>'; }).join('');
    return '<div class="screen">' + appbar({ back: true, title: '알지톡의 원리', eyebrow: '자주 묻는 질문' }) +
      '<main class="content" style="gap:12px">' +
      '<div class="card card--cosmos"><div class="label" style="color:var(--cosmos-muted)">한 줄 요약</div><p class="quote" style="color:#fff">하루 86,400초 ÷ 8초 = 10,800번. 소리 0 이하, 7.83 Hz로.</p><p class="cap" style="color:var(--cosmos-muted)">볼륨 0 = 19.9 Hz · 볼륨 -12 ~ -13 = 7.83 Hz 지구 공명 구간</p></div>' +
      '<div class="genie-row">' + genie('coach') + '<div class="bubble bubble--left">궁금한 걸 눌러보세요. 숫자는 전부 계산식 그대로예요.</div></div>' +
      '<div class="list list--card">' + items + '</div>' +
      '<div class="btn-row"><button class="btn btn--outline btn--sm" style="flex:1" data-go="volume">' + ic('waves', 'ic--s') + ' 볼륨 · 주파수</button><button class="btn btn--outline btn--sm" style="flex:1" data-go="onboarding2">' + ic('book', 'ic--s') + ' 작동 원리 3단계</button></div>' +
      '<p class="cap">더 궁금하면 설정 › 문의하기로 보내주세요. 답변은 알지가 아니라 사람이 해요.</p></main></div>';
  };

  S.language = function (st) {
    const q = (st.langQuery || '').toLowerCase();
    const list = LANGS.filter(l => !q || l[1].toLowerCase().indexOf(q) >= 0 || l[2].toLowerCase().indexOf(q) >= 0);
    const rows = list.map(l => '<div class="row row--tap" data-act="pick-lang" data-val="' + l[0] + '"><div class="row-main"><div class="row-title">' + l[1] + '</div><div class="row-sub">' + l[2] + (NATIVE_COACH.has(l[0]) ? ' · 알지 코칭 원어 지원' : ' · 코칭 자동 번역') + '</div></div>' + (st.user.lang === l[0] ? '<span class="pill pill--accent">' + ic('check', 'ic--xs') + ' 사용 중</span>' : '') + '</div>').join('');
    return '<div class="screen">' + appbar({ back: true, title: '앱 언어' }) +
      '<main class="content" style="gap:12px">' +
      '<div class="search">' + ic('search') + '<input id="langSearch" type="search" placeholder="언어 이름으로 검색 (예: Español, 日本語)" value="' + (st.langQuery || '') + '" aria-label="언어 검색"></div>' +
      '<div class="card card--soft" style="flex-direction:row;align-items:center;gap:12px"><span class="row-ic">' + ic('globe') + '</span><div class="row-main"><div class="row-title">기기 언어 자동 적용</div><div class="row-sub">지금: 한국어 (대한민국)</div></div>' + toggle(st.user.autoLang, 'data-set="user.autoLang"', '기기 언어 자동 적용') + '</div>' +
      '<div class="section-head"><span class="label">전체 언어 · ' + list.length + '</span><span class="cap">아랍어·히브리어 등은 RTL 자동</span></div>' +
      '<div class="list list--card">' + (rows || '<p class="cap" style="padding:16px 0">검색 결과가 없어요. 영어 이름으로도 찾아보세요.</p>') + '</div>' +
      '<p class="cap">UI는 110개 이상 언어로 자동 번역돼요. 알지의 코칭 문장은 한국어·영어·일본어·중국어·스페인어·아랍어는 원어로, 나머지는 자동 번역으로 제공돼요.</p></main></div>';
  };


  /* ================= v3: 책방 · 토스 결제 · 행운의 전화번호 · 로드맵 ================= */
  const won = n => fmt(n) + '원';
  function bookCover(b, cls) {
    const A = window.AT_ASSETS || {};
    const src = b.coverData || (b.cover && A[b.cover]);
    if (src) return '<img class="cover ' + (cls || '') + '" src="' + src + '" alt="' + b.title + ' 표지">';
    return '<div class="cover cover--txt ' + (cls || '') + '" role="img" aria-label="' + b.title + ' 표지">' + logo('logo--cover') + '<b>' + b.title + '</b><span>' + b.author + '</span></div>';
  }
  function bookStatus(b) { return b.status === 'sale' ? '<span class="pill pill--green">판매중</span>' : b.status === 'soon' ? '<span class="pill pill--muted">입고 예정</span>' : '<span class="pill pill--gold">' + ic('lock', 'ic--xs') + ' 비공개</span>'; }
  const catalog = st => st.catalog || BOOKS;
  const ownedBook = (st, id) => (st.library || []).indexOf(id) >= 0;

  /* 28 알지톡 책방 — 자사 전자책 판매. 관리자(admin.html)에서 등록한 도서가 st.catalog로 들어온다 */
  S.store = function (st) {
    const books = catalog(st).filter(b => b.status !== 'private'), main = books.find(b => b.status === 'sale') || books[0];
    const cards = books.map(b => '<div class="book" data-go="bookdetail" data-book="' + b.id + '" role="button" tabindex="0">' + bookCover(b, 'cover--sm') + '<div class="row-main"><div class="row-title">' + b.title + '</div><div class="row-sub">' + b.author + ' · ' + b.format.split(' · ')[0] + (b.pages ? ' · ' + b.pages + '쪽' : '') + '</div><div class="book-price">' + (b.status === 'soon' ? '<span class="pill pill--muted">입고 예정</span>' : ownedBook(st, b.id) ? '<span class="pill pill--accent">' + ic('check', 'ic--xs') + ' 구매함</span>' : '<b>' + won(b.price) + '</b>' + (b.listPrice > b.price ? '<s>' + won(b.listPrice) + '</s>' : '')) + '</div></div>' + ic('chevR', 'ic--s') + '</div>').join('');
    return '<div class="screen">' + appbar({ back: true, title: '책방', eyebrow: '전자책 스토어', right: '<button class="iconbtn" data-go="library" aria-label="내 서재">' + ic('book') + '</button>' }) +
      '<main class="content" style="gap:12px">' +
      '<div class="card card--cosmos card--tap" style="flex-direction:row;gap:14px;align-items:center" data-go="bookdetail" data-book="' + main.id + '">' + bookCover(main, 'cover--md') + '<div class="row-main" style="gap:6px"><span class="label" style="color:var(--cosmos-muted)">신간 전자책</span><div class="h3" style="color:#fff">' + main.title + '</div><p class="cap" style="color:var(--cosmos-muted)">' + main.sub + '</p><span class="pill pill--cosmos" style="align-self:flex-start">' + (ownedBook(st, main.id) ? '구매함 · 내 서재' : won(main.price) + ' · 전자책') + '</span></div></div>' +
      '<div class="genie-row">' + genie('idle') + '<div class="bubble bubble--left">읽고 싶은 책을 골라요. 결제하면 <b>내 서재</b>에서 바로 읽을 수 있어요.</div></div>' +
      '<div class="section-head"><h3 class="h3">전체 도서</h3><span class="cap">' + books.length + '권</span></div><div class="list list--card">' + cards + '</div>' +
      '<p class="cap">알지톡 출판사의 전자책이에요. 결제는 토스페이먼츠, 구매한 책은 앱·웹 서재에서 기기 3대까지 읽을 수 있어요.</p>' +
      '</main>' + tabbar('') + '</div>';
  };

  /* 29 도서 상세 — 목차 미리보기 + 책 ↔ 앱 기능 연결 + 구매 */
  S.bookdetail = function (st) {
    const b = catalog(st).find(x => x.id === st.bookId) || catalog(st)[0], owned = ownedBook(st, b.id), A = window.AT_ASSETS || {};
    const toc = (b.toc || []).map((t, i) => '<div class="row" style="padding:9px 0"><span class="cap" style="width:20px;flex:none;font-weight:600;color:var(--accent)">' + (i + 1) + '</span><div class="row-main"><div class="row-title" style="font-size:14px">' + t + '</div></div>' + (owned ? '' : i < b.preview ? '<span class="pill pill--green" style="height:22px;font-size:11px">미리보기</span>' : '<span style="color:var(--ink-3)">' + ic('lock', 'ic--xs') + '</span>') + '</div>').join('');
    const cta = owned ? '<button class="btn btn--primary" data-go="reader" data-book="' + b.id + '">' + ic('book', 'ic--s') + ' 내 서재에서 읽기</button>' : b.status === 'soon' ? ((st.restock || {})[b.id] ? '<button class="btn btn--secondary" data-act="restock" data-book="' + b.id + '" aria-pressed="true">' + ic('check', 'ic--s') + ' 입고 알림 켜짐</button>' : '<button class="btn btn--outline" data-act="restock" data-book="' + b.id + '" aria-pressed="false">' + ic('bell', 'ic--s') + ' 입고되면 알려주기</button>') : '<button class="btn btn--primary" data-act="buy-book" data-book="' + b.id + '">' + ic('card', 'ic--s') + ' 전자책 ' + won(b.price) + ' 결제</button>';
    return '<div class="screen">' + appbar({ back: true, title: '도서', right: closeBtn }) +
      '<main class="content" style="gap:12px">' +
      '<div style="display:flex;gap:14px;align-items:flex-start">' + bookCover(b, 'cover--lg') + '<div class="row-main" style="gap:6px"><h1 class="h2">' + b.title + '</h1><p class="cap">' + b.sub + '</p><div class="chips" style="gap:6px">' + bookStatus(b) + '<span class="pill pill--outline">' + b.format + '</span>' + (b.pages ? '<span class="pill pill--outline">' + b.pages + '쪽</span>' : '') + '</div>' + (b.status === 'sale' ? '<div class="book-price" style="margin-top:4px"><b style="font-size:20px">' + won(b.price) + '</b>' + (b.listPrice > b.price ? '<s>' + won(b.listPrice) + '</s><span class="pill pill--red" style="height:20px;font-size:11px;padding:0 6px">' + Math.round((1 - b.price / b.listPrice) * 100) + '%</span>' : '') + '</div>' : '') + '</div></div>' +
      (b.note ? '<div class="card card--gold" style="flex-direction:row;gap:10px;align-items:flex-start"><span class="row-ic" style="background:#fff;color:var(--gold-ink)">' + ic('lock') + '</span><p class="cap" style="color:var(--gold-ink)">' + b.note + '</p></div>' : '') +
      '<div class="card" style="flex-direction:row;gap:12px;align-items:center">' + (A.author ? '<img src="' + A.author + '" alt="저자 사진" style="width:48px;height:48px;border-radius:50%;object-fit:cover;flex:none">' : '<span class="row-ic" style="border-radius:50%">' + ic('user') + '</span>') + '<div class="row-main"><div class="row-title">' + b.author + '</div><div class="row-sub">인생상담가 · 작명가 · (주)알라딘톡 창업가 · 알지톡 출판사</div></div></div>' +
      '<p class="body" style="color:var(--ink-2)">' + (b.desc || '') + '</p>' +
      (toc ? '<div class="card" style="gap:0"><div class="section-head" style="padding-bottom:6px"><h3 class="h3">목차</h3><span class="cap">' + (owned ? '전체 열람' : '미리보기 ' + b.preview + '장') + '</span></div>' + toc + '</div>' : '') +
      '<p class="cap">전자책은 알지톡 앱과 웹(aladintalk.com) 내 서재에서 읽어요. DRM 적용, 기기 3대. 열람 전 7일 환불.</p></main>' +
      '<div class="cta">' + cta + '</div></div>';
  };

  /* 30 내 서재 */
  S.library = function (st) {
    const owned = catalog(st).filter(b => ownedBook(st, b.id)), pct = st.readPct || {};
    const items = owned.map(b => '<div class="book" data-go="reader" data-book="' + b.id + '" role="button" tabindex="0">' + bookCover(b, 'cover--sm') + '<div class="row-main"><div class="row-title">' + b.title + '</div><div class="row-sub">' + b.author + ' · ' + (pct[b.id] ? pct[b.id] + '% 읽음' : '아직 안 읽음') + '</div><div class="bar" style="margin-top:6px"><i style="width:' + (pct[b.id] || 0) + '%"></i></div></div><span class="btn btn--xs btn--secondary">읽기</span></div>').join('');
    return '<div class="screen">' + appbar({ back: true, title: '내 서재', eyebrow: '구매한 전자책 ' + owned.length + '권', right: '<button class="iconbtn" data-go="store" aria-label="책방">' + ic('search') + '</button>' }) +
      '<main class="content" style="gap:12px">' +
      (items ? '<div class="list list--card">' + items + '</div>' : '<div class="card card--soft" style="align-items:center;text-align:center;gap:8px;padding:28px 16px"><span style="color:var(--accent)">' + logo('logo--empty') + '</span><div class="h3">아직 구매한 책이 없어요</div><p class="cap">책방에서 구매한 전자책을 여기서 읽어요</p><button class="btn btn--sm btn--primary" data-go="store">책방 가기</button></div>') +
      '<p class="cap">구매한 책은 앱과 웹(aladintalk.com) 서재에서 이어서 읽어요. 읽은 위치는 기기 간에 동기화돼요.</p></main></div>';
  };

  /* 31 리더 — 전자책 본문. 프로토타입은 저자 원고의 두 장만 샘플로 담았다 */
  const EXCERPT = {
    'b1:0': ['알라딘처럼 나만의 요술램프와 지니를 지니고 있다면 얼마나 좋을까? 만약 당신에게도 요술램프가 주어진다면 당신은 어떤 모습으로 살아갈까!', '요술램프가 있어서 손으로 살살 문지르기만 하면 그 속에서 "펑" 하고 나타나서 소원을 들어주는 지니. 알지톡에 녹음하는 것은 바로 그 램프를 문지르는 일이다.', '꿈을 현실로 바꾸려면 그냥 녹음하기를 시작해야 한다. 망설이고 고민하는 시간에 누군가는 자신의 꿈을 먼저 녹음할 것이기 때문이다. 아무것도 하지 않으면, 아무 일도 일어나지 않는다.'],
    'b1:7': ['조용한 공간에서 긴 호흡을 하며 잡생각을 없애야 한다. 내 소원이 이루어졌을 때 기뻐할 모습을 상상해 본다. 꿈을 단기·중기·장기 기간을 정해서 녹음하도록 한다.', '녹음은 모든 동물들이 잠을 자는 잡음이 없는 시간인 밤 12시~새벽 1시 사이에 녹음한다. 미리 자신의 꿈을 정확하게 한 줄로 써놓고 보면서 녹음하면 된다.', '녹음을 제대로 정확히 했다면, 알지톡의 볼륨을 -12나 -13으로 지정한다. 꿈은 성취가 되면 내 꿈 저장에 저장해 두고, 몇 개나 꿈이 이루어지는지 확인해 본다.']
  };
  S.reader = function (st) {
    const b = catalog(st).find(x => x.id === st.bookId) || catalog(st)[0], ch = +(st.chapter || 0), owned = ownedBook(st, b.id);
    const chips = (b.toc || []).map((t, i) => '<button class="chip' + (ch === i ? ' is-on' : '') + '" data-set="chapter" data-val="' + i + '">' + (i + 1) + '. ' + (t.length > 12 ? t.slice(0, 12) + '…' : t) + (!owned && i >= b.preview ? ' ' + ic('lock', 'ic--xs') : '') + '</button>').join('');
    const locked = !owned && ch >= b.preview, ex = EXCERPT[b.id + ':' + ch];
    const body = locked ? '<div class="card card--soft" style="align-items:center;text-align:center;gap:8px;padding:24px 16px">' + ic('lock') + '<div class="h3">여기부터는 구매 후 읽을 수 있어요</div><p class="cap">미리보기는 ' + b.preview + '장까지</p><button class="btn btn--sm btn--primary" data-act="buy-book" data-book="' + b.id + '">전자책 ' + won(b.price) + ' 결제</button></div>'
      : (ex ? ex.map(p => '<p class="read-p">' + p + '</p>').join('') : '<p class="read-p" style="color:var(--ink-3)">본문은 전자책 파일(EPUB)에서 렌더링돼요. 프로토타입에는 1장과 8장만 샘플로 들어 있어요.</p>');
    return '<div class="screen">' + appbar({ back: true, title: b.title, eyebrow: (b.toc || [])[ch] || '', right: '<button class="iconbtn" aria-label="글자 크기 · ' + ['보통', '크게', '아주 크게'][st.readerSize || 0] + '" data-act="font-size">Aa</button>' }) +
      '<main class="content" style="gap:12px"><div class="chips chips--scroll">' + chips + '</div>' +
      '<div class="read read--s' + (st.readerSize || 0) + '">' + body + '</div>' +
      (!locked && ch === 7 ? '<div class="card card--accent card--tap" style="flex-direction:row;align-items:center;gap:12px" data-go="volume"><span class="row-ic" style="background:var(--accent);color:#fff">' + ic('waves') + '</span><div class="row-main"><div class="row-title">책대로 볼륨 -12로 맞추기</div><div class="row-sub">7.83 Hz 지구 공명 구간</div></div>' + ic('chevR', 'ic--s') + '</div>' : '') +
      '<div class="section-head"><button class="btn btn--sm btn--outline" data-set="chapter" data-val="' + Math.max(0, ch - 1) + '"' + (ch === 0 ? ' disabled' : '') + '>' + ic('chevL', 'ic--s') + ' 이전</button><span class="cap">' + (ch + 1) + ' / ' + (b.toc || []).length + '</span><button class="btn btn--sm btn--outline" data-set="chapter" data-val="' + Math.min((b.toc || []).length - 1, ch + 1) + '">다음 ' + ic('chevR', 'ic--s') + '</button></div></main></div>';
  };

  /* ---- 토스페이먼츠 결제위젯 UI 목업 — 실제 앱은 widgets.renderPaymentMethods()/renderAgreement()가 이 자리를 그린다 ---- */
  const TOSS_METHODS = [['card', '신용 · 체크카드'], ['tosspay', '토스페이'], ['naverpay', '네이버페이'], ['kakaopay', '카카오페이'], ['transfer', '계좌이체'], ['phone', '휴대폰']];
  const CARD_COS = [['kb', 'KB국민'], ['shinhan', '신한'], ['samsung', '삼성'], ['hyundai', '현대'], ['lotte', '롯데'], ['woori', '우리'], ['hana', '하나'], ['nh', 'NH농협']];
  function cartInfo(st) {
    const c = st.cart || { type: 'book', id: 'b1' };
    if (X.cart[c.type]) return X.cart[c.type](st, c);       // 기능 모듈이 넣은 상품 (부적 묶음 등)
    if (c.type === 'book') { const b = catalog(st).find(x => x.id === c.id) || BOOKS[0]; return { kind: 'once', name: b.title + ' (전자책)', sub: b.author + ' · ' + b.format, amount: b.price, icon: 'book', book: b, go: 'library' }; }
    if (c.type === 'single') { const p = PRODUCTS.single; return { kind: 'once', name: p.name, sub: p.desc, amount: p.price, icon: 'gift', go: 'record' }; }
    const p = PRODUCTS[c.plan || st.plan || 'year']; return { kind: 'sub', name: p.name, sub: '7일 무료 체험 후 ' + p.cycle + ' ' + won(p.price), amount: p.price, icon: 'sparkle', plan: p, go: 'home' };
  }
  function tossWidget(st, agreeLabel) {
    const m = st.pay.method;
    return '<div class="toss" role="group" aria-label="토스페이먼츠 결제위젯">' +
      '<div class="toss-head"><span class="toss-logo">toss <b>payments</b></span><span class="cap">결제위젯 · UI 목업</span></div>' +
      '<div class="toss-sec"><div class="toss-title">결제수단</div><div class="toss-grid">' + TOSS_METHODS.map(x => '<button class="toss-m' + (m === x[0] ? ' is-on' : '') + '" data-set="pay.method" data-val="' + x[0] + '">' + x[1] + '</button>').join('') + '</div>' +
      (m === 'card' ? '<div class="toss-cards">' + CARD_COS.map(c => '<button class="toss-c' + (st.pay.cardCo === c[0] ? ' is-on' : '') + '" data-set="pay.cardCo" data-val="' + c[0] + '">' + c[1] + '</button>').join('') + '</div><div class="toss-row"><span>할부</span><span>일시불 ▾</span></div>' : '<div class="toss-row"><span>' + (m === 'tosspay' ? '토스 앱으로 이동해 결제' : m === 'transfer' ? '실시간 계좌이체 · 은행 선택' : m === 'phone' ? '통신사 소액결제' : '간편결제 앱에서 인증') + '</span></div>') + '</div>' +
      '<div class="toss-sec"><label class="toss-agree"><input type="checkbox"' + (st.pay.agree ? ' checked' : '') + ' data-set="pay.agree"><span>' + (agreeLabel || '[필수] 결제 서비스 이용 약관, 개인정보 처리 동의') + '</span></label></div></div>';
  }

  /* 32 결제 — 일시불 (도서 · 단품). 토스 결제위젯 → requestPayment → 서버 confirm */
  S.checkout = function (st) {
    const ci = cartInfo(st);
    return '<div class="screen">' + appbar({ back: true, title: '결제', eyebrow: '토스페이먼츠 · 일시불', right: closeBtn }) +
      '<main class="content" style="gap:12px">' +
      '<div class="card"><div class="card-head"><span class="row-ic">' + ic(ci.icon) + '</span><div class="row-main"><div class="row-title">' + ci.name + '</div><div class="row-sub">' + ci.sub + '</div></div><span class="row-val" style="font-weight:700;color:var(--ink);font-size:15px">' + won(ci.amount) + '</span></div></div>' +
      tossWidget(st) +
      '<div class="card card--soft" style="gap:6px"><div class="section-head"><span class="cap">상품 금액</span><span class="cap">' + won(ci.amount) + '</span></div><div class="section-head"><span class="cap">부가세</span><span class="cap">포함</span></div><div class="section-head" style="border-top:1px solid var(--line);padding-top:8px"><b>총 결제 금액</b><b style="color:var(--accent);font-size:17px">' + won(ci.amount) + '</b></div></div>' +
      '<p class="cap">결제는 토스페이먼츠가 처리하고 카드 정보는 알지톡 서버에 저장되지 않아요. ' + (ci.note || (ci.kind === 'once' && ci.book ? '전자책은 결제 즉시 내 서재에서 열리며, 열람 전에는 7일 안에 환불할 수 있어요.' : '단품 소원권은 구독 없이 평생 보관돼요.')) + '</p></main>' +
      '<div class="cta"><button class="btn btn--toss" data-act="pay"' + (st.pay.agree ? '' : ' disabled') + '>' + won(ci.amount) + ' 결제하기</button></div></div>';
  };

  /* 33 구독 자동결제 — 토스 빌링: requestBillingAuth(카드 등록) → 서버가 billingKey 발급 → 체험 종료일부터 매월 청구 */
  S.billing = function (st) {
    const p = PRODUCTS[(st.cart && st.cart.plan) || st.plan || 'year'], first = dotDay(7);   // 7일 무료 체험 뒤 첫 결제
    return '<div class="screen">' + appbar({ back: true, title: '자동결제 카드 등록', eyebrow: '토스페이먼츠 빌링 · 구독', right: closeBtn }) +
      '<main class="content" style="gap:12px">' +
      '<div class="card card--cosmos"><div class="label" style="color:var(--cosmos-muted)">' + p.name + '</div><div class="section-head"><span class="num num--lg" style="color:#fff">' + won(p.price) + '<span style="font-size:14px;font-weight:500;color:var(--cosmos-muted)"> / ' + (p.id === 'year' ? '년' : '월') + '</span></span><span class="pill pill--cosmos">오늘 0원 · 7일 무료</span></div><p class="cap" style="color:var(--cosmos-muted)">첫 결제 ' + first + ' · 이후 ' + p.cycle + ' 같은 날 자동결제 · 언제든 해지</p></div>' +
      '<div class="toss"><div class="toss-head"><span class="toss-logo">toss <b>payments</b></span><span class="cap">카드 등록 창 · UI 목업</span></div>' +
      '<div class="toss-sec" style="gap:10px"><div class="toss-title">자동결제 카드</div><div class="field"><label for="cardNo">카드번호</label><input class="input" id="cardNo" inputmode="numeric" placeholder="0000 0000 0000 0000" value="5310 **** **** 1234"></div>' +
      '<div class="btn-row"><div class="field" style="flex:1"><label for="cardExp">유효기간</label><input class="input" id="cardExp" placeholder="MM/YY" value="08/29"></div><div class="field" style="flex:1"><label for="cardBirth">생년월일 6자리</label><input class="input" id="cardBirth" inputmode="numeric" placeholder="YYMMDD" value="921120"></div></div>' +
      '<div class="field"><label for="cardPw">비밀번호 앞 2자리</label><input class="input" id="cardPw" type="password" value="12" style="width:120px"></div></div>' +
      '<div class="toss-sec"><label class="toss-agree"><input type="checkbox"' + (st.pay.agree ? ' checked' : '') + ' data-set="pay.agree"><span>[필수] 자동결제(정기과금) 약관 · 개인정보 처리 동의</span></label></div></div>' +
      '<div class="list list--card">' + row('shield', '카드 정보는 토스에만 저장', '알지톡은 빌링키만 보관해요', '') + row('bell', '체험 종료 1일 전 알림', dotDay(6) + ' · 그때 해지하면 0원', '') + row('refresh', '해지 즉시 자동결제 중단', '설정 › 구독 관리', '') + '</div></main>' +
      '<div class="cta"><button class="btn btn--toss" data-act="billing-auth"' + (st.pay.agree ? '' : ' disabled') + '>카드 등록하고 7일 무료 시작</button></div></div>';
  };

  /* 34 결제 완료 · 영수증 */
  S.paydone = function (st) {
    const o = (st.orders && st.orders[0]) || { id: 'AT-20261015-0412', name: '주인님 소원을 녹음하세요 (전자책)', amount: 9800, method: '신용카드 · KB국민 5310****1234', at: '2026.10.15 14:02', kind: 'once', next: '', go: 'library' };
    const rows = [['상품', o.name], ['결제 금액', o.kind === 'sub' ? '0원 (체험) · 이후 ' + won(o.amount) : won(o.amount)], ['결제수단', o.method], ['승인 시각', o.at], ['주문번호', o.id]].concat(o.next ? [['다음 결제일', o.next]] : []);
    return '<div class="screen">' + appbar({ title: o.kind === 'sub' ? '구독 시작' : '결제 완료', right: closeBtn }) +
      '<main class="content content--center" style="gap:12px">' +
      '<div class="genie-wrap genie-wrap--sm"><div class="bubble">' + (o.kind === 'sub' ? '7일 동안은 0원이에요. 슬롯 무제한, 광고 없음!' : '결제됐어요, 주인님. ' + (o.msg ? escHtml(o.msg) : o.go === 'library' ? '바로 읽어볼까요?' : '슬롯이 20개 늘었어요.')) + '</div>' + genie('cheer') + '</div>' +
      '<h1 class="h1">' + (o.kind === 'sub' ? '프리미엄이 시작됐어요' : '결제가 완료됐어요') + '</h1>' +
      '<div class="card receipt" style="width:100%;text-align:left">' + rows.map(r => '<div class="rc"><span>' + r[0] + '</span><b>' + r[1] + '</b></div>').join('') + '<div class="section-head" style="margin-top:4px"><span class="cap">토스페이먼츠 매출전표</span>' + (o.receiptUrl ? '<button class="link" data-act="open-url" data-url="' + attr(o.receiptUrl) + '">영수증 보기 ' + ic('chevR', 'ic--xs') + '</button>' : '<span class="cap">결제 연동 후 열려요</span>') + '</div></div>' +
      '<p class="cap">영수증은 이메일로도 보내드려요. 환불·해지는 설정 › 결제 이력에서.</p></main>' +
      '<div class="cta"><button class="btn btn--primary" data-go="' + (o.go === 'record' ? 'playsetup' : o.go) + '">' + (o.cta ? escHtml(o.cta) : o.go === 'library' ? ic('book', 'ic--s') + ' 내 서재에서 읽기' : o.go === 'home' ? '홈으로' : ic('mic', 'ic--s') + ' 소원 보내기') + '</button></div></div>';
  };

  /* 35 행운의 전화번호 — 생년월일 수리(8진법) → 목적별 괘 → 추천 번호. 계산은 책의 방법 그대로 */
  S.numbers = function (st) {
    const n = st.num, bs = birthSuri(n.birth), purpose = PURPOSES[n.purpose] || PURPOSES.money;
    const opts = (bs && PHONE64[bs.key][0] >= 2 && purpose[2].indexOf(bs.key) < 0 ? [bs.key] : []).concat(purpose[2]);   // 내 수리는 '좋은 편' 이상일 때만 목표 후보로
    const target = opts.indexOf(n.target) >= 0 ? n.target : purpose[2][0], tr = PHONE64[target];
    const mine = n.myPhone ? phoneSuri(n.myPhone) : null;
    const gen = genPhones(target, { seed: dsum(n.birth) * 131 + (n.seed || 1), keepFront: n.keepFront && mine ? mine.front : null, n: 5 });
    const tierPill = t => t === 3 ? '<span class="pill pill--green">아주 좋음</span>' : t === 2 ? '<span class="pill pill--accent">좋은 편</span>' : t === 1 ? '<span class="pill pill--muted">보통</span>' : '<span class="pill pill--red">주의</span>';
    const nameOf = k => HEX[k].split('(')[0];
    const chips = Object.keys(PURPOSES).map(k => '<button class="chip' + (n.purpose === k ? ' is-on' : '') + '" data-act="num-purpose" data-val="' + k + '">' + ic(PURPOSES[k][1]) + ' ' + PURPOSES[k][0] + '</button>').join('');
    const targets = opts.map(k => '<button class="hexopt' + (target === k ? ' is-on' : '') + '" data-set="num.target" data-val="' + k + '"><b>' + k + '</b><span>' + nameOf(k) + (bs && k === bs.key ? ' · 내 수리' : '') + '</span><em>' + PHONE64[k][1] + '</em></button>').join('');
    const cands = gen.list.map(c => '<div class="numcard"><div class="section-head"><span class="num numcard-no">' + c.num + '</span><button class="btn btn--xs btn--outline" data-act="copy-code" data-val="' + c.num + '">' + ic('copy', 'ic--xs') + ' 복사</button></div><div class="cap">앞 ' + c.front + ' → ' + c.s.fs + ' → <b>' + c.s.a + '</b> · 뒤 ' + c.back + ' → ' + c.s.bs + ' → <b>' + c.s.b + '</b> · 교차 <b>' + c.s.key + '</b> ' + nameOf(c.s.key) + '</div><div class="chips" style="gap:6px"><span class="pill pill--outline pill--xs">' + ic('check', 'ic--xs') + ' 5·6 포함</span><span class="pill pill--outline pill--xs">' + ic('check', 'ic--xs') + ' 15·51·16·61·25·52·26·62 없음</span></div></div>').join('');
    return '<div class="screen">' + appbar({ back: true, title: '행운의 전화번호', eyebrow: '생년월일 수리 · 소원 도구', right: closeBtn }) +
      '<main class="content" style="gap:12px">' +
      '<div class="genie-row">' + genie('coach') + '<div class="bubble bubble--left">생년월일로 주인님의 <b>수리</b>를 뽑고, 원하는 괘가 나오는 번호를 찾아드려요. 계산 과정은 전부 보여드려요.</div></div>' +
      '<div class="card" style="gap:10px"><div class="field"><label for="birthIn">생년월일</label><div class="btn-row" style="align-items:center"><input class="input" id="birthIn" type="date" value="' + (n.birth || '') + '" aria-label="생년월일" style="flex:1"><button class="btn btn--sm btn--primary" data-act="num-calc">계산</button></div></div>' +
      (bs ? '<div class="card card--cosmos" style="gap:6px"><div class="label" style="color:var(--cosmos-muted)">주인님의 생년월일 수리</div><div class="section-head"><span class="hz-big" style="font-size:44px">' + bs.key + '</span><span class="pill pill--cosmos">' + nameOf(bs.key) + '</span></div><p class="cap" style="color:var(--cosmos-muted)">앞 ' + bs.front + ' → ' + bs.fs + ' → <b style="color:#fff">' + bs.a + '</b> · 뒤 ' + bs.back + ' → ' + bs.bs + ' → <b style="color:#fff">' + bs.b + '</b> · 교차하면 <b style="color:#fff">' + bs.key + '</b></p><p class="cap" style="color:var(--cosmos-muted)">' + TRI[bs.b][0] + '(' + TRI[bs.b][1] + ') 위에 ' + TRI[bs.a][0] + '(' + TRI[bs.a][1] + ') · ' + TRI[bs.b][2] + '</p></div>' : '<p class="cap">생년월일 8자리를 넣으면 수리가 나와요.</p>') + '</div>' +
      '<div class="section"><div class="label">어떤 번호를 원하세요?</div><div class="chips chips--scroll">' + chips + '</div></div>' +
      '<div class="section"><div class="label">목표 괘</div><div class="hexopts">' + targets + '</div></div>' +
      '<div class="card card--accent" style="gap:6px"><div class="section-head"><b>' + target + ' ' + HEX[target] + '</b>' + tierPill(tr[0]) + '</div><p class="body" style="font-size:14px"><b>' + tr[1] + '.</b> ' + tr[2] + '</p><p class="cap">' + TRI[+target[0]][0] + '(' + TRI[+target[0]][1] + ') 위에 ' + TRI[+target[2]][0] + '(' + TRI[+target[2]][1] + ')</p></div>' +
      '<div class="card" style="gap:10px"><div class="section-head"><h3 class="h3">지금 내 번호는?</h3><span class="cap">선택</span></div><div class="btn-row" style="align-items:center"><input class="input" id="phoneIn" inputmode="tel" placeholder="010-0000-0000" value="' + (n.myPhone || '') + '" aria-label="내 전화번호" style="flex:1"><button class="btn btn--sm btn--outline" data-act="num-check">검사</button></div>' +
      (mine ? '<div class="card card--soft" style="gap:6px"><div class="section-head"><span class="num" style="font-size:18px">' + fmtPhone(n.myPhone) + ' → ' + mine.key + ' ' + nameOf(mine.key) + '</span>' + tierPill(mine.read[0]) + '</div><p class="cap"><b>' + mine.read[1] + '.</b> ' + mine.read[2] + '</p><div class="chips" style="gap:6px"><span class="pill pill--outline pill--xs">' + (mine.rules.has56 ? ic('check', 'ic--xs') + ' 5·6 포함' : ic('x', 'ic--xs') + ' 5·6 없음') + '</span><span class="pill pill--outline pill--xs">' + (mine.rules.bad.length ? ic('x', 'ic--xs') + ' ' + mine.rules.bad.join('·') + ' 연달아 — 재물이 새요' : ic('check', 'ic--xs') + ' 금기 쌍 없음') + '</span></div>' +
        '<label class="toss-agree" style="padding:4px 0 0"><input type="checkbox"' + (n.keepFront ? ' checked' : '') + ' data-set="num.keepFront"><span>가운데 4자리 <b>' + mine.front + '</b>는 유지하고 뒤 4자리만 추천</span></label></div>' : '') + '</div>' +
      '<div class="section-head"><h3 class="h3">추천 번호 · ' + target + ' ' + nameOf(target) + '</h3><button class="btn btn--xs btn--secondary" data-act="num-reroll">' + ic('refresh', 'ic--xs') + ' 다시 뽑기</button></div>' +
      (gen.blocked ? '<div class="card card--gold"><p class="cap" style="color:var(--gold-ink)">가운데 4자리 ' + mine.front + '의 합은 ' + mine.fs + ' → ' + mine.a + '이라, 유지한 채로는 ' + target + '을 만들 수 없어요. 유지하면 가능한 괘: ' + gen.keyAlt.filter(k => PHONE64[k][0] >= 2).map(k => k + ' ' + nameOf(k)).join(', ') + '</p></div>' : cands) +
      '<p class="cap">알지톡 생활역학 수리 기준이에요: 010을 빼고 앞 4자리·뒤 4자리를 각각 더해 8의 배수를 뺀 뒤, 앞뒤를 바꿔 64괘를 봐요. 번호 사용 가능 여부는 통신사에서 확인하세요. 효과를 보장하지 않는 참고 정보예요.</p></main></div>';
  };

  /* 36 꿈 로드맵 — 책 STEP 7 (씨앗 → 자아 → 의지 → 행동). 4번에 적은 문장이 녹음 문장이 된다 */
  S.roadmap = function (st) {
    const r = st.roadmap || {};
    const cell = (k, n, t, en, ph) => '<div class="rm-cell"><div class="label">' + n + '. ' + t + ' <span class="rm-en">' + en + '</span></div><textarea class="textarea rm-ta" id="rm-' + k + '" placeholder="' + ph + '">' + (r[k] || '') + '</textarea></div>';
    return '<div class="screen">' + appbar({ back: true, title: '꿈 로드맵', eyebrow: '소원 도구 · 녹음 전에 정리', right: closeBtn }) +
      '<main class="content" style="gap:12px">' +
      '<div class="genie-row">' + genie('coach') + '<div class="bubble bubble--left">속마음(씨앗 → 자아)에서 겉마음(의지 → 행동)으로. <b>4번에 적은 문장</b>을 그대로 녹음해요.</div></div>' +
      '<div class="rm"><div class="rm-head">속마음</div>' + cell('seed', 1, '씨앗 에너지', 'SEED', '생각난 나의 꿈들을 적어요') + cell('ego', 2, '자아 에너지', 'EGO', '내가 이룰 진정한 꿈을 명확하게') + '</div>' +
      '<div class="rm rm--out"><div class="rm-head">겉마음</div>' + cell('will', 3, '의지 에너지', 'WILL', '이루기 위해 필요한 것들을 파악해요') + cell('action', 4, '행동 에너지', 'ACTION', '예) 나 ○○○는 2027년 3월 안에 현금 1억을 가지고 있다') + '</div>' +
      '<p class="cap">커피를 마셔야겠다(씨앗) → 꼭 마셔야지(자아) → 어디에 뭐가 있는지 파악(의지) → 마신다(행동). 커피 한 잔부터 건물 한 채까지 같은 순서예요.</p></main>' +
      '<div class="cta"><button class="btn btn--primary" data-act="roadmap-apply">' + ic('mic', 'ic--s') + ' 4번 문장으로 녹음하기</button></div></div>';
  };

  return { FREE, ic, genie, logo, brand, screens: S, defaultState, firstRunState, todayLabel, dayKey, weekLabels, inPlayWindow, josa, BGM_LABEL, COMPANY, TEMPLATES, CATS, CAMPAIGNS, PUSH, FAQ, VOL_HZ, RESONANCE, volInfo, LANGS, checkText, fmt, wave, bars, stars, tabbar, subnav, appbar, closeBtn, escHtml, attr, ICONS, pushCard,
    BOOKS, PRODUCTS, HEX, TRI, PHONE64, PURPOSES, suri, phoneSuri, birthSuri, genPhones, checkRules, hexPage, fmtPhone, bookCover, won };
})();
