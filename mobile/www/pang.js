/* 알지톡 알지팡 0.29 — 깃허브 매치3 레퍼런스(피버 게이지·스트릭·업적·등급·특수조합) 참고 자체 구현 — 3D 캐릭터(여우·코끼리·토끼·펭귄·개구리·병아리) 럭셔리 연출 — 같은 그림 3개를 한 줄로 맞추는 스테이지 미니게임

   규칙
   · 7×7 판. 이웃한 두 칸을 바꿔(밀기 또는 차례로 누르기) 3개 이상이 한 줄이 되면 터진다. 안 맞으면 되돌아간다.
   · 4개 한 줄 → 줄 폭탄 · 5개 이상 또는 ㄱ·ㅜ 모양 → 별 폭탄(둘레 3×3). 블록 매치 점수 배수는 4·5개 ×2, 6개 ×4, 7개 ×8, 8개 ×16처럼 개수 1개 늘 때마다 곱절 — 7×7 판 최대 49개 ×35,184,372,088,832(2^45)까지 적용 (럭셔리 연출 단계 강화). 연쇄마다 점수가 곱으로 오른다. 마지막 10초는 피버 ×2.
   · 난이도: 쉬움(그림 5종·90초) / 보통(6종·75초) / 어려움(6종·60초·목표 높음). 소비자 기본 목숨 3개, 관리자 목숨 무제한, 일반 스테이지 아이템 목숨은 한도 없이 누적(무한 스테이지만 소비자 아이템 목숨 누적 +1 상한, 관리자만 무제한).
   · 스테이지: 목표 점수를 채우면 다음 스테이지로 넘어가고 시간이 크게 늘어난다(+15초, 보스 +25초, 빠른 클리어·콤보 보너스 추가).
     클리어하면 화려한 축하 화면에서 멈추고, '다음 스테이지' 버튼을 눌러야만 넘어간다(타이머 정지). 콤보는 무제한, 3연쇄부터 시간 추가, 점수는 연쇄마다 곱절(×1·×2·×4·×8…).
   · 아이템(전부 게임 안에서 무료로 획득 — 타일 위에 배지로 표시되고, 그 타일이 터지면 발동):
     목숨(♥ 시간 끝나도 20초 부활) · 시간(◷ +8초) · 별(★ 12초 점수 ×2) · 자석(◎ 가장 많은 그림 전부 수집)
     실드(⛨ 6초 시간 정지) · 폭탄(✸ 3×3 폭발) · 십자(✚ 가로·세로줄 제거) · 섞기(⇄ 판 새로 섞기 + 힌트)
   · 기본 하트 3개(20분에 1개 회복), 아이템으로 먹는 하트는 무제한 누적. 스테이지 999까지, 999 클리어 시 무한 스테이지로 자동 진입(옆 버튼으로 즉시 진입·999 재도전 선택 가능). 무한모드는 선택 난이도의 스테이지 999와 시간·그림 수·아이템 확률·목숨·피버 충전 등 설정이 같고(단, 무한 스테이지에서는 시간 늘어나는 요소를 최소화한다 — ◷ 시간 아이템 미등장, 콤보 시간 보너스 없음, 실드 시간정지 2초(중첩 없음), 목숨 부활 10초, 시간 촉박 시 아이템 등장 부스트 없음, 목숨 아이템 확률 축소, 소비자 아이템 목숨은 한 판 누적 +1까지만·관리자만 무제한) 목표 없이 점수만 무제한 상승한다. 시간이 끝나면(목숨·라스트팡 포함) 랭킹 등록, 랭킹은 무한모드에서만 난이도별(쉬움·보통·어려움)로 따로 등록되고 각 난이도 안에서는 오로지 점수로만 순위.

   상태  st.pang = { best, plays, h, hAt, diff, stageBest, items, last:{score,combo,stage,at}, q:[서버로 올릴 점수] }
   판은 이 파일 안(G)에만 있다 — 게임 중에는 화면을 다시 그리지 않게 ATX.hold 로 막는다. */
