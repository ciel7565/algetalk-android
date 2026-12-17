/* 알지톡 알지팡 0.29 — 깃허브 매치3 레퍼런스(피버 게이지·스트릭·업적·등급·특수조합) 참고 자체 구현 — 3D 캐릭터(여우·코끼리·토끼·펭귄·개구리·병아리) 럭셔리 연출 — 같은 그림 3개를 한 줄로 맞추는 스테이지 미니게임

   규칙
   · 7×7 판. 이웃한 두 칸을 바꿔(밀기 또는 차례로 누르기) 3개 이상이 한 줄이 되면 터진다. 안 맞으면 되돌아간다.
   · 4개 한 줄 → 줄 폭탄 · 5개 이상 또는 ㄱ·ㅜ 모양 → 별 폭탄(둘레 3×3). 블록 매치 점수 배수는 4·5개 ×2, 6개 ×4, 7개 ×8, 8개 ×16처럼 개수 1개 늘 때마다 곱절 — 7×7 판 최대 49개 ×35,184,372,088,832(2^45)까지 적용 (럭셔리 연출 단계 강화). 연쇄마다 점수가 곱으로 오른다. 마지막 10초는 피버 ×2.
   · 난이도: 쉬움(그림 5종·90초) / 보통(6종·75초) / 어려움(6종·60초·목표 높음). 소비자 기본 목숨 3개, 관리자 목숨 무제한, 아이템 목숨은 한도 없이 누적.
   · 스테이지: 목표 점수를 채우면 다음 스테이지로 넘어가고 시간이 크게 늘어난다(+15초, 보스 +25초, 빠른 클리어·콤보 보너스 추가).
     클리어하면 화려한 축하 화면에서 멈추고, '다음 스테이지' 버튼을 눌러야만 넘어간다(타이머 정지). 콤보는 무제한, 3연쇄부터 시간 추가, 점수는 연쇄마다 곱절(×1·×2·×4·×8…).
   · 아이템(전부 게임 안에서 무료로 획득 — 타일 위에 배지로 표시되고, 그 타일이 터지면 발동):
     목숨(♥ 시간 끝나도 20초 부활) · 시간(◷ +8초) · 별(★ 12초 점수 ×2) · 자석(◎ 가장 많은 그림 전부 수집)
     실드(⛨ 6초 시간 정지) · 폭탄(✸ 3×3 폭발) · 십자(✚ 가로·세로줄 제거) · 섞기(⇄ 판 새로 섞기 + 힌트)
   · 하트 5개(20분에 1개 회복). 한 판에 하트 1개. 스테이지 999까지, 999 클리어 시 무한 스테이지로 자동 진입(옆 버튼으로 즉시 진입·999 재도전 선택 가능). 무한모드는 선택 난이도의 스테이지 999와 시간·그림 수·아이템 확률·목숨·피버 충전 등 모든 설정이 같고 목표 없이 점수만 무제한 상승한다. 시간이 끝나면(목숨·라스트팡 포함) 랭킹 등록, 랭킹은 무한모드에서만 오로지 점수로만 순위.

   상태  st.pang = { best, plays, h, hAt, diff, stageBest, items, last:{score,combo,stage,at}, q:[서버로 올릴 점수] }
   판은 이 파일 안(G)에만 있다 — 게임 중에는 화면을 다시 그리지 않게 ATX.hold 로 막는다. */