(function () {
  'use strict';
  const AT = window.AT, X = window.ATX;
  if (!AT || !X) return;
  const S = AT.screens, ic = AT.ic, fmt = AT.fmt, appbar = AT.appbar, tabbar = AT.tabbar;
  const A = () => window.ATApp;
  const SIZE = 7, FEVER = 10000, HEART_MAX = 3, HEART_MS = 20 * 60000, STAGE_MAX = 999;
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
    shuffle:{ badge: '⇄', name: '섞기',   desc: '판 섞기 + 힌트', color: '#5B8DEF' },
    rainbow:{ badge: '🌈', name: '무지개', desc: '무작위 캐릭터 전부 수집', color: '#E85D9E' },
    gold:   { badge: '👑', name: '황금왕관', desc: '즉시 +5,000점 황금 샤워', color: '#C99612' },
    fever:  { badge: '🔥', name: '피버',   desc: '12초 동안 점수 ×3', color: '#E0483C' }
  };
  const ITEM_KEYS = Object.keys(ITEMS);
  /* 캐릭터 타일 — 스크린샷처럼 여우·코끼리·토끼·펭귄·개구리·병아리, 이마 도형으로 구분 */
  /* 0.34.0 캐릭터만 색상 교체(눈 안 피곤하게 채도 낮춤·명도 차이로 구별) — 6종 색조를 색상환 60° 간격(빨강0·노랑60·초록120·시안180·파랑240·마젠타300)으로 벌려 비슷한 색상 없음. 규칙·효과·아이템은 건드리지 않음. */
  const EYE=(x,y,c)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="7.4" ry="8.6" fill="#fff"/><ellipse cx="'+x+'" cy="'+(y+0.6)+'" rx="5.6" ry="7" fill="'+c+'"/><ellipse cx="'+x+'" cy="'+(y+1)+'" rx="3.4" ry="4.8" fill="#160A12"/><circle cx="'+(x-2)+'" cy="'+(y-2.8)+'" r="2.1" fill="#fff"/><circle cx="'+(x+2.2)+'" cy="'+(y+3.2)+'" r="1.1" fill="#fff" opacity=".9"/><path d="M'+(x-7)+' '+(y-5.5)+' Q'+x+' '+(y-10.5)+' '+(x+7)+' '+(y-5.5)+'" stroke="#2A1220" stroke-width="2.6" fill="none" stroke-linecap="round"/>';
  const JEWEL=(shape)=>'<g>'+shape+'<path d="M74 14 l1.8 4.6 4.6 1.8 -4.6 1.8 -1.8 4.6 -1.8-4.6 -4.6-1.8 4.6-1.8Z" fill="#FFE9A8"/></g>';
  const FACE = [
    // 여우 빨강(색조 0°) · 다이아 보석
    '<path d="M16 38 L7 4 L38 19 Z" fill="#540602"/><path d="M84 38 L93 4 L62 19 Z" fill="#540602"/><path d="M18 32 L13 12 L33 21 Z" fill="#FFE3D3"/><path d="M82 32 L87 12 L67 21 Z" fill="#FFE3D3"/><path d="M20 29 L17 17 L29 22 Z" fill="#540602" opacity=".35"/><path d="M80 29 L83 17 L71 22 Z" fill="#540602" opacity=".35"/>' +
    '<ellipse cx="50" cy="58" rx="39" ry="37" fill="url(#pgG0)"/><ellipse cx="50" cy="58" rx="39" ry="37" fill="none" stroke="rgba(255,227,211,.55)" stroke-width="2"/>' +
    '<ellipse cx="35" cy="34" rx="20" ry="11" fill="#fff" opacity=".34" transform="rotate(-18 35 34)"/><path d="M17 60 Q50 98 83 60 Q76 92 50 94 Q24 92 17 60Z" fill="#FFF1E6"/><path d="M17 60 Q50 98 83 60 Q80 76 70 86 Q50 96 30 86 Q20 76 17 60Z" fill="#FFE3D3" opacity=".55"/>' +
    EYE(34,55,'#540602')+EYE(66,55,'#540602')+
    '<ellipse cx="50" cy="73" rx="7" ry="5" fill="#2A0E16"/><ellipse cx="47.5" cy="71.4" rx="2.2" ry="1.3" fill="#fff" opacity=".75"/><path d="M50 78 Q50 84 42 84 M50 78 Q50 84 58 84" stroke="#A33A1F" stroke-width="2.7" fill="none" stroke-linecap="round"/>' +
    '<circle cx="23" cy="69" r="7" fill="url(#pgCheek)"/><circle cx="77" cy="69" r="7" fill="url(#pgCheek)"/>' +
    JEWEL('<path d="M50 9 L63 24 L50 39 L37 24 Z" fill="url(#pgGold)"/><path d="M50 14 L57.5 24 L50 34 L42.5 24 Z" fill="#FFF7D6"/><path d="M42.5 24 H57.5 M50 14 L46 24 L50 34 M50 14 L54 24 L50 34" stroke="#D99A16" stroke-width="1.4" fill="none"/>'),
    // 코끼리 연한 파랑(색조 205°·명도 66%) · 큰 귀·긴 코·상아로 코끼리처럼 · 삼각 보석
    '<path d="M26 22 Q3 24 2 52 Q3 82 26 86 Q17 54 26 22Z" fill="#2E8FE0"/><path d="M74 22 Q97 24 98 52 Q97 82 74 86 Q83 54 74 22Z" fill="#2E8FE0"/><path d="M23 32 Q10 35 10 53 Q11 72 23 76 Q17 54 23 32Z" fill="#FFD9E4"/><path d="M77 32 Q90 35 90 53 Q89 72 77 76 Q83 54 77 32Z" fill="#FFD9E4"/><path d="M21 40 Q15 54 21 68 M79 40 Q85 54 79 68" stroke="#F2A9BE" stroke-width="2.2" fill="none" stroke-linecap="round" opacity=".7"/>' +
    '<ellipse cx="50" cy="51" rx="34" ry="39" fill="url(#pgG1)"/><ellipse cx="50" cy="51" rx="34" ry="39" fill="none" stroke="rgba(216,244,254,.6)" stroke-width="2"/><ellipse cx="35" cy="28" rx="17" ry="9" fill="#fff" opacity=".36" transform="rotate(-16 35 28)"/><path d="M24 38 Q32 33 40 37 M60 37 Q68 33 76 38" stroke="#1463A8" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".55"/>' +
    '<path d="M37 66 Q31 81 23 88 Q34 89 40 75Z" fill="#FFF8E7" stroke="#E8D9B0" stroke-width="1.4"/><path d="M63 66 Q69 81 77 88 Q66 89 60 75Z" fill="#FFF8E7" stroke="#E8D9B0" stroke-width="1.4"/>' +
    '<path d="M41 54 Q39 79 44 91 Q50 98 56 91 Q61 79 59 54 Q50 62 41 54Z" fill="#8FD0FA" stroke="#2E8FE0" stroke-width="1.6"/><path d="M44.5 58 Q43 78 46.5 89" stroke="#EAF6FF" stroke-width="3" fill="none" stroke-linecap="round" opacity=".85"/><path d="M43.5 67 Q50 71 56.5 67 M44 77 Q50 81 56 77 M45.5 86 Q50 89 54.5 86" stroke="#2E8FE0" stroke-width="2.4" fill="none" stroke-linecap="round"/><ellipse cx="47" cy="92.5" rx="1.7" ry="1.2" fill="#1463A8"/><ellipse cx="53" cy="92.5" rx="1.7" ry="1.2" fill="#1463A8"/>' +
    EYE(32,46,'#1463A8')+EYE(68,46,'#1463A8')+
    '<circle cx="24" cy="66" r="6" fill="url(#pgCheek)"/><circle cx="76" cy="66" r="6" fill="url(#pgCheek)"/>' +
    JEWEL('<path d="M50 7 L65 31 L35 31 Z" fill="url(#pgGold)"/><path d="M50 13 L59 27 L41 27 Z" fill="#E2F2F2"/><path d="M50 13 L46 27 M50 13 L54 27 M41 27 H59" stroke="#D99A16" stroke-width="1.4" fill="none"/>'),
    // 토끼 보라(색조 272°) · 별 보석
    '<ellipse cx="31" cy="23" rx="12" ry="25" fill="#2E0657" transform="rotate(-10 31 23)"/><ellipse cx="69" cy="23" rx="12" ry="25" fill="#2E0657" transform="rotate(10 69 23)"/><ellipse cx="32" cy="25" rx="6.5" ry="17" fill="#F9A8D4" transform="rotate(-10 32 25)"/><ellipse cx="68" cy="25" rx="6.5" ry="17" fill="#F9A8D4" transform="rotate(10 68 25)"/><ellipse cx="33" cy="27" rx="3" ry="11" fill="#F3EFFF" transform="rotate(-10 33 27)"/><ellipse cx="67" cy="27" rx="3" ry="11" fill="#F3EFFF" transform="rotate(10 67 27)"/>' +
    '<ellipse cx="50" cy="63" rx="37" ry="33" fill="url(#pgG2)"/><ellipse cx="50" cy="63" rx="37" ry="33" fill="none" stroke="rgba(230,214,255,.6)" stroke-width="2"/><ellipse cx="35" cy="45" rx="18" ry="9" fill="#fff" opacity=".34" transform="rotate(-16 35 45)"/><ellipse cx="50" cy="76" rx="20" ry="16" fill="#F3EFFF"/>' +
    EYE(34,59,'#2E0657')+EYE(66,59,'#2E0657')+
    '<path d="M44 71 Q50 66.5 56 71 Q50 77.5 44 71Z" fill="#EC4899"/><ellipse cx="47.5" cy="69.8" rx="2" ry="1.1" fill="#fff" opacity=".8"/><rect x="43.5" y="77" width="13" height="10" rx="3" fill="#fff" stroke="#E8D2E8"/><path d="M50 77 L50 87" stroke="#E8D2E8" stroke-width="1.7"/>' +
    '<circle cx="24" cy="71" r="7" fill="url(#pgCheek)"/><circle cx="76" cy="71" r="7" fill="url(#pgCheek)"/>' +
    JEWEL('<path d="M50 27 l4.2 8.6 9.5 1.3 -6.9 6.6 1.7 9.4 -8.5-4.5 -8.5 4.5 1.7-9.4 -6.9-6.6 9.5-1.3Z" fill="url(#pgGold)"/><path d="M50 33 l2.4 5 5.5.8 -4 3.8 1 5.5 -4.9-2.6 -4.9 2.6 1-5.5 -4-3.8 5.5-.8Z" fill="#FFF7D6"/>'),
    // 펭귄 더 진한 남색(#101B5E) · 얼굴만(지느러미·발·배 없음) · 사각 보석
    '<ellipse cx="50" cy="54" rx="38" ry="40" fill="url(#pgG3)"/><ellipse cx="50" cy="54" rx="38" ry="40" fill="none" stroke="rgba(160,200,255,.6)" stroke-width="2"/><ellipse cx="33" cy="27" rx="15" ry="8" fill="#fff" opacity=".34" transform="rotate(-18 33 27)"/>' +
    '<path d="M50 28 Q76 32 75 57 Q74 80 50 82 Q26 80 25 57 Q24 32 50 28Z" fill="#FFFFFF"/>' +
    EYE(37,47,'#050A2E')+EYE(63,47,'#050A2E')+
    '<path d="M50 54 L64 62 Q50 74 36 62Z" fill="#F59E0B"/><path d="M36 62 Q50 69 64 62 Q50 74 36 62Z" fill="#D97706"/><circle cx="28" cy="62" r="6" fill="url(#pgCheek)"/><circle cx="72" cy="62" r="6" fill="url(#pgCheek)"/>' +
    JEWEL('<rect x="40" y="6" width="20" height="20" rx="4" fill="url(#pgGold)"/><rect x="44" y="10" width="12" height="12" rx="2" fill="#EAF2FF"/><path d="M44 10 L56 22 M56 10 L44 22" stroke="#D99A16" stroke-width="1.3"/>'),
    // 개구리 초록(색조 133°) · 원 보석
    '<circle cx="29" cy="29" r="16" fill="#064A18"/><circle cx="71" cy="29" r="16" fill="#064A18"/><circle cx="29" cy="29" r="11.5" fill="#fff"/><circle cx="71" cy="29" r="11.5" fill="#fff"/>' +
    '<ellipse cx="50" cy="63" rx="40" ry="34" fill="url(#pgG4)"/><ellipse cx="50" cy="63" rx="40" ry="34" fill="none" stroke="rgba(200,245,200,.6)" stroke-width="2"/><ellipse cx="34" cy="45" rx="19" ry="9" fill="#fff" opacity=".34" transform="rotate(-15 34 45)"/><ellipse cx="50" cy="78" rx="24" ry="16" fill="#EFFBEA"/>' +
    '<ellipse cx="29" cy="30" rx="6" ry="7.4" fill="#064A18"/><ellipse cx="71" cy="30" rx="6" ry="7.4" fill="#064A18"/><ellipse cx="29" cy="31" rx="3.6" ry="5" fill="#063D14"/><ellipse cx="71" cy="31" rx="3.6" ry="5" fill="#063D14"/><circle cx="26.8" cy="26.8" r="2.2" fill="#fff"/><circle cx="68.8" cy="26.8" r="2.2" fill="#fff"/><circle cx="31.5" cy="34" r="1.1" fill="#fff" opacity=".9"/><circle cx="73.5" cy="34" r="1.1" fill="#fff" opacity=".9"/>' +
    '<path d="M27 67 Q50 88 73 67" stroke="#064A18" stroke-width="4.4" fill="none" stroke-linecap="round"/><path d="M34 74 Q50 84 66 74" stroke="#6FD463" stroke-width="3" fill="none" stroke-linecap="round" opacity=".75"/><circle cx="50" cy="58" r="2.3" fill="#064A18" opacity=".5"/>' +
    '<circle cx="22" cy="71" r="7.5" fill="url(#pgCheek)"/><circle cx="78" cy="71" r="7.5" fill="url(#pgCheek)"/>' +
    JEWEL('<circle cx="50" cy="23" r="13" fill="url(#pgGold)"/><circle cx="50" cy="23" r="8.5" fill="#EFFBEA"/><path d="M44 17 Q50 13 56 17 M43 24 Q50 29 57 24" stroke="#D99A16" stroke-width="1.4" fill="none"/>'),
    // 병아리 노랑(색조 50°) · 태양 보석
    '<path d="M50 17 Q41 1 30 5 Q41 11 43 20 M50 17 Q52 -1 64 2 Q57 10 56 19 M50 16 Q50 2 57 0" stroke="#B45309" stroke-width="5.5" fill="none" stroke-linecap="round"/><path d="M50 17 Q41 1 30 5 M50 17 Q52 -1 64 2" stroke="#FFD94D" stroke-width="2.4" fill="none" stroke-linecap="round"/>' +
    '<path d="M13 57 Q4 71 15 82 Q23 70 20 57Z" fill="#C97F00"/><path d="M87 57 Q96 71 85 82 Q77 70 80 57Z" fill="#C97F00"/>' +
    '<ellipse cx="50" cy="57" rx="39" ry="38" fill="url(#pgG5)"/><ellipse cx="50" cy="57" rx="39" ry="38" fill="none" stroke="rgba(255,240,180,.65)" stroke-width="2"/><ellipse cx="34" cy="34" rx="19" ry="10" fill="#fff" opacity=".38" transform="rotate(-17 34 34)"/><ellipse cx="50" cy="74" rx="23" ry="17" fill="#FFF8DC"/>' +
    EYE(34,54,'#7C4A03')+EYE(66,54,'#7C4A03')+
    '<path d="M50 59 L65 67 Q50 79 35 67Z" fill="#D97A26"/><path d="M50 59 L65 67 Q50 72 35 67Z" fill="#E89A4A"/><circle cx="23" cy="68" r="7.5" fill="url(#pgCheek)"/><circle cx="77" cy="68" r="7.5" fill="url(#pgCheek)"/>' +
    JEWEL('<g stroke="#D99A16" stroke-width="3.4" stroke-linecap="round"><path d="M50 5v7M34 11l5 5M66 11l-5 5M30 25h7M63 25h7"/></g><circle cx="50" cy="25" r="10" fill="url(#pgGold)"/><circle cx="50" cy="25" r="6" fill="#FFF8DC"/>')
  ];
  const GRAD = '<defs>' +
    '<radialGradient id="pgG0" cx="34%" cy="22%" r="88%"><stop offset="0%" stop-color="#F26A58"/><stop offset="42%" stop-color="#C40E05"/><stop offset="78%" stop-color="#8F0903"/><stop offset="100%" stop-color="#540602"/></radialGradient>' +
    '<radialGradient id="pgG1" cx="34%" cy="22%" r="88%"><stop offset="0%" stop-color="#D6EFFF"/><stop offset="42%" stop-color="#5FB8F5"/><stop offset="78%" stop-color="#2E8FE0"/><stop offset="100%" stop-color="#1463A8"/></radialGradient>' +
    '<radialGradient id="pgG2" cx="34%" cy="22%" r="88%"><stop offset="0%" stop-color="#B47CEF"/><stop offset="42%" stop-color="#6D12C4"/><stop offset="78%" stop-color="#4B0C8F"/><stop offset="100%" stop-color="#2E0657"/></radialGradient>' +
    '<radialGradient id="pgG3" cx="34%" cy="22%" r="88%"><stop offset="0%" stop-color="#3D4CC4"/><stop offset="42%" stop-color="#101B5E"/><stop offset="78%" stop-color="#0A1145"/><stop offset="100%" stop-color="#050A2E"/></radialGradient>' +
    '<radialGradient id="pgG4" cx="34%" cy="22%" r="88%"><stop offset="0%" stop-color="#6FD463"/><stop offset="42%" stop-color="#0E942E"/><stop offset="78%" stop-color="#064A18"/><stop offset="100%" stop-color="#064A18"/></radialGradient>' +
    '<radialGradient id="pgG5" cx="34%" cy="22%" r="88%"><stop offset="0%" stop-color="#FFD94D"/><stop offset="42%" stop-color="#F2A900"/><stop offset="78%" stop-color="#C97F00"/><stop offset="100%" stop-color="#7A3208"/></radialGradient>' +
    '<radialGradient id="pgGold" cx="32%" cy="24%" r="90%"><stop offset="0%" stop-color="#FFF7D6"/><stop offset="45%" stop-color="#FCD34D"/><stop offset="78%" stop-color="#D99A16"/><stop offset="100%" stop-color="#7A3208"/></radialGradient>' +
    '<radialGradient id="pgCheek" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#E8A8B8" stop-opacity=".95"/><stop offset="70%" stop-color="#D98A9E" stop-opacity=".55"/><stop offset="100%" stop-color="#D98A9E" stop-opacity="0"/></radialGradient></defs>';
  const NAME = ['여우', '코끼리', '토끼', '펭귄', '개구리', '병아리'];
  const EMOJI = ['🦊', '🐘', '🐰', '🐧', '🐸', '🐣'];
  const COLOR = ['#C40E05', '#5FB8F5', '#6D12C4', '#101B5E', '#0E942E', '#F2A900']; /* 0.34.4 빨·노·초·파·남·보 보정 — 여우 빨강·병아리 노랑·개구리 초록·코끼리 파랑·펭귄 남색·토끼 보라 */
  const ms = n => window.AT_FAST_PANG ? 0 : n;
  const sleep = n => new Promise(r => setTimeout(r, ms(n)));
  /* 0.38.0 아이템 중복·연속 사용 랙 수정: 대기열에 아이템이 쌓여 있으면 연출 대기를
     자동으로 줄여(백로그 가속) 전부 빠르게 발동한다. 효과·점수는 하나도 줄지 않고
     화면 연출 시간만 짧아진다 — 연달아 눌러도 몇 초씩 밀리지 않는다. */
  const backlog = game => (game.itemQ ? game.itemQ.length : 0) + (game.spQ ? game.spQ.length : 0) + (game.pendingTaps ? game.pendingTaps.length : 0);
  const paceSleep = (game, n) => { const b = backlog(game); return sleep(b >= 4 ? Math.max(35, n * 0.18) : b >= 2 ? Math.max(45, n * 0.3) : b >= 1 ? Math.max(55, n * 0.45) : n); }; /* 0.41.0 중복 발동 백로그 가속 강화 — 겹쳐 터져도 바로 이어서 발동, 랙 최소화 */
  const rnd = n => Math.floor(Math.random() * n);
  const stageTarget = (diff, stage) => { const st = Math.max(1, Math.min(STAGE_MAX, stage | 0 || 1));
    /* 0.36.0 스테이지 999까지 확장 + 전 스테이지 난이도 좀더 쉽게:
       기본 0.85배→0.75배, 증가율 축소(1~100단계 0.49→0.42, 101~999단계 0.053→0.045),
       보스 배수 1.5→1.35 — 보통 기준 1단계 2,900→2,600점, 500단계 보스 306,500→208,500점 안팎 */
    const growth = st <= 100 ? (st - 1) * 0.42 : 99 * 0.42 + (st - 100) * 0.045;
    return Math.round(DIFFS[diff].target * 0.75 * (1 + growth) * (st % 5 === 0 ? 1.35 : 1) / 100) * 100; };
  /* 0.35.6 스테이지가 올라갈수록 피버 게이지가 점점 차기 힘들어짐.
     스테이지 1은 0.35.5와 같은 충전량(×1.00), 이후 단계마다 충전 배율이
     0.12%p씩 줄어 스테이지 500에서 ×0.40, 999까지 최소 ×0.25. 피버 유지시간(12초)은 전 스테이지 동일. */
  const feverRate = stage => { const st = Math.max(1, Math.min(STAGE_MAX, stage | 0 || 1));
    return Math.max(0.25, 1 - (st - 1) * 0.0012); };

  /* ---------- 소리 (WebAudio 합성 — 파일 없음, 실패하면 조용히) ----------
     0.36.6 효과음 최대한 화려하게: 럭셔리 홀 리버브+스테레오 에코를 모든 소리에 입히고
     크리스털 종·브라스·합창·드럼·라이저·후쉬·불꽃·동전 레이어를 터짐/연쇄/아이템 13종/
     특수타일/피버/럭셔리 매치/스테이지 클리어/캐릭터 울음/선택·교환·힌트·시작까지 전부 강화.
     공통 레이어(팝·후쉬·반짝이) 위에 종류별 고유음(심장박동·째깍·종·자석 윙·
     방패 쨍·폭발·레이저·카드 섞기·하프·동전 샤워·불꽃 라이저)을 겹치고,
     스테레오 패닝(가로줄 왼쪽→오른쪽 등)과 마스터 컴프레서로 중복 발동해도
     찌그러지지 않게 했다. 소리 끄기(__pgMute)면 전부 무음. */
  let AC = null, master = null, bgmMaster = null, verbSend = null, echoSend = null, routeBgm = false;
  /* 0.36.7 소리 설정 — 배경음/효과음을 기기 볼륨과 별도로 앱 안에서만 조절한다.
     기기 미디어 볼륨은 건드리지 않고(슬라이더는 앱 내부 GainNode만 움직임),
     mixOther(기본 켜짐)면 오디오 포커스를 요청하지 않아 유튜브 등 다른 앱 소리가
     중단·덕킹되지 않고 함께 들린다. 다른 앱 재생이 감지되면 게임 배경음만 자동
     으로 낮춰(22%) 소리가 겹쳐 시끄럽지 않게 한다. */
  let sndSet = { sfxVol: 100, bgmVol: 55, mixOther: true, mute: false };
  let bgmDuck = 1, bgmFeverGain = 1, bgmOtherActive = false, lastMixSent = null; /* 0.37.3 피버 배경음만 약간 크게 */
  const volGain = (v, max) => { const n = Number(v); return Math.pow(Math.max(0, Math.min(100, Number.isFinite(n) ? n : 100)) / 100, 1.5) * max; }; /* 0.41.25 NaN 볼륨이 게인을 NaN으로 만들어 무음되던 버그 차단 */
  const pgVol = (v, def) => { const n = Number(v); return Number.isFinite(n) ? Math.max(0, Math.min(100, Math.round(n))) : def; };
  function applyAudioSettings(pp, forceMix) {
    if (pp) sndSet = { sfxVol: pgVol(pp.sfxVol, 100), bgmVol: pgVol(pp.bgmVol, 55), mixOther: pp.mixOther !== false, mute: !!pp.mute }; /* 0.41.25 알지팡 볼륨은 알지팡 설정만 따른다 */
    window.__pgMute = !!sndSet.mute || !!window.__pgFeatureOff; /* 0.41.24 기능별 소리 설정 */
    window.__pgSfxVol = sndSet.sfxVol; window.__pgBgmVol = sndSet.bgmVol; window.__pgMixOther = sndSet.mixOther;
    try {
      const b = window.ATNativeAudio;
      if (b && (forceMix || lastMixSent !== sndSet.mixOther)) {
        lastMixSent = sndSet.mixOther;
        if (b.setMixWithOthers) b.setMixWithOthers(!!sndSet.mixOther);
        else if (sndSet.mixOther) { if (b.abandonAudioFocus) b.abandonAudioFocus(); }
        else if (b.requestAudioFocus) b.requestAudioFocus();
      }
    } catch (e) { /* 네이티브 다리 없음(브라우저/iOS) — 앱 내부 볼륨만 분리 적용 */ }
    if (!AC) return;
    const t = AC.currentTime;
    if (master) master.gain.setTargetAtTime(sndSet.mute ? 0 : volGain(sndSet.sfxVol * (pgVol(window.__pgFeatureVol,100)/100), 0.95), t, 0.03); /* 0.41.16 다른 앱 소리와 겹치면 자동 음소거 */
    if (bgmMaster) bgmMaster.gain.setTargetAtTime(sndSet.mute ? 0 : volGain(sndSet.bgmVol * (pgVol(window.__pgFeatureVol,100)/100), 0.55) * bgmDuck * bgmFeverGain, t, 0.08);
  }
  window.__pgApplyAudio = () => { applyAudioSettings(); if (AC && AC.state === 'suspended') AC.resume().catch(() => {}); }; /* 0.41.25 설정 토글 즉시 반영 */
  function audio() {
    try { /* 0.41.24 알지팡 볼륨과 녹음 볼륨 완전 분리 — 알지팡 소리가 녹음 재생 볼륨을 건드리지 않는다 */
      if (!AC) {
        AC = new (window.AudioContext || window.webkitAudioContext)();
        master = AC.createGain(); master.gain.value = volGain(sndSet.sfxVol * (pgVol(window.__pgFeatureVol,100)/100), 0.95);
        bgmMaster = AC.createGain(); bgmMaster.gain.value = volGain(sndSet.bgmVol * (pgVol(window.__pgFeatureVol,100)/100), 0.55) * bgmDuck * bgmFeverGain;
        try { const comp = AC.createDynamicsCompressor();
          comp.threshold.value = -13; comp.knee.value = 26; comp.ratio.value = 3.5; comp.attack.value = 0.007; comp.release.value = 0.26; /* 0.39.0 뭉개짐 방지 — 약한 압축+넓은 니, 피크만 다듬음 */
          master.connect(comp); bgmMaster.connect(comp); comp.connect(AC.destination);
          /* 0.36.6 럭셔리 홀 리버브 + 스테레오 에코 — 모든 효과음에 공간감·잔향을 입힌다(파일 없음) */
          const verb = AC.createConvolver(), vlen = Math.floor(AC.sampleRate * 1.9), imp = AC.createBuffer(2, vlen, AC.sampleRate);
          for (let ch = 0; ch < 2; ch++) { const d = imp.getChannelData(ch);
            for (let i = 0; i < vlen; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / vlen, 2.4); }
          verb.buffer = imp;
          verbSend = AC.createGain(); verbSend.gain.value = 0.2; /* 0.39.0 잔향 축소 — 중복 발동 시 소리가 묻히지 않게 */
          const vGain = AC.createGain(); vGain.gain.value = 0.55;
          verbSend.connect(verb); verb.connect(vGain); vGain.connect(comp);
          const echo = AC.createDelay(1); echo.delayTime.value = 0.16;
          const fb = AC.createGain(); fb.gain.value = 0.32;
          const eFilt = AC.createBiquadFilter(); eFilt.type = 'lowpass'; eFilt.frequency.value = 4200;
          echoSend = AC.createGain(); echoSend.gain.value = 0.09;
          const eGain = AC.createGain(); eGain.gain.value = 0.5;
          echoSend.connect(echo); echo.connect(eFilt); eFilt.connect(fb); fb.connect(echo);
          echo.connect(eGain); eGain.connect(comp);
          /* 0.36.7 리버브·에코는 볼륨 게인 뒤에서 보낸다 — 슬라이더 0이면 잔향까지 무음 */
          master.connect(verbSend); master.connect(echoSend);
          const bgmVerb = AC.createGain(); bgmVerb.gain.value = 0.45; bgmMaster.connect(bgmVerb); bgmVerb.connect(verbSend);
        } catch (e) { master.connect(AC.destination); if (bgmMaster) bgmMaster.connect(AC.destination); verbSend = echoSend = null; }
      }
      if (AC.state === 'suspended') AC.resume().catch(() => {});
      return AC;
    } catch (e) { return null; }
  }
  let toneLive = 0, sfxBoost = 1; /* 0.37.3 아이템 효과음 기본 볼륨 강화용 배율(배경음에는 적용 안 함) */
  const withSfxBoost = (boost, fn) => { const prev = sfxBoost; sfxBoost = prev * boost; try { return fn(); } finally { sfxBoost = prev; } };
  /* 0.39.0 아이템 중복 효과음 묻힘/뭉개짐 수정 —
     원인: 중복 발동음이 같은 순간·같은 패닝·같은 음높이로 겹쳐 서로 가리고(마스킹),
     합쳐진 음압을 강한 컴프레서가 눌러 뭉갰다. 해결: 발동마다 55ms씩 시간 분리 +
     좌우 패닝 회전 + 음높이 미세 분리 + 합산 게인 정규화(1/√n)로 각 아이템음이
     따로 들리게 하고, 보이스 우선순위(핵심음 예약)로 장식음이 핵심음을 밀어내지 못하게 한다. */
  let sfxDelay = 0, sfxPan = 0, sfxPitch = 1, sfxPrio = 1, sfxSlot = 0; /* prio 0=장식 1=일반 2=핵심(아이템·폭탄·피버·클리어) */
  const withSfxCtx = (ctx, fn) => { const pd = sfxDelay, pp = sfxPan, pt = sfxPitch, pr = sfxPrio, pb = sfxBoost, ps = sfxSlot; if (ctx.slot != null) sfxSlot = ctx.slot;
    sfxDelay = pd + (ctx.delay || 0); sfxPan = Math.max(-0.9, Math.min(0.9, pp + (ctx.pan || 0)));
    sfxPitch = pt * (ctx.pitch || 1); if (ctx.prio != null) sfxPrio = ctx.prio; if (ctx.boost) sfxBoost = pb * ctx.boost;
    try { return fn(); } finally { sfxDelay = pd; sfxPan = pp; sfxPitch = pt; sfxPrio = pr; sfxBoost = pb; sfxSlot = ps; } };
  const voiceRoom = () => sfxPrio >= 2 ? toneLive <= 460 : sfxPrio === 1 ? toneLive <= 320 : toneLive <= 170;
  let itemSndSeq = 0, itemSndLastAt = -9999;
  const itemSndCtx = boost => { const now = performance.now();
    if (now - itemSndLastAt > 420) itemSndSeq = 0; /* 간격이 벌어지면 첫 소리로 리셋 */
    itemSndLastAt = now; const slot = itemSndSeq++;
    adaptFxSends(); duckBgmBrief(slot);
    return { slot: slot, boost: boost / Math.sqrt(1 + Math.min(slot, 6) * 0.55), prio: 2,
      delay: Math.min(slot, 6) * 0.055,
      pan: [0, -0.55, 0.55, -0.32, 0.32, -0.75, 0.75][slot % 7],
      pitch: [1, 1.059, 0.944, 1.122, 0.891, 1.189, 0.841][slot % 7] }; };
  let fxSendT = 0;
  function adaptFxSends() { /* 동시 발음이 많을수록 잔향·에코를 줄여 핵심음이 묻히지 않게, 잠시 뒤 복원 */
    if (!AC || !verbSend) return;
    const k = 1 / (1 + toneLive / 150), t = AC.currentTime;
    try { verbSend.gain.setTargetAtTime(0.2 * k, t, 0.05); if (echoSend) echoSend.gain.setTargetAtTime(0.09 * k, t, 0.05); } catch (e) {}
    clearTimeout(fxSendT); fxSendT = setTimeout(() => { if (!AC || !verbSend) return;
      try { verbSend.gain.setTargetAtTime(0.2, AC.currentTime, 0.25); if (echoSend) echoSend.gain.setTargetAtTime(0.09, AC.currentTime, 0.25); } catch (e) {} }, 1400);
  }
  let bgmDuckT = 0;
  function duckBgmBrief(slot) { /* 아이템이 겹칠 때만 배경음을 잠깐 낮춰 효과음이 앞으로 나오게 */
    if (!AC || !bgmMaster || slot < 1) return;
    try { bgmMaster.gain.setTargetAtTime((sndSet.mute ? 0 : volGain(sndSet.bgmVol * (pgVol(window.__pgFeatureVol,100)/100), 0.55) * bgmDuck * bgmFeverGain) * 0.45, AC.currentTime, 0.04); } catch (e) {}
    clearTimeout(bgmDuckT); bgmDuckT = setTimeout(() => applyAudioSettings(), 520);
  }
  const TONE_MAX = 460; /* 0.36.7 피버(169음)+배경음+폭탄 동시 발동까지 수용 */ /* 0.36.6 화려한 레이어(종·브라스·합창·불꽃)용 상한 — 컴프레서+리버브로 클리핑 방지, 짧은 음 위주라 랙 없음 */
  function out(ac, pan) {
    const bus = (pan && ac.createStereoPanner) ? ac.createStereoPanner() : ac.createGain();
    if (bus.pan) bus.pan.value = Math.max(-1, Math.min(1, pan || 0));
    bus.connect(routeBgm && bgmMaster ? bgmMaster : master); /* 0.36.7 배경음/효과음 버스 분리 */
    return bus;
  }
  /* tone(주파수, 길이, 파형, 볼륨, 지연, 끝주파수(슬라이드), 패닝) */
  function tone(freq, dur, type, vol, when, slideTo, pan) {
    if (!routeBgm && !voiceRoom()) return; if (toneLive > TONE_MAX && sfxPrio < 3) return; /* 0.39.0 클리어·피버 최우선 예약 */
    bgmUpdateDuck(); if (window.__pgMute || (routeBgm ? sndSet.bgmVol <= 0 : sndSet.sfxVol <= 0)) return;
    const ac = audio(); if (!ac) return;
    try {
      const t = ac.currentTime + (when || 0) + (routeBgm ? 0 : sfxDelay), o = ac.createOscillator(), g = ac.createGain(); toneLive++; o.onended = () => { toneLive = Math.max(0, toneLive - 1); };
      o.type = type || 'sine'; o.frequency.setValueAtTime(Math.max(20, freq * (routeBgm ? 1 : sfxPitch)), t);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo * (routeBgm ? 1 : sfxPitch)), t + dur);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime((vol || 0.08) * (routeBgm ? 1 : sfxBoost), t + Math.min(0.012, dur / 3));
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(out(ac, routeBgm ? pan : Math.max(-1, Math.min(1, (pan || 0) * 0.7 + sfxPan)))); o.start(t); o.stop(t + dur + 0.02);
    } catch (e) { /* 소리 없이 진행 */ }
  }
  let noiseBuf = null;
  /* noise(길이, 볼륨, 지연, 필터 시작Hz, 필터 끝Hz, 패닝) — 후쉬·폭발·불꽃·카드 소리 */
  function noise(dur, vol, when, f0, f1, pan) {
    if (!routeBgm && !voiceRoom()) return; if (toneLive > TONE_MAX && sfxPrio < 3) return; /* 0.39.0 클리어·피버 최우선 예약 */
    if (window.__pgMute || (routeBgm ? sndSet.bgmVol <= 0 : sndSet.sfxVol <= 0)) return;
    const ac = audio(); if (!ac) return;
    try {
      if (!noiseBuf) { noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
        const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
      const t = ac.currentTime + (when || 0) + (routeBgm ? 0 : sfxDelay), src = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain();
      toneLive++; src.onended = () => { toneLive = Math.max(0, toneLive - 1); };
      src.buffer = noiseBuf; src.loop = true;
      fl.type = (f0 || 800) >= 2500 ? 'highpass' : 'lowpass';
      fl.frequency.setValueAtTime((f0 || 800) * (routeBgm ? 1 : sfxPitch), t);
      if (f1) fl.frequency.exponentialRampToValueAtTime(Math.max(40, f1 * (routeBgm ? 1 : sfxPitch)), t + dur);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime((vol || 0.06) * (routeBgm ? 1 : sfxBoost), t + Math.min(0.02, dur / 4));
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(fl); fl.connect(g); g.connect(out(ac, routeBgm ? pan : Math.max(-1, Math.min(1, (pan || 0) * 0.7 + sfxPan)))); src.start(t); src.stop(t + dur + 0.02);
    } catch (e) { /* 소리 없이 진행 */ }
  }
  const PENTA = [1046, 1175, 1318, 1568, 1760, 2093, 2349, 2637, 3136, 3520, 4186];
  const arp = (seq, step, dur, type, vol, at) => seq.forEach((f, i) => { tone(f, dur, type || 'triangle', vol || 0.07, (at || 0) + i * step); tone(f * 2, dur * 0.6, 'sine', (vol || 0.07) * 0.35, (at || 0) + i * step + 0.015); });
  const chord = (seq, dur, vol, at) => seq.forEach(f => { tone(f, dur, 'triangle', vol || 0.05, at || 0); tone(f * 2, dur * 0.7, 'sine', (vol || 0.05) * 0.3, (at || 0) + 0.02); });
  const sparkle = (n, at, vol) => withSfxCtx({ prio: 0 }, () => { if (toneLive > 300) n = Math.min(n, 3); /* 0.38.0 동시 발동 시 장식음만 줄여 랙 방지(핵심음 유지) */ for (let i = 0; i < n; i++) tone(PENTA[Math.floor(Math.random() * PENTA.length)], 0.16, 'sine', vol || 0.035, (at || 0) + i * 0.045 + Math.random() * 0.03, 0, Math.random() * 1.6 - 0.8); });
  const coin = (at, pan) => withSfxCtx({ prio: 0 }, () => { if (toneLive > 200) return; /* 0.38.0 과부하 시 동전 장식음 생략 */ const b = 1400 + Math.random() * 700; tone(b, 0.07, 'square', 0.028, at, 0, pan); tone(b * 1.5, 0.22, 'square', 0.026, at + 0.06, 0, pan); tone(b * 2, 0.18, 'sine', 0.03, at + 0.06, 0, pan); });
  const thump = (at, vol) => { tone(96, 0.28, 'sine', vol || 0.16, at, 42); noise(0.18, 0.05, at, 300, 90); };
  /* 0.36.6 화려한 악기 레이어 — 크리스털 종·브라스·합창·드럼·라이저·후쉬·불꽃 */
  const bell = (f, at, vol, pan) => { tone(f, 0.85, 'sine', vol || 0.05, at, 0, pan); tone(f * 2.76, 0.42, 'sine', (vol || 0.05) * 0.42, at, 0, pan); tone(f * 5.4, 0.2, 'sine', (vol || 0.05) * 0.18, at, 0, pan); };
  const brass = (f, dur, at, vol) => { tone(f, dur, 'sawtooth', vol || 0.035, at); tone(f * 1.003, dur, 'square', (vol || 0.035) * 0.55, at); tone(f * 2, dur * 0.8, 'triangle', (vol || 0.035) * 0.7, at + 0.015); };
  const choir = (seq, dur, at, vol) => seq.forEach(f => { tone(f, dur, 'sine', vol || 0.04, at); tone(f * 1.004, dur, 'triangle', (vol || 0.04) * 0.7, at + 0.03); tone(f * 0.5, dur, 'sine', (vol || 0.04) * 0.55, at); });
  const drum = (at, vol) => { thump(at, vol || 0.14); noise(0.09, 0.055, at + 0.02, 5200, 7600, -0.35); noise(0.16, 0.045, at, 1800, 700, 0.3); };
  const riser = (dur, at, vol) => { tone(220, dur, 'sawtooth', vol || 0.035, at, 1760); tone(440, dur, 'square', (vol || 0.035) * 0.5, at, 3520); noise(dur, 0.045, at, 500, 6800, -0.5); noise(dur, 0.04, at + 0.04, 6800, 900, 0.5); };
  const whoosh = (at, vol) => { noise(0.34, vol || 0.05, at, 650, 5200, -0.75); noise(0.34, (vol || 0.05) * 0.9, at + 0.07, 5200, 800, 0.75); };
  const gliss = (seq, at, vol) => seq.forEach((f, i) => bell(f, (at || 0) + i * 0.045, vol || 0.04, -0.8 + i * (1.6 / Math.max(1, seq.length - 1))));
  const firework = (at, pan) => { thump(at, 0.15); noise(0.55, 0.1, at, 1500, 90, pan || 0);
    for (let i = 0; i < 10; i++) { noise(0.045, 0.04, at + 0.16 + i * 0.055 + Math.random() * 0.04, 2600 + Math.random() * 2600, 600, Math.random() * 1.9 - 0.95);
      tone(1500 + Math.random() * 2200, 0.12, 'sine', 0.028, at + 0.16 + i * 0.055, 700, Math.random() * 1.9 - 0.95); }
    sparkle(8, at + 0.2, 0.032); };
  const finale = (at, big) => { [523, 659, 784, 1046].forEach(f => brass(f, big ? 1.15 : 0.8, at, big ? 0.04 : 0.032));
    choir([523, 659, 784, 1046, 1318], big ? 1.25 : 0.9, at + 0.04, 0.04);
    [1046, 1318, 1568, 2093].forEach((f, i) => bell(f, at + i * 0.07, 0.045, -0.6 + i * 0.4));
    drum(at, big ? 0.18 : 0.13); if (big) { drum(at + 0.28, 0.14); firework(at + 0.35, -0.55); firework(at + 0.62, 0.55); }
    sparkle(big ? 16 : 9, at + 0.15); };
  const sndPop = chain => { const base = [659, 784, 880, 1046, 1175, 1318, 1568, 1760, 2093][Math.min(8, Math.max(0, chain - 1))];
    tone(base, 0.16, 'triangle', 0.095, 0, base * 1.5); tone(base * 1.5, 0.14, 'sine', 0.06, 0.035, base * 2);
    bell(base * 2, 0.05, 0.032, chain % 2 ? 0.45 : -0.45); noise(0.09, 0.032, 0, 2600, 6200, chain % 2 ? -0.5 : 0.5);
    sparkle(Math.min(10, 3 + chain), 0.06, 0.03); if (chain >= 3) { whoosh(0.02, 0.04); arp([base, base * 1.25, base * 1.5, base * 2], 0.05, 0.28, 'sine', 0.05, 0.08); }
    if (chain >= 5) finale(0.22, chain >= 7); };
  /* 0.37.2 폭탄음 최대 강화 — 종·동전 같은 럭셔리 공통 레이어 없이 진짜 폭탄이
     터지는 소리로: 도화선 치익(가속 크래클) → 낙하 휘슬 → 초기 크랙(충격파
     트랜지언트) → 서브 베이스 압력파(180→22Hz) → 폭발 본체+좌우 충격파 →
     땅 울림 럼블 → 잔해·파편·금속 샤프넬 → 2·3차 폭발 → 먼 메아리 폭발 →
     연기 히스까지. 특수타일 💥는 더 크게·길게. */
  const sndBomb = big => {
    const k = big ? 1.55 : 1.22; /* 0.37.3 폭탄 아이템/특수타일 기본 음압 강화 */
    /* 도화선: 점점 빨라지는 치익 크래클 + 불꽃 히스 */
    for (let i = 0; i < 22; i += (sfxSlot >= 2 ? 3 : 1)) noise(0.03, 0.055 * k, i * i * 0.00072, /* 0.39.0 중복 시 장식 크래클만 솎음 */ 5600 + i * 180, 8200, (i % 2 ? 0.55 : -0.55) * (1 - i / 26));
    noise(0.36, 0.05 * k, 0, 6800, 9000, -0.35); noise(0.36, 0.045 * k, 0.04, 6200, 8600, 0.35);
    tone(2600, 0.34, 'sine', 0.04 * k, 0.02, 380); /* 떨어지는 휘슬 */
    tone(3900, 0.3, 'triangle', 0.018 * k, 0.06, 570);
    noise(0.3, 0.05 * k, 0.05, 3200, 420, -0.45); noise(0.3, 0.045 * k, 0.08, 3200, 420, 0.45);
    const at = 0.36;
    /* 초기 크랙 — 폭발 첫 순간의 날카로운 충격파 */
    noise(0.07, 0.3 * k, at, 9000, 1400); noise(0.05, 0.24 * k, at, 5200, 900, -0.8); noise(0.05, 0.24 * k, at + 0.012, 5200, 900, 0.8);
    tone(1400, 0.06, 'square', 0.1 * k, at, 180); tone(2400, 0.045, 'sawtooth', 0.07 * k, at, 320, -0.6); tone(2400, 0.045, 'sawtooth', 0.07 * k, at + 0.015, 320, 0.6);
    /* 압력파·서브 베이스 — 몸으로 느끼는 저음 */
    thump(at, 0.34 * k); thump(at + 0.045, 0.26 * k); thump(at + 0.11, 0.18 * k);
    tone(180, 1.05, 'sine', 0.3 * k, at, 22); tone(96, 1.3, 'sine', 0.26 * k, at, 20); tone(54, 1.5, 'sine', 0.2 * k, at + 0.03, 18);
    tone(260, 0.65, 'sawtooth', 0.12 * k, at, 30); tone(173, 0.8, 'square', 0.08 * k, at + 0.02, 26);
    /* 0.37.3 실제 폭발 압력파 — 초저음 붐·공기 충격·짧은 정적 뒤 럼블 */
    tone(220, 1.25, 'sine', 0.34 * k, at, 18); tone(132, 1.55, 'triangle', 0.22 * k, at + 0.015, 16);
    noise(0.16, 0.34 * k, at, 12000, 1800); noise(1.35, 0.2 * k, at + 0.02, 950, 36);
    noise(0.48, 0.13 * k, at + 0.18, 2600, 180, -0.9); noise(0.48, 0.13 * k, at + 0.22, 2600, 180, 0.9);
    [0.16, 0.27, 0.43, 0.63, 0.9].forEach((d, i) => tone(82 - i * 7, 0.55, 'sine', (0.16 - i * 0.018) * k, at + d, 24, i % 2 ? 0.35 : -0.35));
    /* 폭발 본체 + 좌우로 퍼지는 충격파 */
    noise(1.15, 0.24 * k, at, 1800, 48); noise(0.8, 0.16 * k, at, 6400, 240, -0.85); noise(0.8, 0.16 * k, at + 0.03, 6400, 240, 0.85);
    noise(0.55, 0.12 * k, at + 0.08, 2600, 160, -0.5); noise(0.55, 0.12 * k, at + 0.12, 2600, 160, 0.5);
    /* 땅 울림 럼블 — 불규칙한 저음 진동 */
    noise(1.9, 0.09 * k, at + 0.2, 380, 45);
    [0.34, 0.52, 0.74, 1.02].forEach((d, i) => { thump(at + d, (0.13 - i * 0.022) * k); noise(0.42, 0.07 * k, at + d, 520, 55, i % 2 ? 0.5 : -0.5); });
    /* 잔해·파편 낙하 + 금속 샤프넬 핑 */
    for (let i = 0; i < 24; i += (sfxSlot >= 2 ? 2 : 1)) { const d = at + 0.24 + i * 0.055 + Math.random() * 0.06;
      noise(0.05, 0.055 * k, d, 800 + Math.random() * 3800, 200, Math.random() * 1.9 - 0.95);
      tone(240 + Math.random() * 1100, 0.1, 'triangle', 0.045 * k, d, 90, Math.random() * 1.8 - 0.9); }
    for (let i = 0; i < 12; i += (sfxSlot >= 2 ? 2 : 1)) { const d = at + 0.3 + i * 0.09 + Math.random() * 0.05, f = 1800 + Math.random() * 3200;
      tone(f, 0.16, 'sine', 0.03 * k, d, f * 0.62, Math.random() * 1.9 - 0.95);
      tone(f * 2.76, 0.08, 'sine', 0.014 * k, d, f * 1.7, Math.random() * 1.9 - 0.95); }
    /* 2·3차 폭발 + 먼 메아리 */
    thump(at + 0.78, 0.16 * k); noise(0.6, 0.12 * k, at + 0.78, 1200, 60, 0.45); tone(120, 0.6, 'sine', 0.13 * k, at + 0.78, 26);
    thump(at + 1.22, 0.1 * k); noise(0.55, 0.08 * k, at + 1.22, 760, 52, -0.45);
    thump(at + 1.62, 0.06 * k); noise(0.7, 0.045 * k, at + 1.62, 480, 44, 0.3);
    noise(1.6, 0.035 * k, at + 0.9, 5200, 2600, -0.3); /* 연기 히스 */
    try { if (navigator.vibrate) navigator.vibrate(big ? [90, 45, 220, 60, 90] : [65, 40, 170, 50, 70]); } catch (e) { /* 진동 없음 */ }
  };
  /* 0.36.7 피버 전용 — 최대한 화려하고 럭셔리하게: 불꽃 라이저+드럼 빌드업+
     브라스·합창·크리스털 종·하프 글리산도·동전 샤워·불꽃 3발·대형 피날레 */
  const sndFever = () => {
    noise(0.9, 0.1, 0, 420, 6400, -0.6); noise(0.85, 0.09, 0.08, 6400, 800, 0.6); /* 불꽃 후쉬 좌우 */
    riser(0.72, 0, 0.045); whoosh(0.05, 0.06);
    [0, 0.18, 0.36, 0.5, 0.62].forEach((at, i) => drum(at, 0.12 + i * 0.025)); /* 드럼 빌드업 */
    gliss([523, 659, 784, 1046, 1318, 1568, 2093, 2637, 3136, 4186], 0.3, 0.045); /* 하프 글리산도 */
    [523, 659, 784, 1046].forEach((f, i) => { brass(f, 0.65, 0.72 + i * 0.07, 0.045); bell(f * 2, 0.74 + i * 0.07, 0.045, -0.7 + i * 0.45); });
    choir([523, 659, 784, 1046, 1318, 1568], 1.5, 0.8, 0.045);
    finale(1.05, false); /* 피버 전용 레이어와 겹쳐도 랙 없게 피날레는 중간 크기 */
    for (let i = 0; i < 14; i++) coin(0.85 + i * 0.07 + Math.random() * 0.04, Math.random() * 1.9 - 0.95);
    firework(1.35, -0.6); firework(1.68, 0.6);
    sparkle(14, 0.9, 0.034); sparkle(8, 1.7, 0.03);
    try { if (navigator.vibrate) navigator.vibrate([40, 35, 40, 35, 120]); } catch (e) { /* 진동 없음 */ }
  };
  /* 0.37.2 피버 타임 전용 효과음 — 피버 아이템음(sndFever)과 별도로 만든
     게이지 MAX 진입 전용 사운드. 점화 후쉬 → 사이렌 라이즈 → 심장박동 드럼
     롤 → Dmaj7 브라스 스탭(피버 음악과 같은 조) → 합창·크리스털 종·하프
     글리산도 → 동전 샤워·불꽃·대형 피날레로 '피버 타임 시작'을 알린다. */
  const sndFeverTime = () => withSfxCtx({ prio: 3 }, () => { /* 0.39.0 최우선 예약 */
    noise(0.55, 0.11, 0, 380, 7600, -0.7); noise(0.5, 0.1, 0.07, 7600, 700, 0.7); /* 점화 후쉬 좌우 */
    noise(0.7, 0.05, 0.05, 5200, 9000, 0); /* 불꽃 치익 */
    tone(440, 0.62, 'sawtooth', 0.045, 0, 1760, -0.4); tone(660, 0.62, 'square', 0.028, 0.04, 2640, 0.4); /* 사이렌 라이즈 */
    tone(880, 0.5, 'triangle', 0.04, 0.1, 3520);
    [0, 0.16, 0.3, 0.42, 0.52, 0.6].forEach((at, i) => drum(at, 0.11 + i * 0.028)); /* 심장박동 드럼 롤 */
    thump(0.68, 0.2);
    [587, 740, 880, 1108].forEach((f, i) => { brass(f, 0.7, 0.68 + i * 0.06, 0.048); bell(f * 2, 0.7 + i * 0.06, 0.046, -0.75 + i * 0.5); }); /* Dmaj7 스탭 */
    choir([587, 740, 880, 1108, 1479], 1.6, 0.78, 0.046);
    gliss([587, 740, 880, 1108, 1479, 1760, 2349, 2959, 3520, 4699], 0.42, 0.046); /* 하프 글리산도 */
    finale(1.08, false); /* 동시 발음 상한·랙 방지 — 피날레는 중간 크기 */
    for (let i = 0; i < 10; i++) coin(0.9 + i * 0.07 + Math.random() * 0.04, Math.random() * 1.9 - 0.95);
    firework(1.42, -0.65); firework(1.78, 0.65);
    sparkle(10, 0.95, 0.035); sparkle(6, 1.8, 0.032);
    try { if (navigator.vibrate) navigator.vibrate([55, 40, 55, 40, 160]); } catch (e) { /* 진동 없음 */ }
  });
  const sndFeverEnd = () => { [2093, 1568, 1318, 1046].forEach((f, i) => bell(f, i * 0.11, 0.04, 0.6 - i * 0.4));
    choir([784, 1046, 1318], 0.8, 0.35, 0.035); sparkle(8, 0.3, 0.028); };
  const sndTick = last => { bell(last ? 2093 : 1568, 0, last ? 0.055 : 0.04, 0); tone(last ? 1046 : 880, 0.09, 'square', 0.035, 0.02); };
  /* 아이템 13종 전용 효과음 — 사용 즉시 공통 팝+후쉬 위에 고유 레이어가 겹친다 */
  const sndItemBase = kind => {
    if (kind === 'bomb') { sndBomb(false); return; } /* 0.36.7 폭탄은 폭탄음만 */
    if (kind === 'fever') { sndFever(); return; }    /* 0.36.7 피버는 전용 화려 팡파레 */
    tone(880, 0.1, 'triangle', 0.07, 0, 1568); noise(0.22, 0.035, 0, 900, 4200); /* 공통: 팝+후쉬 */
    whoosh(0, 0.045); bell(1568, 0.02, 0.04, -0.5); if (sfxSlot < 2) { bell(2093, 0.09, 0.038, 0.5); riser(0.32, 0, 0.022); } /* 0.39.0 중복 시 공통 장식만 솎아 고유음이 또렷하게 */
    if (kind === 'life') { /* ♥ 심장박동 + 따뜻한 치유 화음 */
      thump(0.02, 0.15); thump(0.24, 0.12); thump(0.52, 0.1);
      arp([523, 659, 784, 1046, 1318], 0.09, 0.4, 'sine', 0.065, 0.05);
      chord([523, 659, 784, 1046], 0.9, 0.045, 0.5); sparkle(7, 0.45);
    } else if (kind === 'clock') { /* ◷ 째깍째깍 + 시간 종소리 */
      for (let i = 0; i < 8; i++) tone(i % 2 ? 920 : 1240, 0.035, 'square', 0.045, i * 0.075, 0, i % 2 ? 0.5 : -0.5);
      arp([1046, 1318, 1568, 2093, 2637], 0.08, 0.35, 'triangle', 0.07, 0.55);
      [1568, 2093].forEach(f => tone(f, 0.8, 'sine', 0.055, 0.95)); sparkle(5, 0.9);
    } else if (kind === 'star') { /* ★ 반짝이는 별빛 아르페지오 */
      arp([1318, 1568, 2093, 2637, 3136, 2637, 2093, 2637, 3136, 4186], 0.065, 0.3, 'sine', 0.06, 0.03);
      chord([1046, 1318, 1568, 2093], 0.8, 0.04, 0.55); sparkle(12, 0.1);
    } else if (kind === 'magnet') { /* ◎ 윙윙 끌어당기는 자석 + 수집 팝 연쇄 */
      tone(160, 0.65, 'sawtooth', 0.045, 0, 720); tone(320, 0.65, 'triangle', 0.05, 0.05, 1440);
      noise(0.6, 0.05, 0, 3800, 500);
      for (let i = 0; i < 12; i++) tone(620 + i * 95, 0.09, 'sine', 0.055, 0.35 + i * 0.05, 900 + i * 120, (i % 2 ? 0.7 : -0.7) * (1 - i / 14));
      chord([784, 1046, 1318], 0.6, 0.05, 0.95); sparkle(6, 0.9);
    } else if (kind === 'shield') { /* ⛨ 금속 방패 쨍 + 보호막 웅웅 */
      [1244, 1865, 2489, 3312].forEach((f, i) => tone(f, 0.55 - i * 0.08, 'square', 0.032, i * 0.012));
      tone(220, 0.7, 'triangle', 0.07, 0.03, 440); tone(440, 0.7, 'sine', 0.05, 0.03, 660);
      noise(0.4, 0.03, 0.02, 3200, 900); chord([523, 784, 1046], 0.8, 0.045, 0.4); sparkle(5, 0.5);
    } else if (kind === 'bomb') { /* ✸ 도화선 치익 + 대폭발 + 잔해 */
      noise(0.28, 0.05, 0, 5200, 7000); tone(1800, 0.28, 'sawtooth', 0.02, 0, 2400);
      thump(0.3, 0.22); noise(0.75, 0.16, 0.3, 1400, 70); tone(150, 0.7, 'sawtooth', 0.09, 0.3, 38);
      for (let i = 0; i < 9; i++) { noise(0.06, 0.045, 0.55 + i * 0.07 + Math.random() * 0.04, 900 + Math.random() * 1800, 300, Math.random() * 1.8 - 0.9); tone(300 + Math.random() * 500, 0.08, 'triangle', 0.04, 0.55 + i * 0.07, 120); }
      thump(0.95, 0.1); sparkle(4, 1.0, 0.025);
    } else if (kind === 'rowline' || kind === 'colline') { /* ↔↕ 레이저 빔 + 줄 따라 터지는 팝 */
      const row = kind === 'rowline';
      tone(row ? 320 : 2600, 0.42, 'sawtooth', 0.055, 0, row ? 2600 : 320);
      tone(row ? 640 : 1300, 0.42, 'square', 0.028, 0.02, row ? 1300 : 640);
      noise(0.42, 0.06, 0, row ? 700 : 4200, row ? 4200 : 700, row ? -0.6 : 0);
      for (let i = 0; i < 7; i++) { tone(row ? 700 + i * 160 : 1700 - i * 160, 0.1, 'triangle', 0.065, 0.12 + i * 0.055, 0, row ? -0.85 + i * 0.28 : 0); noise(0.05, 0.03, 0.12 + i * 0.055, 2400, 4800, row ? -0.85 + i * 0.28 : 0); }
      thump(0.55, 0.12); sparkle(6, 0.55);
    } else if (kind === 'cross') { /* ✚ 십자 더블 레이저 + 폭발 */
      tone(320, 0.42, 'sawtooth', 0.05, 0, 2600); tone(2600, 0.42, 'sawtooth', 0.05, 0.06, 320);
      noise(0.5, 0.07, 0, 800, 4600); noise(0.5, 0.06, 0.06, 4600, 800);
      for (let i = 0; i < 7; i++) { tone(700 + i * 160, 0.1, 'triangle', 0.055, 0.14 + i * 0.05, 0, -0.85 + i * 0.28); tone(1700 - i * 160, 0.1, 'triangle', 0.055, 0.14 + i * 0.05); }
      thump(0.6, 0.16); noise(0.55, 0.1, 0.6, 1200, 80); chord([523, 784, 1046, 1318], 0.7, 0.045, 0.72); sparkle(8, 0.7);
    } else if (kind === 'shuffle') { /* ⇄ 카드 섞는 촤라락 + 뒤섞인 음계 */
      for (let i = 0; i < 11; i++) { noise(0.045, 0.055, i * 0.055, 3800, 6500, -0.8 + i * 0.16); tone(900 + (i * 373) % 1400, 0.05, 'square', 0.025, i * 0.055); }
      arp([784, 1175, 988, 1568, 1318, 2093], 0.07, 0.28, 'triangle', 0.06, 0.62);
      noise(0.35, 0.04, 0.6, 600, 3600); sparkle(6, 0.85);
    } else if (kind === 'rainbow') { /* 🌈 하프 글리산도 + 무지개 합창 */
      arp([523, 587, 659, 784, 880, 1046, 1175, 1318, 1568, 1760, 2093, 2637, 3136], 0.055, 0.45, 'sine', 0.055, 0.03);
      [523, 659, 784, 1046, 1318].forEach((f, i) => { tone(f, 1.0, 'sine', 0.04, 0.7 + i * 0.04); tone(f * 1.005, 1.0, 'triangle', 0.03, 0.7 + i * 0.04); });
      sparkle(14, 0.25); noise(0.7, 0.025, 0.2, 1200, 5200);
    } else if (kind === 'gold') { /* 👑 동전 샤워 + 금고 종 + 팡파레 */
      for (let i = 0; i < 18; i++) coin(0.05 + i * 0.065 + Math.random() * 0.05, Math.random() * 1.8 - 0.9);
      arp([784, 988, 1175, 1568, 1976], 0.09, 0.4, 'square', 0.04, 0.1);
      tone(2093, 0.9, 'sine', 0.06, 0.65); tone(2637, 0.9, 'sine', 0.05, 0.72);
      chord([1046, 1318, 1568, 2093], 1.0, 0.05, 0.8); sparkle(10, 0.7);
    } else if (kind === 'fever') { /* 🔥 불꽃 후쉬 + 라이저 + 드럼 팡파레 */
      noise(0.85, 0.09, 0, 500, 5200); noise(0.7, 0.06, 0.15, 4200, 900);
      tone(196, 0.8, 'sawtooth', 0.05, 0, 1568); tone(392, 0.8, 'square', 0.03, 0.05, 3136);
      [0, 0.22, 0.44, 0.66].forEach((at, i) => thump(at, 0.13 + i * 0.02));
      arp([523, 659, 784, 1046, 1318, 1568, 2093], 0.08, 0.4, 'square', 0.045, 0.72);
      chord([1046, 1318, 1568, 2093], 0.9, 0.05, 1.25); sparkle(12, 0.8);
    } else {
      arp([880, 1175, 1568, 2093], 0.07, 0.3, 'triangle', 0.07, 0.03); sparkle(6, 0.3);
    }
  };
  /* 0.37.3 기본 아이템 효과음 볼륨 상향 — 일반 아이템 ×1.3, 폭탄 ×1.42, 피버 ×1.22.
     효과음 슬라이더/기기 볼륨과는 별개로 아이템 사용음 자체의 기본 음압만 키운다. */
  const sndItem = kind => withSfxCtx(itemSndCtx(kind === 'bomb' ? 1.42 : kind === 'fever' ? 1.22 : 1.3), () => sndItemBase(kind)); /* 0.39.0 중복 분리 */
  /* 아이템 등장 알림음 — 작게 반짝 (사용음과 구분) */
  const sndItemSpawn = kind => { const base = { life: 880, clock: 1046, star: 1318, magnet: 740, shield: 659, bomb: 392, rowline: 784, colline: 698, cross: 587, shuffle: 988, rainbow: 1175, gold: 1568, fever: 523 }[kind] || 880;
    bell(base, 0, 0.05, -0.45); bell(base * 1.5, 0.08, 0.045, 0.45); bell(base * 2, 0.16, 0.04, 0);
    whoosh(0, 0.028); sparkle(7, 0.04, 0.03); };
  /* 특수타일(↔↕💥) 발동음 */
  const sndSpecial = sp => withSfxCtx(itemSndCtx(sp === 'bomb' ? 1.42 : 1.3), () => { /* 0.39.0 중복 분리 */
    if (sp === 'bomb') { sndBomb(true); return; } /* 0.36.7 💥 특수타일 더 큰 폭탄음 */
    sndItemBase(sp === 'row' ? 'rowline' : 'colline');
  });
  const sndTime = () => { [1046, 1318, 1568, 2093, 2637, 3136].forEach((f, i) => bell(f, i * 0.06, 0.055, -0.7 + i * 0.28));
    whoosh(0, 0.035); choir([784, 1046, 1318], 0.55, 0.3, 0.035); sparkle(8, 0.18); };
  const sndStage = () => { riser(0.55, 0, 0.04);
    [523, 659, 784, 1046, 1318, 1568, 2093].forEach((f, i) => { brass(f, 0.42, i * 0.09, 0.042); bell(f * 2, i * 0.09 + 0.03, 0.04, -0.7 + i * 0.23); });
    [0, 0.36, 0.72].forEach(at => drum(at, 0.15));
    finale(0.68, true); gliss([1046, 1318, 1568, 2093, 2637, 3136, 4186], 1.15, 0.04);
    for (let i = 0; i < 14; i++) coin(0.75 + i * 0.07 + Math.random() * 0.04, Math.random() * 1.8 - 0.9);
    firework(1.45, 0); sparkle(18, 0.8); };
  /* 0.37.4 스테이지 클리어 축하 효과음 — 클리어 화면 전용으로 별도 신설.
     스테이지 시작/다음 스테이지/목숨 부활음(sndStage)·연쇄 팡파레(sndFanfare)·
     피버음과 완전히 다른 소리로, 박수 물결+환호 → 트로피 팡파레 멜로디
     (도·미·솔·도—솔·도—미·솔·도) → 합창·크리스털 종·하프 글리산도 →
     동전 샤워·불꽃·대형 피날레 순서로 축하한다. 보스 클리어는 더 크게,
     999 최종 클리어는 2차 팡파레+불꽃까지 가장 크게. 효과음 슬라이더/
     전체 소리 끄기/기기 볼륨 분리는 기존 규칙 그대로 따른다. */
  let lastClearSndAt = -9999;
  const sndStageClear = (boss, final999) => withSfxCtx({ boost: final999 ? 1.35 : boss ? 1.28 : 1.2, prio: 3 }, () => {
    adaptFxSends(); duckBgmBrief(1);
    const _now = performance.now(), compact = !final999 && _now - lastClearSndAt < 2600; lastClearSndAt = _now; /* 0.39.0 연속 클리어: 앞 축하음이 아직 울리면 축소판으로 겹침·랙 방지 */
    const big = !!(boss || final999) && !compact;
    /* 박수 물결 — 짧은 클랩 노이즈를 좌우로 흩뿌려 관중 박수처럼 */
    for (let i = 0; i < (compact ? 10 : big ? 34 : 24); i++) {
      const at = Math.random() * 1.5 + (i % 3) * 0.12;
      noise(0.045, 0.05 + Math.random() * 0.035, at, 1400 + Math.random() * 1600, 700, Math.random() * 1.9 - 0.95);
    }
    noise(1.1, 0.045, 0.05, 900, 2600, -0.6); noise(1.1, 0.04, 0.18, 2600, 900, 0.6); /* 환호 후쉬 */
    /* 드럼 롤 → 트로피 팡파레 멜로디 */
    for (let i = 0; i < 10; i++) noise(0.05, 0.04 + i * 0.006, i * 0.045, 2400, 1200, i % 2 ? 0.4 : -0.4);
    thump(0.46, 0.2);
    const melody = [[523, 0.46, 0.16], [659, 0.62, 0.16], [784, 0.78, 0.16], [1046, 0.94, 0.34],
      [784, 1.3, 0.16], [1046, 1.46, 0.34], [1318, 1.82, 0.2], [1568, 2.02, 0.5]];
    melody.forEach(([f, at, dur], i) => { brass(f, dur + 0.12, at, 0.05);
      bell(f * 2, at + 0.02, 0.045, -0.75 + i * 0.21); tone(f / 2, dur + 0.1, 'triangle', 0.05, at); });
    [0.46, 0.94, 1.46, 2.02].forEach(at => drum(at, 0.16));
    choir([523, 659, 784, 1046], 1.1, 0.94, 0.045);
    choir([659, 784, 1046, 1318, 1568], 1.4, 1.9, 0.048);
    gliss([1046, 1318, 1568, 2093, 2637, 3136], 1.55, 0.045);
    for (let i = 0; i < (compact ? 4 : big ? 13 : 9); i++) coin(1.0 + i * 0.08 + Math.random() * 0.05, Math.random() * 1.9 - 0.95);
    if (!compact) finale(2.15, false); /* 동시 발음 상한·클리어 랙 방지 — 피날레는 중간 크기, 보스는 불꽃 추가 */
    if (!compact) firework(2.55, -0.6); if (big) firework(2.85, 0.6);
    sparkle(compact ? 5 : big ? 14 : 9, 1.1, 0.034); if (!compact) sparkle(7, 2.3, 0.032);
    if (final999) { /* 999 최종 클리어 — 2차 팡파레로 무한 해금까지 축하(동시 발음 상한 회피 위해 지연 재생) */
      setTimeout(() => { if (document.querySelector && !document.querySelector('.pg-clear')) return;
        [1046, 1318, 1568, 2093].forEach((f, i) => { brass(f, 0.55, i * 0.14, 0.052); bell(f * 2, 0.02 + i * 0.14, 0.048, -0.7 + i * 0.45); });
        finale(0.6, true); firework(1.05, 0);
        for (let i = 0; i < 20; i++) noise(0.045, 0.055, Math.random() * 1.1, 1500 + Math.random() * 1500, 700, Math.random() * 1.9 - 0.95);
        sparkle(14, 0.25, 0.034);
      }, 3150);
    }
    try { if (navigator.vibrate) navigator.vibrate(final999 ? [70, 45, 70, 45, 70, 45, 220] : big ? [65, 40, 65, 40, 180] : [55, 40, 55, 40, 140]); } catch (e) { /* 진동 없어도 진행 */ }
  });
  const sndBoom = () => withSfxCtx(itemSndCtx(1.15), () => { thump(0, 0.2); thump(0.14, 0.13); noise(0.7, 0.13, 0, 1500, 60); noise(0.5, 0.08, 0.05, 4200, 500, -0.6); noise(0.5, 0.08, 0.09, 4200, 500, 0.6);
    tone(150, 0.6, 'sawtooth', 0.08, 0, 36); tone(75, 0.7, 'sine', 0.14, 0, 32);
    for (let i = 0; i < 11; i++) { noise(0.05, 0.04, 0.2 + i * 0.055, 900 + Math.random() * 2400, 280, Math.random() * 1.9 - 0.95);
      tone(350 + Math.random() * 900, 0.09, 'triangle', 0.035, 0.2 + i * 0.055, 140, Math.random() * 1.8 - 0.9); }
    bell(2093, 0.42, 0.035, -0.5); bell(2637, 0.52, 0.032, 0.5); sparkle(7, 0.45, 0.028); });
  const sndLux = mult => { const seq = mult >= 64 ? [659, 784, 988, 1175, 1568, 1976, 2349, 3136, 3951, 4699] : mult >= 16 ? [784, 988, 1175, 1568, 1976, 2349, 3136, 3951] : mult >= 4 ? [784, 988, 1175, 1568, 1976, 2349, 3136] : [659, 880, 1175, 1568, 2093];
    riser(0.42, 0, 0.032); whoosh(0.02, 0.05);
    seq.forEach((f, i) => { brass(f, 0.36, i * 0.065, 0.04); bell(f * 2, i * 0.065 + 0.02, 0.042, -0.8 + i * (1.6 / Math.max(1, seq.length - 1))); });
    finale(seq.length * 0.065 + 0.08, mult >= 8);
    if (mult >= 4) for (let i = 0; i < 12; i++) coin(0.25 + i * 0.06, Math.random() * 1.8 - 0.9);
    sparkle(mult >= 16 ? 20 : 12, 0.2); };
  const sndOver = () => { [784, 659, 523, 392].forEach((f, i) => { bell(f, i * 0.16, 0.055, -0.5 + i * 0.33); tone(f * 0.5, 0.5, 'sine', 0.05, i * 0.16); });
    choir([392, 494, 587, 784], 1.1, 0.55, 0.04); whoosh(0.1, 0.03); sparkle(6, 0.65, 0.025); };
  const sndAnimal = k => { /* 캐릭터별 울음소리 느낌 — 여우·코끼리·토끼·펭귄·개구리·병아리 */
    if (k === 0) { tone(880, 0.09, 'sawtooth', 0.045, 0, 1320); tone(1046, 0.11, 'sawtooth', 0.04, 0.1, 1568); bell(2093, 0.16, 0.03, 0.4); }
    else if (k === 1) { tone(196, 0.34, 'sawtooth', 0.07, 0, 392); tone(294, 0.34, 'square', 0.04, 0.02, 587); tone(392, 0.22, 'sawtooth', 0.045, 0.2, 294); thump(0.02, 0.07); }
    else if (k === 2) { [988, 1318, 1568].forEach((f, i) => tone(f, 0.1, 'sine', 0.065, i * 0.075, f * 1.4, -0.4 + i * 0.4)); sparkle(4, 0.12, 0.028); }
    else if (k === 3) { tone(587, 0.09, 'square', 0.04, 0, 880); tone(740, 0.09, 'square', 0.04, 0.1, 1108); tone(587, 0.13, 'square', 0.038, 0.2, 880); bell(1760, 0.24, 0.028, -0.4); }
    else if (k === 4) { tone(165, 0.16, 'sawtooth', 0.07, 0, 110); tone(147, 0.18, 'sawtooth', 0.065, 0.18, 98); noise(0.12, 0.03, 0.02, 700, 300); noise(0.12, 0.03, 0.2, 700, 300); }
    else { [1568, 2093, 1568, 2637].forEach((f, i) => tone(f, 0.07, 'sine', 0.06, i * 0.065, f * 1.25, -0.45 + i * 0.3)); sparkle(5, 0.1, 0.03); } };
  const sndFanfare = () => { riser(0.36, 0, 0.03);
    [523, 659, 784, 1046, 1318].forEach((f, i) => { brass(f, 0.4, i * 0.1, 0.042); bell(f * 2, i * 0.1 + 0.02, 0.04, -0.7 + i * 0.35); });
    [0, 0.2, 0.4].forEach(at => drum(at, 0.13));
    finale(0.55, false); gliss([1318, 1568, 2093, 2637, 3136], 0.85, 0.036); sparkle(14, 0.45); whoosh(0.05, 0.045); };
  /* 0.36.6 조작음도 화려하게 — 선택·교환·실패·힌트·일시정지·시작·대기열 */
  const sndSelect = () => { bell(1318, 0, 0.045, -0.35); bell(1760, 0.06, 0.04, 0.35); sparkle(3, 0.03, 0.025); };
  const sndSwap = () => { whoosh(0, 0.05); tone(659, 0.14, 'triangle', 0.06, 0, 1046, -0.6); tone(1046, 0.14, 'triangle', 0.055, 0.07, 659, 0.6); bell(1568, 0.13, 0.035, 0); };
  const sndInvalid = () => { tone(330, 0.14, 'triangle', 0.055, 0, 247); tone(247, 0.18, 'triangle', 0.05, 0.11, 196); noise(0.12, 0.025, 0, 900, 400); };
  const sndHint = () => { gliss([1046, 1318, 1568, 2093], 0, 0.04); sparkle(8, 0.1, 0.03); whoosh(0.02, 0.028); };
  const sndPause = on => { if (on) { [1046, 784, 587].forEach((f, i) => bell(f, i * 0.09, 0.045, 0.4 - i * 0.4)); }
    else { riser(0.3, 0, 0.03); [587, 784, 1046, 1318].forEach((f, i) => bell(f, i * 0.07, 0.045, -0.6 + i * 0.4)); sparkle(7, 0.15); } };
  const sndStart = () => { riser(0.5, 0, 0.038); gliss([523, 659, 784, 1046, 1318, 1568, 2093], 0.08, 0.042);
    [0.1, 0.32].forEach(at => drum(at, 0.12)); finale(0.55, false); };

  /* 0.36.7 게임 배경음 — WebAudio 합성 럭셔리 루프(파일·용량 추가 없음).
     Cmaj7→Am7→Fmaj7→G7 코드 진행 위에 합창 패드·하프 아르페지오·크리스털 종
     멜로디·베이스·셰이커를 얹고, 피버 중에는 드럼·브라스·고음 아르페지오로
     화려하게 고조된다. 배경음 버스(bgmMaster)로만 나가 효과음/기기 볼륨과 분리. */
  const bgmTone = (...a) => { routeBgm = true; try { tone(...a); } finally { routeBgm = false; } };
  const bgmNoise = (...a) => { routeBgm = true; try { noise(...a); } finally { routeBgm = false; } };
  const BGM_CHORDS = [[261.6, 329.6, 392, 493.9], [220, 261.6, 329.6, 392], [174.6, 220, 261.6, 329.6], [196, 246.9, 293.7, 349.2]];
  const BGM_BASS = [130.8, 110, 87.3, 98];
  let bgmIv = 0, bgmStep = 0, bgmNextAt = 0, bgmLastDuck = -1, bgmOtherCheckAt = 0, bgmMode = 'normal';
  /* 0.36.9 피버 전용 화려·럭셔리 음악 — 피버 중에는 별도 곡으로 전환되고
     끝나면 원래 배경음으로 자동 복귀. Dmaj7→Bm7→Gmaj7→A7, 140BPM. 0.37.3 피버 때만 신나는 별도 곡+약간 큰 볼륨. */
  const FEVER_CHORDS = [[293.7, 370, 440, 554.4], [246.9, 293.7, 370, 440], [196, 246.9, 293.7, 370], [220, 277.2, 329.6, 392]];
  const FEVER_BASS = [146.8, 123.5, 98, 110];
  const FEVER_MELODY = [1174.7, 0, 1479.8, 1760, 0, 1479.8, 1174.7, 0, 987.8, 0, 1174.7, 1479.8, 0, 1174.7, 987.8, 0,
    784, 0, 987.8, 1174.7, 0, 1479.8, 1174.7, 0, 880, 0, 1108.7, 1318.5, 1760, 0, 1479.8, 0];
  function bgmFeverStep(step, when) {
    const bar = Math.floor(step / 8) % 4, s8 = step % 8, chord = FEVER_CHORDS[bar];
    if (s8 === 0) { /* 럭셔리 현·합창 패드 + 하프 글리산도 */
      chord.forEach((f, i) => { bgmTone(f, 1.9, 'sawtooth', 0.014, when, 0, -0.55 + i * 0.36); bgmTone(f * 2, 1.9, 'sine', 0.02, when + 0.03, 0, 0.55 - i * 0.36); bgmTone(f * 1.004, 1.9, 'triangle', 0.018, when + 0.05, 0, -0.3 + i * 0.2); });
      chord.forEach((f, i) => bgmTone(f * 4, 0.5, 'triangle', 0.02, when + i * 0.055, 0, -0.8 + i * 0.53));
      bgmTone(chord[3] * 8, 0.7, 'sine', 0.012, when + 0.24, 0, 0.85);
    }
    /* 베이스 옥타브 바운스 */
    bgmTone(FEVER_BASS[bar] * (s8 % 2 ? 2 : 1), 0.24, 'sine', 0.085, when);
    bgmTone(FEVER_BASS[bar] * (s8 % 2 ? 4 : 2), 0.16, 'triangle', 0.026, when + 0.01);
    /* 포온더플로어 킥 + 클랩 + 하이햇 */
    if (s8 % 2 === 0) { bgmTone(105, 0.24, 'sine', 0.14, when, 44); bgmNoise(0.05, 0.02, when, 2400, 900, 0); }
    if (s8 === 2 || s8 === 6) { bgmNoise(0.14, 0.05, when, 1500, 2600, -0.25); bgmNoise(0.11, 0.04, when + 0.03, 1800, 3000, 0.25); }
    bgmNoise(0.045, s8 % 2 ? 0.034 : 0.02, when + (s8 % 2 ? 0 : 0.11), 7000, 9500, s8 % 4 < 2 ? -0.55 : 0.55);
    /* 브라스 스탭 */
    if (s8 === 0 || s8 === 3 || s8 === 6) chord.slice(1).forEach(f => { bgmTone(f * 2, 0.3, 'sawtooth', 0.022, when); bgmTone(f * 2.006, 0.3, 'square', 0.012, when); bgmTone(f * 4, 0.22, 'triangle', 0.017, when + 0.015); });
    /* 크리스털 종 멜로디 (고정 패턴) */
    const mf = FEVER_MELODY[step % 32];
    if (mf) { bgmTone(mf, 0.65, 'sine', 0.042, when, 0, -0.6 + s8 * 0.17); bgmTone(mf * 2.76, 0.34, 'sine', 0.016, when, 0, 0.6 - s8 * 0.17); bgmTone(mf * 2, 0.4, 'triangle', 0.018, when + 0.02, 0, 0); }
    /* 하프 아르페지오 고음 + 동전 반짝이 */
    const hf = chord[[0, 1, 2, 3, 3, 2, 1, 2][s8]] * 4;
    bgmTone(hf, 0.34, 'triangle', 0.026, when + 0.055, 0, 0.8 - s8 * 0.22);
    if (s8 === 4) { bgmTone(2093, 0.16, 'square', 0.012, when, 0, -0.7); bgmTone(3136, 0.24, 'square', 0.011, when + 0.07, 0, 0.7); }
    /* 0.37.3 신나는 피버 전용 레이어 — 오프비트 신스·탐 필·고음 반짝이(피버 때만) */
    if (s8 % 2 === 1) chord.slice(1).forEach(f => { bgmTone(f * 4, 0.16, 'square', 0.011, when + 0.02, 0, s8 % 4 === 1 ? -0.65 : 0.65); bgmTone(f * 6, 0.11, 'triangle', 0.008, when + 0.035, 0, s8 % 4 === 1 ? 0.65 : -0.65); });
    if (s8 === 5 || s8 === 7) { bgmTone(s8 === 5 ? 196 : 147, 0.2, 'sine', 0.09, when, 82, -0.35); bgmTone(s8 === 5 ? 147 : 110, 0.22, 'sine', 0.085, when + 0.09, 62, 0.35); }
    if (s8 === 1 || s8 === 4) bgmTone(chord[3] * 8, 0.28, 'sine', 0.014, when + 0.04, 0, s8 === 1 ? 0.8 : -0.8);
    if (bar === 3 && s8 === 7) { /* 다음 마디로 라이저 */
      bgmTone(440, 0.24, 'sawtooth', 0.016, when, 1760, -0.5); bgmNoise(0.24, 0.02, when, 700, 7200, 0.5);
    }
  }
  const bgmFeverOn = () => !!(typeof G !== 'undefined' && G && Date.now() < (G.feverUntil || 0));
  function bgmScheduleStep(step, when) {
    if (bgmFeverOn()) { bgmFeverStep(step, when); return; } /* 0.36.9 피버 음악 / 끝나면 아래 원래 배경음 */
    const bar = Math.floor(step / 8) % 4, s8 = step % 8, chord = BGM_CHORDS[bar], fever = false;
    if (s8 === 0) { /* 패드 + 베이스 */
      chord.forEach((f, i) => { bgmTone(f, 2.9, 'sine', 0.032, when, 0, -0.5 + i * 0.33); bgmTone(f * 1.004, 2.9, 'triangle', 0.02, when + 0.04, 0, 0.5 - i * 0.33); });
      bgmTone(BGM_BASS[bar], 2.6, 'sine', 0.075, when); bgmTone(BGM_BASS[bar] * 2, 1.4, 'triangle', 0.028, when + 0.02);
      if (bar === 0) bgmTone(523.3, 2.9, 'sine', 0.016, when, 0, 0.3);
    }
    const arpIdx = [0, 1, 2, 3, 2, 1, 2, 3][s8];
    const hf = chord[arpIdx] * (fever && s8 % 2 ? 4 : 2);
    bgmTone(hf, 0.55, 'triangle', fever ? 0.045 : 0.036, when, 0, -0.75 + s8 * 0.21); /* 하프 아르페지오 */
    bgmTone(hf * 2, 0.3, 'sine', 0.014, when + 0.015, 0, -0.75 + s8 * 0.21);
    if (s8 % 2 === 1) bgmNoise(0.05, 0.012, when, 6200, 8200, s8 % 4 === 1 ? -0.5 : 0.5); /* 셰이커 */
    if ((s8 === 0 || s8 === 4) && Math.random() < 0.75) { /* 크리스털 종 멜로디 */
      const mf = PENTA[Math.floor(Math.random() * 7)] / 2;
      bgmTone(mf * 2, 1.1, 'sine', 0.03, when + 0.02, 0, Math.random() * 1.2 - 0.6);
      bgmTone(mf * 5.52, 0.45, 'sine', 0.011, when + 0.02, 0, 0);
    }
  }
  function bgmUpdateDuck() { /* 0.41.25 알지팡 소리는 다른 앱·녹음 재생 감지로 음소거하지 않는다 — 알지팡 자체 볼륨/음소거 설정만 따른다 */
    bgmOtherActive = false;
    const duck = ((typeof G !== 'undefined' && G && G.paused) ? 0.12 : 1)
      * ((typeof G !== 'undefined' && G && G.clearWait) ? 0.55 : 1);
    if (Math.abs(duck - bgmDuck) > 0.01) { bgmDuck = duck; applyAudioSettings(); }
  }
  function startBgm() {
    const ac = audio(); if (!ac || bgmIv) { applyAudioSettings(); return; }
    applyAudioSettings();
    bgmStep = 0; bgmMode = bgmFeverOn() ? 'fever' : 'normal'; bgmFeverGain = bgmMode === 'fever' ? 1.28 : 1; applyAudioSettings(); bgmNextAt = ac.currentTime + 0.08;
    bgmIv = setInterval(() => {
      if (!AC) return;
      if (document.hidden) { bgmNextAt = Math.max(bgmNextAt, AC.currentTime + 0.1); return; }
      bgmUpdateDuck();
      const mode = bgmFeverOn() ? 'fever' : 'normal';
      if (mode !== bgmMode) { /* 피버 시작/종료 즉시 전환 — 예약된 다음 스텝부터 새 곡, 마디 처음부터 */
        bgmMode = mode; bgmStep = Math.ceil(bgmStep / 8) * 8;
        bgmFeverGain = mode === 'fever' ? 1.28 : 1; /* 0.37.3 피버 배경음만 약간 크게, 끝나면 원래 크기 */
        applyAudioSettings();
        bgmNextAt = Math.min(bgmNextAt, AC.currentTime + 0.06);
      }
      const stepDur = mode === 'fever' ? 60 / 140 / 2 : 60 / 92 / 2; /* 0.37.3 피버 140BPM · 평소 92BPM */
      while (bgmNextAt < AC.currentTime + 0.38) {
        bgmScheduleStep(bgmStep, Math.max(0, bgmNextAt - AC.currentTime));
        bgmStep++; bgmNextAt += stepDur;
      }
    }, 120);
  }
  function stopBgm() {
    if (bgmIv) { clearInterval(bgmIv); bgmIv = 0; }
    bgmOtherActive = false; bgmDuck = 1; bgmFeverGain = 1;
    try { const b = window.ATNativeAudio; if (b && b.setMixWithOthers) b.setMixWithOthers(false); lastMixSent = sndSet.mixOther; /* 다음 게임/설정 진입 때 force로 다시 보낸다 */ } catch (e) { /* 무시 */ }
    applyAudioSettings();
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { if (bgmMaster && AC) bgmMaster.gain.setTargetAtTime(0, AC.currentTime, 0.05); }
    else applyAudioSettings();
  });

  /* ---------- 상태 (하트 · 기록) ---------- */
  function P(st) {
    if (!st.pang || typeof st.pang !== 'object') st.pang = {};
    const p = st.pang;
    p.best = p.best | 0; p.plays = p.plays | 0; p.stageBest = p.stageBest | 0; p.items = p.items | 0;
    p.unlocked = Math.min(STAGE_MAX, Math.max(1, p.unlocked | 0));
    p.selStage = Math.min(st.admin ? STAGE_MAX : p.unlocked, Math.max(1, p.selStage | 0 || 1));   // 관리자: 999단계 전부 해금 (저장 해금값은 안 건드림)
    if (!DIFFS[p.diff]) p.diff = 'normal';
    /* 0.36.7 소리 설정 — 배경음/효과음 분리 볼륨(기기 볼륨과 별개), 다른 앱과 함께 듣기 기본 켜짐 */
    p.sfxVol = (p.sfxVol==null || !Number.isFinite(+p.sfxVol)) ? 100 : Math.max(0, Math.min(100, Math.round(+p.sfxVol))); /* 0.41.25 null 볼륨이 0으로 굳던 버그 */ /* 0.37.3 효과음 기본값 상향 */
    p.bgmVol = (p.bgmVol==null || !Number.isFinite(+p.bgmVol)) ? 55 : Math.max(0, Math.min(100, Math.round(+p.bgmVol)));
    p.mixOther = p.mixOther !== false; p.mute = !!p.mute;
    if (!p.sndFix25) { p.sndFix25 = true; p.mute = false; if (!(p.sfxVol > 0)) p.sfxVol = 100; if (!(p.bgmVol > 0)) p.bgmVol = 55; } /* 0.41.25 무음 상태로 굳은 알지팡 볼륨 1회 복원, 이후는 사용자 설정 유지 */
    /* 0.36.1 무한 스테이지 — 999 클리어 시 자동 진입(옆 버튼 즉시 진입 가능).
       선택 난이도의 스테이지 999와 모든 설정이 같고 점수만 무제한. 시간 종료 시 랭킹 등록, 순위는 오로지 점수로만 정한다 */
    p.cleared999 = !!p.cleared999; p.infBest = Number.isFinite(+p.infBest) ? Math.max(0, +p.infBest) : 0; p.infPlays = p.infPlays | 0;
    /* 0.39.1 난이도별 무한모드 랭킹 — 쉬움·보통·어려움 따로 등록·순위. 옛 통합 기록은 보통으로 옮긴다 */
    if (!p.infBestBy || typeof p.infBestBy !== 'object') p.infBestBy = {};
    Object.keys(DIFFS).forEach(k => { p.infBestBy[k] = Number.isFinite(+p.infBestBy[k]) ? Math.max(0, +p.infBestBy[k]) : 0; });
    if (p.infBest > 0 && !Object.keys(DIFFS).some(k => p.infBestBy[k] > 0)) p.infBestBy.normal = p.infBest;
    p.infBest = Math.max(p.infBest, p.infBestBy.easy, p.infBestBy.normal, p.infBestBy.hard);
    if (!DIFFS[p.rankDiff]) p.rankDiff = p.diff;
    if (!p.infSharedBy || typeof p.infSharedBy !== 'object') p.infSharedBy = {};
    if (p.infShared && typeof p.infShared === 'object' && !p.infSharedBy.normal) p.infSharedBy.normal = p.infShared;   /* 옛 통합 공유 캐시 → 보통 */
    p.infShared = p.infSharedBy[p.rankDiff] || null;
    if (!Array.isArray(p.infRank)) p.infRank = [];
    /* 0.39.4 닉네임 수정 버그 근본 수정: 정규화가 mine 표시를 지워 본인 행이 소비자 행으로
       취급돼 관리자 본인도 '관리자' 닉네임으로 수정이 막혔다. mine을 보존하고,
       옛 기록(mine 없음)은 로컬 랭킹이 본인 기록만 쌓이므로 본인으로 복원한다. */
    p.infRank = p.infRank.filter(x => x && typeof x.score === 'number' && x.score > 0)
      .map(x => ({ nick: String(x.nick || '나').slice(0, 12), score: x.score, at: x.at | 0, mine: x.mine !== false, diff: DIFFS[x.diff] ? x.diff : 'normal' }))
      .sort((a, b) => b.score - a.score || a.at - b.at);
    p.infRank = Object.keys(DIFFS).flatMap(k => p.infRank.filter(x => x.diff === k).slice(0, 50));
    if (!Array.isArray(p.infQ)) p.infQ = [];
    if (!p.infHolds || typeof p.infHolds !== 'object') p.infHolds = {};
    if (p.infHold && +p.infHold.score > 0) { const hd = DIFFS[p.infHold.diff] ? p.infHold.diff : 'normal'; if (!p.infHolds[hd] || +p.infHold.score > +p.infHolds[hd].score) p.infHolds[hd] = p.infHold; }
    Object.keys(DIFFS).forEach(k => { if (!p.infHolds[k] || !(+p.infHolds[k].score > 0)) p.infHolds[k] = null; });
    p.infHold = p.infHolds[p.rankDiff] || null;   /* 회원 등록 전 난이도별 보관 점수 */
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
  const premium = st => !!st.admin || !!(st.user && st.user.premium); /* 0.41.22 관리자 전 해금 */
  const infUnlocked = st => !!st.admin || !!P(st).cleared999;   /* 0.41.24 관리자만 999 클리어 없이 무한모드 입장 해금, 소비자는 999 클리어 필요 */
  const scoreText = score => Number.isFinite(+score) && +score > 0 ? String(Math.floor(+score)) : '0';
  const fmtScore = score => { const t = String(score == null ? '0' : score).replace(/[^0-9]/g, '') || '0'; return t.replace(/\B(?=(\d{3})+(?!\d))/g, ','); };
  /* 0.36.2 랭킹 등록은 회원 등록 시에만 가능 — 회원 등록 = 광장 이름 등록(서버 회원 이름).
     미등록이면 점수를 보관만 하고 랭킹에 올리지 않는다. 등록 후 보관 점수가 자동 등록된다.
     순위는 오로지 점수로만, 모든 회원이 함께 보는 공유 랭킹. 삭제는 관리자만(서버 관리자 콘솔). */
  /* 0.39.3 관리자·운영자 닉네임은 관리자만 가능(소비자 불가), 띄어쓰기·특수문자·욕설·음란단어는 모두 불가 */
  const memberRegistered = st => { const n = String((st.sns && st.sns.nick) || '').trim(); return !!n && !(window.ATNickCheck && window.ATNickCheck(n, !!(st.admin || (st.sns && st.sns.nickAdmin)))); };   /* 0.37.1 회원(닉네임 등록)일 경우에만 랭킹 닉네임 등록 가능 */
  function registerInfScore(st, score, meta) {
    const p = P(st); if (!(score > 0) || !Number.isFinite(+score)) return 0;
    meta = meta || {};
    const diff = DIFFS[meta.diff] ? meta.diff : p.diff;   /* 0.39.1 난이도별 랭킹에 따로 등록 */
    if (!memberRegistered(st)) {
      if (!p.infHolds[diff] || +score > +p.infHolds[diff].score)
        p.infHolds[diff] = { score: scoreText(score), combo: Math.max(0, meta.combo | 0), moves: Math.max(0, meta.moves | 0), diff: diff, at: Date.now() };
      p.infHold = p.infHolds[p.rankDiff] || null;
      return 0;
    }
    const nick = (st.sns && st.sns.nick) || '나';
    const row = { nick: String(nick).slice(0, 12), score: score, at: Date.now(), mine: true, diff: diff };
    p.infRank.push(row);
    p.infRank.sort((a, b) => b.score - a.score || a.at - b.at);
    p.infRank = Object.keys(DIFFS).flatMap(k => p.infRank.filter(x => x.diff === k).slice(0, 50));
    p.infQ.push({ score: scoreText(score), combo: Math.max(0, meta.combo | 0), moves: Math.max(0, meta.moves | 0), diff: diff,
      nick: String(nick).slice(0, 12), at: AT.dayKey(), ref: 'i' + Date.now().toString(36) + rnd(1e6).toString(36) });
    if (p.infQ.length > 150) p.infQ.splice(0, p.infQ.length - 150);
    const rank = p.infRank.filter(x => x.diff === diff).indexOf(row);
    return rank >= 0 ? rank + 1 : 0;
  }
  /* 회원 등록 후 보관해 둔 무한 점수를 랭킹 등록 대기열로 옮긴다 (등록 전에는 절대 올리지 않음) */
  function flushInfHold(st) {
    const p = P(st); if (!memberRegistered(st)) return false;
    let done = false;
    Object.keys(DIFFS).forEach(k => { const h = p.infHolds[k]; if (h) { p.infHolds[k] = null; registerInfScore(st, +h.score, { combo: h.combo, moves: h.moves, diff: k }); done = true; } });
    p.infHold = null;
    return done;
  }
  function applySharedRank(st, j, diff) {
    const p = P(st); if (!j || !Array.isArray(j.top)) return false;
    const d = DIFFS[j.diff] ? j.diff : (DIFFS[diff] ? diff : p.rankDiff);
    p.infSharedBy[d] = { top: j.top.slice(0, 50).map(x => ({ nick: String(x.nick || '회원').slice(0, 20), score: String(x.score || '0'), mine: !!x.mine || (!!st.sns && !!st.sns.nick && String(x.nick || '') === String(st.sns.nick)), diff: d })),
      me: j.me && j.me.rank ? { rank: j.me.rank | 0, score: String(j.me.score || '0') } : null,
      total: Math.max(0, j.total | 0), at: Date.now(), error: false, diff: d };
    p.infShared = p.infSharedBy[p.rankDiff] || null;
    return true;
  }
  const lifeLabel = g => g.admin ? '♥×∞' + (g.lifeBonus ? ' +' + g.lifeBonus : '') : '♥×' + g.lives;
  const nextHeart = p => { const s = Math.max(0, Math.ceil((p.hAt + HEART_MS - Date.now()) / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

  /* ---------- 판 계산 ---------- */
  let uid = 1;
  const mk = (k, kinds) => ({ id: uid++, k: k == null ? rnd(kinds || 6) : k, sp: '', item: '' });
  /* 0.33.2 캐릭터가 아이템·특수타일로 바뀌면 캐릭터 기능은 끄고 아이템 기능만 한다:
     매치 계산에서 제외되어 줄을 끊고, 교환·선택·캐릭터 수집 대상이 되지 않는다 */
  const isItemTile = t => !!(t && (t.item || t.sp));
  function runs(g) {
    const out = [];
    for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE;) {
      const t = g[r][c]; let e = c + 1;
      if (t && !isItemTile(t)) { while (e < SIZE && g[r][e] && !isItemTile(g[r][e]) && g[r][e].k === t.k) e++; if (e - c >= 3) out.push({ dir: 'h', k: t.k, cells: Array.from({ length: e - c }, (_, i) => [r, c + i]) }); }
      c = e;
    }
    for (let c = 0; c < SIZE; c++) for (let r = 0; r < SIZE;) {
      const t = g[r][c]; let e = r + 1;
      if (t && !isItemTile(t)) { while (e < SIZE && g[e][c] && !isItemTile(g[e][c]) && g[e][c].k === t.k) e++; if (e - r >= 3) out.push({ dir: 'v', k: t.k, cells: Array.from({ length: e - r }, (_, i) => [r + i, c]) }); }
      r = e;
    }
    return out;
  }
  const swapCells = (g, a, b) => { const t = g[a[0]][a[1]]; g[a[0]][a[1]] = g[b[0]][b[1]]; g[b[0]][b[1]] = t; };
  function findMove(g) {
    for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) for (const d of [[0, 1], [1, 0]]) {
      const r2 = r + d[0], c2 = c + d[1]; if (r2 >= SIZE || c2 >= SIZE) continue;
      if (isItemTile(g[r][c]) || isItemTile(g[r2][c2])) continue; /* 아이템 칸은 교환 대상 아님 */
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
      gr.mult = gr.count >= 4 ? Math.pow(2, Math.max(1, gr.count - 4)) : 1;   // 0.32.7 배수 무한 곱절: 4·5개 ×2 · 6개 ×4 · 7개 ×8 · 8개 ×16 … 판 최대 49개 ×2^45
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
      /* 0.41.0 줄삭제 중복 겹침 버그 수정: 이미 지워질 칸에 있던 특수타일(↔↕💥)도
         연쇄 발동해야 한다. 예전에는 clear에 이미 있으면 queue에 넣지 않아, 겹쳐 터진
         두 번째 줄삭제가 통째로 사라졌다. fired(id)로 중복만 막고 전부 발동시킨다. */
      area.forEach(a => { const at2 = g[a[0]][a[1]]; if (!at2 || make.some(m => m.at[0] === a[0] && m.at[1] === a[1])) return; if (!clear.has(key(a))) clear.set(key(a), a); if (at2.sp && !fired.has(at2.id)) queue.push(a); });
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
    /* 아이템·특수타일 칸은 제자리에 두고 캐릭터 타일만 섞는다 */
    const spots = [], all = [];
    g.forEach((row, r) => row.forEach((t, c) => { if (!isItemTile(t)) { spots.push([r, c]); all.push(t); } }));
    for (let tries = 0; tries < 60; tries++) {
      for (let i = all.length - 1; i > 0; i--) { const j = rnd(i + 1), t = all[i]; all[i] = all[j]; all[j] = t; }
      spots.forEach((sp, i) => { g[sp[0]][sp[1]] = all[i]; });
      if (!runs(g).length && findMove(g)) return true;
    }
    const fresh = newBoard(kinds); spots.forEach(sp => { g[sp[0]][sp[1]] = fresh[sp[0]][sp[1]]; });
    return false;
  }

  /* ---------- 게임 (화면 + 이펙트) ---------- */
  let G = null;
  const playing = () => !!G && G.state === 'play';
  X.hold.push(playing);

  let _board = null;
  const boardEl = () => { if (_board && _board.isConnected) return _board; _board = A().phone.querySelector('.pg-board'); return _board; }; /* 0.33.3 캐시 */
  const place = (el, r, c) => { if (el && (el._r !== r || el._c !== c)) { el._r = r; el._c = c; /* 0.33.6 같은 자리 재기록 방지 */ el.style.transform = 'translate(' + c * 100 + '%,' + r * 100 + '%)'; } };
  /* 0.33.1 아이템·특수타일 생성 칸은 캐릭터를 아예 그리지 않고 아이템만 표시 */
  function tileInner(t) {
    if (t.item || t.sp) {
      const spIcon = t.sp === 'bomb' ? '💥' : t.sp === 'row' ? '↔' : '↕';
      const spColor = t.sp === 'bomb' ? '#F27E3D' : t.sp === 'row' ? '#E0483C' : '#5B3FE0';
      const color = t.item ? ITEMS[t.item].color : spColor;
      const icon = t.item ? ITEMS[t.item].badge : spIcon;
      const label = t.item ? ITEMS[t.item].name + ' 아이템' : '특수타일';
      return '<i class="pg-itemcell" style="--ic:' + color + '">' +
        '<b class="pg-item pg-item--only" style="--ic:' + color + '" aria-label="' + label + '">' + icon + '</b>' +
        (t.item && t.sp ? '<em class="pg-sp-name">' + spIcon + '</em>' : '') + '</i>';
    }
    return '<i><span class="pg-shadow"></span><svg class="pg-face" viewBox="0 0 100 100" aria-hidden="true">' + GRAD + FACE[t.k] + '</svg><span class="pg-rim"></span></i>';
  }
  function tileEl(t) {
    const el = document.createElement('div');
    el.className = 'pg-tile pg-k' + t.k + (t.sp ? ' sp-' + t.sp : '') + (t.item ? ' has-item' : ''); el.dataset.id = t.id;
    el.setAttribute('aria-label', t.item ? ITEMS[t.item].name + ' 아이템' : NAME[t.k]); if (t.item) el.dataset.item = t.item;
    el.innerHTML = tileInner(t);
    return el;
  }
  function refreshTile(t) { const el = G && G.els.get(t.id); if (!el) return;
    el.className = 'pg-tile pg-k' + t.k + (t.sp ? ' sp-' + t.sp : '') + (t.item ? ' has-item' : '');
    if (t.item) el.dataset.item = t.item; else delete el.dataset.item;
    el.setAttribute('aria-label', t.item ? ITEMS[t.item].name + ' 아이템' : NAME[t.k]);
    el.innerHTML = tileInner(t); }

  /* 파티클 캔버스 — 판 위에 겹쳐 그리고, 입자가 없으면 rAF를 멈춘다 */
  const FX = { cv: null, ctx: null, parts: [], rings: [], raf: 0, last: 0 };
  /* 0.37.0 연속 아이템→스테이지 클리어 랙 수정: 아이템 연출의 지연 타이머(색종이·동전·번개·
     럭셔리 반복)가 클리어 화면 위에 계속 쌓여 축하 연출과 겹치던 문제. 세대를 올려
     예약된 장식 연출을 한 번에 취소하고, 남은 DOM 연출·입자를 정리한 뒤 클리어를 띄운다 */
  let fxEpoch = 0;
  const fxLater = (fn, ms) => { const ep = fxEpoch; setTimeout(() => { if (ep === fxEpoch) fn(); }, ms); };
  function pruneFxForClear() {
    fxEpoch++;
    const b = boardEl(); if (!b) return;
    b.querySelectorAll('.pg-rain,.pg-lux,.pg-luxitem,.pg-item-banner,.pg-banner,.pg-beam,.pg-lightning,.pg-item-pop,.pg-speech,.pg-combo,.pg-ach,.pg-float,.pg-timebonus').forEach(e => e.remove());
    b.classList.remove('is-lux4','is-lux5','is-lux6','is-lux7','is-lux8','is-lux9','is-lux10','is-itemflash');
    if (FX.parts.length > 50) FX.parts.splice(0, FX.parts.length - 50);
    if (FX.rings.length > 6) FX.rings.splice(0, FX.rings.length - 6);
  }
  function fxMount(b) {
    FX.cv = document.createElement('canvas'); FX.cv.className = 'pg-fx';
    const r = b.getBoundingClientRect(), dpr = Math.min(1.25, window.devicePixelRatio || 1); /* 0.33.6 캔버스 해상도 절감(글로우라 화질 차이 없음) */
    FX.cv.width = Math.max(2, Math.round((r.width || 340) * dpr)); FX.cv.height = FX.cv.width;
    FX.ctx = FX.cv.getContext && FX.cv.getContext('2d');
    b.appendChild(FX.cv); FX.parts = []; FX.rings = [];
  }
  function fxBurst(r, c, color, n, power) {
    if (!FX.ctx || window.AT_FAST_PANG) return;
    const W = FX.cv.width, cell = W / SIZE, x = (c + 0.5) * cell, y = (r + 0.5) * cell;
    /* 0.33.6 적응형 입자 예산 — 이미 많으면 새 폭발을 줄여 랙 방지, 빛·색은 유지 */
    let nn = n || 14; if (FX.parts.length > 90) nn = Math.max(4, Math.round(nn * 0.35)); else if (FX.parts.length > 55) nn = Math.max(6, Math.round(nn * 0.6)); /* 0.38.0 입자 예산 강화 */
    for (let i = 0; i < nn; i++) {
      const a = Math.random() * Math.PI * 2, v = (0.6 + Math.random() * 2.2) * (power || 1) * W / 340 * 0.85; /* 0.33.5 터짐 슬로우 */
      FX.parts.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - W / 340, a: 0, m: 560 + Math.random() * 520, s: (2 + Math.random() * 3.4) * W / 340, color: color, star: Math.random() < 0.3 });
    }
    if (FX.parts.length > 130) FX.parts.splice(0, FX.parts.length - 130); /* 0.38.0 입자 상한 160→130 */
    fxRun();
  }
  function fxRing(r, c, color) {
    if (!FX.ctx || window.AT_FAST_PANG) return;
    const W = FX.cv.width, cell = W / SIZE;
    if (FX.rings.length >= 24) FX.rings.shift(); /* 0.33.6 링 상한 */ FX.rings.push({ x: (c + 0.5) * cell, y: (r + 0.5) * cell, a: 0, m: 600, color: color || '#fff', max: cell * 2.6 });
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
        if (p.a >= p.m) { FX.rings[i] = FX.rings[FX.rings.length - 1]; FX.rings.pop(); continue; } /* 0.33.6 splice 제거 */
        const q = p.a / p.m;
        ctx.globalAlpha = (1 - q) * 0.8; ctx.strokeStyle = p.color; ctx.lineWidth = 3 * (1 - q) + 1;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.max * (0.2 + q * 0.8), 0, Math.PI * 2); ctx.stroke();
      }
      for (let i = FX.parts.length - 1; i >= 0; i--) {
        const p = FX.parts[i]; p.a += dt;
        if (p.a >= p.m) { FX.parts[i] = FX.parts[FX.parts.length - 1]; FX.parts.pop(); continue; }
        p.vy += 0.07 * k * W / 340; /* 0.33.5 중력 완화 */ p.x += p.vx * k; p.y += p.vy * k;
        const q = p.a / p.m;
        ctx.globalAlpha = (1 - q) * 0.95; ctx.fillStyle = p.color;
        if (p.star) { const s2 = p.s * 1.7; ctx.beginPath(); ctx.moveTo(p.x, p.y - s2); ctx.lineTo(p.x + s2 * 0.32, p.y - s2 * 0.32); ctx.lineTo(p.x + s2, p.y); ctx.lineTo(p.x + s2 * 0.32, p.y + s2 * 0.32); ctx.lineTo(p.x, p.y + s2); ctx.lineTo(p.x - s2 * 0.32, p.y + s2 * 0.32); ctx.lineTo(p.x - s2, p.y); ctx.lineTo(p.x - s2 * 0.32, p.y - s2 * 0.32); ctx.closePath(); ctx.fill(); } /* 0.33.3 save/rotate 제거 */
        else { ctx.beginPath(); ctx.arc(p.x, p.y, p.s * (1 - q * 0.5), 0, Math.PI * 2); ctx.fill(); }
      }
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      if (FX.parts.length || FX.rings.length) FX.raf = requestAnimationFrame(loop);
      else ctx.clearRect(0, 0, W, W);
    };
    FX.raf = requestAnimationFrame(loop);
  }
  /* 0.32.5 피버 화면 흔들림 아예 제거 — 판 흔들림 자체를 완전히 끔.
     피버 중/종료 후뿐 아니라 어떤 경우에도 판이 흔들리지 않음.
     황금 글로우·배너·색종이·동전·소리 연출은 그대로 유지. */
  function shake(big) {
    const b = boardEl(); if (b) b.classList.remove('pg-shake', 'pg-shake-lg');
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
    const b = boardEl(); if (!b || window.AT_FAST_PANG || fxDomCount(b, '.pg-beam') >= 6) return; /* 0.33.6 빛줄기 상한 */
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
    const frag = document.createDocumentFragment();
    G.g.forEach((row, r) => row.forEach((t, c) => { if (!t) return; const el = tileEl(t); place(el, r, c); frag.appendChild(el); G.els.set(t.id, el); }));
    b.appendChild(frag); /* 0.33.3 일괄 삽입 */
    fxMount(b);
    hud();
  }
  const starOn = () => !!G && Date.now() < G.starUntil;
  const frozen = () => !!G && Date.now() < G.freezeUntil;
  let _hud = null;
  function hud() {
    const ph = A().phone; if (!G) return;
    if (playing() && Date.now() - (G._tickAt || 0) > 1500) { clearInterval(G.iv); G.last = Date.now(); G._tickAt = Date.now(); G.iv = setInterval(tick, 100); } /* 0.40.1 타이머 인터벌 자가 복구 */ const _now = Date.now(); /* 0.39.0 HUD 내 시각 1회만 조회 */
    if (!_hud || !_hud.sc || !_hud.sc.isConnected) { /* 0.33.3 HUD 요소 캐시 — 100ms마다 querySelector 제거 */
      _hud = { sc: ph.querySelector('#pgScore'), tb: ph.querySelector('#pgBar'), tt: ph.querySelector('#pgTime'),
        stEl: ph.querySelector('#pgStage'), tg: ph.querySelector('#pgTarget'), lv: ph.querySelector('#pgLives'), fx: ph.querySelector('#pgFx'),
        gg: ph.querySelector('#pgGauge'), gp: ph.querySelector('#pgGaugePct'), lb: ph.querySelector('#pgTargetLb'), v: {} }; /* 0.33.6 HUD 값 캐시 */
    }
    const sc = _hud.sc, tb = _hud.tb, tt = _hud.tt, stEl = _hud.stEl, tg = _hud.tg, lv = _hud.lv, fx = _hud.fx;
    G.dispScore = G.dispScore == null ? G.score : G.dispScore + Math.max(1, Math.ceil((G.score - G.dispScore) / 6));
    if (G.dispScore > G.score) G.dispScore = G.score;
    if (sc) { const t = fmt(G.dispScore); if (sc.textContent !== t) sc.textContent = t; const hot = _now < (G.feverUntil || 0); if (_hud.v.hot !== hot) { _hud.v.hot = hot; sc.classList.toggle('is-hot', hot); } }
    const gg = _hud.gg;
    if (gg) { const gx = 'scaleX(' + ((G.gauge || 0) / 100).toFixed(3) + ')'; if (_hud.v.gx !== gx) { _hud.v.gx = gx; gg.style.transform = gx; } const gm = (G.gauge || 0) >= 80; if (_hud.v.gm !== gm) { _hud.v.gm = gm; gg.parentNode.classList.toggle('is-max', gm); } }
    const gp = _hud.gp; if (gp) { const t = Math.round(G.gauge || 0) + '%'; if (gp.textContent !== t) gp.textContent = t; }
    /* 0.33.4 하단 '눌러서 바로 발동' 아이템 바 삭제 — 아이템은 판에서 직접 눌러 발동 */
    const bd = boardEl(), gf = _now < (G.feverUntil || 0) && playing(); if (bd && _hud.v.gf !== gf) { _hud.v.gf = gf; bd.classList.toggle('is-goldfever', gf); }
    const left = Math.max(0, G.left);
    const shown = G.dispLeft != null && G.dispLeft < left ? Math.max(0, G.dispLeft) : left;
    if (tb) { const tx = 'scaleX(' + Math.min(1, shown / G.timeCap).toFixed(4) + ')'; if (_hud.v.tx !== tx) { _hud.v.tx = tx; tb.style.transform = tx; } const tl = left <= FEVER && !frozen(); if (_hud.v.tl !== tl) { _hud.v.tl = tl; tb.parentNode.classList.toggle('is-low', tl); } }
    if (tt) { const t = frozen() ? '시간 정지 ' + Math.ceil((G.freezeUntil - _now) / 1000) + '초'
      : left <= FEVER && left > 0 ? '피버 ×2 · ' + Math.ceil(shown / 1000) + '초' : Math.ceil(shown / 1000) + '초';
      if (tt.textContent !== t) tt.textContent = t; }
    const b = bd, fv = left <= FEVER && left > 0 && playing(); if (b && _hud.v.fv !== fv) { _hud.v.fv = fv; b.classList.toggle('is-fever', fv); }
    if (stEl) { const t = G.mode === 'inf' ? '♾️ 무한 스테이지' : (G.stage % 5 === 0 ? '보스 스테이지 ' : '스테이지 ') + G.stage; if (stEl.textContent !== t) stEl.textContent = t; }
    if (tg) { const _tgd = G.mode === 'inf' ? 'none' : ''; if (tg.style.display !== _tgd) tg.style.display = _tgd;
      const _tk = G.diff + ':' + G.stage; if (_hud.v.tk !== _tk) { _hud.v.tk = _tk; _hud.v.need = stageTarget(G.diff, G.stage); } const need = _hud.v.need, got = G.mode === 'inf' ? Math.max(0, G.score - G.stageStart) : Math.min(need, G.score - G.stageStart); /* 0.36.3 무한모드 목표·999 표시 삭제, 현재 점수만 표시 */
      let bar = tg.firstElementChild;
      if (!bar) { bar = document.createElement('i'); tg.appendChild(bar); }
      const sx = 'scaleX(' + (G.mode === 'inf' ? 1 : got / need).toFixed(3) + ')';
      if (bar.style.transform !== sx) bar.style.transform = sx; /* 100ms마다 innerHTML 재작성 방지 — 떨림 버그 수정 */
      const lb = _hud.lb;
      if (lb) { const t = G.mode === 'inf' ? fmt(got) + '점' : '목표 ' + fmt(got) + ' / ' + fmt(need); if (lb.textContent !== t) lb.textContent = t; }
    }
    if (lv) { const t = G.admin ? lifeLabel(G) : G.lives > 0 ? '♥×' + G.lives : '<span class="off">♥×0</span>'; if (lv.innerHTML !== t) lv.innerHTML = t; } /* 0.33.3 변경 시에만 */
    if (fx) {
      const tags = [];
      if (starOn()) tags.push('★ 점수 ×2 ' + Math.ceil((G.starUntil - _now) / 1000) + '초');
      if (_now < (G.feverUntil || 0)) tags.push('🔥 피버 ×3 ' + Math.ceil((G.feverUntil - _now) / 1000) + '초');
      if (G.paused) tags.push('⏸ 일시정지');
      if (frozen()) tags.push('⛨ 시간 정지');
      const ft = tags.join(' · ') || '\u00a0'; if (fx.textContent !== ft) fx.textContent = ft;
      const fvis = tags.length ? 'visible' : 'hidden'; if (_hud.v.fvis !== fvis) { _hud.v.fvis = fvis; fx.style.display = ''; fx.style.visibility = fvis; } /* 0.32.5 자리 고정 — 피버 태그 등장/소멸로 판이 밀리지 않음 */
    }
  }
  function float(r, c, text, cls) {
    const b = boardEl(); if (!b) return;
    const _fl = b.querySelectorAll('.pg-float'); if (_fl.length >= 8) _fl[0].remove(); /* 0.33.6 떠오르는 글자 DOM 상한 */
    const el = document.createElement('div'); el.className = 'pg-float ' + (cls || ''); el.textContent = text;
    el.style.left = ((c + 0.5) / SIZE * 100) + '%'; el.style.top = ((r + 0.5) / SIZE * 100) + '%';
    b.appendChild(el); setTimeout(() => el.remove(), 900);
  }
  function comboBadge(n) {
    const b = boardEl(); if (!b) return;
    const old = b.querySelector('.pg-combo'); if (old) old.remove();
    if (n < 2) return;
    const el = document.createElement('div'); el.className = 'pg-combo' + (n >= 4 ? ' is-big' : '');
    el.textContent = n + '연쇄! 점수 ×' + Math.pow(2, n - 1) + ((G && G.mode !== 'inf' && n >= 3) ? ' · 시간 +' + (n - 1) + '초' : '') + (n >= 5 ? ' 대박!' : ''); b.appendChild(el); setTimeout(() => el.remove(), 1150);
  }
  const ACH = [
    ['first4', '✨ 첫 그레이트 매치!', g => g.bestCountSeen >= 4],
    ['lux5', '👑 럭셔리 5매치 달성!', g => g.bestCountSeen >= 5],
    ['chain3', '🔥 3연쇄 달성!', g => g.maxCombo >= 3],
    ['chain5', '💎 5연쇄 전설!', g => g.maxCombo >= 5],
    ['clear100', '🏆 캐릭터 100개 수집!', g => g.cleared >= 100],
    ['score10k', '🪙 10,000점 돌파!', g => g.score >= 10000],
    ['item5', '🎁 아이템 5개 획득!', g => g.itemsGot >= 5]
  ];
  function checkAch(game, chain, pl) {
    game.bestCountSeen = Math.max(game.bestCountSeen || 0, pl ? pl.bestCount : 0);
    game.ach = game.ach || {};
    ACH.forEach(a => {
      if (game.ach[a[0]] || !a[2](game)) return;
      game.ach[a[0]] = 1;
      if (G !== game) return;
      const b = boardEl(); if (!b) return;
      const el = document.createElement('div'); el.className = 'pg-ach';
      el.innerHTML = '<small>업적 달성</small><b>' + a[1] + '</b>';
      b.appendChild(el); setTimeout(() => el.remove(), 2200);
      tone(1046, 0.16, 'triangle', 0.08); tone(1568, 0.22, 'triangle', 0.08, 0.12);
      confettiRain(45);
    });
  }
  /* 0.33.3 최적화: DOM 연출 동시 상한 — 중복 사용해도 랙 없이 화려함 유지.
     상한을 넘으면 DOM 대신 캔버스 입자/링으로 대체해 빛은 그대로 보인다. */
  const fxDomCount = (b, sel) => b ? b.querySelectorAll(sel).length : 99;
  function lightning() {
    const b = boardEl(); if (!b || (G && G.clearWait) || window.AT_FAST_PANG || fxDomGate() || fxDomCount(b, '.pg-lightning') >= 10) return;
    for (let i = 0; i < 5; i++) {
      const el = document.createElement('div'); el.className = 'pg-lightning';
      el.style.left = (8 + Math.random() * 84) + '%';
      el.style.transform = 'rotate(' + (Math.random() * 50 - 25) + 'deg)';
      el.style.animationDelay = (i * 0.07) + 's';
      b.appendChild(el); setTimeout(() => el.remove(), 700);
    }
  }
  const PHRASE = ['좋아, 여우 파워!', '뿌우~ 대박!', '깡총! 멋져요!', '펭펭! 최고!', '개굴개굴 신나요!', '삐약! 황금이에요!'];
  function speech(k, chain, count) {
    const b = boardEl(); if (!b || window.AT_FAST_PANG) return;
    const old = b.querySelector('.pg-speech'); if (old) old.remove();
    const el = document.createElement('div'); el.className = 'pg-speech';
    el.innerHTML = '<b>' + EMOJI[k] + ' ' + NAME[k] + '</b><span>' + (count >= 5 ? '👑 럭셔리 매치! ' : count >= 4 ? '✨ 그레이트! ' : '') + PHRASE[k] + (chain >= 2 ? ' ' + chain + '연쇄!' : '') + '</span>';
    b.appendChild(el); setTimeout(() => el.remove(), 1450);
  }
  let fxDomBurstAt = 0, fxDomBurstN = 0;
  const fxDomGate = () => { const now = performance.now(); /* 0.39.0 350ms 안에 DOM 연출이 몰리면 캔버스로 대체해 랙 방지 */
    if (now - fxDomBurstAt > 350) { fxDomBurstAt = now; fxDomBurstN = 0; }
    return ++fxDomBurstN > 3; };
  function confettiRain(n) {
    const b = boardEl(); if (!b || (G && G.clearWait) || window.AT_FAST_PANG) return; /* 0.37.0 클리어 화면 위 장식 연출 금지 */
    if (fxDomGate()) { fxBurst(rnd(SIZE), 3, '#FFD700', 18, 1.7); return; }
    if (fxDomCount(b, '.pg-rain:not(.pg-rain--gold)') >= 2) { fxBurst(rnd(SIZE), 3, '#FFD700', 22, 1.8); return; }
    const el = document.createElement('div'); el.className = 'pg-rain';
    let h = '';
    for (let i = 0; i < Math.min(n || 60, 46); i++) /* 0.33.6 색종이 DOM 64→46 */ h += '<i style="left:' + (Math.random() * 100).toFixed(1) + '%;background:' + ['#FFD700','#EE5A7B','#8E6BFF','#3DA9F2','#37B26C','#fff'][i % 6] + ';animation-delay:' + (Math.random() * 0.5).toFixed(2) + 's;animation-duration:' + (1.1 + Math.random() * 1.1).toFixed(2) + 's"></i>';
    el.innerHTML = h; b.appendChild(el); setTimeout(() => el.remove(), 2600);
  }
  function goldShower() {
    const b = boardEl(); if (!b || (G && G.clearWait) || window.AT_FAST_PANG) return;
    if (fxDomGate()) { fxBurst(3, 3, '#FFD700', 22, 1.9); fxRing(3, 3, '#FFD700'); return; }
    if (fxDomCount(b, '.pg-rain--gold') >= 2) { fxBurst(3, 3, '#FFD700', 30, 2); fxRing(3, 3, '#FFD700'); return; }
    const el = document.createElement('div'); el.className = 'pg-rain pg-rain--gold';
    let h = '';
    for (let i = 0; i < 34; i++) h += '<i style="left:' /* 0.33.6 동전 DOM 48→34 */ + (Math.random() * 100).toFixed(1) + '%;animation-delay:' + (Math.random() * 0.6).toFixed(2) + 's;animation-duration:' + (1 + Math.random()).toFixed(2) + 's">🪙</i>';
    el.innerHTML = h; b.appendChild(el); setTimeout(() => el.remove(), 2800);
    for (let i = 0; i < 6; i++) fxBurst(rnd(SIZE), rnd(SIZE), '#FFD700', 16, 1.9); /* 0.33.3 입자 절감 */
  }
  /* 0.33.7 피버 최대한 화려하게 — 빛·색종이·동전·번개만, 판 흔들림/이동 없음 */
  function feverFx() {
    const b = boardEl(); if (!b || (G && G.clearWait) || window.AT_FAST_PANG) return;
    confettiRain(120); goldShower(); lightning();
    fxLater(() => { confettiRain(90); goldShower(); }, 260); /* 0.37.0 클리어 시 취소 가능 */
    fxLater(() => { lightning(); confettiRain(90); }, 520);
    for (let i = 0; i < 7; i++) { fxRing(i, 3, ['#FFD700','#EE5A7B','#8E6BFF','#3DA9F2'][i % 4]); fxBurst(i, rnd(SIZE), ['#FFD27A','#FF9DE2','#8E6BFF','#3DA9F2'][i % 4], 18, 2.0); }
  }
  /* 0.32.7 블록 매치 배수·연출 최대 확장 — 4·5개 ×2 · 6개 ×4 · 7개 ×8 · 8개 ×16 · 9개 ×32 · 10개 ×64 … 49개 ×2^45
     개수마다 광선·반짝이·색종이·동전·번개·진동·배지가 단계적으로 화려해지고, 연출은 지우지 않고 겹쳐 쌓인다 (판 흔들림·노란 테두리 없음) */
  function luxMatch(pl) {
    const b = boardEl(); if (!b || (G && G.clearWait) || window.AT_FAST_PANG || pl.bestCount < 4) return;
    const tier = pl.bestCount >= 10 ? 6 : pl.bestCount === 9 ? 5 : pl.bestCount === 8 ? 4 : pl.bestCount === 7 ? 3 : pl.bestCount === 6 ? 2 : pl.bestCount === 5 ? 1 : 0;
    const cls = ['is-lux4', 'is-lux5', 'is-lux6', 'is-lux7', 'is-lux8', 'is-lux9', 'is-lux10'][tier];
    b.classList.remove('is-lux4', 'is-lux5', 'is-lux6', 'is-lux7', 'is-lux8', 'is-lux9', 'is-lux10'); /* 0.33.3 강제 리플로우 제거 */
    b.classList.add(cls);
    setTimeout(() => b.classList.remove(cls), 900 + tier * 260);
    const stack = b.querySelectorAll('.pg-lux').length;   // 중복 연출: 이전 배지를 지우지 않고 겹쳐 쌓음
    const el = document.createElement('div'); el.className = 'pg-lux' + (tier >= 1 ? ' is-five' : '') + (tier >= 2 ? ' is-six' : '') + (tier >= 3 ? ' is-seven' : '') + (tier >= 4 ? ' is-eight' : '') + (tier >= 5 ? ' is-nine' : '') + (tier >= 6 ? ' is-ten' : '');
    el.style.zIndex = 7 + stack;
    let spark = '';
    const cols = ['#FFD27A', '#fff', '#EE5A7B', '#8E6BFF', '#3DA9F2', '#37B26C', '#FF9DE2'];
    const nSpark = Math.round([22, 38, 56, 80, 108, 132, 154][tier] / (1 + Math.min(stack, 3) * 0.7)); /* 0.33.6 반짝이 DOM 축소, 캔버스 빛 유지 */ /* 0.33.3 겹침 시 DOM 반짝이 축소 */
    for (let i = 0; i < nSpark; i++) spark += '<i style="left:' + (Math.random() * 100).toFixed(1) + '%;background:' + cols[i % cols.length] + ';animation-delay:' + (Math.random() * 0.4).toFixed(2) + 's;animation-duration:' + (0.75 + Math.random() * 0.8).toFixed(2) + 's;transform:rotate(' + Math.round(Math.random() * 360) + 'deg)"></i>';
    const crown = ['✨ GREAT MATCH ✨', '👑 LUXURY MATCH 👑', '💎 ROYAL MATCH 💎', '👑💎 IMPERIAL MATCH 💎👑', '🌌 MYTHIC MATCH 🌌', '🔱 LEGENDARY MATCH 🔱', '♾️ INFINITE MATCH ♾️'][tier];
    el.innerHTML = '<div class="pg-lux-rays"></div><div class="pg-lux-spark">' + spark + '</div>' +
      '<div class="pg-lux-badge" style="top:calc(42% + ' + ((stack % 3) - 1) * 9 + '%)"><small>' + crown + '</small><b>' + pl.bestCount + '개 매치!</b><strong>점수 ×' + fmt(pl.bestMult) + '</strong></div>';
    b.appendChild(el); setTimeout(() => el.remove(), 1000 + tier * 280);
    pl.groups.filter(gr => gr.count >= 4).forEach(gr => {
      gr.runs.forEach(run => { if (run.cells.length >= 4) beam(run.cells[0][0], run.cells[0][1], run.dir === 'h' ? 'row' : 'col'); });
      const _bs = Math.min(1, 7 / Math.max(1, gr.cells.length)); gr.cells.forEach(c => { fxRing(c[0], c[1], '#fff'); fxBurst(c[0], c[1], '#FFD27A', Math.max(5, Math.round(Math.min(15 + tier * 9, 44) * _bs)), 1.45 + tier * 0.35); fxBurst(c[0], c[1], COLOR[gr.k], Math.max(4, Math.round(Math.min(10 + tier * 6, 34) * _bs)), 1.2 + tier * 0.25); fxBurst(c[0], c[1], '#FF9DE2', Math.max(3, Math.round(Math.min(6 + tier * 6, 30) * _bs)), 1.9 + tier * 0.3); }); /* 0.33.6 칸수 비례 입자 총량 상한·링 중복 제거 */
    });
    sndLux(pl.bestMult);
    if (tier >= 1) { confettiRain(110 + tier * 45); goldShower(); sndFanfare(); }
    if (tier >= 2) { lightning(); fxLater(() => { confettiRain(80); goldShower(); }, 220); }
    if (tier >= 3) { fxLater(() => { lightning(); confettiRain(100); goldShower(); sndFanfare(); }, 460); }
    if (tier >= 4) { fxLater(() => { lightning(); lightning(); confettiRain(110); goldShower(); sndFanfare(); }, 700); }
    if (tier >= 5) { fxLater(() => { lightning(); confettiRain(120); goldShower(); goldShower(); sndFanfare(); }, 940); }
    if (tier >= 6) { fxLater(() => { lightning(); lightning(); confettiRain(140); goldShower(); sndFanfare(); }, 1180); fxLater(() => { confettiRain(140); goldShower(); }, 1420); }
    try { if (navigator.vibrate) navigator.vibrate([[30, 35, 60], [35, 40, 55, 40, 90], [40, 40, 70, 40, 110], [50, 40, 80, 40, 140, 40, 180], [55, 40, 90, 40, 150, 40, 200], [60, 40, 100, 40, 170, 40, 230], [70, 40, 120, 40, 200, 40, 280]][tier]); } catch (e) { /* 진동 없음 */ }
  }
  /* 시간 보너스: 즉시 가산 + 타이머 바 반짝임 + 숫자 카운트업 + "+N초" 표시 */
  const TIME_MAX = 120000; /* 0.40.1 타이머 감소 버그 수정: 보너스 무제한 누적으로 6186초까지 쌓여 안 줄어드는 것처럼 보이던 문제 — 남은 시간 상한 120초 */
  function addTime(game, msAdd, label) {
    if (msAdd <= 0 || game.mode === 'inf') return; /* 0.41.1 무한모드: 어떤 경로로도 시간 가산 없음(콤보·시간아이템·클리어 보너스 전부 차단) */
    const before = Math.max(0, Math.min(TIME_MAX, game.left));
    game.left = Math.min(TIME_MAX, before + msAdd); game.timeCap = Math.max(DIFFS[game.diff].time, game.left);
    msAdd = game.left - before;
    game.dispLeft = game.left; game.dispRate = 20; /* 카운트업 표시 제거 — 실제 남은 시간을 즉시 표시해 감소가 바로 보인다 */
    if (G !== game || msAdd <= 0) { if (G === game) hud(); return; }
    const ph = A().phone, bar = ph.querySelector('.pg-time'), pill = ph.querySelector('#pgTime');
    [bar, pill].forEach(el => { if (!el) return; el.classList.add('is-bonus'); setTimeout(() => el.classList.remove('is-bonus'), 1100); }); /* 0.33.3 리플로우 제거 */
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
    el.style.setProperty('--ic', it.color);   // 테두리 자체 없음 — 글로우만
    el.textContent = it.badge;
    b.appendChild(el); setTimeout(() => el.remove(), 750);
  }
  /* 5초간 못 찾으면 가능한 타일 쌍을 금빛으로 반짝여 표시 — 움직이면 타이머 리셋 */
  function armHint() {
    if (!G) return;
    clearTimeout(G.hintT);
    if (G.state === 'play') G.hintT = setTimeout(hint, 3500); /* 애니팡식 빠른 힌트 */
  }
  function clearHint() {
    const b = boardEl(); if (b) { b.classList.remove('has-hint'); b.querySelectorAll('.is-hint').forEach(e => e.classList.remove('is-hint')); } /* 0.33.7 힌트 구분 */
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
    sndHint(); /* 0.36.6 힌트음 */ m.forEach(c => { const el = G.els.get(G.g[c[0]][c[1]].id); if (el) el.classList.add('is-hint'); });
    const b = boardEl(); if (b) b.classList.add('has-hint'); /* 0.33.7 힌트 외 타일 어둡게 */
    if (b) {
      const mid = [(m[0][0] + m[1][0]) / 2, (m[0][1] + m[1][1]) / 2];
      const el = document.createElement('div'); el.className = 'pg-hint-label'; el.textContent = '✨ 여기 ' + (m[0][0] === m[1][0] ? '↔ 바꿔요!' : '↕ 바꿔요!'); /* 0.33.7 방향 표시 */
      el.style.left = ((mid[1] + 0.5) / SIZE * 100) + '%'; el.style.top = ((mid[0] + 0.5) / SIZE * 100) + '%';
      b.appendChild(el);
    }
  }

  /* 아이템 등장 알림 — 어디에 뭐가 생겼는지 크게 보여 준다 (가시성 최우선) */
  function itemSpawnFx(game, born) {
    if (G !== game || window.AT_FAST_PANG) return;
    born.filter(n => n.t.item).slice(0, 2).forEach((n, i) => setTimeout(() => {
      if (G !== game) return;
      const it = ITEMS[n.t.item];
      float(n.r, n.c, it.badge + ' ✨', 'is-item-spawn');
      fxRing(n.r, n.c, it.color); fxRing(n.r, n.c, '#FFD700');
      fxBurst(n.r, n.c, it.color, 18, 1.3); sndItemSpawn(n.t.item); /* 0.36.6 등장 알림음 */
    }, 90 + i * 120)); /* 0.33.7 빠른 채움에 맞춤 */
  }
  /* 아이템 발동 대형 배너 — 이름+효과를 한눈에 */
  function itemBanner(it) {
    const b = boardEl(); if (!b || (G && G.clearWait) || window.AT_FAST_PANG) return;
    /* 0.32.6 아이템 중복 효과 — 배너를 지우지 않고 겹쳐 쌓아 연달아 발동해도 전부 보임 */
    const stack = b.querySelectorAll('.pg-item-banner').length;
    if (stack >= 3) return; /* 0.33.3 배너 동시 상한 — 효과·입자는 그대로 */
    const el = document.createElement('div'); el.className = 'pg-item-banner';
    el.style.top = (13 + (stack % 4) * 11) + '%'; el.style.zIndex = 9 + stack;
    el.style.setProperty('--ic', it.color);
    el.innerHTML = '<b>' + it.badge + '</b><span><strong>' + it.name + ' 아이템!</strong><small>' + it.desc + '</small></span>';
    b.appendChild(el); setTimeout(() => el.remove(), 1150);
  }

  /* 새로 떨어지는 타일에 아이템을 심는다 (확률 + 오래 안 나오면 보장) */
  function seedItems(game, born) {
    /* 시간이 촉박할수록 아이템이 더 자주 나와 오래 플레이할 수 있게 */
    const inf = game.mode === 'inf'; /* 0.41.1 무한모드 시간 증가 최소화: 시간 촉박 부스트 없음 */
    const rate = DIFFS[game.diff].itemRate * (inf ? 1 : game.left < 25000 ? 1.9 : game.left < 40000 ? 1.35 : 1);
    const pity = (!inf && game.left < 25000) ? 26 : 38;
    born.forEach(n => {
      game.sinceItem++;
      if (Math.random() < rate || game.sinceItem >= pity) {
        game.sinceItem = 0;
        /* 목숨 16% · 시간 24% · 나머지는 고르게. 0.40.2 무한 스테이지에서만 시간(◷ +8초) 아이템은 나오지 않고 그 확률은 나머지 아이템으로 넘어간다(일반 스테이지 1~999는 그대로) */
        const roll = Math.random();
        n.t.item = roll < (inf ? 0.06 : 0.16) ? 'life' : (!inf && roll < 0.40) ? 'clock' : ITEM_KEYS[2 + rnd(ITEM_KEYS.length - 2)]; /* 0.41.1 무한: 목숨 확률 16%→6%, 시간 아이템 없음 */
      }
    });
  }
  function collectItems(game, cells) {
    cells.forEach(c => {
      const t = game.g[c[0]][c[1]];
      /* 0.41.0 같은 타일이 겹친 줄삭제에 두 번 수집돼 중복 발동/누락되지 않게 id로 한 번만 */
      if (t && t.item && !(game.itemQ || []).some(q => q.id === t.id)) { game.itemQ.push({ item: t.item, r: c[0], c: c[1], id: t.id }); t.item = ''; } /* 0.38.0 타일 id로 현재 위치 추적 */
    });
  }

  /* 맞춰진 줄이 없어질 때까지 */
  async function resolve(game, moved) {
    let chain = 0;
    for (;;) {
      const rs = runs(game.g); if (!rs.length) break;
      chain++; game.maxCombo = Math.max(game.maxCombo, chain); game.stageCombo = Math.max(game.stageCombo || 0, chain);
      const pl = plan(game.g, rs, chain === 1 ? moved : null);
      const mult = (game.left <= FEVER ? 2 : 1) * (Date.now() < (game.feverUntil || 0) ? 3 : 1) * (starOn() ? 2 : 1) * (game.diff === 'hard' ? 1.3 : 1);
      const comboMult = Math.pow(2, chain - 1);   // 콤보 무제한 · 연쇄마다 점수 곱절 ×1 ×2 ×4 ×8 …
      if (Date.now() < (game.feverUntil || 0)) { /* 피버: 맞춘 칸 상하좌우도 함께 제거 (애니팡 피버 참고) */
        const have = new Set(pl.clear.map(c => c[0] * SIZE + c[1])), keep = new Set(pl.make.map(m => m.at[0] * SIZE + m.at[1]));
        pl.clear.slice().forEach(c => [[1,0],[-1,0],[0,1],[0,-1]].forEach(d => { const r = c[0] + d[0], cc = c[1] + d[1], k = r * SIZE + cc;
          if (r >= 0 && r < SIZE && cc >= 0 && cc < SIZE && game.g[r][cc] && !isItemTile(game.g[r][cc]) && !have.has(k) && !keep.has(k)) { have.add(k); pl.clear.push([r, cc]); } }));
      }
      const matched = new Set(); pl.groups.forEach(gr => gr.cells.forEach(c => matched.add(c[0] * SIZE + c[1])));
      const extra = pl.clear.filter(c => !matched.has(c[0] * SIZE + c[1])).length;   // 폭탄으로 함께 터진 칸
      const blockBase = pl.groups.reduce((sum, gr) => sum + gr.count * 10 * gr.mult, 0);   // 4·5개 ×2 · 6개 ×4 · 7개 ×8 · 8개 ×16 … 개수마다 곱절 (49개 ×2^45)
      const gain = Math.round((blockBase + extra * 10 + pl.make.length * 30 + pl.fired * 20) * comboMult * mult);
      if (game.mode !== 'inf' && chain >= 3) addTime(game, (chain - 1) * 1000, chain + '연쇄 콤보');   // 일반 스테이지만 3연쇄부터 시간 추가, 무한모드는 콤보 시간 보너스 없음(점수 곱절만)
      game.score += gain; game.cleared += pl.clear.length;
      game.collect = game.collect || [0,0,0,0,0,0];
      game.gauge = Math.min(100, (game.gauge || 0) + (pl.clear.length * 1.5 + chain * 3 + (pl.bestCount >= 4 ? Math.min(52, 9 + (pl.bestCount - 4) * 5) : 0)) * feverRate(game.stage) /* 무한모드 stage=999라 피버 충전도 999와 동일 */); /* 0.35.6 스테이지 오를수록 피버 충전 감소(유지 12초 동일) */
      if (game.gauge >= 100 && Date.now() >= (game.feverUntil || 0)) {
        game.gauge = 0; game.feverUntil = Date.now() + 12000; /* 0.35.5 피버 유지 10초→12초 */
        if (G === game) { banner('🔥 피버 게이지 MAX!', '12초 동안 점수 ×3 · 프리즘 글로우', 'is-stage'); feverFx(); sndFeverTime(); } /* 0.37.2 피버 타임 전용 효과음(아이템음과 별도) */
      }
      checkAch(game, chain, pl);
      pl.clear.forEach(c => { const t = game.g[c[0]][c[1]]; if (t && !isItemTile(t)) game.collect[t.k]++; });
      collectItems(game, pl.clear);
      if (G === game) {
        const mid = pl.clear[Math.floor(pl.clear.length / 2)] || rs[0].cells[1];
        float(mid[0], mid[1], '+' + fmt(gain) + (pl.bestCount >= 4 ? ' ×' + fmt(pl.bestMult) : ''), pl.bestCount >= 4 ? 'is-lux' : chain >= 3 ? 'is-big' : ''); comboBadge(chain); luxMatch(pl); hud();
        sndPop(chain); sndAnimal(pl.groups[0] ? pl.groups[0].k : 0);
        if (chain >= 2 || pl.bestCount >= 4) speech(pl.groups[0] ? pl.groups[0].k : 0, chain, pl.bestCount);
        if (chain === 3 || chain === 5 || chain === 7) { banner(chain + '연쇄 대박!', '점수 ×' + Math.pow(2, chain - 1) + (game.mode === 'inf' ? '' : ' · 시간 보너스'), 'is-stage'); sndFanfare(); confettiRain(chain >= 5 ? 90 : 55); }
        const luxCells = new Set(); pl.groups.filter(gr => gr.count >= 4).forEach(gr => gr.cells.forEach(c => luxCells.add(c[0] * SIZE + c[1])));
        pl.clear.forEach(c => {
          const t = game.g[c[0]][c[1]]; if (!t) return; const el = game.els.get(t.id), lux = luxCells.has(c[0] * SIZE + c[1]);
          if (el) el.classList.add('is-pop'); if (el && lux) el.classList.add(pl.bestCount >= 10 ? 'is-lux-pop10' : pl.bestCount === 9 ? 'is-lux-pop9' : pl.bestCount === 8 ? 'is-lux-pop8' : pl.bestCount === 7 ? 'is-lux-pop7' : pl.bestCount === 6 ? 'is-lux-pop6' : pl.bestCount === 5 ? 'is-lux-pop5' : 'is-lux-pop');
          fxBurst(c[0], c[1], lux ? '#FFD27A' : COLOR[t.k], Math.max(7, Math.round((lux ? 34 : chain >= 3 ? 28 : 18) * Math.min(1, 11 / Math.max(1, pl.clear.length)))), (lux ? 2.1 : 1.35) + chain * 0.2); /* 0.33.6 총량 상한 */
        });
        if (pl.fired) { shake(pl.fired >= 2); sndBoom(); pl.clear.slice(0, 3).forEach(c => fxRing(c[0], c[1], '#FFD27A')); }
        else if (chain >= 3) shake(false);
        pl.make.forEach(m => { const t = game.g[m.at[0]][m.at[1]]; t.sp = m.sp; refreshTile(t); fxRing(m.at[0], m.at[1], '#fff'); float(m.at[0], m.at[1], m.sp === 'bomb' ? '💥 ✨' : '✨', 'is-item-spawn'); });
      }
      pl.make.forEach(m => { game.g[m.at[0]][m.at[1]].sp = m.sp; });
      await paceSleep(game, pl.bestCount >= 4 ? Math.min(1150, 360 + (pl.bestCount - 4) * 110) : 260); /* 0.38.0 대기 아이템 있으면 연출 가속 */   // 0.33.5 터짐 약간 슬로우 — 럭셔리 연출을 볼 시간 (개수 많을수록 길게)
      pl.clear.forEach(c => { const t = game.g[c[0]][c[1]]; if (!t) return; const el = game.els && game.els.get(t.id); if (el) { el.remove(); game.els.delete(t.id); } game.g[c[0]][c[1]] = null; });
      const born = settle(game.g, DIFFS[game.diff].kinds);
      seedItems(game, born); itemSpawnFx(game, born);
      if (G === game) {
        const b = boardEl();
        if (b) { const frag = document.createDocumentFragment(); born.forEach(n => { const el = tileEl(n.t); place(el, n.from, n.c); frag.appendChild(el); game.els.set(n.t.id, el); }); b.appendChild(frag); } /* 0.33.3 fragment·리플로우 제거 */
        game.g.forEach((row, r) => row.forEach((t, c) => { const el = game.els.get(t.id); if (el) place(el, r, c); }));
      }
      await paceSleep(game, 80); /* 0.33.7 빠른 채움 · 0.38.0 백로그 가속 */
      if (G !== game) return;
    }
    if (!findMove(game.g)) {
      shuffle(game.g, DIFFS[game.diff].kinds);
      if (G === game) { mount(); banner('판 섞기', '맞출 곳이 없어 새로 섞었어요'); sndItem('shuffle'); }
      await sleep(140);
    }
  }

  /* 아이템으로 칸들을 지운다 (자석·폭탄·십자 공용) */
  async function clearCells(game, cells, label, color) {
    /* 0.35.4 동시에 2개 이상 터질 때: 폭발·줄삭제에 휩쓸린 특수타일(↔↕💥)도
       버려지지 않고 연쇄 발동하고, 휩쓸린 아이템은 전부 itemQ로 모아 발동한다 */
    const uniq = [], seen = new Set(), spSeen = new Set(), queue = (cells || []).slice();
    while (queue.length) {
      const c = queue.pop();
      if (!c || c[0] < 0 || c[0] >= SIZE || c[1] < 0 || c[1] >= SIZE) continue;
      const k = c[0] * SIZE + c[1];
      const t = game.g[c[0]][c[1]]; if (!t) continue;
      /* 0.41.0 좌표가 이미 지워질 목록에 있어도 그 칸 특수타일(줄삭제)은 반드시 연쇄 발동.
         예전에는 seen 좌표에서 continue해 겹쳐 터진 두 번째 줄삭제가 작동하지 않았다. */
      if (!seen.has(k)) { seen.add(k); uniq.push(c); }
      else if (!t.sp || spSeen.has(t.id)) continue;
      if (t.sp && !spSeen.has(t.id)) {
        spSeen.add(t.id); const sp = t.sp; t.sp = '';
        if (G === game) beam(c[0], c[1], sp === 'bomb' ? 'bomb' : sp);
        if (sp === 'row') for (let i = 0; i < SIZE; i++) queue.push([c[0], i]);
        else if (sp === 'col') for (let i = 0; i < SIZE; i++) queue.push([i, c[1]]);
        else for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) queue.push([c[0] + dr, c[1] + dc]);
      }
    }
    if (!uniq.length) return;
    collectItems(game, uniq);
    const gain = Math.round(uniq.length * 15 * (starOn() ? 2 : 1) * (game.diff === 'hard' ? 1.3 : 1));
    game.score += gain; game.cleared += uniq.length;
    if (G === game) {
      const mid = uniq[Math.floor(uniq.length / 2)];
      float(mid[0], mid[1], label + ' +' + fmt(gain), 'is-big'); hud();
      const _cs = Math.min(1, 14 / Math.max(1, uniq.length)); uniq.forEach(c => { const t = game.g[c[0]][c[1]]; if (!t) return; const el = game.els.get(t.id); if (el) el.classList.add('is-pop'); fxBurst(c[0], c[1], color || COLOR[t.k], Math.max(5, Math.round(12 * _cs)), 1.2); }); /* 0.33.6 총량 상한 */
      shake(uniq.length >= 9); sndBoom();
    }
    await paceSleep(game, 280); /* 0.33.5 터짐 슬로우 · 0.38.0 백로그 가속 */
    uniq.forEach(c => { const t = game.g[c[0]][c[1]]; if (!t) return; const el = game.els && game.els.get(t.id); if (el) { el.remove(); game.els.delete(t.id); } game.g[c[0]][c[1]] = null; });
    const born = settle(game.g, DIFFS[game.diff].kinds);
    seedItems(game, born); itemSpawnFx(game, born);
    if (G === game) {
      const b = boardEl();
      if (b) { const frag = document.createDocumentFragment(); born.forEach(n => { const el = tileEl(n.t); place(el, n.from, n.c); frag.appendChild(el); game.els.set(n.t.id, el); }); b.appendChild(frag); } /* 0.33.3 fragment·리플로우 제거 */
      game.g.forEach((row, r) => row.forEach((t, c) => { const el = game.els.get(t.id); if (el) place(el, r, c); }));
    }
    await paceSleep(game, 80); /* 0.38.0 백로그 가속 */
  }

  /* 아이템 발동 럭셔리 연출 — 황금 광선·반짝이·색종이·동전·진동 (유한 애니메이션, 떨림 없음) */
  function luxItemFx(game, got, it) {
    const b = boardEl(); if (!b || G !== game || game.clearWait || window.AT_FAST_PANG) return;
    /* 0.32.6 아이템 중복 효과 — 이전 연출을 지우지 않고 겹쳐서 동시 발동이 전부 보임 */
    const stack = b.querySelectorAll('.pg-luxitem').length;
    if (stack >= 3) { fxBurst(got.r, got.c, it.color, 30, 2); fxRing(got.r, got.c, '#FFD700'); return; } /* 0.33.3 동시 상한, 빛은 캔버스로 유지 */
    const el = document.createElement('div'); el.className = 'pg-luxitem';
    el.style.zIndex = 10 + stack; /* 0.33.3 hue-rotate 필터 제거(전체 재페인트 원인) */
    el.style.setProperty('--ic', it.color);
    el.style.left = ((got.c + 0.5) / SIZE * 100) + '%'; el.style.top = ((got.r + 0.5) / SIZE * 100) + '%';
    let spark = '';
    const cols = ['#FFD700', '#fff', it.color, '#FFE9A8', '#EE5A7B', '#8E6BFF'];
    for (let i = 0; i < 34 + Math.min(stack, 2) * 8; i++) /* 0.33.6 */ /* 0.33.3 반짝이 DOM 축소 */ spark += '<i style="--a:' + (i * 10) + 'deg;--d:' + (58 + (i % 5) * 22) + 'px;background:' + cols[i % cols.length] + ';animation-delay:' + ((i % 6) * 0.035).toFixed(3) + 's"></i>';
    el.innerHTML = '<div class="pg-luxitem-rays"></div><div class="pg-luxitem-spark">' + spark + '</div><div class="pg-luxitem-core">' + it.badge + '</div>';
    b.appendChild(el); setTimeout(() => el.remove(), 1050);
    b.classList.add('is-itemflash'); /* 0.33.3 리플로우 제거 */
    setTimeout(() => b.classList.remove('is-itemflash'), 700);
    fxRing(got.r, got.c, '#FFD700'); fxLater(() => fxRing(got.r, got.c, it.color), 120); fxLater(() => fxRing(got.r, got.c, '#fff'), 240);
    fxBurst(got.r, got.c, it.color, 30, 2); fxBurst(got.r, got.c, '#FFD700', 20, 1.7); fxBurst(got.r, got.c, '#fff', 10, 1.3); /* 0.33.3 입자 절감 */
    /* 0.41.0 중복 발동 중에는 무거운 DOM 연출을 줄여 랙 최소화(빛·입자는 유지) */
    if (backlog(game) >= 2) { /* 캔버스 빛만 */ }
    else if (got.item === 'gold' || got.item === 'rainbow' || got.item === 'fever') { confettiRain(90); goldShower(); }
    else if (got.item === 'bomb' || got.item === 'cross') { lightning(); confettiRain(60); }
    else confettiRain(36);
    try { if (navigator.vibrate) navigator.vibrate([25, 30, 45]); } catch (e) { /* 진동 없음 */ }
  }
  async function applyItem(game, got) {
    const it = ITEMS[got.item]; if (!it) return;
    /* 0.38.0 중복 적용 버그 근본 수정: 대기 중 앞 아이템이 판을 가라앉히면 뒤 아이템
       타일이 다른 칸으로 이동하는데, 예전에는 수집 시점의 옛 좌표로 발동해 폭탄·줄삭제·
       십자가 엉뚱한 자리에서 터졌다(정상 작동 안 하는 것처럼 보임). 발동 시점에 타일
       id로 현재 위치를 다시 찾아 그 자리에서 터뜨린다. 타일이 이미 사라졌으면 수집
       좌표에서 그대로 발동해 효과는 절대 사라지지 않는다. */
    if (got.id != null) {
      outer: for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) {
        const t = game.g[r][c];
        if (t && t.id === got.id) { got = Object.assign({}, got, { r: r, c: c }); break outer; }
      }
    }
    game.itemsGot++;
    if (G === game) { itemBanner(it); float(got.r, got.c, it.badge + ' ' + it.name + '!', 'is-item'); itemPop(got.r, got.c, it); fxRing(got.r, got.c, it.color); setTimeout(() => fxRing(got.r, got.c, '#fff'), 110); fxBurst(got.r, got.c, it.color, 30, 2.0); fxBurst(got.r, got.c, '#FFD27A', 16, 1.5); fxBurst(got.r, got.c, '#FF9DE2', 12, 1.8); /* 0.33.3 중복 폭발 통합 */ sndItem(got.item); luxItemFx(game, got, it); }
    if (got.item === 'life') {
      /* 0.41.3 무한 스테이지만: 소비자 아이템 목숨은 한 판 누적 +1까지만 늘어난다(부활로 써도 다시 늘지 않음, 입장 하트도 더 쌓이지 않음). 관리자만 무제한. 일반 스테이지 1~999는 기존대로 한도 없이 누적. */
      const infCap = game.mode === 'inf' && !game.admin && (game.lifeBonus || 0) >= 1;
      if (infCap) {
        if (G === game) banner('♥ 목숨 상한 (' + lifeLabel(game) + ')', '무한모드에서는 아이템 목숨이 1개까지만 늘어나요 · 관리자만 무제한이에요', 'is-life');
      } else {
        game.lifeBonus = (game.lifeBonus || 0) + 1;
        if (!game.admin) game.lives = game.lives + 1;   // 소비자: 기본 3개에서 누적(무한은 위 상한) / 관리자: 무제한(∞) 표시에 +N 누적
        const st = A().state(), p = P(st); p.h++; if (p.h >= HEART_MAX) p.hAt = 0; A().save();
        if (G === game) banner('♥ 목숨 +1 (' + lifeLabel(game) + ')', (game.mode === 'inf' ? '무한모드에서는 시간이 끝나도 10초만 부활해요 · 아이템 목숨은 1개까지만 늘어나요(관리자만 무제한)' : '시간이 끝나도 20초 부활해요 · 아이템 목숨은 한도 없이 쌓여요'), 'is-life');
      }
    } else if (got.item === 'clock') {
      addTime(game, 8000, '시간 아이템');
    } else if (got.item === 'star') {
      game.starUntil = Math.min(Date.now() + 24000, Math.max(game.starUntil, Date.now()) + 12000);
    } else if (got.item === 'shield') {
game.freezeUntil = game.mode === 'inf' ? Math.max(game.freezeUntil, Date.now() + 2000) : Math.min(Date.now() + 12000, Math.max(game.freezeUntil, Date.now()) + 6000); /* 0.41.1 무한모드 실드 시간정지 6초→2초·중첩 없음(갱신만), 일반은 6초·중첩 상한 12초 */
    } else if (got.item === 'shuffle') {
      shuffle(game.g, DIFFS[game.diff].kinds);
      if (G === game) { mount(); setTimeout(hint, 350); }
      await paceSleep(game, 160);
    } else if (got.item === 'magnet') {
      const count = {}; let bestK = 0, bestN = -1;
      game.g.forEach(row => row.forEach(t => { if (t && !isItemTile(t)) { count[t.k] = (count[t.k] || 0) + 1; if (count[t.k] > bestN) { bestN = count[t.k]; bestK = t.k; } } }));
      const cells = [];
      game.g.forEach((row, r) => row.forEach((t, c) => { if (t && !isItemTile(t) && t.k === bestK) cells.push([r, c]); }));
      await clearCells(game, cells, '◎ 자석', COLOR[bestK]);
      if (!backlog(game)) await resolve(game, null); /* 0.41.0 대기 아이템(특히 겹친 줄삭제)이 있으면 매치 정리보다 먼저 바로 이어서 발동 — drain이 마지막에 매치까지 정리 */
    } else if (got.item === 'bomb') {
      const cells = [];
      for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++) { const r = got.r + dr, c = got.c + dc; if (r >= 0 && r < SIZE && c >= 0 && c < SIZE && !(Math.abs(dr) === 2 && Math.abs(dc) === 2)) cells.push([r, c]); }
      beam(got.r, got.c, 'bomb'); shake(true);
      await clearCells(game, cells, '✸ 대폭탄', '#F27E3D');
      if (!backlog(game)) await resolve(game, null); /* 0.41.0 대기 아이템(특히 겹친 줄삭제)이 있으면 매치 정리보다 먼저 바로 이어서 발동 — drain이 마지막에 매치까지 정리 */
    } else if (got.item === 'rowline' || got.item === 'colline') {
      const cells = [];
      for (let i = 0; i < SIZE; i++) cells.push(got.item === 'rowline' ? [got.r, i] : [i, got.c]);
      beam(got.r, got.c, got.item === 'rowline' ? 'row' : 'col');
      await clearCells(game, cells, got.item === 'rowline' ? '↔ 가로줄 삭제' : '↕ 세로줄 삭제', ITEMS[got.item].color);
      if (!backlog(game)) await resolve(game, null); /* 0.41.0 대기 아이템(특히 겹친 줄삭제)이 있으면 매치 정리보다 먼저 바로 이어서 발동 — drain이 마지막에 매치까지 정리 */
    } else if (got.item === 'rainbow') {
      const k = rnd(DIFFS[game.diff].kinds), cells = [];
      game.g.forEach((row, r) => row.forEach((t, c) => { if (t && !isItemTile(t) && t.k === k) cells.push([r, c]); }));
      if (G === game) { lightning(); banner('🌈 무지개!', EMOJI[k] + ' ' + NAME[k] + ' 전부 수집', 'is-stage'); confettiRain(80); }
      await clearCells(game, cells, '🌈 ' + NAME[k], COLOR[k]);
      if (!backlog(game)) await resolve(game, null); /* 0.41.0 대기 아이템(특히 겹친 줄삭제)이 있으면 매치 정리보다 먼저 바로 이어서 발동 — drain이 마지막에 매치까지 정리 */
    } else if (got.item === 'gold') {
      game.score += 5000;
      if (G === game) { banner('👑 황금왕관 +5,000점!', '황금 샤워가 쏟아져요', 'is-stage'); goldShower(); /* 0.36.5 동전 샤워음은 sndItem(gold)에 포함 */ }
    } else if (got.item === 'fever') {
      game.feverUntil = Math.min(Date.now() + 24000, Math.max(game.feverUntil || 0, Date.now()) + 12000); /* 0.35.5 피버 아이템도 12초 */
      if (G === game) { banner('🔥 피버 타임!', '12초 동안 점수 ×3', 'is-stage'); feverFx(); }
    } else if (got.item === 'cross') {
      beam(got.r, got.c, 'row'); beam(got.r, got.c, 'col');
      const cells = [];
      for (let i = 0; i < SIZE; i++) { cells.push([got.r, i]); cells.push([i, got.c]); }
      await clearCells(game, cells, '✚ 십자', '#E0483C');
      if (!backlog(game)) await resolve(game, null); /* 0.41.0 대기 아이템(특히 겹친 줄삭제)이 있으면 매치 정리보다 먼저 바로 이어서 발동 — drain이 마지막에 매치까지 정리 */
    }
    if (G === game) hud();
  }


  /* 0.35.3 아이템 사용 후 3·4개 매치 잔류 버그 근본 수정:
     0.35.1의 drainItemsAndMatches가 아이템 큐를 비우는 대신 자기 자신을 재귀 호출해
     스택 오버플로로 죽었고, 그래서 아이템 칸이 캐릭터로 복원돼 3·4개가 완성돼도
     안 터지고 점수도 안 올랐다(터진 칸에 있던 아이템도 itemQ에 쌓인 채 발동 안 됨).
     이제 itemQ를 실제로 비워 발동시키고, 남은 매치(3개·4개 이상 전부)를 터뜨리며,
     그 과정에서 새로 생긴 아이템·매치까지 반복 처리한다. */
  /* 0.35.4 연출 중 눌러 대기열에 쌓인 아이템·특수타일을 같은 턴 안에서 전부
     itemQ/spQ로 옮긴다 — 클리어 화면·시간 종료·복귀 경로에서 stranded 되지 않게.
     이미 폭발에 휩쓸려 발동/수집된 타일은 판에 없으므로 중복 발동 없이 버린다 */
  function harvestPending(game) {
    if (!game.pendingTaps || !game.pendingTaps.length) return;
    const ids = game.pendingTaps.splice(0, game.pendingTaps.length);
    ids.forEach(id => {
      const qel = game.els && game.els.get(id); if (qel) qel.classList.remove('is-queued');
      for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) {
        const t = game.g[r][c];
        if (!t || t.id !== id) continue;
        if (t.item) { game.itemQ.push({ item: t.item, r: r, c: c, id: t.id }); t.item = ''; refreshTile(t); } /* 0.38.0 현재 위치 추적 */
        if (t.sp) { (game.spQ = game.spQ || []).push({ sp: t.sp, r: r, c: c, id: t.id }); }
        return;
      }
    });
  }
  async function fireSpecialAt(game, q) {
    /* 대기 중 이동했으면 현재 위치에서, 이미 터졌으면(clearCells 연쇄) 중복 없이 종료 */
    let r = q.r, c = q.c, t = game.g[r] && game.g[r][c];
    if (!t || t.id !== q.id) {
      t = null;
      for (let rr = 0; rr < SIZE && !t; rr++) for (let cc = 0; cc < SIZE; cc++)
        if (game.g[rr][cc] && game.g[rr][cc].id === q.id) { t = game.g[rr][cc]; r = rr; c = cc; break; }
      if (!t) return;
    }
    if (!t.sp) return;
    if (G === game) { banner(t.sp === 'bomb' ? '💥 대폭발!' : t.sp === 'row' ? '↔ 가로줄 삭제!' : '↕ 세로줄 삭제!', '특수타일 발동', 'is-stage'); shake(true); sndSpecial(t.sp) /* 0.36.5 특수타일 전용음 */; }
    await clearCells(game, [[r, c]], t.sp === 'bomb' ? '💥' : t.sp === 'row' ? '↔' : '↕', '#FFD700');
    if (!backlog(game)) await resolve(game, null); /* 0.41.0 겹친 줄삭제/아이템 먼저 바로 이어서 발동 */
  }
  async function drainItemsAndMatches(game) {
    game.itemQ = game.itemQ || []; game.spQ = game.spQ || [];
    for (let guard = 0; guard < 240 && G === game; guard++) {
      harvestPending(game);
      let did = false;
      while (game.itemQ.length && G === game) {
        did = true;
        /* 0.41.0 겹쳐 터진 줄삭제·십자·폭탄을 큐 맨 앞으로 — 다른 아이템 뒤로 밀리지 않고 바로 이어서 발동 */
        const _li = game.itemQ.findIndex(q => q.item === 'rowline' || q.item === 'colline' || q.item === 'cross' || q.item === 'bomb');
        const _next = _li > 0 ? game.itemQ.splice(_li, 1)[0] : game.itemQ.shift();
        /* 아이템 하나가 오류나도 나머지는 전부 발동 — 중복 사용 보장 */
        try { await applyItem(game, _next); } catch (err) { /* 다음 아이템 계속 */ }
        harvestPending(game);
      }
      while (game.spQ.length && G === game) {
        did = true;
        try { await fireSpecialAt(game, game.spQ.shift()); } catch (err) { /* 다음 특수타일 계속 */ }
        harvestPending(game);
        while (game.itemQ.length && G === game) {
          try { await applyItem(game, game.itemQ.shift()); } catch (err) { /* 계속 */ }
          harvestPending(game);
        }
      }
      if (G !== game) break;
      if (runs(game.g).length) { did = true; await resolve(game, null); continue; }
      harvestPending(game);
      if (!did && !game.itemQ.length && !game.spQ.length && !(game.pendingTaps && game.pendingTaps.length)) break;
      if (!game.itemQ.length && !game.spQ.length && !runs(game.g).length) break;
    }
    /* 가드 소진 시에도 남은 것은 마지막으로 전부 비운다 */
    if (G === game) {
      harvestPending(game);
      while (game.itemQ.length && G === game) { try { await applyItem(game, game.itemQ.shift()); } catch (err) { /* 계속 */ } harvestPending(game); }
      while (game.spQ.length && G === game) { try { await fireSpecialAt(game, game.spQ.shift()); } catch (err) { /* 계속 */ } harvestPending(game); }
      if (G === game && runs(game.g).length) await resolve(game, null);
    }
  }
  /* 턴 종료 공통 처리: 어떤 오류가 나도 busy를 풀고, 목숨 부활 시 대기 아이템까지 발동 */
  function endTurn(game) {
    if (G !== game) return;
    try { checkStage(game); } catch (err) { /* busy는 아래에서 반드시 풀린다 */ }
    game.busy = false;
    try { hud(); } catch (err) { /* 표시 오류로 게임이 멈추지 않게 */ }
    if (game.clearWait) return;   // 클리어 화면 — 다음 스테이지 클릭 시 대기열 발동
    armHint();
    if (game.left <= 0) maybeFinish();
    if (playing() && G === game && !game.busy && !game.clearWait && !game.paused) drainPending();
  }
  /* 0.35.3 안전망: 어떤 경로로든(아이템 변환·스테이지 전환·일시정지 재개 등)
     매치나 미발동 아이템이 판에 남아 있으면 tick이 감지해 자동으로 터뜨린다 */
  let _watchdogBusy = false;
  function settleRemaining() {
    const game = G;
    if (!playing() || game.busy || game.clearWait || game.paused || _watchdogBusy) return;
    if (game.left <= 0) return;
    if ((game.pendingTaps && game.pendingTaps.length) && !(game.itemQ && game.itemQ.length) && !runs(game.g).length) { drainPending(); return; } /* 0.35.4 대기 탭 안전망 */
    if (!(game.itemQ && game.itemQ.length) && !(game.spQ && game.spQ.length) && !runs(game.g).length) return;
    _watchdogBusy = true; game.busy = true; clearMarks();
    (async () => {
      try { await drainItemsAndMatches(game); } catch (err) { await recoverBoard(game); }
      _watchdogBusy = false;
      endTurn(game);
    })();
  }


  /* 오류가 나도 판이 멈추지 않게 복구: 빈 칸 채우고 화면 다시 그리고 남은 3·4개 이상 매치까지 터뜨린다 */
  async function recoverBoard(game) {
    try {
      let hole = false; game.g.forEach(row => row.forEach(t => { if (!t) hole = true; }));
      if (hole) { const born = settle(game.g, DIFFS[game.diff].kinds); seedItems(game, born); }
      if (G === game) mount();
      await drainItemsAndMatches(game);
    } catch (e) { /* 복구 실패해도 busy는 호출부에서 풀린다 */ }
  }

  /* 스테이지 목표 달성 → 화려한 클리어 축하 화면에서 멈춤. '다음 스테이지' 클릭시에만 넘어간다 */
  function showClear(game, pend) {
    const b = boardEl(); if (!b) return;
    pruneFxForClear(); /* 0.37.0 연속 아이템 연출 정리 후 축하 화면 — 겹침 랙 제거 */
    const old = b.querySelector('.pg-clear'); if (old) old.remove();
    const el = document.createElement('div');
    el.className = 'pg-clear' + (pend.boss ? ' is-boss' : '');
    let confetti = '', stars = '';
    const _light = performance.now() - (showClear._lastAt || 0) < 2600; showClear._lastAt = performance.now(); /* 0.39.0 연속 클리어 경량화 */
    for (let i = 0; i < (_light ? 16 : 30); i++) confetti /* 0.37.0 DOM 축소, 화려함 유지 */ /* 0.35.2 */ += /* 0.33.6 */ '<i style="left:' + (Math.random() * 100).toFixed(1) + '%;background:' + COLOR[rnd(6)] + ';animation-delay:' + (Math.random() * 1.6).toFixed(2) + 's;animation-duration:' + (1.8 + Math.random() * 1.8).toFixed(2) + 's;transform:rotate(' + rnd(360) + 'deg)"></i>';
    for (let i = 0; i < (_light ? 8 : 14); i++) stars /* 0.35.2 */ += /* 0.33.6 */ '<s style="left:' + (Math.random() * 100).toFixed(1) + '%;top:' + (Math.random() * 100).toFixed(1) + '%;animation-delay:' + (Math.random() * 1.4).toFixed(2) + 's">✦</s>';
    let coins = ''; /* 0.35.2 황금 동전 샤워 */
    for (let i = 0; i < (_light ? 6 : 11); i++) coins += '<i style="left:' + (Math.random() * 100).toFixed(1) + '%;animation-delay:' + (Math.random() * 2).toFixed(2) + 's;animation-duration:' + (2 + Math.random() * 1.8).toFixed(2) + 's">' + (i % 4 === 0 ? '👑' : i % 4 === 1 ? '💎' : '🪙') + '</i>';
    el.innerHTML = '<div class="pg-clear-rays"></div><div class="pg-clear-stars">' + stars + '</div><div class="pg-clear-confetti">' + confetti + '</div><div class="pg-clear-coins">' + coins + '</div>' +
      '<div class="pg-clear-card"><div class="pg-clear-trophy">🏆</div><div class="pg-clear-gems">💎✨👑✨💎</div>' +
      '<div class="pg-clear-kicker">' + (pend.boss ? '👑 BOSS STAGE CLEAR 👑' : '✨ STAGE CLEAR ✨') + '</div>' +
      '<div class="pg-clear-title">' + (pend.cleared >= STAGE_MAX ? '👑 스테이지 999 최종 클리어!' : '스테이지 ' + pend.cleared + ' 클리어!') + '</div>' +
      '<div class="pg-clear-score">' + fmt(game.score) + '점</div>' +
      '<div class="pg-clear-sub">시간 보너스 <b>+' + (pend.bonus / 1000) + '초</b> · ' + pend.parts.join(' · ') + '<br>' +
      '최고 ' + game.stageCombo + '연쇄 · 목숨 ' + lifeLabel(game) + (game.admin ? ' 무제한' : '') + '<br>' +
      (pend.cleared >= STAGE_MAX ? '♾️ 무한 스테이지 해금! 999와 모든 설정이 같고 점수만 무제한 · 5초 뒤 자동 진입해요' : '다음 목표 ' + fmt(stageTarget(game.diff, pend.cleared + 1)) + '점') + '</div>' +
      (pend.cleared >= STAGE_MAX
        ? '<div class="pg-clear-actions"><button class="pg-clear-next" data-act="pg-inf-start">♾️ 무한 스테이지 ▶</button>' +
          '<button class="pg-clear-next pg-clear-retry" data-act="pg-next-stage">👑 999 다시 도전</button></div>'
        : '<button class="pg-clear-next" data-act="pg-next-stage">다음 스테이지 ' + (pend.cleared + 1) + ' ▶</button>') +
      '<div class="pg-clear-hint">' + (pend.cleared >= STAGE_MAX ? '5초 뒤 무한 스테이지로 자동 진입해요 · 옆 버튼으로 바로 들어가거나 999를 다시 도전할 수 있어요' : '버튼을 눌러야 다음 스테이지로 넘어가요 · 그동안 시간은 멈춰 있어요') + '</div></div>';
    b.appendChild(el);
    sndStageClear(pend.boss, pend.cleared >= STAGE_MAX); shake(true); /* 0.37.4 클리어 축하 전용 효과음(시작음과 별도) */
    try { if (navigator.vibrate) navigator.vibrate([60, 40, 60, 40, 140]); } catch (e) { /* 진동 없어도 진행 */ }
    const boom = () => { if (G !== game || !game.clearWait || document.hidden) return; /* 0.39.0 입자·주기 축소 */
      for (let i = 0; i < 2; i++) fxBurst(rnd(SIZE), rnd(SIZE), COLOR[rnd(6)], 14, 2);
      fxRing(3, 3, '#FFD27A'); };
    boom(); if (!_light) setTimeout(boom, 450);
    clearInterval(game.clearFx);
    game.clearFx = setInterval(boom, 3200);
    clearTimeout(game.infAutoT);
    if (pend.cleared >= STAGE_MAX) game.infAutoT = setTimeout(() => { if (G === game && game.clearWait && game.pendingClear && game.pendingClear.cleared >= STAGE_MAX) enterInfinite(game); }, ms(5000));   /* 999 클리어 5초 뒤 무한 자동 진입 */
  }
  /* 999 클리어 화면에서 무한 스테이지로 진입 — 추가 하트 없이, 선택 난이도의 999 시작 설정 그대로 새 판 */
  function enterInfinite(game) {
    if (!game || G !== game || !game.clearWait || !game.pendingClear || game.pendingClear.cleared < STAGE_MAX) return;
    const diff = game.diff;
    clearTimeout(game.infAutoT); clearInterval(game.clearFx); clearInterval(game.iv); clearTimeout(game.hintT);
    game.state = 'over'; game.clearWait = false; game.pendingClear = null;
    const st = A().state(), p = P(st); p.diff = diff; A().save();
    start('inf', { fromClear: true, diff: diff });
  }
  function checkStage(game) {
    if (game.mode === 'inf') { if (G === game) hud(); return; }   /* 무한모드: 999 설정 그대로, 목표 클리어 없이 점수만 무제한 상승 */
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
    if (!_st.admin && cleared + 1 > pp.unlocked) { pp.unlocked = Math.min(STAGE_MAX, cleared + 1); }
    if (cleared >= STAGE_MAX) pp.cleared999 = true;   /* 999 클리어 → 무한 스테이지 해금·자동 진입 */
    A().save();
    if (G === game) { hud(); showClear(game, game.pendingClear); }
  }
  /* 다음 스테이지 버튼을 눌렀을 때만 진행 */
  function nextStage() {
    const game = G; if (!game || !game.clearWait || !game.pendingClear) return;
    const pend = game.pendingClear;
    game.pendingClear = null; game.clearWait = false;
    clearTimeout(game.infAutoT); clearInterval(game.clearFx);
    const b = boardEl(); if (b) { const el = b.querySelector('.pg-clear'); if (el) el.remove(); }
    game.stage = pend.cleared >= STAGE_MAX ? STAGE_MAX : pend.cleared + 1; game.stageStart = pend.stageStartNext;
    game.stageStartAt = Date.now(); game.stageCombo = 0; game.last = Date.now();
    game.score += pend.boss ? 1000 : 500;
    banner((game.stage % 5 === 0 ? '👑 보스 스테이지 ' : '스테이지 ') + game.stage + ' 시작!',
      '목표 ' + fmt(stageTarget(game.diff, game.stage)) + '점 · 시간 +' + (pend.bonus / 1000) + '초', 'is-stage');
    sndStage();
    for (let i = 0; i < 5; i++) fxBurst(rnd(SIZE), rnd(SIZE), COLOR[rnd(6)], 15, 1.6); /* 0.39.0 다음 스테이지 입자 축소 — 연속 클리어 랙 방지 */
    addTime(game, pend.bonus, '스테이지 클리어');
    hud(); armHint();
    checkStage(game); if (!game.clearWait) drainPending();   // 초과 점수로 다음 목표까지 채웠으면 다시 클리어 화면에서 클릭 대기
  }

  async function trySwap(a, b) {
    const game = G;
    if (!playing() || game.busy || game.clearWait || game.paused) return;
    if (Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) !== 1) return;
    const ta0 = game.g[a[0]][a[1]], tb0 = game.g[b[0]][b[1]];
    if (isItemTile(ta0) || isItemTile(tb0)) { /* 아이템 칸은 교환하지 않고 아이템 기능만 발동 */
      const it = isItemTile(ta0) ? [a, ta0] : [b, tb0], other = isItemTile(ta0) ? tb0 : ta0;
      if (isItemTile(other)) queueTap(other.id);
      if (it[1].item) activateItem(it[0][0], it[0][1]); else activateSpecial(it[0][0], it[0][1]);
      return;
    }
    game.busy = true; clearMarks(); clearTimeout(game.hintT); sndSwap(); /* 0.36.6 교환음 */
    try {
    const ta = game.g[a[0]][a[1]], tb = game.g[b[0]][b[1]];
    swapCells(game.g, a, b);
    place(game.els.get(ta.id), b[0], b[1]); place(game.els.get(tb.id), a[0], a[1]);
    await sleep(180);
    if (G !== game) return;
    if (false) { /* 특수타일 조합 교환 제거 — 아이템 칸은 발동만 */
      game.moves++;
      banner('💎 특수타일 조합!', '십자 + 대폭발 콤보', 'is-stage'); lightning(); confettiRain(100); goldShower(); sndFanfare(); shake(true);
      const cells = [];
      for (let i = 0; i < SIZE; i++) { cells.push([b[0], i]); cells.push([i, b[1]]); }
      for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++) { const r = b[0] + dr, c = b[1] + dc; if (r >= 0 && r < SIZE && c >= 0 && c < SIZE) cells.push([r, c]); }
      beam(b[0], b[1], 'row'); beam(b[0], b[1], 'col'); beam(b[0], b[1], 'bomb');
      await clearCells(game, cells, '💎 특수조합', '#FFD700');
      await resolve(game, null);
      await drainItemsAndMatches(game);
      checkStage(game);
    } else if (!runs(game.g).length) {
      swapCells(game.g, a, b);
      place(game.els.get(ta.id), a[0], a[1]); place(game.els.get(tb.id), b[0], b[1]);
      sndInvalid(); /* 0.36.6 교환 실패음 */
      await sleep(180);
    } else {
      game.moves++;
      await resolve(game, [a, b]);
      await drainItemsAndMatches(game);
      checkStage(game);
    }
    } catch (err) { await recoverBoard(game); }
    endTurn(game);   /* 0.35.4 부활·대기 아이템까지 전부 처리 */
  }

  /* 아이템 타일을 누르면 바로 발동 — 줄 삭제·폭탄·십자·자석은 그 자리에서 터지고, 나머지는 효과만 적용 */
  async function activateItem(r, c) {
    const game = G; if (!playing()) return;
    if (game.busy || game.clearWait || game.paused) { const qt = game.g[r] && game.g[r][c]; if (qt && qt.item) queueTap(qt.id); return; }
    const t = game.g[r][c]; if (!t || !t.item) return;
    game.busy = true; clearMarks();
    const got = { item: t.item, r: r, c: c, id: t.id }; t.item = ''; /* 0.38.0 */
    if (t.sp) queueTap(t.id);   /* 0.35.4 아이템+특수타일 동시 칸은 둘 다 발동 */
    const el = game.els.get(t.id);
    if (el) refreshTile(t); /* 아이템만 있던 칸에 캐릭터 복원 */
    try {
      await applyItem(game, got);
      await drainItemsAndMatches(game);
    } catch (err) { await recoverBoard(game); }
    endTurn(game);
  }
  /* 특수타일(↔ 줄·↕ 줄·💥 폭탄)을 누르면 바로 발동 — 전에는 선택만 되고 안 터지던 버그 */
  async function activateSpecial(r, c) {
    const game = G; if (!playing()) return;
    if (game.busy || game.clearWait || game.paused) { const qt = game.g[r] && game.g[r][c]; if (qt && qt.sp) queueTap(qt.id); return; }
    const t = game.g[r][c]; if (!t || !t.sp) return;
    game.busy = true; clearMarks(); clearTimeout(game.hintT);
    try {
      await fireSpecialAt(game, { sp: t.sp, r: r, c: c, id: t.id });   /* 휩쓸린 특수타일·아이템까지 연쇄 */
      await drainItemsAndMatches(game);
    } catch (err) { await recoverBoard(game); }
    endTurn(game);
  }
  /* 연출 중(busy)에 누른 아이템·특수타일은 버리지 않고 줄 세워 연속 사용 가능하게 */
  function queueTap(id) { if (!G) return; G.pendingTaps = G.pendingTaps || [];
    if (!G.pendingTaps.includes(id)) { G.pendingTaps.push(id);
      const el = G.els && G.els.get(id); if (el) el.classList.add('is-queued');
      sndSelect(); hud(); } } /* 0.36.6 대기열 등록음 */
  function drainPending() {
    const game = G;
    if (!playing() || game.busy || game.clearWait || game.paused || !game.pendingTaps || !game.pendingTaps.length) return;
    game.busy = true; clearMarks();
    (async () => {
      try { await drainItemsAndMatches(game); } catch (err) { await recoverBoard(game); }
      endTurn(game);   /* 대기 중 새로 눌린 것까지 endTurn이 다시 이어서 발동 */
    })();
  }
  function bindBoard(b) {
    let drag = null; const lastItemTap = new Map();   /* 0.35.4 타일별 중복 가드 — 다른 아이템 동시 터치는 막지 않음 */
    const tapGuard = id => { const now = Date.now(); if (now - (lastItemTap.get(id) || 0) < 180) return true; /* 0.38.0 같은 탭 중복(pointer+touch+click)만 막고 빠른 연속 탭은 허용 */ lastItemTap.set(id, now); if (lastItemTap.size > 64) lastItemTap.forEach((v, k) => { if (now - v > 1000) lastItemTap.delete(k); }); return false; };
    const cellAt = e => { const q = b.getBoundingClientRect(); return [Math.max(0, Math.min(SIZE - 1, Math.floor((e.clientY - q.top) / q.height * SIZE))), Math.max(0, Math.min(SIZE - 1, Math.floor((e.clientX - q.left) / q.width * SIZE)))]; };
    /* 터치한 타일 요소로 칸을 찾는다 — 아이템 배지가 이웃 칸 위로 넘어가 있어도
       좌표 계산이 이웃 칸으로 어긋나 아이템이 안 눌리던 버그 수정 */
    const cellOf = e => {
      const el = e.target && e.target.closest ? e.target.closest('.pg-tile') : null;
      if (el && el._r != null && G && G.g && G.g[el._r] && G.g[el._r][el._c] && G.g[el._r][el._c].id === +el.dataset.id) return [el._r, el._c]; /* 0.33.3 O(1) */
      return cellAt(e);
    };
    b.addEventListener('pointerdown', e => {
      if (!playing()) return;
      const cell0 = cellOf(e), t0 = G.g[cell0[0]][cell0[1]];
      /* 아이템·특수타일은 누르는 순간 바로 발동(연출 중·일시정지·클리어 중이면 대기열) — 손가락이 밀려 취소되던 문제 제거 */
      if (t0 && (t0.item || t0.sp)) {
        e.preventDefault();
        if (tapGuard(t0.id)) return; /* pointer+touch+click 중복 방지 (타일별) */
        if (t0.item) activateItem(cell0[0], cell0[1]); else activateSpecial(cell0[0], cell0[1]);
        return;   /* 다른 손가락 드래그는 건드리지 않음 — 동시 터치 가능 */
      }
      if (G.clearWait || G.paused || G.busy) return;
      clearHint(); armHint();
      drag = { cell: cell0, x: e.clientX, y: e.clientY, w: b.getBoundingClientRect().width, pid: e.pointerId }; /* 0.33.3 rect 캐시 */
      try { b.setPointerCapture(e.pointerId); } catch (err) { /* 없어도 동작 */ }
    });
    b.addEventListener('pointermove', e => {
      if (!drag || !playing() || (drag.pid != null && e.pointerId !== drag.pid)) return;
      const dt0 = G.g[drag.cell[0]][drag.cell[1]];
      if (dt0 && (dt0.item || dt0.sp)) return; /* 아이템·특수타일은 밀려도 교환하지 않고 탭 발동으로 처리 */
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y, lim = (drag.w || 340) / SIZE * 0.34;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < lim) return;
      const a = drag.cell, t = Math.abs(dx) > Math.abs(dy) ? [a[0], a[1] + (dx > 0 ? 1 : -1)] : [a[0] + (dy > 0 ? 1 : -1), a[1]];
      drag = null;
      if (t[0] < 0 || t[0] >= SIZE || t[1] < 0 || t[1] >= SIZE) return;
      trySwap(a, t);
    });
    b.addEventListener('pointerup', e => {
      if (!drag || !playing() || (drag.pid != null && e.pointerId !== drag.pid)) return;
      const c = drag.cell; drag = null;
      if (G.busy) { const t = G.g[c[0]][c[1]]; if (t && (t.item || t.sp)) queueTap(t.id); return; }
      const s = G.sel;
      const tile = G.g[c[0]][c[1]];
      if (tile && tile.item) { activateItem(c[0], c[1]); return; } /* 아이템 탭이 교환보다 우선 */
      if (tile && tile.sp) { activateSpecial(c[0], c[1]); return; } /* 특수타일(↔↕💥) 탭도 바로 발동 */
      if (s && Math.abs(s[0] - c[0]) + Math.abs(s[1] - c[1]) === 1) { trySwap(s, c); return; }
      const same = s && s[0] === c[0] && s[1] === c[1];
      clearMarks();
      if (!same) { G.sel = c; sndSelect(); const el = G.els.get(G.g[c[0]][c[1]].id); if (el) el.classList.add('is-sel'); } /* 0.36.6 선택음 */
    });
    b.addEventListener('pointercancel', e => { if (drag && (drag.pid == null || e.pointerId === drag.pid)) drag = null; });
    /* WebView에서 pointer 이벤트가 씹히는 경우 대비 — 아이템·특수타일만 touch/click으로도 발동(중복은 위 시간 가드로 차단) */
    const itemTapFallback = e => {
      if (!playing()) return;
      const srcs = e.changedTouches && e.changedTouches.length ? Array.from(e.changedTouches) : [e];   /* 동시 터치 전부 */
      srcs.forEach(src => {
        const cell = cellOf({ target: e.target, clientX: src.clientX, clientY: src.clientY });
        const t = G.g[cell[0]][cell[1]];
        if (!t || !(t.item || t.sp) || tapGuard(t.id)) return;
        if (t.item) activateItem(cell[0], cell[1]); else activateSpecial(cell[0], cell[1]);
      });
    };
    b.addEventListener('touchstart', itemTapFallback, { passive: true });
    b.addEventListener('click', itemTapFallback);
  }

  function start(mode, opts) {
    opts = opts || {};
    const st = A().state(), p = P(st);
    if (playing() && !opts.fromClear) return;
    const inf = mode === 'inf';
    if (inf && !infUnlocked(st)) { A().toast('스테이지 999를 클리어하면 무한 스테이지가 열려요', 'lock'); return; }
    applyAudioSettings(p, true); audio();
    if (!opts.fromClear && !premium(st)) {   /* 기본 하트 3개에서 시작 시 차감, 아이템 하트 무제한 누적(문구 미표시, 999 클리어 자동 진입은 추가 차감 없음) */
      if (p.h <= 0) { A().toast('하트가 없어요 · ' + nextHeart(p) + ' 뒤에 1개가 채워져요', 'heart'); return; }
      if (p.h >= HEART_MAX) p.hAt = Date.now();
      p.h--;
    }
    stopGame();
    const diff = DIFFS[opts.diff] ? opts.diff : p.diff, d = DIFFS[diff];   /* 무한모드도 선택 난이도의 스테이지 999와 모든 설정 동일 */
    G = {
      g: newBoard(d.kinds), diff: diff, mode: inf ? 'inf' : 'stage', score: 0, maxCombo: 0, cleared: 0, moves: 0,
      left: d.time, timeCap: d.time,   /* 무한모드 타임 = 선택 난이도 스테이지 999 시작 타임 */ state: 'play', busy: false, sel: null, els: new Map(), admin: !!st.admin, clearWait: false, pendingClear: null, clearFx: 0,
      last: Date.now(), hintT: 0, iv: 0, stage: inf ? STAGE_MAX : (p.selStage || 1), stageStart: 0, lives: st.admin ? Infinity : 3, lifeBonus: 0,
      starUntil: 0, freezeUntil: 0, feverUntil: 0, gauge: 0, ach: {}, bestCountSeen: 0, dispScore: 0, paused: false, shuffles: inf ? 0 : 3, collect: [0,0,0,0,0,0], itemQ: [], spQ: [], pendingTaps: [], sinceItem: 14, itemsGot: 0, stageStartAt: Date.now(), stageCombo: 0, dispLeft: null, dispRate: 20, infAutoT: 0, _tickAt: Date.now(), _sheetAt: 0, _sheet: false
    };
    /* 0.40.1 무한모드는 999 클리어 후 이어서 진입해도 점수·합계·아이템 전부 0부터 —
       판 위 아이템도 0개에서 시작(999 점수·목숨 보너스·게이지·수집·대기열 승계 없음).
       스테이지 모드만 시작 판에 아이템 2개를 미리 심는다. */
    if (!inf) {
      G.g[rnd(SIZE)][rnd(SIZE)].item = 'clock';
      G.g[rnd(SIZE)][rnd(SIZE)].item = ITEM_KEYS[rnd(ITEM_KEYS.length)];
    }
    A().save(); A().render(); startBgm(); sndStart(); /* 0.36.7 게임 배경음 시작 + 시작 팡파레 */
    G.iv = setInterval(tick, 100);
    armHint();
    setTimeout(() => { if (playing()) banner(G.mode === 'inf' ? '♾️ 무한 스테이지' : (G.stage % 5 === 0 ? '보스 스테이지 ' : '스테이지 ') + G.stage, G.mode === 'inf' ? '점수 ∞ · 무제한 상승 · 시간 끝나면 랭킹 등록' : '목표 ' + fmt(stageTarget(G.diff, G.stage)) + '점 · ' + DIFFS[G.diff].label, 'is-stage'); }, 350);
  }
  function tick() {
    if (!playing()) return;
    const now = Date.now(), dt = Math.min(10000, Math.max(0, now - G.last)); G.last = now; G._tickAt = now;
    if (G.clearWait) return;   // 클리어 축하 화면 동안 타이머 정지 — 다음 스테이지 클릭시에만 재개
    if (G.paused || document.hidden) return; if (now - (G._sheetAt || 0) > 300) { G._sheetAt = now; G._sheet = !!A().phone.querySelector('.pg-sound-backdrop'); } if (G._sheet) return; /* 0.40.1 소리 설정 시트에서만 정지 — 일반 시트·.ad 잔류 요소 때문에 전 스테이지 타이머가 멈추던 버그 수정 */
    if (G.left > TIME_MAX) G.left = TIME_MAX;
    if (!frozen()) G.left -= dt;   /* 모든 스테이지·무한모드 동일하게 실제 경과 시간만큼 감소 */
    /* 0.36.7 마지막 10초 카운트다운 틱 + 피버 종료음 */
    const _sec = Math.ceil(Math.max(0, G.left) / 1000);
    if (_sec <= 10 && _sec > 0 && G._lastSec !== _sec) { G._lastSec = _sec; sndTick(_sec <= 3); }
    const _feverOn = now < (G.feverUntil || 0);
    if (G._feverWas && !_feverOn) sndFeverEnd();
    G._feverWas = _feverOn;
    G.dispLeft = G.left; /* 0.40.1 표시 시간 = 실제 시간 (카운트업 제거) */
    hud();
    /* 0.39.0 안전망 스캔 최적화: 대기열이 있으면 즉시, 없으면 300ms마다만 판 스캔(100ms 틱 할당·스캔 절감) */
    if ((G.itemQ && G.itemQ.length) || (G.spQ && G.spQ.length) || (G.pendingTaps && G.pendingTaps.length) || now - (G._settleAt || 0) >= 300) { G._settleAt = now; settleRemaining(); }
    if (G.left <= 0 && !G.busy) maybeFinish();
  }
  function stopGame() { stopBgm(); if (!G) return; clearInterval(G.iv); clearInterval(G.clearFx); clearTimeout(G.hintT); clearTimeout(G.infAutoT);
    /* 0.39.0 종료 시 입자 RAF·대기열·HUD 캐시까지 정리해 다음 게임 랙/잔류 연출 방지 */
    if (FX.raf) { cancelAnimationFrame(FX.raf); FX.raf = 0; } FX.parts = []; FX.rings = [];
    G.itemQ = []; G.spQ = []; G.pendingTaps = []; _hud = null; G = null; } /* 0.36.7 배경음도 함께 정지 */
  function maybeFinish() {
    const game = G; if (!game || game.state !== 'play' || game.clearWait) return;   /* 무한모드도 시간 종료 → 목숨 부활·라스트팡 후 랭킹 등록 */
    if (game.admin || game.lives > 0) {                          // 목숨 부활 (관리자 무제한 · 소비자 기본 3 + 아이템 무제한 누적)
      if (!game.admin) game.lives--;
      const reviveMs = game.mode === 'inf' ? 10000 : 20000; /* 0.41.1 무한모드 부활 시간 20초→10초 */
      game.left = reviveMs; game.dispLeft = game.left; game.dispRate = 20; game.timeCap = Math.max(game.timeCap, reviveMs); game.last = Date.now();
      banner('♥ 목숨 사용!', (reviveMs / 1000) + '초 더 플레이해요 · 남은 목숨 ' + (game.admin ? lifeLabel(game) + ' 무제한' : game.lives), 'is-life');
      sndStage(); shake(false); hud();
      return;
    }
    if (!game.lastPangDone) { /* 라스트팡: 남은 특수타일+아이템+대기 탭 전부 자동 발동 후 종료 */
      const cells = [];
      game.g.forEach((row, r) => row.forEach((t, c) => { if (t && t.sp) cells.push([r, c]); }));
      harvestPending(game);
      const itemCells = [];
      game.g.forEach((row, r) => row.forEach((t, c) => { if (t && t.item) itemCells.push([r, c]); }));
      if (cells.length || itemCells.length || (game.itemQ && game.itemQ.length)) {
        game.lastPangDone = true; game.busy = true; game.left = 1;
        banner('🎆 라스트팡!', '남은 특수타일 ' + cells.length + '개 · 아이템 ' + (itemCells.length + (game.itemQ || []).length) + '개 자동 발동', 'is-stage');
        confettiRain(64); goldShower(); sndFanfare();
        (async () => {
          try {
            if (cells.length) await clearCells(game, cells, '🎆 라스트팡', '#FFD700');   /* 연쇄 특수타일+아이템 수집 */
            collectItems(game, itemCells);
            itemCells.forEach(([r, c]) => { const t = game.g[r][c]; if (t) refreshTile(t); });
            await resolve(game, null);
            await drainItemsAndMatches(game);
          } catch (err) { await recoverBoard(game); }
          game.busy = false; if (G === game) finish();
        })();
        return;
      }
    }
    finish();
  }
  function finish() {
    const game = G; if (!game || game.state !== 'play') return;
    clearInterval(game.iv); clearTimeout(game.hintT);
    game.state = 'over'; game.left = 0;
    stopBgm(); sndOver(); /* 0.36.7 종료 시 배경음 정지 */
    const st = A().state(), p = P(st);
    p.items += game.itemsGot;
    if (game.mode === 'inf') {
      /* 랭킹 등록은 무한모드에서만 — 오로지 점수로만 순위 */
      p.infPlays++;
      game.newBest = game.score > p.infBestBy[game.diff] && game.score > 0;
      if (game.score > p.infBestBy[game.diff]) p.infBestBy[game.diff] = game.score;
      if (game.score > p.infBest) p.infBest = game.score;
      p.rankDiff = game.diff;
      game.infRankPos = registerInfScore(st, game.score, { combo: game.maxCombo, moves: game.moves, diff: game.diff });
      game.infNeedMember = !memberRegistered(st) && game.score > 0;   /* 회원 등록 전에는 랭킹 등록 불가·점수 보관 */
      p.last = { score: game.score, combo: game.maxCombo, stage: STAGE_MAX, at: AT.dayKey(), inf: true };
    } else {
      const best = game.score > p.best;
      p.plays++; if (best) p.best = game.score;
      if (!st.admin && game.stage > p.stageBest) p.stageBest = game.stage;
      if (!st.admin && game.stage > p.unlocked) p.unlocked = Math.min(STAGE_MAX, game.stage);
      game.newBest = best && game.score > 0;
      p.last = { score: game.score, combo: game.maxCombo, stage: game.stage, at: AT.dayKey() };
      /* 스테이지 모드는 랭킹에 등록하지 않는다 (랭킹은 무한모드 전용) */
    }
    A().save(); A().render();
    if (game.mode === 'inf' && window.ATSync && window.ATSync.now) setTimeout(() => { try { window.ATSync.now(); } catch (e) { /* 오프라인이면 대기열에 남는다 */ } }, 300);   /* 모든 회원 공유 랭킹에 바로 등록 시도 */
  }

  /* 0.36.7 하단 ⚙ 설정 — 배경음/효과음 분리 조절 + 다른 앱(유튜브)과 함께 듣기.
     슬라이더는 앱 내부 게인만 움직여 기기 볼륨과 완전히 별개다. 시트가 열려 있는
     동안 게임 타이머는 멈추고(tick의 시트 감지), 배경음은 계속 흘러 바로 들으며 조절. */
  function openSoundSettings() {
    const st = A().state(), p = P(st);
    applyAudioSettings(p, true); audio(); startBgm(); /* 설정에서 바로 들으며 조절(메뉴에서도 배경음 미리듣기) */
    const old = A().phone.querySelector('.pg-sound-backdrop'); if (old) old.remove();
    const bd = document.createElement('div'); bd.className = 'sheet-backdrop pg-sound-backdrop';
    bd.innerHTML = '<div class="sheet pg-sound-sheet" role="dialog" aria-modal="true" aria-label="소리 설정">' +
      '<div class="grab"></div><h2 class="h2">⚙️ 소리 설정</h2>' +
      '<p class="cap">기본값부터 기기 볼륨과 별도로, 알지팡 안에서만 조절돼요. 폰 볼륨을 올려도 내려도 이 비율은 그대로예요.</p>' +
      '<div class="pg-snd-row"><span>🎵 게임 배경음</span><b id="pgBgmVal">' + p.bgmVol + '%</b></div>' +
      '<input class="pg-snd-range" id="pgBgmRange" type="range" min="0" max="100" step="1" value="' + p.bgmVol + '" aria-label="배경음 크기">' +
      '<div class="pg-snd-row"><span>✨ 효과음</span><b id="pgSfxVal">' + p.sfxVol + '%</b></div>' +
      '<input class="pg-snd-range" id="pgSfxRange" type="range" min="0" max="100" step="1" value="' + p.sfxVol + '" aria-label="효과음 크기">' +
      '<label class="pg-snd-toggle"><span><b>📺 다른 앱과 함께 듣기</b><small>켜면 다른 앱 소리를 멈추거나 줄이지 않고 함께 들려요. 다른 앱이 재생 중이면 게임 배경음만 자동으로 작아져 겹치지 않아요. 끄면 게임 소리가 우선해 다른 앱 소리가 작아지거나 멈출 수 있어요.</small></span>' +
      '<input type="checkbox" id="pgMixOther"' + (p.mixOther ? ' checked' : '') + ' aria-label="다른 앱과 함께 듣기"></label>' +
      '<label class="pg-snd-toggle"><span><b>🔇 전체 소리 끄기</b><small>배경음과 효과음을 모두 꺼요.</small></span>' +
      '<input type="checkbox" id="pgMuteAll"' + (p.mute ? ' checked' : '') + ' aria-label="전체 소리 끄기"></label>' +
      '<button class="btn btn--primary" data-close="1">닫기</button></div>';
    A().phone.appendChild(bd);
    const bgmRange = bd.querySelector('#pgBgmRange'), sfxRange = bd.querySelector('#pgSfxRange');
    const mixBox = bd.querySelector('#pgMixOther'), muteBox = bd.querySelector('#pgMuteAll');
    let previewAt = 0;
    const sync = preview => {
      p.bgmVol = +bgmRange.value; p.sfxVol = +sfxRange.value;
      p.mixOther = mixBox.checked; p.mute = muteBox.checked;
      bd.querySelector('#pgBgmVal').textContent = p.bgmVol + '%';
      bd.querySelector('#pgSfxVal').textContent = p.sfxVol + '%';
      A().save(); applyAudioSettings(p); startBgm();
      if (preview && Date.now() - previewAt > 220) { previewAt = Date.now(); bell(1568, 0, 0.045, -0.4); bell(2093, 0.07, 0.04, 0.4); sparkle(5, 0.05, 0.028); }
    };
    bgmRange.addEventListener('input', () => sync(false));
    sfxRange.addEventListener('input', () => sync(true));
    mixBox.addEventListener('change', () => sync(true));
    muteBox.addEventListener('change', () => sync(!muteBox.checked));
    bd.addEventListener('click', e => {
      if (e.target.closest('[data-close]') || e.target === bd) { bd.remove(); if (!playing()) stopBgm(); A().render(); }
    }); /* 0.37.3 유튜브와 함께·화려하게·조용히 프리셋 버튼 삭제 */
    bell(1318, 0, 0.04, -0.35); bell(1760, 0.06, 0.038, 0.35);
  }

  /* ---------- 화면 ---------- */
  const hearts = (st, p) => premium(st) ? '<span class="pill pill--gold pill--xs">' + ic('heart', 'ic--xs') + ' 무제한</span>'
    : '<span class="pg-hearts" role="img" aria-label="하트 ' + p.h + '개">' + (p.h > HEART_MAX ? ic('heart', 'ic--s') + '<b>×' + p.h + '</b>' : Array.from({ length: HEART_MAX }, (_, i) => '<span class="' + (i < p.h ? '' : 'off') + '">' + ic('heart', 'ic--s') + '</span>').join('')) + '</span>';
  const diffChips = p => '<div class="pg-diffs" role="group" aria-label="난이도">' + Object.keys(DIFFS).map(k =>
    '<button class="pg-diff' + (p.diff === k ? ' is-on' : '') + '" data-act="pg-diff" data-d="' + k + '">' + DIFFS[k].label + '</button>').join('') + '</div>' +
    '<div class="cap">' + DIFFS[p.diff].desc + ' · 스테이지 목표를 채우면 시간 보너스</div>';
  const itemLegend = '<div class="pg-items">' + ITEM_KEYS.map(k =>
    '<span class="pg-legend"><b style="--ic:' + ITEMS[k].color + '">' + ITEMS[k].badge + '</b>' + ITEMS[k].name + ' · ' + ITEMS[k].desc + '</span>').join('') + '</div>';
  S.pang = function (st) {
    const p = P(st), play = playing(), over = !!G && G.state === 'over';
    let cover = '';
    if (over) {
      const grade = G.score >= 30000 || G.maxCombo >= 7 ? 'S 👑' : G.score >= 18000 || G.maxCombo >= 5 ? 'A 💎' : G.score >= 10000 ? 'B ✨' : G.score >= 5000 ? 'C' : 'D';
      const infOver = G.mode === 'inf';
      cover = '<div class="pg-cover" id="pgCover"><div class="pg-grade">' + grade + '</div><div class="label" style="color:#CFC9F5">' + (infOver ? (G.infNeedMember ? '♾️ 무한 스테이지 종료 · 회원 등록 후 랭킹 등록 가능' : '♾️ 무한 스테이지 종료 · ' + DIFFS[G.diff].label + ' 난이도 랭킹 등록 완료') : '시간 끝 · 스테이지 ' + G.stage + '까지') + '</div><div class="num num--xl" id="pgFinal">' + fmt(G.score) + '</div>' +
        (infOver
          ? (G.infNeedMember ? '<div class="cap">랭킹 등록은 회원 등록 시에만 가능해요. 점수는 보관 중이며, 광장 이름을 등록하면 회원끼리 공유되는 랭킹에 자동 등록돼요.</div><button class="btn btn--primary btn--sm" data-act="sn-nick">회원 등록하고 랭킹 등록</button>'
            : G.infRankPos ? '<span class="pill pill--gold">' + ic('trophy', 'ic--xs') + ' 무한모드 랭킹 ' + G.infRankPos + '위 등록</span>' : '<div class="cap">' + DIFFS[G.diff].label + ' 무한모드 최고 ' + fmt(p.infBestBy[G.diff]) + '점</div>') +
            (G.newBest ? '<span class="pill pill--gold">새 ' + DIFFS[G.diff].label + ' 무한모드 최고 기록</span>' : '')
          : (G.newBest ? '<span class="pill pill--gold">' + ic('trophy', 'ic--xs') + ' 새 최고 기록</span>' : '<div class="cap">최고 ' + fmt(p.best) + '점 · 최고 스테이지 ' + p.stageBest + '</div>')) +
        '<div class="cap">가장 긴 연쇄 ' + G.maxCombo + ' · 아이템 ' + G.itemsGot + '개 · 움직인 횟수 ' + G.moves + '</div>' +
        '<div class="pg-collect">' + NAME.map((n, i) => '<span>' + EMOJI[i] + ' ' + n + ' <b>' + ((G.collect || [])[i] || 0) + '</b></span>').join('') + '</div>' +
        (infOver ? '' : diffChips(p)) +
        (infOver
          ? '<button class="btn btn--primary" data-act="pg-inf-start">' + ic('refresh', 'ic--s') + ' 무한모드 다시 하기</button>' +
            '<div class="btn-row" style="width:100%;max-width:240px"><button class="btn btn--cosmos btn--sm" data-go="pangrank">무한모드 랭킹</button><button class="btn btn--cosmos btn--sm" data-act="pg-start">스테이지 모드</button></div>'
          : '<button class="btn btn--primary" data-act="pg-start">' + ic('refresh', 'ic--s') + ' 다시 하기</button>' +
            '<div class="btn-row" style="width:100%;max-width:240px"><button class="btn btn--cosmos btn--sm" data-go="pangrank">무한모드 랭킹</button><button class="btn btn--cosmos btn--sm" data-act="pg-share">자랑하기</button></div>') + '</div>';
    } else if (!play) {
      const empty = !premium(st) && p.h <= 0;
      cover = '<div class="pg-cover" id="pgCover"><div class="pg-charrow">' + EMOJI.map(e => '<span>' + e + '</span>').join('') + '</div><div class="h2">알지팡</div><div class="cap">같은 그림 3개 이상을 한 줄로!<br>스테이지 목표를 채우면 시간이 늘어나요.</div>' +
        '<div class="pill pill--cosmos">' + ic('trophy', 'ic--xs') + ' 내 최고 ' + fmt(p.best) + '점' + (p.stageBest ? ' · 스테이지 ' + p.stageBest : '') + '</div>' +
        diffChips(p) +
        '<button class="btn btn--cosmos btn--sm" data-go="pangstage">스테이지 선택 · 지금 ' + (p.selStage || 1) + '단계 (해금 ' + (st.admin ? STAGE_MAX : p.unlocked) + '/' + STAGE_MAX + ')</button>' +
        (empty ? '<div class="cap">하트가 없어요 · <b id="pgNext">' + nextHeart(p) + '</b> 뒤에 1개가 채워져요</div>'
          : '<button class="btn btn--primary" data-act="pg-start">' + ic('play', 'ic--s') + ' 스테이지 ' + (p.selStage || 1) + ' 시작</button>') +
        (infUnlocked(st)
          ? '<button class="btn btn--primary" data-act="pg-inf-start">♾️ 무한 스테이지 시작</button>'
          : '<div class="cap">🔒 999 클리어하면 ♾️ 무한 자동 진입</div>') +
        '<button class="btn btn--cosmos btn--sm" data-go="pangrank">무한모드 랭킹 확인</button></div>';
    }
    return '<div class="screen">' + appbar({ title: '알지팡', eyebrow: '스테이지 그림 맞추기', right: play ? '<button class="iconbtn" data-act="pg-quit" aria-label="게임 그만두기">' + ic('x') + '</button>' : '<button class="iconbtn" data-go="pangrank" aria-label="랭킹">' + ic('trophy') + '</button>' }) +
      '<main class="content pg-content" style="gap:10px">' +
      '<div class="pg-hud"><div><div class="label">점수</div><div class="sc" id="pgScore">' + fmt(G ? G.score : 0) + '</div></div><div class="pill pill--muted" id="pgTime">' + ((G ? Math.ceil(Math.max(0, G.left) / 1000) : Math.round(DIFFS[p.diff].time / 1000)) + '초') + '</div><div style="display:flex;justify-content:flex-end">' + hearts(st, p) + '</div></div>' +
      '<div class="pg-sub"><span id="pgStage">' + (G && G.mode === 'inf' ? '♾️ 무한 스테이지' : G ? (G.stage % 5 === 0 ? '보스 스테이지 ' : '스테이지 ') + G.stage : '스테이지 1') + '</span>' +
      '<span class="pg-target" id="pgTarget"' + (G && G.mode === 'inf' ? ' style="display:none"' : '') + '><i style="transform:scaleX(0)"></i></span><span id="pgTargetLb">' + (G && G.mode === 'inf' ? '0점' : '목표 0 / ' + fmt(stageTarget(p.diff, G ? G.stage : 1))) + '</span>' +
      '<span class="pg-lives" id="pgLives" aria-label="목숨">' + (st.admin ? (G ? lifeLabel(G) : '♥×∞') : G ? (G.lives ? '♥×' + G.lives : '<span class="off">♥×0</span>') : '♥×3') + '</span></div>' +
      '<div class="pg-fxtags" id="pgFx" style="visibility:hidden">&nbsp;</div>' +
      '<div class="pg-time"><i id="pgBar" style="transform:scaleX(' + (G ? Math.min(1, Math.max(0, G.left) / G.timeCap) : 1) + ')"></i></div>' +
      '<div class="pg-gauge" aria-label="피버 게이지"><span>🔥 피버</span><div class="pg-gauge-track"><i id="pgGauge"></i></div><span id="pgGaugePct">' + (G ? Math.round(G.gauge || 0) : 0) + '%</span></div>' +
      '<div class="pg-wrap"><div class="pg-board" role="application" aria-label="알지팡 판 · 이웃한 두 그림을 밀어서 바꿔요">' + '</div>' + cover + '</div>' +
      (play ? '<div class="pg-tools"><button class="btn btn--cosmos btn--sm" data-act="pg-pause">' + (G.paused ? '▶ 재개' : '⏸ 일시정지') + '</button><button class="btn btn--cosmos btn--sm" data-act="pg-settings">⚙️ 설정</button>' +
        (G.mode === 'inf' ? '<button class="btn btn--primary btn--sm" data-act="pg-inf-end">🏆 종료하고 랭킹 등록</button>' : '') + '</div><p class="cap" style="text-align:center">캐릭터를 밀거나 두 칸을 눌러 바꿔요 · 아이템·특수타일은 누르는 순간 바로 발동 · 연달아 눌러도 대기열로 전부 사용</p>'
        : '<div class="card card--soft" style="gap:6px"><div class="section-head"><span class="cap">지금까지 ' + fmt(p.plays) + '판 · 아이템 ' + fmt(p.items) + '개 획득</span><span class="cap">' + NAME.slice(0, DIFFS[p.diff].kinds).join(' · ') + '</span></div>' +
          '<p class="cap">기본 하트 3개·아이템으로 먹는 하트 무제한 누적, 소비자 기본 목숨 3개·관리자 무제한, 아이템 목숨 +1(일반 스테이지는 증가 횟수 무제한, 무한 스테이지는 소비자 누적 +1까지만·관리자만 무제한, 관리자는 ♥×∞ +N 표시). 블록 매치 점수는 4·5개 ×2, 6개 ×4, 7개 ×8, 8개 ×16, 9개 ×32, 10개 ×64처럼 개수 1개 늘 때마다 곱절이에요 — 판 최대 49개면 ×35,184,372,088,832까지 올라가요. 콤보는 무제한 — 3연쇄부터 시간 추가, 점수는 연쇄마다 곱절(×2·×4·×8…). 스테이지 클리어하면 축하 화면에서 멈추고 다음 스테이지 버튼을 눌러야 넘어가요(+15초, 보스 +25초).</p>' + itemLegend + '</div>') +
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
  X.leave.pang = function () { clearInterval(nextIv); stopGame(); /* 0.41.24 알지팡을 나가도 녹음 볼륨·재생은 그대로 */ };
  X.back.push(function (st) {
    if (st.route !== 'pang' || !playing()) return false;
    X.acts['pg-quit'](); return true;
  });

  /* 스테이지 선택 — 999단계, 클리어하면 다음 단계 해금, 5단계마다 보스, 999 클리어 시 무한 스테이지 자동 진입 */
  S.pangstage = function (st) {
    const p = P(st), unl = st.admin ? STAGE_MAX : p.unlocked;
    let cells = '';
    for (let n = 1; n <= STAGE_MAX; n++) {
      const locked = n > unl, boss = n % 5 === 0;
      cells += '<button class="pg-stage-cell' + (boss ? ' is-boss' : '') + (n === p.selStage ? ' is-on' : '') + (locked ? ' is-locked' : '') + '"' +
        (locked ? ' disabled aria-label="스테이지 ' + n + ' 잠김"' : ' data-act="pg-stage-pick" data-n="' + n + '" aria-label="스테이지 ' + n + ' 선택"') + '>' +
        (locked ? ic('lock', 'ic--s') : '<b>' + n + '</b>') + (boss ? '<span>보스</span>' : '') + '</button>';
    }
    /* 0.36.2 999 클리어 시 999 옆 칸에 ♾️ 무한 표시 추가 (누르면 무한 스테이지 시작) */
    if (infUnlocked(st)) cells += '<button class="pg-stage-cell is-inf" data-act="pg-inf-start" aria-label="무한 스테이지 시작"><b>♾️</b><span>무한</span></button>';
    const sel = p.selStage || 1;
    return '<div class="screen">' + appbar({ back: true, title: '스테이지 선택', eyebrow: '알지팡 · 해금 ' + unl + '/' + STAGE_MAX + (st.admin ? ' · 관리자 테스트' : '') }) +
      '<main class="content" style="gap:12px">' +
      '<div class="card card--cosmos"><div class="label" style="color:var(--cosmos-muted)">선택한 스테이지</div>' +
      '<div class="num num--lg" style="color:#fff">' + (sel % 5 === 0 ? '보스 ' : '') + sel + '단계</div>' +
      '<p class="cap" style="color:var(--cosmos-muted)">' + DIFFS[p.diff].label + ' 기준 목표 ' + fmt(stageTarget(p.diff, sel)) + '점 · 클리어하면 다음 스테이지 해금 + 시간 보너스' + (sel % 5 === 0 ? ' · 보스는 목표가 높고 보너스도 커요' : '') + '</p>' +
      '<button class="btn btn--primary" data-act="pg-stage-go">' + ic('play', 'ic--s') + ' 이 스테이지로 시작</button></div>' +
      '<div class="pg-stage-jump">' + [1, 101, 201, 301, 401, 501, 601, 701, 801, 901].map(n => '<button class="pg-jump-chip' + (sel >= n && sel < n + 100 ? ' is-on' : '') + '" data-act="pg-stage-jump" data-n="' + n + '">' + n + '–' + Math.min(STAGE_MAX, n + 99) + '</button>').join('') +
      '<button class="pg-jump-chip" data-act="pg-stage-jump" data-n="' + unl + '">해금 끝 ' + unl + '</button></div>' +
      '<div class="pg-stage-grid">' + cells + '</div>' +
      '<div class="pg-stage-sticky"><span>' + (sel % 5 === 0 ? '👑 보스 ' : '') + sel + '단계 · 목표 ' + fmt(stageTarget(p.diff, sel)) + '점</span>' +
      '<button class="btn btn--primary btn--sm" data-act="pg-stage-go">' + ic('play', 'ic--s') + ' 바로 시작</button></div>' +
      '<p class="cap">' + (st.admin ? '관리자 테스트 모드: 999단계 전부 열려 있어요. 원하는 단계를 눌러 바로 시작하세요.' : '잠긴 스테이지는 앞 단계를 클리어하면 열려요.') +  (infUnlocked(st) ? ' 999 옆 ♾️ 무한을 누르면 무한 스테이지가 시작돼요.' : ' 스테이지 999를 클리어하면 999 옆에 ♾️ 무한이 표시되고 무한 스테이지로 자동 진입해요.') + ' 무한모드는 999와 모든 설정이 같고 점수만 무제한이며, 시간이 끝나면 선택 난이도 랭킹에 오로지 점수로만 등록돼요. 랭킹 등록은 회원 등록 시에만 가능해요.</p>' +
      '</main></div>';
  };

  X.after.pangstage = function (st, phone) {
    const on = phone.querySelector('.pg-stage-cell.is-on');
    if (on && !window.__pgStageScrolled) { window.__pgStageScrolled = true; setTimeout(() => on.scrollIntoView({ block: 'center', behavior: 'smooth' }), 60); }
  };
  X.leave.pangstage = function () { window.__pgStageScrolled = false; };

  /* 모든 회원 공유 무한 랭킹 — 등록은 무한모드에서만, 순위는 오로지 점수로만.
     서버 랭킹을 받아 모든 회원의 최고 점수를 함께 보여 주고, 오프라인이면 기기 기록과 등록 대기를 표시한다. */
  S.pangrank = function (st) {
    const p = P(st), d = p.rankDiff, R = p.infSharedBy[d] || null, shared = !!(R && Array.isArray(R.top) && R.top.length);
    const list = shared ? R.top : p.infRank.filter(x => x.diff === d);
    /* 0.39.2 랭킹 삭제·랭킹 닉네임 수정은 관리자만 — 일반 회원에게는 버튼 자체를 보여 주지 않는다 */
    const myNick = String((st.sns && st.sns.nick) || '');
    const isMineRow = x => !!x.mine || (!shared) || (!!myNick && String(x.nick) === myNick);
    const rows = list.length ? '<div class="list list--card">' + list.map((x, i) => '<div class="pg-rank' + (isMineRow(x) ? ' is-me' : '') + '"><span class="no">' + (i + 1) + '</span><span>' + AT.escHtml(x.nick) + (isMineRow(x) ? ' (나)' : '') + '</span><span class="pt">' + fmtScore(x.score) + '점</span>' +
      (st.admin ? '<span style="display:flex;gap:4px;flex:none"><button class="btn btn--xs btn--secondary" data-act="pg-rank-nick" data-i="' + i + '" data-src="' + (shared ? 'shared' : 'local') + '">닉네임 수정</button><button class="btn btn--xs btn--secondary" data-act="pg-rank-del" data-i="' + i + '" data-src="' + (shared ? 'shared' : 'local') + '" style="color:var(--red)">삭제</button></span>' : '') + '</div>').join('') + '</div>'
      : '<div class="empty-box">' + ic('trophy') + '<p class="body">' + (R && R.error ? DIFFS[d].label + ' 공유 랭킹을 불러오지 못했어요. 연결되면 모든 회원 점수가 보여요.' : infUnlocked(st) ? '아직 ' + DIFFS[d].label + ' 난이도 공유 랭킹 기록이 없어요. 첫 랭킹의 주인공이 되어 보세요.' : '스테이지 999를 클리어하면 무한 스테이지와 난이도별 공유 랭킹이 열려요.') + '</p></div>';
    const pending = p.infQ.filter(x => x.diff === d).length, hold = p.infHolds[d];
    const tabs = '<div class="pg-diffs" role="group" aria-label="랭킹 난이도">' + Object.keys(DIFFS).map(k =>
      '<button class="pg-diff' + (d === k ? ' is-on' : '') + '" data-act="pg-rank-diff" data-d="' + k + '">' + DIFFS[k].label + ' 랭킹</button>').join('') + '</div>';
    return '<div class="screen">' + appbar({ back: true, title: '난이도별 무한 랭킹', eyebrow: '알지팡 · ' + DIFFS[d].label + ' · 오로지 점수로만 순위' }) +
      '<main class="content" style="gap:12px">' + tabs + '<div class="card card--cosmos"><div class="label" style="color:var(--cosmos-muted)">내 ' + DIFFS[d].label + ' 무한모드 최고 점수</div><div class="section-head"><span class="num num--lg" style="color:#fff">' + fmtScore(scoreText(p.infBestBy[d])) + '점</span>' +
      (infUnlocked(st) ? '<button class="btn btn--primary btn--sm" data-act="pg-inf-start">♾️ 무한모드 시작</button>' : '<span class="pill pill--cosmos">🔒 999 클리어 시 해금</span>') + '</div>' +
      '<div class="cap" style="color:var(--cosmos-muted)">' + (R && R.me ? DIFFS[d].label + ' 공유 랭킹 ' + fmt(R.me.rank) + '위 · ' + fmtScore(R.me.score) + '점 · ' : '') +
      (R && R.total ? DIFFS[d].label + ' 참여 회원 ' + fmt(R.total) + '명 · ' : '') + '무한모드 ' + fmt(p.infPlays) + '판' +
      (pending ? ' · ' + DIFFS[d].label + ' 등록 대기 ' + pending + '건(연결되면 자동 등록)' : '') +
      (hold ? ' · ' + DIFFS[d].label + ' 보관 점수 ' + fmtScore(hold.score) + '점(회원 등록 후 자동 등록)' : '') + '</div>' +
      (memberRegistered(st) ? '<div class="cap" style="color:var(--cosmos-muted)">회원 등록 완료 · 랭킹은 난이도별로 회원끼리 공유돼요 · 랭킹 삭제·닉네임 수정은 관리자만 가능해요</div>'
        : '<div class="cap" style="color:var(--cosmos-muted)">랭킹 등록은 회원 등록 시에만 가능해요. 광장 이름을 등록하면 난이도별 보관 점수가 공유 랭킹에 자동 등록돼요.</div><button class="btn btn--primary btn--sm" data-act="sn-nick">회원 등록하기</button>') +
      '</div>' + rows +
      '<p class="cap">무한모드 랭킹은 쉬움·보통·어려움 난이도별로 따로 등록돼요. 각 난이도에서는 회원마다 최고 점수 한 줄만 남고, 순위는 콤보·스테이지와 관계없이 오로지 점수로만 정해져요. 무한 스테이지는 선택 난이도의 999와 시간·그림 수·아이템 확률·목숨·피버 충전까지 같고 점수만 무제한이에요. 관리자·운영자 들어간 닉네임은 관리자만 쓸 수 있고 소비자(일반 회원)는 등록할 수 없어요. 띄어쓰기·특수문자·욕설·음란단어가 들어간 닉네임도 등록할 수 없어요. 모든 부분 해금·랭킹 삭제·랭킹 닉네임 수정은 관리자만 가능하며 일반 회원은 할 수 없어요.' + (st.admin ? ' 관리자 전용 버튼으로 이 기기 랭킹 기록을 삭제·수정할 수 있고, 회원 공유 랭킹의 영구 삭제·닉네임 수정은 서버 관리자 콘솔에서만 가능해요.' : '') + '</p></main></div>';
  };
  let rankFetching = false;
  X.after.pangrank = function () {
    const sync = window.ATSync, s = A().state(), p = P(s);
    if (!sync || !sync.call || rankFetching) return;
    const rd = p.rankDiff, cached = p.infSharedBy[rd];
    if (cached && !cached.error && !p.infQ.length && Date.now() - (cached.at || 0) < 15000) return;
    rankFetching = true;
    (async () => {
      try {
        if (sync.now) await sync.now();   /* 등록 대기 점수를 먼저 올린다 */
        const r = await sync.call('pang/inftop&diff=' + rd);
        const st = A().state(), pp = P(st);
        if (r.ok && applySharedRank(st, r.j, rd)) { A().save(); if (st.route === 'pangrank' && A().canRedraw()) A().render(); }
        else if (!pp.infSharedBy[rd]) { pp.infSharedBy[rd] = { top: [], me: null, total: 0, at: Date.now(), error: true, diff: rd }; pp.infShared = pp.infSharedBy[pp.rankDiff] || null; A().save(); if (st.route === 'pangrank' && A().canRedraw()) A().render(); }
      } catch (e) {
        const st = A().state(), pp = P(st);
        if (!pp.infSharedBy[rd]) { pp.infSharedBy[rd] = { top: [], me: null, total: 0, at: Date.now(), error: true, diff: rd }; pp.infShared = pp.infSharedBy[pp.rankDiff] || null; A().save(); if (st.route === 'pangrank' && A().canRedraw()) A().render(); }
      } finally { rankFetching = false; }
    })();
  };

  Object.assign(X.acts, {
    'pg-rank-del': el => { const st = A().state(); if (!st.admin) { A().toast('랭킹 삭제는 관리자만 가능해요', 'lock'); return; }
      const p = P(st), d = p.rankDiff, i = +el.dataset.i, shared = el.dataset.src === 'shared';
      const list = shared && p.infSharedBy[d] ? p.infSharedBy[d].top : p.infRank.filter(x => x.diff === d);
      const row = list[i]; if (!row) return;
      A().sheet('랭킹 기록을 삭제할까요?', '관리자 전용 · ' + DIFFS[d].label + ' 랭킹 ' + (i + 1) + '위 ' + row.nick + ' ' + fmtScore(row.score) + '점을 이 기기 랭킹에서 지워요. 회원 공유 랭킹의 영구 삭제는 서버 관리자 콘솔에서만 가능해요.', '삭제', () => {
        if (!A().state().admin) return;
        if (shared && p.infSharedBy[d]) { p.infSharedBy[d].top.splice(i, 1); p.infSharedBy[d].total = Math.max(0, (p.infSharedBy[d].total | 0) - 1); p.infShared = p.infSharedBy[p.rankDiff] || null; }
        const li = p.infRank.findIndex(x => x.diff === d && x.nick === row.nick && String(x.score) === String(row.score));
        if (li >= 0) p.infRank.splice(li, 1);
        A().save(); A().render(); A().toast('랭킹 기록을 삭제했어요', 'check');
      }, true); },
    'pg-rank-nick': el => { const st = A().state(); if (!st.admin) { A().toast('랭킹 닉네임 수정은 관리자만 가능해요', 'lock'); return; }
      const p = P(st), d = p.rankDiff, i = +el.dataset.i, shared = el.dataset.src === 'shared';
      const list = shared && p.infSharedBy[d] ? p.infSharedBy[d].top : p.infRank.filter(x => x.diff === d);
      const row = list[i]; if (!row) return;
      /* 0.39.4 본인 행 판정 보강: mine 표시가 옛 기록에서 사라졌어도
         로컬 랭킹(본인 기록만)·내 현재 닉네임과 같은 행은 본인 행이다.
         관리자 본인 행만 관리자·운영자 닉네임 가능, 소비자 행은 불가. */
      const myNick0 = String((st.sns && st.sns.nick) || '');
      const rowMine = !!row.mine || !shared || (!!myNick0 && String(row.nick) === myNick0);
      const bd = document.createElement('div'); bd.className = 'sheet-backdrop';
      bd.innerHTML = '<div class="sheet" role="dialog" aria-modal="true"><div class="grab"></div><h2 class="h2">랭킹 닉네임 수정</h2>' +
        '<p class="cap" style="margin:0">관리자 전용 · 2~12자, 한글·영문·숫자만. 띄어쓰기·특수문자·욕설·음란단어·중복 닉네임은 쓸 수 없어요.' + (rowMine ? ' 관리자·운영자 들어간 닉네임은 관리자 본인만 쓸 수 있어요.' : ' 소비자 닉네임에는 관리자·운영자를 넣을 수 없어요.') + ' 회원 공유 랭킹의 영구 수정은 서버 관리자 콘솔에서만 가능해요.</p>' +
        '<input class="input" id="pgRankNick" maxlength="12" value="' + AT.escHtml(row.nick) + '" autocomplete="off" spellcheck="false"><div class="cap" id="pgRankNickMsg" aria-live="polite"></div>' +
        '<button class="btn btn--primary" data-rank-nick-ok>수정</button><button class="btn btn--ghost" data-sheet="cancel">취소</button></div>';
      const doEdit = () => {
        const cur = A().state(); if (!cur.admin) { bd.remove(); A().toast('랭킹 닉네임 수정은 관리자만 가능해요', 'lock'); return; }
        const inp = bd.querySelector('#pgRankNick'), msg = bd.querySelector('#pgRankNickMsg');
        const v = String(inp.value || '').trim();
        const why = window.ATNickCheck ? window.ATNickCheck(v, rowMine) : '';
        if (why) { msg.textContent = why; inp.focus(); return; }
        const norm = t => String(t).replace(/\s/g, '').toLowerCase();
        const dupIn = arr => arr.some(x => norm(x.nick) === norm(v) && !(rowMine ? (x.mine || !shared || norm(x.nick) === norm(row.nick)) : x === row));
        if (dupIn(list) || (rowMine && Object.keys(DIFFS).some(k => p.infSharedBy[k] && p.infSharedBy[k].top.some(x => !x.mine && norm(x.nick) === norm(v) && norm(x.nick) !== norm(row.nick))))) { msg.textContent = '이미 사용 중인 중복 닉네임이에요.'; return; }
        const oldNick = row.nick;
        if (rowMine) {
          /* 본인 이름은 모든 난이도·로컬·공유 캐시·등록 대기·광장 이름까지 한 번에 바꾼다 */
          p.infRank.forEach(x => { x.mine = true; x.nick = v; });
          Object.keys(DIFFS).forEach(k => { const R = p.infSharedBy[k]; if (R && Array.isArray(R.top)) R.top.forEach(x => { if (x.mine || norm(x.nick) === norm(oldNick)) { x.mine = true; x.nick = v; } }); });
          p.infQ.forEach(x => { x.nick = v; });
          if (cur.sns) { const reserved = !!(window.ATNickReserved && window.ATNickReserved(v)); cur.sns.nick = v; cur.sns.nickAdmin = reserved; cur.sns.nickSent = reserved; }
        } else {
          row.nick = v;
          p.infRank.forEach(x => { if (x.diff === d && x.nick === oldNick && !x.mine) x.nick = v; });
        }
        bd.remove(); A().save(); A().render(); A().toast('랭킹 닉네임을 ' + v + '(으)로 수정했어요', 'check');
      };
      bd.addEventListener('click', e => {
        if (e.target === bd || e.target.closest('[data-sheet]')) { bd.remove(); return; }
        if (e.target.closest('[data-rank-nick-ok]')) doEdit();
      });
      bd.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); doEdit(); } });
      bd.addEventListener('input', () => { const m = bd.querySelector('#pgRankNickMsg'); if (m) m.textContent = ''; });
      A().phone.appendChild(bd); const inp = bd.querySelector('#pgRankNick'); if (inp) { inp.focus(); inp.select(); } },
    'pg-start': () => start(),
    'pg-inf-start': () => { if (G && G.clearWait && G.pendingClear && G.pendingClear.cleared >= STAGE_MAX) { enterInfinite(G); return; } if (G && G.state === 'over') stopGame(); if (G && G.clearWait) { clearTimeout(G.infAutoT); clearInterval(G.clearFx); stopGame(); } A().go('pang'); setTimeout(() => start('inf'), 60); },
    'pg-inf-end': () => { if (!G || G.mode !== 'inf' || G.state !== 'play') return;
      const reg = memberRegistered(A().state());
      A().sheet('무한모드를 종료할까요?', reg ? '지금 점수 ' + fmt(G.score) + '점이 ' + DIFFS[G.diff].label + ' 난이도 회원 공유 랭킹에 오로지 점수만으로 등록돼요.' : '랭킹 등록은 회원 등록 시에만 가능해요. 지금 점수 ' + fmt(G.score) + '점은 보관되며, 광장 이름을 등록하면 자동 등록돼요.', reg ? '종료하고 랭킹 등록' : '종료하고 점수 보관', () => { finish(); }, false); },
    'pg-pause': () => { if (!G) return; G.paused = !G.paused; sndPause(G.paused); /* 0.36.6 일시정지·재개음 */ G.last = Date.now(); banner(G.paused ? '⏸ 일시정지' : '▶ 다시 시작!', G.paused ? '시간이 멈췄어요' : '캐릭터들이 기다렸어요', 'is-stage'); bgmUpdateDuck(); A().render(); if (!G.paused) drainPending(); },
    'pg-settings': () => openSoundSettings(), /* 0.36.7 하단 설정 버튼 */
    'pg-sound': () => { const st = A().state(), p = P(st); p.mute = !p.mute; applyAudioSettings(p); A().save(); A().render(); if (!p.mute) { gliss([1046, 1318, 1568, 2093], 0, 0.045); sparkle(6, 0.12); } },
    'pg-next-stage': nextStage,
    'pg-stage-pick': el => { const st = A().state(), p = P(st); const n = +el.dataset.n;
      if (n >= 1 && n <= (st.admin ? STAGE_MAX : p.unlocked)) { p.selStage = n; A().save();
        const sc = A().phone.querySelector('.content'); const y = sc ? sc.scrollTop : 0;
        A().render();
        requestAnimationFrame(() => { const c2 = A().phone.querySelector('.content'); if (c2) c2.scrollTop = y; }); } },
    'pg-stage-jump': el => { const n = +el.dataset.n; const cell = A().phone.querySelectorAll('.pg-stage-cell')[n - 1];
      if (cell) cell.scrollIntoView({ block: 'center', behavior: 'smooth' }); },
    'pg-stage-go': () => { A().go('pang'); setTimeout(start, 60); },
    'pg-diff': el => { const p = P(A().state()); if (DIFFS[el.dataset.d]) { p.diff = el.dataset.d; A().save(); A().render(); } },
    'pg-rank-diff': el => { const p = P(A().state()); if (DIFFS[el.dataset.d]) { p.rankDiff = el.dataset.d; p.infShared = p.infSharedBy[p.rankDiff] || null; p.infHold = p.infHolds[p.rankDiff] || null; A().save(); A().render(); } },
    'pg-quit': () => { if (G && G.mode === 'inf' && G.state === 'play') { X.acts['pg-inf-end'](); return; }
      A().sheet('게임을 그만둘까요?', '지금 점수는 기록되지 않고, 쓴 하트는 돌아오지 않아요.', '그만두기', () => { stopGame(); A().render(); }, true); },
    'pg-share': () => {
      const p = P(A().state()); if (!p.last) return;
      const txt = p.last.inf ? '알지팡 ♾️ 무한 스테이지 ' + fmt(p.last.score) + '점! 랭킹은 난이도별로 따로 등록돼요. 내 무한모드 최고 기록은 ' + fmt(p.infBest) + '점이에요.' : '알지팡 ' + fmt(p.last.score) + '점, 스테이지 ' + (p.last.stage || 1) + '까지! 가장 긴 연쇄 ' + p.last.combo + '. 내 최고 기록은 ' + fmt(p.best) + '점이에요.';
      if (window.ATSns) window.ATSns.compose('game', txt); else A().toast('광장 기능을 불러오지 못했어요', 'info');
    }
  });

  window.ATPang = {
    state: P, queue: st => P(st).q.slice(), ack: (st, ref) => { const p = P(st); p.q = p.q.filter(x => x.ref !== ref); },
    infQueue: st => P(st).infQ.slice(), flushInfHold: flushInfHold, memberRegistered: memberRegistered, ackInf: (st, ref) => { const p = P(st); p.infQ = p.infQ.filter(x => x.ref !== ref); }, applySharedRank: applySharedRank,
    _: { runs: runs, plan: plan, settle: settle, findMove: findMove, newBoard: newBoard, shuffle: shuffle, mk: mk, game: () => G, swap: (a, b) => trySwap(a, b), mount: mount, finish: finish, stageTarget: stageTarget, feverRate: feverRate, DIFFS: DIFFS, ITEMS: ITEMS, SIZE: SIZE, drain: drainItemsAndMatches, clearCells: clearCells, harvestPending: harvestPending, queueTap: queueTap, drainPending: drainPending, resolve: resolve, activateItem: activateItem, settleRemaining: settleRemaining, start: start, startInf: () => start('inf'), enterInfinite: enterInfinite, sndBomb: sndBomb, sndStageClear: sndStageClear, sndStage: sndStage, sndFever: sndFever, sndFeverTime: sndFeverTime, sndItem: sndItem, sndSpecial: sndSpecial, toneLive: () => toneLive, itemSndSeq: () => itemSndSeq, startBgm: startBgm, stopBgm: stopBgm, applyAudioSettings: applyAudioSettings, openSoundSettings: openSoundSettings, bgmMode: () => bgmMode, bgmFeverGain: () => bgmFeverGain, bgmFeverOn: bgmFeverOn, sndSet: () => Object.assign({}, sndSet), sndDebug: () => ({ mute: !!window.__pgMute, featureOff: !!window.__pgFeatureOff, featureVol: window.__pgFeatureVol, masterGain: master ? master.gain.value : null, bgmGain: bgmMaster ? bgmMaster.gain.value : null, acState: AC ? AC.state : null }), /* 0.41.25 */ pruneFxForClear: pruneFxForClear, backlog: backlog, applyItem: applyItem, fxEpoch: () => fxEpoch, fxLater: fxLater, maybeFinish: maybeFinish, registerInfScore: registerInfScore, flushInfHold: flushInfHold, memberRegistered: memberRegistered, infUnlocked: infUnlocked, STAGE_MAX: STAGE_MAX, finish: finish }
  };
})();