(function () {
  'use strict';
  const AT = window.AT, X = window.ATX;
  if (!AT || !X) return;
  const S = AT.screens, ic = AT.ic, fmt = AT.fmt, appbar = AT.appbar, tabbar = AT.tabbar;
  const A = () => window.ATApp;
  const SIZE = 7, FEVER = 10000, HEART_MAX = 5, HEART_MS = 20 * 60000, STAGE_MAX = 999;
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

  /* ---------- 소리 (WebAudio 합성 — 파일 없음, 실패하면 조용히) ---------- */
  let AC = null;
  function audio() {
    try {
      if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)();
      if (AC.state === 'suspended') AC.resume();
      return AC;
    } catch (e) { return null; }
  }
  let toneLive = 0;
  function tone(freq, dur, type, vol, when) {
    if (toneLive > 26) return; /* 0.33.3 최적화: 동시 발음 상한 */
    if (window.__pgMute) return;
    const ac = audio(); if (!ac) return;
    try {
      const t = ac.currentTime + (when || 0), o = ac.createOscillator(), g = ac.createGain(); toneLive++; o.onended = () => { toneLive = Math.max(0, toneLive - 1); };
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
  const sndLux = mult => { const seq = mult >= 64 ? [659, 784, 988, 1175, 1568, 1976, 2349, 3136, 3951, 4699] : mult >= 16 ? [784, 988, 1175, 1568, 1976, 2349, 3136, 3951] : mult >= 4 ? [784, 988, 1175, 1568, 1976, 2349, 3136] : [659, 880, 1175, 1568, 2093];
    seq.forEach((f, i) => { tone(f, 0.34, 'triangle', 0.1, i * 0.07); tone(f * 2, 0.22, 'sine', 0.045, i * 0.07 + 0.02); });
    [1568, 2093, 2637].forEach(f => tone(f, 0.7, 'sine', 0.05, seq.length * 0.07)); };
  const sndOver = () => { [659, 523, 392].forEach((f, i) => tone(f, 0.25, 'triangle', 0.08, i * 0.14)); };
  const sndAnimal = k => { const base = [740, 392, 988, 587, 494, 1175][k] || 740; tone(base, 0.09, 'sine', 0.07); tone(base * 1.335, 0.11, 'sine', 0.06, 0.07); };
  const sndFanfare = () => { [523, 659, 784, 1046].forEach((f, i) => { tone(f, 0.32, 'square', 0.045, i * 0.11); tone(f * 2, 0.24, 'triangle', 0.05, i * 0.11); }); };

  /* ---------- 상태 (하트 · 기록) ---------- */
  function P(st) {
    if (!st.pang || typeof st.pang !== 'object') st.pang = {};
    const p = st.pang;
    p.best = p.best | 0; p.plays = p.plays | 0; p.stageBest = p.stageBest | 0; p.items = p.items | 0;
    p.unlocked = Math.min(STAGE_MAX, Math.max(1, p.unlocked | 0));
    p.selStage = Math.min(st.admin ? STAGE_MAX : p.unlocked, Math.max(1, p.selStage | 0 || 1));   // 관리자: 999단계 전부 해금 (저장 해금값은 안 건드림)
    if (!DIFFS[p.diff]) p.diff = 'normal';
    /* 0.36.1 무한 스테이지 — 999 클리어 시 자동 진입(옆 버튼 즉시 진입 가능).
       선택 난이도의 스테이지 999와 모든 설정이 같고 점수만 무제한. 시간 종료 시 랭킹 등록, 순위는 오로지 점수로만 정한다 */
    p.cleared999 = !!p.cleared999; p.infBest = Number.isFinite(+p.infBest) ? Math.max(0, +p.infBest) : 0; p.infPlays = p.infPlays | 0;
    if (!p.infShared || typeof p.infShared !== 'object') p.infShared = null;   /* 모든 회원 공유 랭킹 캐시 */
    if (!Array.isArray(p.infRank)) p.infRank = [];
    p.infRank = p.infRank.filter(x => x && typeof x.score === 'number' && x.score > 0)
      .map(x => ({ nick: String(x.nick || '나').slice(0, 12), score: x.score, at: x.at | 0 }))
      .sort((a, b) => b.score - a.score || a.at - b.at).slice(0, 50);
    if (!Array.isArray(p.infQ)) p.infQ = [];
    if (!p.infHold || !(+p.infHold.score > 0)) p.infHold = null;   /* 회원 등록 전 보관 점수 */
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
  const infUnlocked = st => !!st.admin || !!P(st).cleared999;   /* 999 클리어(관리자 테스트 포함) 시 무한모드 해금 */
  const scoreText = score => Number.isFinite(+score) && +score > 0 ? String(Math.floor(+score)) : '0';
  const fmtScore = score => { const t = String(score == null ? '0' : score).replace(/[^0-9]/g, '') || '0'; return t.replace(/\B(?=(\d{3})+(?!\d))/g, ','); };
  /* 0.36.2 랭킹 등록은 회원 등록 시에만 가능 — 회원 등록 = 광장 이름 등록(서버 회원 이름).
     미등록이면 점수를 보관만 하고 랭킹에 올리지 않는다. 등록 후 보관 점수가 자동 등록된다.
     순위는 오로지 점수로만, 모든 회원이 함께 보는 공유 랭킹. 삭제는 관리자만(서버 관리자 콘솔). */
  const memberRegistered = st => !!st.admin || /^[0-9A-Za-z\uAC00-\uD7A3]{2,12}$/.test(String((st.sns && st.sns.nick) || ''));
  function registerInfScore(st, score, meta) {
    const p = P(st); if (!(score > 0) || !Number.isFinite(+score)) return 0;
    if (!memberRegistered(st)) {
      if (!p.infHold || +score > +p.infHold.score)
        p.infHold = { score: scoreText(score), combo: Math.max(0, (meta || {}).combo | 0), moves: Math.max(0, (meta || {}).moves | 0), diff: DIFFS[(meta || {}).diff] ? meta.diff : p.diff, at: Date.now() };
      return 0;
    }
    meta = meta || {};
    const nick = (st.sns && st.sns.nick) || '나';
    const row = { nick: String(nick).slice(0, 12), score: score, at: Date.now(), mine: true };
    p.infRank.push(row);
    p.infRank.sort((a, b) => b.score - a.score || a.at - b.at);
    p.infRank = p.infRank.slice(0, 50);
    p.infQ.push({ score: scoreText(score), combo: Math.max(0, meta.combo | 0), moves: Math.max(0, meta.moves | 0), diff: DIFFS[meta.diff] ? meta.diff : p.diff,
      nick: String(nick).slice(0, 12), at: AT.dayKey(), ref: 'i' + Date.now().toString(36) + rnd(1e6).toString(36) });
    if (p.infQ.length > 50) p.infQ.splice(0, p.infQ.length - 50);
    const rank = p.infRank.indexOf(row);
    return rank >= 0 ? rank + 1 : 0;
  }
  /* 회원 등록 후 보관해 둔 무한 점수를 랭킹 등록 대기열로 옮긴다 (등록 전에는 절대 올리지 않음) */
  function flushInfHold(st) {
    const p = P(st); if (!p.infHold || !memberRegistered(st)) return false;
    const h = p.infHold; p.infHold = null;
    registerInfScore(st, +h.score, { combo: h.combo, moves: h.moves, diff: h.diff });
    return true;
  }
  function applySharedRank(st, j) {
    const p = P(st); if (!j || !Array.isArray(j.top)) return false;
    p.infShared = { top: j.top.slice(0, 50).map(x => ({ nick: String(x.nick || '회원').slice(0, 20), score: String(x.score || '0'), mine: !!x.mine })),
      me: j.me && j.me.rank ? { rank: j.me.rank | 0, score: String(j.me.score || '0') } : null,
      total: Math.max(0, j.total | 0), at: Date.now(), error: false };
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
    let nn = n || 14; if (FX.parts.length > 110) nn = Math.max(5, Math.round(nn * 0.45)); else if (FX.parts.length > 70) nn = Math.max(7, Math.round(nn * 0.7));
    for (let i = 0; i < nn; i++) {
      const a = Math.random() * Math.PI * 2, v = (0.6 + Math.random() * 2.2) * (power || 1) * W / 340 * 0.85; /* 0.33.5 터짐 슬로우 */
      FX.parts.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - W / 340, a: 0, m: 560 + Math.random() * 520, s: (2 + Math.random() * 3.4) * W / 340, color: color, star: Math.random() < 0.3 });
    }
    if (FX.parts.length > 160) FX.parts.splice(0, FX.parts.length - 160); /* 0.33.6 입자 상한 190→160 */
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
    if (!_hud || !_hud.sc || !_hud.sc.isConnected) { /* 0.33.3 HUD 요소 캐시 — 100ms마다 querySelector 제거 */
      _hud = { sc: ph.querySelector('#pgScore'), tb: ph.querySelector('#pgBar'), tt: ph.querySelector('#pgTime'),
        stEl: ph.querySelector('#pgStage'), tg: ph.querySelector('#pgTarget'), lv: ph.querySelector('#pgLives'), fx: ph.querySelector('#pgFx'),
        gg: ph.querySelector('#pgGauge'), gp: ph.querySelector('#pgGaugePct'), lb: ph.querySelector('#pgTargetLb'), v: {} }; /* 0.33.6 HUD 값 캐시 */
    }
    const sc = _hud.sc, tb = _hud.tb, tt = _hud.tt, stEl = _hud.stEl, tg = _hud.tg, lv = _hud.lv, fx = _hud.fx;
    G.dispScore = G.dispScore == null ? G.score : G.dispScore + Math.max(1, Math.ceil((G.score - G.dispScore) / 6));
    if (G.dispScore > G.score) G.dispScore = G.score;
    if (sc) { const t = fmt(G.dispScore); if (sc.textContent !== t) sc.textContent = t; const hot = Date.now() < (G.feverUntil || 0); if (_hud.v.hot !== hot) { _hud.v.hot = hot; sc.classList.toggle('is-hot', hot); } }
    const gg = _hud.gg;
    if (gg) { const gx = 'scaleX(' + ((G.gauge || 0) / 100).toFixed(3) + ')'; if (_hud.v.gx !== gx) { _hud.v.gx = gx; gg.style.transform = gx; } const gm = (G.gauge || 0) >= 80; if (_hud.v.gm !== gm) { _hud.v.gm = gm; gg.parentNode.classList.toggle('is-max', gm); } }
    const gp = _hud.gp; if (gp) { const t = Math.round(G.gauge || 0) + '%'; if (gp.textContent !== t) gp.textContent = t; }
    /* 0.33.4 하단 '눌러서 바로 발동' 아이템 바 삭제 — 아이템은 판에서 직접 눌러 발동 */
    const bd = boardEl(), gf = Date.now() < (G.feverUntil || 0) && playing(); if (bd && _hud.v.gf !== gf) { _hud.v.gf = gf; bd.classList.toggle('is-goldfever', gf); }
    const left = Math.max(0, G.left);
    const shown = G.dispLeft != null && G.dispLeft < left ? Math.max(0, G.dispLeft) : left;
    if (tb) { const tx = 'scaleX(' + Math.min(1, shown / G.timeCap).toFixed(4) + ')'; if (_hud.v.tx !== tx) { _hud.v.tx = tx; tb.style.transform = tx; } const tl = left <= FEVER && !frozen(); if (_hud.v.tl !== tl) { _hud.v.tl = tl; tb.parentNode.classList.toggle('is-low', tl); } }
    if (tt) { const t = frozen() ? '시간 정지 ' + Math.ceil((G.freezeUntil - Date.now()) / 1000) + '초'
      : left <= FEVER && left > 0 ? '피버 ×2 · ' + Math.ceil(shown / 1000) + '초' : Math.ceil(shown / 1000) + '초';
      if (tt.textContent !== t) tt.textContent = t; }
    const b = boardEl(), fv = left <= FEVER && left > 0 && playing(); if (b && _hud.v.fv !== fv) { _hud.v.fv = fv; b.classList.toggle('is-fever', fv); }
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
      if (starOn()) tags.push('★ 점수 ×2 ' + Math.ceil((G.starUntil - Date.now()) / 1000) + '초');
      if (Date.now() < (G.feverUntil || 0)) tags.push('🔥 피버 ×3 ' + Math.ceil((G.feverUntil - Date.now()) / 1000) + '초');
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
    el.textContent = n + '연쇄! 점수 ×' + Math.pow(2, n - 1) + (n >= 3 ? ' · 시간 +' + (n - 1) + '초' : '') + (n >= 5 ? ' 대박!' : ''); b.appendChild(el); setTimeout(() => el.remove(), 1150);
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
    const b = boardEl(); if (!b || window.AT_FAST_PANG || fxDomCount(b, '.pg-lightning') >= 10) return;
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
  function confettiRain(n) {
    const b = boardEl(); if (!b || window.AT_FAST_PANG) return;
    if (fxDomCount(b, '.pg-rain:not(.pg-rain--gold)') >= 2) { fxBurst(rnd(SIZE), 3, '#FFD700', 22, 1.8); return; }
    const el = document.createElement('div'); el.className = 'pg-rain';
    let h = '';
    for (let i = 0; i < Math.min(n || 60, 46); i++) /* 0.33.6 색종이 DOM 64→46 */ h += '<i style="left:' + (Math.random() * 100).toFixed(1) + '%;background:' + ['#FFD700','#EE5A7B','#8E6BFF','#3DA9F2','#37B26C','#fff'][i % 6] + ';animation-delay:' + (Math.random() * 0.5).toFixed(2) + 's;animation-duration:' + (1.1 + Math.random() * 1.1).toFixed(2) + 's"></i>';
    el.innerHTML = h; b.appendChild(el); setTimeout(() => el.remove(), 2600);
  }
  function goldShower() {
    const b = boardEl(); if (!b || window.AT_FAST_PANG) return;
    if (fxDomCount(b, '.pg-rain--gold') >= 2) { fxBurst(3, 3, '#FFD700', 30, 2); fxRing(3, 3, '#FFD700'); return; }
    const el = document.createElement('div'); el.className = 'pg-rain pg-rain--gold';
    let h = '';
    for (let i = 0; i < 34; i++) h += '<i style="left:' /* 0.33.6 동전 DOM 48→34 */ + (Math.random() * 100).toFixed(1) + '%;animation-delay:' + (Math.random() * 0.6).toFixed(2) + 's;animation-duration:' + (1 + Math.random()).toFixed(2) + 's">🪙</i>';
    el.innerHTML = h; b.appendChild(el); setTimeout(() => el.remove(), 2800);
    for (let i = 0; i < 6; i++) fxBurst(rnd(SIZE), rnd(SIZE), '#FFD700', 16, 1.9); /* 0.33.3 입자 절감 */
  }
  /* 0.33.7 피버 최대한 화려하게 — 빛·색종이·동전·번개만, 판 흔들림/이동 없음 */
  function feverFx() {
    const b = boardEl(); if (!b || window.AT_FAST_PANG) return;
    confettiRain(120); goldShower(); lightning();
    setTimeout(() => { confettiRain(90); goldShower(); }, 260);
    setTimeout(() => { lightning(); confettiRain(90); }, 520);
    for (let i = 0; i < 7; i++) { fxRing(i, 3, ['#FFD700','#EE5A7B','#8E6BFF','#3DA9F2'][i % 4]); fxBurst(i, rnd(SIZE), ['#FFD27A','#FF9DE2','#8E6BFF','#3DA9F2'][i % 4], 18, 2.0); }
  }
  /* 0.32.7 블록 매치 배수·연출 최대 확장 — 4·5개 ×2 · 6개 ×4 · 7개 ×8 · 8개 ×16 · 9개 ×32 · 10개 ×64 … 49개 ×2^45
     개수마다 광선·반짝이·색종이·동전·번개·진동·배지가 단계적으로 화려해지고, 연출은 지우지 않고 겹쳐 쌓인다 (판 흔들림·노란 테두리 없음) */
  function luxMatch(pl) {
    const b = boardEl(); if (!b || window.AT_FAST_PANG || pl.bestCount < 4) return;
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
    if (tier >= 2) { lightning(); setTimeout(() => { confettiRain(80); goldShower(); }, 220); }
    if (tier >= 3) { setTimeout(() => { lightning(); confettiRain(100); goldShower(); sndFanfare(); }, 460); }
    if (tier >= 4) { setTimeout(() => { lightning(); lightning(); confettiRain(110); goldShower(); sndFanfare(); }, 700); }
    if (tier >= 5) { setTimeout(() => { lightning(); confettiRain(120); goldShower(); goldShower(); sndFanfare(); }, 940); }
    if (tier >= 6) { setTimeout(() => { lightning(); lightning(); confettiRain(140); goldShower(); sndFanfare(); }, 1180); setTimeout(() => { confettiRain(140); goldShower(); }, 1420); }
    try { if (navigator.vibrate) navigator.vibrate([[30, 35, 60], [35, 40, 55, 40, 90], [40, 40, 70, 40, 110], [50, 40, 80, 40, 140, 40, 180], [55, 40, 90, 40, 150, 40, 200], [60, 40, 100, 40, 170, 40, 230], [70, 40, 120, 40, 200, 40, 280]][tier]); } catch (e) { /* 진동 없음 */ }
  }
  /* 시간 보너스: 즉시 가산 + 타이머 바 반짝임 + 숫자 카운트업 + "+N초" 표시 */
  function addTime(game, msAdd, label) {
    if (msAdd <= 0) return;
    const before = Math.max(0, game.left);
    game.left += msAdd; game.timeCap = Math.max(game.timeCap, game.left);
    game.dispLeft = before; game.dispRate = Math.max(18, msAdd / 600);
    if (G !== game) return;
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
    m.forEach(c => { const el = G.els.get(G.g[c[0]][c[1]].id); if (el) el.classList.add('is-hint'); });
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
      fxBurst(n.r, n.c, it.color, 18, 1.3);
    }, 90 + i * 120)); /* 0.33.7 빠른 채움에 맞춤 */
  }
  /* 아이템 발동 대형 배너 — 이름+효과를 한눈에 */
  function itemBanner(it) {
    const b = boardEl(); if (!b || window.AT_FAST_PANG) return;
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
      if (chain >= 3) addTime(game, (chain - 1) * 1000, chain + '연쇄 콤보');   // 3연쇄부터 시간 추가 (3연쇄 +2초, 4연쇄 +3초…)
      game.score += gain; game.cleared += pl.clear.length;
      game.collect = game.collect || [0,0,0,0,0,0];
      game.gauge = Math.min(100, (game.gauge || 0) + (pl.clear.length * 1.5 + chain * 3 + (pl.bestCount >= 4 ? Math.min(52, 9 + (pl.bestCount - 4) * 5) : 0)) * feverRate(game.stage) /* 무한모드 stage=999라 피버 충전도 999와 동일 */); /* 0.35.6 스테이지 오를수록 피버 충전 감소(유지 12초 동일) */
      if (game.gauge >= 100 && Date.now() >= (game.feverUntil || 0)) {
        game.gauge = 0; game.feverUntil = Date.now() + 12000; /* 0.35.5 피버 유지 10초→12초 */
        if (G === game) { banner('🔥 피버 게이지 MAX!', '12초 동안 점수 ×3 · 프리즘 글로우', 'is-stage'); feverFx(); sndFanfare(); }
      }
      checkAch(game, chain, pl);
      pl.clear.forEach(c => { const t = game.g[c[0]][c[1]]; if (t && !isItemTile(t)) game.collect[t.k]++; });
      collectItems(game, pl.clear);
      if (G === game) {
        const mid = pl.clear[Math.floor(pl.clear.length / 2)] || rs[0].cells[1];
        float(mid[0], mid[1], '+' + fmt(gain) + (pl.bestCount >= 4 ? ' ×' + fmt(pl.bestMult) : ''), pl.bestCount >= 4 ? 'is-lux' : chain >= 3 ? 'is-big' : ''); comboBadge(chain); luxMatch(pl); hud();
        sndPop(chain); sndAnimal(pl.groups[0] ? pl.groups[0].k : 0);
        if (chain >= 2 || pl.bestCount >= 4) speech(pl.groups[0] ? pl.groups[0].k : 0, chain, pl.bestCount);
        if (chain === 3 || chain === 5 || chain === 7) { banner(chain + '연쇄 대박!', '점수 ×' + Math.pow(2, chain - 1) + ' · 시간 보너스', 'is-stage'); sndFanfare(); confettiRain(chain >= 5 ? 90 : 55); }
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
      await sleep(pl.bestCount >= 4 ? Math.min(1150, 360 + (pl.bestCount - 4) * 110) : 260);   // 0.33.5 터짐 약간 슬로우 — 럭셔리 연출을 볼 시간 (개수 많을수록 길게)
      pl.clear.forEach(c => { const t = game.g[c[0]][c[1]]; if (!t) return; const el = game.els && game.els.get(t.id); if (el) { el.remove(); game.els.delete(t.id); } game.g[c[0]][c[1]] = null; });
      const born = settle(game.g, DIFFS[game.diff].kinds);
      seedItems(game, born); itemSpawnFx(game, born);
      if (G === game) {
        const b = boardEl();
        if (b) { const frag = document.createDocumentFragment(); born.forEach(n => { const el = tileEl(n.t); place(el, n.from, n.c); frag.appendChild(el); game.els.set(n.t.id, el); }); b.appendChild(frag); } /* 0.33.3 fragment·리플로우 제거 */
        game.g.forEach((row, r) => row.forEach((t, c) => { const el = game.els.get(t.id); if (el) place(el, r, c); }));
      }
      await sleep(80); /* 0.33.7 캐릭터 차는 속도 최대한 빠르게 — 낙하 전환 .10s에 맞춤 */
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
    /* 0.35.4 동시에 2개 이상 터질 때: 폭발·줄삭제에 휩쓸린 특수타일(↔↕💥)도
       버려지지 않고 연쇄 발동하고, 휩쓸린 아이템은 전부 itemQ로 모아 발동한다 */
    const uniq = [], seen = new Set(), spSeen = new Set(), queue = (cells || []).slice();
    while (queue.length) {
      const c = queue.pop();
      if (!c || c[0] < 0 || c[0] >= SIZE || c[1] < 0 || c[1] >= SIZE) continue;
      const k = c[0] * SIZE + c[1]; if (seen.has(k)) continue;
      const t = game.g[c[0]][c[1]]; if (!t) continue;
      seen.add(k); uniq.push(c);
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
    await sleep(280); /* 0.33.5 터짐 약간 슬로우 */
    uniq.forEach(c => { const t = game.g[c[0]][c[1]]; if (!t) return; const el = game.els && game.els.get(t.id); if (el) { el.remove(); game.els.delete(t.id); } game.g[c[0]][c[1]] = null; });
    const born = settle(game.g, DIFFS[game.diff].kinds);
    seedItems(game, born); itemSpawnFx(game, born);
    if (G === game) {
      const b = boardEl();
      if (b) { const frag = document.createDocumentFragment(); born.forEach(n => { const el = tileEl(n.t); place(el, n.from, n.c); frag.appendChild(el); game.els.set(n.t.id, el); }); b.appendChild(frag); } /* 0.33.3 fragment·리플로우 제거 */
      game.g.forEach((row, r) => row.forEach((t, c) => { const el = game.els.get(t.id); if (el) place(el, r, c); }));
    }
    await sleep(80); /* 0.33.7 캐릭터 차는 속도 최대한 빠르게 — 낙하 전환 .10s에 맞춤 */
  }

  /* 아이템 발동 럭셔리 연출 — 황금 광선·반짝이·색종이·동전·진동 (유한 애니메이션, 떨림 없음) */
  function luxItemFx(game, got, it) {
    const b = boardEl(); if (!b || G !== game || window.AT_FAST_PANG) return;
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
    fxRing(got.r, got.c, '#FFD700'); setTimeout(() => fxRing(got.r, got.c, it.color), 120); setTimeout(() => fxRing(got.r, got.c, '#fff'), 240);
    fxBurst(got.r, got.c, it.color, 30, 2); fxBurst(got.r, got.c, '#FFD700', 20, 1.7); fxBurst(got.r, got.c, '#fff', 10, 1.3); /* 0.33.3 입자 절감 */
    if (got.item === 'gold' || got.item === 'rainbow' || got.item === 'fever') { confettiRain(90); goldShower(); }
    else if (got.item === 'bomb' || got.item === 'cross') { lightning(); confettiRain(60); }
    else confettiRain(36);
    try { if (navigator.vibrate) navigator.vibrate([25, 30, 45]); } catch (e) { /* 진동 없음 */ }
  }
  async function applyItem(game, got) {
    const it = ITEMS[got.item]; if (!it) return;
    game.itemsGot++;
    if (G === game) { itemBanner(it); float(got.r, got.c, it.badge + ' ' + it.name + '!', 'is-item'); itemPop(got.r, got.c, it); fxRing(got.r, got.c, it.color); setTimeout(() => fxRing(got.r, got.c, '#fff'), 110); fxBurst(got.r, got.c, it.color, 30, 2.0); fxBurst(got.r, got.c, '#FFD27A', 16, 1.5); fxBurst(got.r, got.c, '#FF9DE2', 12, 1.8); /* 0.33.3 중복 폭발 통합 */ sndItem(got.item); luxItemFx(game, got, it); }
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
game.freezeUntil = Math.max(game.freezeUntil, Date.now()) + 6000;   /* 무한모드도 999와 동일하게 6초 시간 정지 */
    } else if (got.item === 'shuffle') {
      shuffle(game.g, DIFFS[game.diff].kinds);
      if (G === game) { mount(); setTimeout(hint, 350); }
      await sleep(160);
    } else if (got.item === 'magnet') {
      const count = {}; let bestK = 0, bestN = -1;
      game.g.forEach(row => row.forEach(t => { if (t && !isItemTile(t)) { count[t.k] = (count[t.k] || 0) + 1; if (count[t.k] > bestN) { bestN = count[t.k]; bestK = t.k; } } }));
      const cells = [];
      game.g.forEach((row, r) => row.forEach((t, c) => { if (t && !isItemTile(t) && t.k === bestK) cells.push([r, c]); }));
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
    } else if (got.item === 'rainbow') {
      const k = rnd(DIFFS[game.diff].kinds), cells = [];
      game.g.forEach((row, r) => row.forEach((t, c) => { if (t && !isItemTile(t) && t.k === k) cells.push([r, c]); }));
      if (G === game) { lightning(); banner('🌈 무지개!', EMOJI[k] + ' ' + NAME[k] + ' 전부 수집', 'is-stage'); confettiRain(80); }
      await clearCells(game, cells, '🌈 ' + NAME[k], COLOR[k]);
      await resolve(game, null);
    } else if (got.item === 'gold') {
      game.score += 5000;
      if (G === game) { banner('👑 황금왕관 +5,000점!', '황금 샤워가 쏟아져요', 'is-stage'); goldShower(); sndFanfare(); }
    } else if (got.item === 'fever') {
      game.feverUntil = Math.max(game.feverUntil || 0, Date.now()) + 12000; /* 0.35.5 피버 아이템도 12초 */
      if (G === game) { banner('🔥 피버 타임!', '12초 동안 점수 ×3', 'is-stage'); feverFx(); }
    } else if (got.item === 'cross') {
      beam(got.r, got.c, 'row'); beam(got.r, got.c, 'col');
      const cells = [];
      for (let i = 0; i < SIZE; i++) { cells.push([got.r, i]); cells.push([i, got.c]); }
      await clearCells(game, cells, '✚ 십자', '#E0483C');
      await resolve(game, null);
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
        if (t.item) { game.itemQ.push({ item: t.item, r: r, c: c }); t.item = ''; refreshTile(t); }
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
    if (G === game) { banner(t.sp === 'bomb' ? '💥 대폭발!' : t.sp === 'row' ? '↔ 가로줄 삭제!' : '↕ 세로줄 삭제!', '특수타일 발동', 'is-stage'); shake(true); sndBoom(); }
    await clearCells(game, [[r, c]], t.sp === 'bomb' ? '💥' : t.sp === 'row' ? '↔' : '↕', '#FFD700');
    await resolve(game, null);
  }
  async function drainItemsAndMatches(game) {
    game.itemQ = game.itemQ || []; game.spQ = game.spQ || [];
    for (let guard = 0; guard < 240 && G === game; guard++) {
      harvestPending(game);
      let did = false;
      while (game.itemQ.length && G === game) {
        did = true;
        /* 아이템 하나가 오류나도 나머지는 전부 발동 — 중복 사용 보장 */
        try { await applyItem(game, game.itemQ.shift()); } catch (err) { /* 다음 아이템 계속 */ }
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
    const old = b.querySelector('.pg-clear'); if (old) old.remove();
    const el = document.createElement('div');
    el.className = 'pg-clear' + (pend.boss ? ' is-boss' : '');
    let confetti = '', stars = '';
    for (let i = 0; i < 70; i++) confetti /* 0.35.2 */ += /* 0.33.6 */ '<i style="left:' + (Math.random() * 100).toFixed(1) + '%;background:' + COLOR[rnd(6)] + ';animation-delay:' + (Math.random() * 1.6).toFixed(2) + 's;animation-duration:' + (1.8 + Math.random() * 1.8).toFixed(2) + 's;transform:rotate(' + rnd(360) + 'deg)"></i>';
    for (let i = 0; i < 30; i++) stars /* 0.35.2 */ += /* 0.33.6 */ '<s style="left:' + (Math.random() * 100).toFixed(1) + '%;top:' + (Math.random() * 100).toFixed(1) + '%;animation-delay:' + (Math.random() * 1.4).toFixed(2) + 's">✦</s>';
    let coins = ''; /* 0.35.2 황금 동전 샤워 */
    for (let i = 0; i < 22; i++) coins += '<i style="left:' + (Math.random() * 100).toFixed(1) + '%;animation-delay:' + (Math.random() * 2).toFixed(2) + 's;animation-duration:' + (2 + Math.random() * 1.8).toFixed(2) + 's">' + (i % 4 === 0 ? '👑' : i % 4 === 1 ? '💎' : '🪙') + '</i>';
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
    sndStage(); shake(true);
    try { if (navigator.vibrate) navigator.vibrate([60, 40, 60, 40, 140]); } catch (e) { /* 진동 없어도 진행 */ }
    const boom = () => { if (G !== game || !game.clearWait) return;
      for (let i = 0; i < 6; i++) fxBurst(rnd(SIZE), rnd(SIZE), COLOR[rnd(6)], 30, 2);
      fxRing(3, 3, '#FFD27A'); fxRing(rnd(SIZE), rnd(SIZE), '#fff'); };
    boom(); setTimeout(boom, 380); setTimeout(boom, 820);
    clearInterval(game.clearFx);
    game.clearFx = setInterval(boom, 1500);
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
    for (let i = 0; i < 7; i++) fxBurst(rnd(SIZE), rnd(SIZE), COLOR[rnd(6)], 22, 1.6);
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
    game.busy = true; clearMarks(); clearTimeout(game.hintT);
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
      tone(220, 0.1, 'sine', 0.04);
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
    const got = { item: t.item, r: r, c: c }; t.item = '';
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
      tone(1568, 0.1, 'triangle', 0.06); hud(); } }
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
    const tapGuard = id => { const now = Date.now(); if (now - (lastItemTap.get(id) || 0) < 450) return true; lastItemTap.set(id, now); if (lastItemTap.size > 64) lastItemTap.forEach((v, k) => { if (now - v > 1000) lastItemTap.delete(k); }); return false; };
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
      if (!same) { G.sel = c; const el = G.els.get(G.g[c[0]][c[1]].id); if (el) el.classList.add('is-sel'); }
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
    window.__pgMute = !!p.mute; audio();
    if (!opts.fromClear && !premium(st)) {   /* 무한모드도 999 시작과 같게 하트 1개(999 클리어 자동 진입은 추가 하트 없음) */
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
      starUntil: 0, freezeUntil: 0, feverUntil: 0, gauge: 0, ach: {}, bestCountSeen: 0, dispScore: 0, paused: false, shuffles: 3, collect: [0,0,0,0,0,0], itemQ: [], spQ: [], pendingTaps: [], sinceItem: 14, itemsGot: 0, stageStartAt: Date.now(), stageCombo: 0, dispLeft: null, dispRate: 20, infAutoT: 0
    };
    /* 시작 판에 아이템 2개 미리 심어 재미를 바로 보여 준다 */
    G.g[rnd(SIZE)][rnd(SIZE)].item = 'clock';
    G.g[rnd(SIZE)][rnd(SIZE)].item = ITEM_KEYS[rnd(ITEM_KEYS.length)];
    A().save(); A().render();
    G.iv = setInterval(tick, 100);
    armHint();
    setTimeout(() => { if (playing()) banner(G.mode === 'inf' ? '♾️ 무한 스테이지' : (G.stage % 5 === 0 ? '보스 스테이지 ' : '스테이지 ') + G.stage, G.mode === 'inf' ? '점수 ∞ · 무제한 상승 · 시간 끝나면 랭킹 등록' : '목표 ' + fmt(stageTarget(G.diff, G.stage)) + '점 · ' + DIFFS[G.diff].label, 'is-stage'); }, 350);
  }
  function tick() {
    if (!playing()) return;
    const now = Date.now(), dt = Math.min(1000, Math.max(0, now - G.last)); G.last = now;
    if (G.clearWait) return;   // 클리어 축하 화면 동안 타이머 정지 — 다음 스테이지 클릭시에만 재개
    if (G.paused || document.hidden) return; if (now - (G._sheetAt || 0) > 300) { G._sheetAt = now; G._sheet = !!A().phone.querySelector('.sheet-backdrop, .ad'); } if (G._sheet) return; /* 0.33.6 시트 조회 300ms 캐시 */
    if (!frozen()) G.left -= dt;   /* 무한모드도 999와 같게 시간 감소 */
    if (G.dispLeft != null && G.dispLeft < G.left) G.dispLeft = Math.min(G.left, G.dispLeft + dt * (G.dispRate || 20));
    else G.dispLeft = G.left;
    hud();
    settleRemaining(); /* 0.35.3 남은 3·4개 매치·미발동 아이템 자동 처리 안전망 */
    if (G.left <= 0 && !G.busy) maybeFinish();
  }
  function stopGame() { if (!G) return; clearInterval(G.iv); clearInterval(G.clearFx); clearTimeout(G.hintT); clearTimeout(G.infAutoT); G = null; }
  function maybeFinish() {
    const game = G; if (!game || game.state !== 'play' || game.clearWait) return;   /* 무한모드도 시간 종료 → 목숨 부활·라스트팡 후 랭킹 등록 */
    if (game.admin || game.lives > 0) {                          // 목숨 부활 (관리자 무제한 · 소비자 기본 3 + 아이템 무제한 누적)
      if (!game.admin) game.lives--;
      game.dispLeft = 0; game.dispRate = 34; game.left = 20000; game.timeCap = Math.max(game.timeCap, 20000); game.last = Date.now();
      banner('♥ 목숨 사용!', '20초 더 플레이해요 · 남은 목숨 ' + (game.admin ? lifeLabel(game) + ' 무제한' : game.lives), 'is-life');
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
    sndOver();
    const st = A().state(), p = P(st);
    p.items += game.itemsGot;
    if (game.mode === 'inf') {
      /* 랭킹 등록은 무한모드에서만 — 오로지 점수로만 순위 */
      p.infPlays++;
      game.newBest = game.score > p.infBest && game.score > 0;
      if (game.score > p.infBest) p.infBest = game.score;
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
      cover = '<div class="pg-cover" id="pgCover"><div class="pg-grade">' + grade + '</div><div class="label" style="color:#CFC9F5">' + (infOver ? (G.infNeedMember ? '♾️ 무한 스테이지 종료 · 회원 등록 후 랭킹 등록 가능' : '♾️ 무한 스테이지 종료 · 점수만으로 랭킹 등록 완료') : '시간 끝 · 스테이지 ' + G.stage + '까지') + '</div><div class="num num--xl" id="pgFinal">' + fmt(G.score) + '</div>' +
        (infOver
          ? (G.infNeedMember ? '<div class="cap">랭킹 등록은 회원 등록 시에만 가능해요. 점수는 보관 중이며, 광장 이름을 등록하면 회원끼리 공유되는 랭킹에 자동 등록돼요.</div><button class="btn btn--primary btn--sm" data-act="sn-nick">회원 등록하고 랭킹 등록</button>'
            : G.infRankPos ? '<span class="pill pill--gold">' + ic('trophy', 'ic--xs') + ' 무한모드 랭킹 ' + G.infRankPos + '위 등록</span>' : '<div class="cap">무한모드 최고 ' + fmt(p.infBest) + '점</div>') +
            (G.newBest ? '<span class="pill pill--gold">새 무한모드 최고 기록</span>' : '')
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
          : '<button class="btn btn--primary" data-act="pg-start">' + ic('play', 'ic--s') + ' 스테이지 ' + (p.selStage || 1) + ' 시작 (하트 1개)</button>') +
        (infUnlocked(st)
          ? '<button class="btn btn--primary" data-act="pg-inf-start">♾️ 무한 스테이지 시작 (999와 동일 · 하트 1개)</button>'
          : '<div class="cap">🔒 스테이지 999 클리어하면 ♾️ 무한 스테이지로 자동 진입해요</div>') +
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
      (play ? '<div class="pg-tools"><button class="btn btn--cosmos btn--sm" data-act="pg-pause">' + (G.paused ? '▶ 재개' : '⏸ 일시정지') + '</button><button class="btn btn--cosmos btn--sm" data-act="pg-sound">' + (p.mute ? '🔇 소리 켜기' : '🔊 소리 끄기') + '</button>' +
        (G.mode === 'inf' ? '<button class="btn btn--primary btn--sm" data-act="pg-inf-end">🏆 종료하고 랭킹 등록</button>' : '') + '</div><p class="cap" style="text-align:center">캐릭터를 밀거나 두 칸을 눌러 바꿔요 · 아이템·특수타일은 누르는 순간 바로 발동 · 연달아 눌러도 대기열로 전부 사용</p>'
        : '<div class="card card--soft" style="gap:6px"><div class="section-head"><span class="cap">지금까지 ' + fmt(p.plays) + '판 · 아이템 ' + fmt(p.items) + '개 획득</span><span class="cap">' + NAME.slice(0, DIFFS[p.diff].kinds).join(' · ') + '</span></div>' +
          '<p class="cap">소비자 기본 목숨 3개·관리자 무제한, 아이템 먹을 때마다 목숨 +1(증가 횟수 무제한, 관리자는 ♥×∞ +N 표시). 블록 매치 점수는 4·5개 ×2, 6개 ×4, 7개 ×8, 8개 ×16, 9개 ×32, 10개 ×64처럼 개수 1개 늘 때마다 곱절이에요 — 판 최대 49개면 ×35,184,372,088,832까지 올라가요. 콤보는 무제한 — 3연쇄부터 시간 추가, 점수는 연쇄마다 곱절(×2·×4·×8…). 스테이지 클리어하면 축하 화면에서 멈추고 다음 스테이지 버튼을 눌러야 넘어가요(+15초, 보스 +25초).</p>' + itemLegend + '</div>') +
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
      '<p class="cap">' + (st.admin ? '관리자 테스트 모드: 999단계 전부 열려 있어요. 원하는 단계를 눌러 바로 시작하세요.' : '잠긴 스테이지는 앞 단계를 클리어하면 열려요.') +  (infUnlocked(st) ? ' 999 옆 ♾️ 무한을 누르면 무한 스테이지가 시작돼요.' : ' 스테이지 999를 클리어하면 999 옆에 ♾️ 무한이 표시되고 무한 스테이지로 자동 진입해요.') + ' 무한모드는 999와 모든 설정이 같고 점수만 무제한이며, 시간이 끝나면 오로지 점수로만 랭킹에 등록돼요. 랭킹 등록은 회원 등록 시에만 가능해요.</p>' +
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
    const p = P(st), R = p.infShared, shared = !!(R && Array.isArray(R.top) && R.top.length);
    const list = shared ? R.top : p.infRank;
    const rows = list.length ? '<div class="list list--card">' + list.map((x, i) => '<div class="pg-rank' + (x.mine ? ' is-me' : '') + '"><span class="no">' + (i + 1) + '</span><span>' + AT.escHtml(x.nick) + (x.mine ? ' (나)' : '') + '</span><span class="pt">' + fmtScore(x.score) + '점</span></div>').join('') + '</div>'
      : '<div class="empty-box">' + ic('trophy') + '<p class="body">' + (R && R.error ? '공유 랭킹을 불러오지 못했어요. 연결되면 모든 회원 점수가 보여요.' : infUnlocked(st) ? '아직 공유 랭킹 기록이 없어요. 첫 랭킹의 주인공이 되어 보세요.' : '스테이지 999를 클리어하면 무한 스테이지와 공유 랭킹이 열려요.') + '</p></div>';
    const pending = p.infQ.length;
    return '<div class="screen">' + appbar({ back: true, title: '모든 회원 무한 랭킹', eyebrow: '알지팡 · 오로지 점수로만 순위' }) +
      '<main class="content" style="gap:12px"><div class="card card--cosmos"><div class="label" style="color:var(--cosmos-muted)">내 무한모드 최고 점수</div><div class="section-head"><span class="num num--lg" style="color:#fff">' + fmtScore(scoreText(p.infBest)) + '점</span>' +
      (infUnlocked(st) ? '<button class="btn btn--primary btn--sm" data-act="pg-inf-start">♾️ 무한모드 시작</button>' : '<span class="pill pill--cosmos">🔒 999 클리어 시 해금</span>') + '</div>' +
      '<div class="cap" style="color:var(--cosmos-muted)">' + (R && R.me ? '공유 랭킹 ' + fmt(R.me.rank) + '위 · ' + fmtScore(R.me.score) + '점 · ' : '') +
      (R && R.total ? '참여 회원 ' + fmt(R.total) + '명 · ' : '') + '무한모드 ' + fmt(p.infPlays) + '판' +
      (pending ? ' · 등록 대기 ' + pending + '건(연결되면 자동 등록)' : '') +
      (p.infHold ? ' · 보관 점수 ' + fmtScore(p.infHold.score) + '점(회원 등록 후 자동 등록)' : '') + '</div>' +
      (memberRegistered(st) ? '<div class="cap" style="color:var(--cosmos-muted)">회원 등록 완료 · 랭킹은 회원끼리 공유돼요 · 랭킹 삭제는 관리자만 가능해요</div>'
        : '<div class="cap" style="color:var(--cosmos-muted)">랭킹 등록은 회원 등록 시에만 가능해요. 광장 이름을 등록하면 보관 점수가 공유 랭킹에 자동 등록돼요.</div><button class="btn btn--primary btn--sm" data-act="sn-nick">회원 등록하기</button>') +
      '</div>' + rows +
      '<p class="cap">모든 회원이 무한 스테이지 점수를 등록하고 함께 보는 공유 랭킹이에요. 회원마다 최고 점수 한 줄만 남고, 순위는 콤보·스테이지·난이도와 관계없이 오로지 점수로만 정해져요. 무한 스테이지는 선택 난이도의 999와 시간·그림 수·아이템 확률·목숨·피버 충전까지 같고 점수만 무제한이에요. 이름은 광장 › 내 이름에서 바꿀 수 있어요. 랭킹 삭제는 관리자만 가능하며 일반 회원은 지울 수 없어요.</p></main></div>';
  };
  let rankFetching = false;
  X.after.pangrank = function () {
    const sync = window.ATSync, s = A().state(), p = P(s);
    if (!sync || !sync.call || rankFetching) return;
    if (p.infShared && !p.infShared.error && !p.infQ.length && Date.now() - (p.infShared.at || 0) < 15000) return;
    rankFetching = true;
    (async () => {
      try {
        if (sync.now) await sync.now();   /* 등록 대기 점수를 먼저 올린다 */
        const r = await sync.call('pang/inftop');
        const st = A().state(), pp = P(st);
        if (r.ok && applySharedRank(st, r.j)) { A().save(); if (st.route === 'pangrank' && A().canRedraw()) A().render(); }
        else if (!pp.infShared) { pp.infShared = { top: [], me: null, total: 0, at: Date.now(), error: true }; A().save(); if (st.route === 'pangrank' && A().canRedraw()) A().render(); }
      } catch (e) {
        const st = A().state(), pp = P(st);
        if (!pp.infShared) { pp.infShared = { top: [], me: null, total: 0, at: Date.now(), error: true }; A().save(); if (st.route === 'pangrank' && A().canRedraw()) A().render(); }
      } finally { rankFetching = false; }
    })();
  };

  Object.assign(X.acts, {
    'pg-start': () => start(),
    'pg-inf-start': () => { if (G && G.clearWait && G.pendingClear && G.pendingClear.cleared >= STAGE_MAX) { enterInfinite(G); return; } if (G && G.state === 'over') stopGame(); if (G && G.clearWait) { clearTimeout(G.infAutoT); clearInterval(G.clearFx); stopGame(); } A().go('pang'); setTimeout(() => start('inf'), 60); },
    'pg-inf-end': () => { if (!G || G.mode !== 'inf' || G.state !== 'play') return;
      const reg = memberRegistered(A().state());
      A().sheet('무한모드를 종료할까요?', reg ? '지금 점수 ' + fmt(G.score) + '점이 오로지 점수만으로 회원 공유 랭킹에 등록돼요.' : '랭킹 등록은 회원 등록 시에만 가능해요. 지금 점수 ' + fmt(G.score) + '점은 보관되며, 광장 이름을 등록하면 자동 등록돼요.', reg ? '종료하고 랭킹 등록' : '종료하고 점수 보관', () => { finish(); }, false); },
    'pg-pause': () => { if (!G) return; G.paused = !G.paused; G.last = Date.now(); banner(G.paused ? '⏸ 일시정지' : '▶ 다시 시작!', G.paused ? '시간이 멈췄어요' : '캐릭터들이 기다렸어요', 'is-stage'); A().render(); if (!G.paused) drainPending(); },
    'pg-sound': () => { const st = A().state(), p = P(st); p.mute = !p.mute; window.__pgMute = !!p.mute; A().save(); A().render(); if (!p.mute) tone(1046, 0.15, 'sine', 0.07); },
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
    'pg-quit': () => { if (G && G.mode === 'inf' && G.state === 'play') { X.acts['pg-inf-end'](); return; }
      A().sheet('게임을 그만둘까요?', '지금 점수는 기록되지 않고, 쓴 하트는 돌아오지 않아요.', '그만두기', () => { stopGame(); A().render(); }, true); },
    'pg-share': () => {
      const p = P(A().state()); if (!p.last) return;
      const txt = p.last.inf ? '알지팡 ♾️ 무한 스테이지 ' + fmt(p.last.score) + '점! 랭킹은 오로지 점수로만 정해져요. 내 무한모드 최고 기록은 ' + fmt(p.infBest) + '점이에요.' : '알지팡 ' + fmt(p.last.score) + '점, 스테이지 ' + (p.last.stage || 1) + '까지! 가장 긴 연쇄 ' + p.last.combo + '. 내 최고 기록은 ' + fmt(p.best) + '점이에요.';
      if (window.ATSns) window.ATSns.compose('game', txt); else A().toast('광장 기능을 불러오지 못했어요', 'info');
    }
  });

  window.ATPang = {
    state: P, queue: st => P(st).q.slice(), ack: (st, ref) => { const p = P(st); p.q = p.q.filter(x => x.ref !== ref); },
    infQueue: st => P(st).infQ.slice(), flushInfHold: flushInfHold, memberRegistered: memberRegistered, ackInf: (st, ref) => { const p = P(st); p.infQ = p.infQ.filter(x => x.ref !== ref); }, applySharedRank: applySharedRank,
    _: { runs: runs, plan: plan, settle: settle, findMove: findMove, newBoard: newBoard, shuffle: shuffle, mk: mk, game: () => G, swap: (a, b) => trySwap(a, b), mount: mount, finish: finish, stageTarget: stageTarget, feverRate: feverRate, DIFFS: DIFFS, ITEMS: ITEMS, SIZE: SIZE, drain: drainItemsAndMatches, clearCells: clearCells, harvestPending: harvestPending, queueTap: queueTap, drainPending: drainPending, resolve: resolve, activateItem: activateItem, settleRemaining: settleRemaining, start: start, startInf: () => start('inf'), enterInfinite: enterInfinite, maybeFinish: maybeFinish, registerInfScore: registerInfScore, flushInfHold: flushInfHold, memberRegistered: memberRegistered, infUnlocked: infUnlocked, STAGE_MAX: STAGE_MAX, finish: finish }
  };
})();
