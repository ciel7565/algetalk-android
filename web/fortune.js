/* 알지톡 운세 별도 페이지 (하단 탭 알지팡 옆) — 오늘의 운세 · 띠별 운세 · 이름 풀이 · 만세력을 한 화면에서 입력하고 함께 본다.
   생년월일은 양력/음력 선택(음력은 윤달 포함) 가능하고, 양력↔음력 변환 결과를 함께 보여 준다.
   모션: 황금 파티클 캔버스 · 3D 틸트 카드 · 카드 플립 · 회전 링 · 스태거 등장 · 점수 바 애니메이션.
   전 기능 무료, 가격/결제 표시 없음. 운세·이름 풀이는 재미와 참고용이며 결과를 보장하지 않는다.
   만세력은 양력으로 변환한 날짜와 절기 근사로 계산해 절기 경계일, 출생 지역 시차에서는 실제와 다를 수 있다. */
(function () {
  'use strict';
  const AT = window.AT, X = window.ATX;
  if (!AT || !X) return;
  const S = AT.screens, ic = AT.ic, esc = AT.escHtml, appbar = AT.appbar, tabbar = AT.tabbar;
  const A = () => window.ATApp;

  function F(st) {
    if (!st.fortune || typeof st.fortune !== 'object') st.fortune = {};
    const f = st.fortune;
    if (typeof f.name !== 'string') f.name = '';
    if (typeof f.birth !== 'string') f.birth = '';
    if (typeof f.time !== 'string') f.time = '';
    if (typeof f.revealed !== 'string') f.revealed = '';
    if (!Number.isInteger(f.zodiac) || f.zodiac < 0 || f.zodiac > 11) f.zodiac = -1;
    if (f.cal !== 'lunar') f.cal = 'solar';   /* 생년월일 입력 기준: solar 양력 / lunar 음력 */
    if (typeof f.leap !== 'boolean') f.leap = false;   /* 음력 윤달 여부 */
    if (typeof f.manDetail !== 'boolean') f.manDetail = false;
    if (typeof f.fortDetail !== 'boolean') f.fortDetail = false;
    if (typeof f.zodiacDetail !== 'boolean') f.zodiacDetail = false;
    if (typeof f.nameDetail !== 'boolean') f.nameDetail = false;
    if (f.gender !== 'm' && f.gender !== 'f') f.gender = '';
    return f;
  }

  /* ---------- 공통 해시 (같은 날·같은 입력이면 항상 같은 결과) ---------- */
  function hash(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) { let s = seed >>> 0 || 1; return () => { s = Math.imul(s ^ (s >>> 15), 2246822519); s ^= s >>> 13; return ((s >>> 0) % 100000) / 100000; }; }
  const pick = (r, arr) => arr[Math.floor(r() * arr.length) % arr.length];

  /* ---------- 오늘의 운세 ---------- */
  const FORTUNE_TEXT = {
    total: ['맑은 기운이 하루를 감싸는 날이에요. 미뤄 둔 일을 시작하면 흐름이 붙어요.',
      '차분히 중심을 잡으면 좋은 소식이 가까이 오는 날이에요.',
      '작은 정성이 큰 결실로 이어지는 날이에요. 마음을 모아 한 가지에 집중해 보세요.',
      '귀인의 도움이 스치는 날이에요. 먼저 건네는 인사가 복을 불러요.',
      '욕심을 내려놓을수록 길이 열리는 날이에요. 가볍게, 그러나 꾸준히 가 보세요.','새벽의 맑은 기운처럼 머리가 맑아지는 날이에요. 중요한 결정에 좋아요.','주변 사람과 호흡이 맞는 날이에요. 함께하면 일이 두 배로 풀려요.','오래 품은 소원이 한 걸음 가까워지는 날이에요. 기록하고 기도해 보세요.','변화의 바람이 부는 날이에요. 익숙함을 조금 내려놓으면 새 길이 보여요.','마음이 고요할수록 복이 모이는 날이에요. 서두르지 마세요.','오늘 만나는 사람이 내일의 인연이 될 수 있어요. 정성껏 대해 보세요.','작은 습관 하나가 운을 바꾸는 날이에요. 물 한 잔, 정리 한 번부터요.'],
    wealth: ['지갑을 여닫는 손끝에 신중함이 필요한 날이에요. 꼭 필요한 것만 고르세요.',
      '작은 수입의 씨앗이 보이는 날이에요. 기록해 두면 다음 기회가 돼요.',
      '나눔이 재물운을 키우는 날이에요. 작은 베풂이 돌아와요.',
      '충동구매만 피하면 재물 흐름이 안정되는 날이에요.','계약·문서에서 돈이 새지 않게 꼼꼼히 확인하면 좋은 날이에요.','저축의 씨앗을 심기 좋은 날이에요. 작은 금액이라도 따로 모아 보세요.','빌려준 돈·미수금을 챙기기 좋은 날이에요. 부드럽게 연락해 보세요.','가격 비교 한 번이 큰 절약이 되는 날이에요.','사업·장사에 손님의 발길이 닿는 날이에요. 친절이 매출이 돼요.','투자보다 공부가 돈이 되는 날이에요. 정보를 모아 두세요.','지출 기록을 적으면 새는 돈이 보이는 날이에요.'],
    love: ['따뜻한 말 한마디가 관계를 빛내는 날이에요.',
      '상대의 이야기를 끝까지 들어 주면 마음이 가까워지는 날이에요.',
      '솔직한 표현이 오해를 푸는 날이에요. 미루지 말고 전해 보세요.',
      '혼자만의 시간도 소중한 날이에요. 나를 돌보는 마음이 인연운을 밝혀요.','가족에게 먼저 안부를 전하면 집안 기운이 따뜻해지는 날이에요.','연인과 추억을 나누기 좋은 날이에요. 사진 한 장을 꺼내 보세요.','새로운 만남에 문이 열리는 날이에요. 모임에 가볍게 나가 보세요.','질투보다 믿음이 사랑을 키우는 날이에요.','상대의 작은 변화를 알아채면 마음이 깊어지는 날이에요.','미안한 마음은 오늘 전하는 게 좋아요. 짧은 문자면 충분해요.','내 매력이 빛나는 날이에요. 단정하게 차려입어 보세요.'],
    health: ['물 한 잔과 가벼운 스트레칭이 하루를 가볍게 하는 날이에요.',
      '무리하지 말고 리듬을 지키면 컨디션이 오르는 날이에요.',
      '따뜻하게 먹고 일찍 쉬면 내일이 더 맑아지는 날이에요.',
      '햇볕 아래 짧은 산책이 기운을 채우는 날이에요.','목·어깨를 풀어 주면 머리가 맑아지는 날이에요.','과식만 피하면 속이 편안한 날이에요. 천천히 씹어 드세요.','잠들기 전 화면을 줄이면 숙면이 오는 날이에요.','허리를 펴고 걷는 자세가 기운을 살리는 날이에요.','따뜻한 물로 손발을 데우면 순환이 좋아지는 날이에요.','카페인을 줄이면 저녁이 편안해지는 날이에요.','검진·예약을 챙기기 좋은 날이에요. 미루지 마세요.'],
    work: ['집중력이 살아나는 날이에요. 어려운 일부터 처리해 보세요.',
      '협업에서 빛나는 날이에요. 의견을 나누면 답이 보여요.',
      '정리 정돈이 일운을 여는 날이에요. 책상부터 맑게 해 보세요.',
      '새로운 시도가 어울리는 날이에요. 작게 시작해 보세요.']
  };
  const LUCKY_COLORS = [['황금빛', '#E9B949','문서·계약 운이 좋은 날이에요. 꼼꼼히 읽고 서명하세요.','공부한 것이 시험·평가에서 빛나는 날이에요.','상사·선배의 조언이 길이 되는 날이에요. 먼저 물어보세요.','반복 업무를 자동화·정리하면 시간이 버는 날이에요.','발표·면접에 자신감이 붙는 날이에요. 목소리를 또렷이 내세요.','동료의 실수를 덮어 주면 신뢰가 쌓이는 날이에요.','마감보다 시작이 중요한 날이에요. 첫 줄부터 써 보세요.'], ['자수정 보라', '#7C5CD6'], ['루비 붉은빛', '#C62F4D'], ['비취 초록', '#2E9E7B'], ['청옥 파랑', '#2F6FD0'], ['진주 흰빛', '#EDE6D6'], ['호박 주황', '#E07B2A'], ['먹빛 검정', '#2B2440']];
  const LUCKY_DIRS = ['동쪽', '서쪽', '남쪽', '북쪽', '동남쪽', '서남쪽', '동북쪽', '서북쪽'];
  const LUCKY_FOODS = ['따뜻한 국물 요리', '노란 과일', '견과류 한 줌', '향긋한 차', '달콤한 떡', '신선한 채소', '구수한 밥상'];
  const CAUTIONS = ['급한 결정은 한 박자 쉬고 내리세요.', '말실수를 조심하면 하루가 편안해요.', '잃어버리기 쉬운 날이니 소지품을 챙기세요.', '무리한 약속은 줄이는 편이 좋아요.', '감정이 앞설 때는 깊이 숨 쉬어 보세요.', '운전·이동 중에는 한 번 더 살피세요.', '빌려주는 돈은 신중히 정하세요.', '건강 신호를 무시하지 마세요. 쉬는 것도 일이에요.', 'SNS에 올리기 전 한 번 더 읽어 보세요.', '날씨에 맞는 옷차림으로 컨디션을 지키세요.', '약속 시간보다 10분 일찍 움직이면 여유가 생겨요.', '감정적인 문자 답장은 잠시 미뤄 두세요.'];
  const TIME_TEXT = { morning: ['아침 기운이 맑아요. 중요한 연락은 오전에 보내 보세요.','아침에 세운 계획이 하루를 이끌어요.','천천히 시작하면 오전이 순조로워요.'], afternoon: ['오후에는 집중력이 오르니 핵심 업무를 배치해 보세요.','점심 뒤 산책이 오후 운을 밝혀요.','오후의 만남에서 좋은 정보가 들어와요.'], evening: ['저녁에는 가족·소중한 사람과 시간을 보내면 복이 쌓여요.','저녁 정리와 감사가 내일 운을 열어요.','밤에는 무리한 결정보다 휴식이 약이에요.'] };
  const MONTH_TEXT = ['이번 달은 씨앗을 심는 달이에요. 시작한 일이 다음 달에 싹을 틔워요.','이번 달은 인연과 협업이 복을 부르는 달이에요.','이번 달은 돈의 흐름을 정리하면 재물이 모이는 달이에요.','이번 달은 건강 리듬을 잡으면 모든 일이 풀리는 달이에요.','이번 달은 배움과 자격이 기회를 여는 달이에요.','이번 달은 집안과 마음의 평안이 복을 부르는 달이에요.'];

  function todayFortune(f) {
    const key = AT.dayKey() + '|' + (f.name || '') + '|' + (f.birth || '') + '|' + (f.cal || 'solar') + (f.leap ? '|leap' : '');
    const r = rng(hash(key));
    const score = () => 58 + Math.floor(r() * 41);           /* 58~98 */
    const cats = [
      ['총운', score(), pick(r, FORTUNE_TEXT.total)],
      ['재물운', score(), pick(r, FORTUNE_TEXT.wealth)],
      ['애정운', score(), pick(r, FORTUNE_TEXT.love)],
      ['건강운', score(), pick(r, FORTUNE_TEXT.health)],
      ['일·학업운', score(), pick(r, FORTUNE_TEXT.work)]
    ];
    const avg = Math.round(cats.reduce((a, c) => a + c[1], 0) / cats.length);
    const grade = avg >= 90 ? '대길' : avg >= 82 ? '길' : avg >= 74 ? '평길' : '평온';
    return { cats, avg, grade, color: pick(r, LUCKY_COLORS), num: 1 + Math.floor(r() * 45),
      dir: pick(r, LUCKY_DIRS), food: pick(r, LUCKY_FOODS), caution: pick(r, CAUTIONS), key };
  }

  /* ---------- 이름 풀이 (획수 · 소리오행) ---------- */
  const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'.split('');
  const JUNG = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ'.split('');
  const JONG = ['', 'ㄱ', 'ㄲ', 'ㄳ', 'ㄴ', 'ㄵ', 'ㄶ', 'ㄷ', 'ㄹ', 'ㄺ', 'ㄻ', 'ㄼ', 'ㄽ', 'ㄾ', 'ㄿ', 'ㅀ', 'ㅁ', 'ㅂ', 'ㅄ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
  const STROKE_C = { 'ㄱ': 2, 'ㄴ': 2, 'ㄷ': 3, 'ㄹ': 5, 'ㅁ': 4, 'ㅂ': 4, 'ㅅ': 2, 'ㅇ': 1, 'ㅈ': 3, 'ㅊ': 4, 'ㅋ': 3, 'ㅌ': 4, 'ㅍ': 4, 'ㅎ': 3,
    'ㄲ': 4, 'ㄸ': 6, 'ㅃ': 8, 'ㅆ': 4, 'ㅉ': 6, 'ㄳ': 4, 'ㄵ': 5, 'ㄶ': 5, 'ㄺ': 7, 'ㄻ': 9, 'ㄼ': 9, 'ㄽ': 7, 'ㄾ': 9, 'ㄿ': 9, 'ㅀ': 8, 'ㅄ': 6 };
  const STROKE_V = { 'ㅏ': 2, 'ㅐ': 3, 'ㅑ': 3, 'ㅒ': 4, 'ㅓ': 2, 'ㅔ': 3, 'ㅕ': 3, 'ㅖ': 4, 'ㅗ': 2, 'ㅛ': 3, 'ㅜ': 2, 'ㅠ': 3, 'ㅡ': 1, 'ㅣ': 1, 'ㅘ': 4, 'ㅙ': 5, 'ㅚ': 3, 'ㅝ': 4, 'ㅞ': 5, 'ㅟ': 4, 'ㅢ': 2 };
  const EL_OF = { 'ㄱ': '목', 'ㅋ': '목', 'ㄲ': '목', 'ㄴ': '화', 'ㄷ': '화', 'ㄹ': '화', 'ㅌ': '화', 'ㄸ': '화', 'ㅇ': '토', 'ㅎ': '토',
    'ㅅ': '금', 'ㅈ': '금', 'ㅊ': '금', 'ㅆ': '금', 'ㅉ': '금', 'ㅁ': '수', 'ㅂ': '수', 'ㅍ': '수', 'ㅃ': '수' };
  const GOOD81 = [1, 3, 5, 6, 7, 8, 11, 13, 15, 16, 17, 18, 21, 23, 24, 25, 29, 31, 32, 33, 35, 37, 38, 39, 41, 45, 47, 48, 52, 57, 61, 63, 65, 67, 68, 81];
  function splitSyl(ch) {
    const c = ch.charCodeAt(0) - 0xAC00;
    if (c < 0 || c > 11171) return null;
    return { ch, cho: CHO[Math.floor(c / 588)], jung: JUNG[Math.floor((c % 588) / 28)], jong: JONG[c % 28] };
  }
  function nameReading(name) {
    const clean = String(name || '').replace(/[^가-힣]/g, '').slice(0, 5);
    if (clean.length < 2) return null;
    const parts = clean.split('').map(splitSyl).filter(Boolean);
    if (parts.length !== clean.length) return null;
    const per = parts.map(p => ({ ch: p.ch, cho: p.cho, el: EL_OF[p.cho] || '토',
      strokes: (STROKE_C[p.cho] || 0) + (STROKE_V[p.jung] || 0) + (p.jong ? (STROKE_C[p.jong] || 0) : 0) }));
    const total = per.reduce((a, p) => a + p.strokes, 0);
    const suri = ((total - 1) % 81) + 1;
    const good = GOOD81.indexOf(suri) >= 0;
    let flow = null;
    if (window.ATName && window.ATName.splitName && window.ATName.analyze) {
      const sp = window.ATName.splitName(clean);
      if (sp) { const r = window.ATName.analyze(sp.sur, sp.given); if (r) flow = r; }
    }
    const els = {}; per.forEach(p => { els[p.el] = (els[p.el] || 0) + 1; });
    return { clean, per, total, suri, good, flow, els };
  }


  /* ---------- 양력 · 음력 변환 (기기 내장 한국 달력 단기/dangi) ---------- */
  let lunarFmt = null, lunarFmtTried = false;
  function getLunarFmt() {
    if (lunarFmtTried) return lunarFmt;
    lunarFmtTried = true;
    for (const cal of ['dangi', 'chinese']) {
      try {
        const fmt = new Intl.DateTimeFormat('en-u-ca-' + cal, { year: 'numeric', month: 'numeric', day: 'numeric' });
        const parts = fmt.formatToParts(new Date(2024, 1, 10));
        if (parts.some(x => x.type === 'relatedYear')) { lunarFmt = fmt; return fmt; }
      } catch (e) { /* 다음 달력 시도 */ }
    }
    return null;
  }
  const pad2 = n => String(n).padStart(2, '0');
  const ymd = (y, m, d) => y + '-' + pad2(m) + '-' + pad2(d);
  function parseYmd(str) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(str || '');
    if (!m) return null;
    const y = +m[1], mo = +m[2], d = +m[3];
    if (y < 1900 || y > 2100 || mo < 1 || mo > 12 || d < 1 || d > 31) return null;
    return { y, m: mo, d };
  }
  /* 양력 날짜(Date) → 음력 {y,m,d,leap} */
  function solarToLunar(date) {
    const fmt = getLunarFmt();
    if (!fmt || !date || isNaN(date)) return null;
    let y = 0, m = 0, d = 0, leap = false;
    fmt.formatToParts(date).forEach(x => {
      if (x.type === 'relatedYear') y = parseInt(x.value, 10);
      else if (x.type === 'month') { leap = /bis|윤/.test(x.value); m = parseInt(x.value, 10); }
      else if (x.type === 'day') d = parseInt(x.value, 10);
    });
    return (y && m && d) ? { y, m, d, leap } : null;
  }
  /* 음력 {y,m,d,leap} → 양력 'YYYY-MM-DD' (해당 음력 연도 범위에서 탐색) */
  function lunarToSolar(lun) {
    if (!lun || !getLunarFmt()) return null;
    const start = new Date(lun.y, 0, 1);
    for (let i = 0; i < 430; i++) {
      const dt = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
      const l = solarToLunar(dt);
      if (l && l.y === lun.y && l.m === lun.m && l.d === lun.d && l.leap === !!lun.leap)
        return ymd(dt.getFullYear(), dt.getMonth() + 1, dt.getDate());
    }
    return null;
  }
  const fmtSolar = str => { const v = parseYmd(str); return v ? v.y + '년 ' + v.m + '월 ' + v.d + '일' : ''; };
  const fmtLunar = l => l ? l.y + '년 ' + (l.leap ? '윤' : '') + l.m + '월 ' + l.d + '일' : '';

  /* ---------- 생년월일 쉬운 선택 (년·월·일 드롭다운 + 빠른 연도) ---------- */
  const THIS_YEAR = new Date().getFullYear();
  const daysInMonth = (y, m, cal) => cal === 'lunar' ? 30 : (y && m ? new Date(y, m, 0).getDate() : 31);
  function birthPickerHtml(f) {
    const v = parseYmd(f.birth) || { y: 0, m: 0, d: 0 };
    const maxDay = daysInMonth(v.y, v.m, f.cal);
    let years = '<option value="">년</option>';
    for (let y = THIS_YEAR; y >= 1900; y--) years += '<option value="' + y + '"' + (y === v.y ? ' selected' : '') + '>' + y + '년</option>';
    let months = '<option value="">월</option>';
    for (let m = 1; m <= 12; m++) months += '<option value="' + m + '"' + (m === v.m ? ' selected' : '') + '>' + m + '월</option>';
    let days = '<option value="">일</option>';
    for (let d = 1; d <= maxDay; d++) days += '<option value="' + d + '"' + (d === v.d ? ' selected' : '') + '>' + d + '일</option>';
    const decades = [1950, 1960, 1970, 1980, 1990, 2000, 2010, 2020].map(dec =>
      '<button type="button" class="ft-decade' + (v.y >= dec && v.y < dec + 10 ? ' is-on' : '') + '" data-act="ft-decade" data-id="' + dec + '">' + dec + '년대</button>').join('');
    return '<div class="ft-birthpick"><span class="ft-cal-label">생년월일 (' + (f.cal === 'lunar' ? '음력' + (f.leap ? ' 윤달' : '') : '양력') + ') — 눌러서 고르세요</span>' +
      '<div class="ft-ymd"><select id="ftBirthY" aria-label="태어난 해">' + years + '</select>' +
      '<select id="ftBirthM" aria-label="태어난 달">' + months + '</select>' +
      '<select id="ftBirthD" aria-label="태어난 날">' + days + '</select></div>' +
      '<div class="ft-decades" aria-label="빠른 연도 선택">' + decades + '</div></div>';
  }
  /* ---------- 태어난 시 쉬운 선택 (12시진) ---------- */
  const SIJEON = [
    ['자시', '子', '밤 11시~새벽 1시', '00:00'], ['축시', '丑', '새벽 1~3시', '02:00'],
    ['인시', '寅', '새벽 3~5시', '04:00'], ['묘시', '卯', '아침 5~7시', '06:00'],
    ['진시', '辰', '아침 7~9시', '08:00'], ['사시', '巳', '오전 9~11시', '10:00'],
    ['오시', '午', '낮 11시~오후 1시', '12:00'], ['미시', '未', '오후 1~3시', '14:00'],
    ['신시', '申', '오후 3~5시', '16:00'], ['유시', '酉', '저녁 5~7시', '18:00'],
    ['술시', '戌', '저녁 7~9시', '20:00'], ['해시', '亥', '밤 9~11시', '22:00']];
  function sijeonIndex(time) {
    const m = /^(\d{1,2}):(\d{2})$/.exec(time || '');
    return m && +m[1] <= 23 ? Math.floor(((+m[1] + 1) % 24) / 2) : -1;
  }
  function sijeonHtml(f) {
    const sel = sijeonIndex(f.time);
    return '<div class="ft-birthpick"><span class="ft-cal-label">태어난 시 (선택) — 12시진에서 눌러서 고르세요</span>' +
      '<div class="ft-sijeon">' +
      '<button type="button" class="ft-sijeon-btn ft-sijeon-btn--unknown' + (sel < 0 ? ' is-on' : '') + '" data-act="ft-sijeon" data-id="-1" aria-pressed="' + (sel < 0) + '"><b>모름</b><small>시주 없이 보기</small></button>' +
      SIJEON.map((sj, i) => '<button type="button" class="ft-sijeon-btn' + (i === sel ? ' is-on' : '') + '" data-act="ft-sijeon" data-id="' + i + '" aria-pressed="' + (i === sel) + '"><b>' + sj[1] + ' ' + sj[0] + '</b><small>' + sj[2] + '</small></button>').join('') +
      '</div>' + (sel >= 0 ? '<p class="cap">선택: ' + SIJEON[sel][0] + '(' + SIJEON[sel][1] + ') · ' + SIJEON[sel][2] + ' — 만세력 시주에 반영돼요.</p>' : '') + '</div>';
  }
  /* 입력 생년월일(양력/음력)을 양력·음력 양쪽으로 풀어 준다 */
  function resolveBirth(f) {
    const v = parseYmd(f.birth);
    if (!v) return null;
    if (f.cal === 'lunar') {
      const lun = { y: v.y, m: v.m, d: v.d, leap: !!f.leap };
      const solar = lunarToSolar(lun);
      return solar ? { solar, lunar: lun, inputCal: 'lunar' } : null;
    }
    const solar = ymd(v.y, v.m, v.d);
    const dt = new Date(v.y, v.m - 1, v.d);
    if (dt.getFullYear() !== v.y || dt.getMonth() !== v.m - 1 || dt.getDate() !== v.d) return null;
    return { solar, lunar: solarToLunar(dt), inputCal: 'solar' };
  }

  /* ---------- 만세력 (양력 변환일·절기 근사) ---------- */
  const STEMS = ['갑', '을', '병', '정', '무', '기', '경', '신', '임', '계'];
  const STEM_H = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
  const BRANCHES = ['자', '축', '인', '묘', '진', '사', '오', '미', '신', '유', '술', '해'];
  const BRANCH_H = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
  const ANIMALS = ['쥐', '소', '호랑이', '토끼', '용', '뱀', '말', '양', '원숭이', '닭', '개', '돼지'];
  const STEM_EL = ['목', '목', '화', '화', '토', '토', '금', '금', '수', '수'];
  const BRANCH_EL = ['수', '토', '목', '목', '토', '화', '화', '토', '금', '금', '토', '수'];
  const EL_H = { '목': '木', '화': '火', '토': '土', '금': '金', '수': '水' };
  const EL_DESC = { '목': '자라나고 뻗어 가는 기운', '화': '밝히고 드러내는 기운', '토': '품고 다지는 기운', '금': '다듬고 결실 맺는 기운', '수': '흐르고 지혜롭게 모으는 기운' };
  /* 절기 근사 경계: [월, 일, 월지 인덱스] — 인월(2/4 입춘)부터 */
  const TERMS = [[1, 6, 1], [2, 4, 2], [3, 6, 3], [4, 5, 4], [5, 6, 5], [6, 6, 6], [7, 7, 7], [8, 8, 8], [9, 8, 9], [10, 8, 10], [11, 7, 11], [12, 7, 0]];
  function jdn(y, m, d) { const a = Math.floor((14 - m) / 12), yy = y + 4800 - a, mm = m + 12 * a - 3;
    return d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045; }
  function manseryeok(birth, time) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(birth || '');
    if (!m) return null;
    const y = +m[1], mo = +m[2], d = +m[3];
    if (y < 1900 || y > 2100 || mo < 1 || mo > 12 || d < 1 || d > 31) return null;
    const beforeLichun = mo < 2 || (mo === 2 && d < 4);
    const yYear = beforeLichun ? y - 1 : y;
    const yStem = ((yYear - 4) % 10 + 10) % 10, yBranch = ((yYear - 4) % 12 + 12) % 12;
    let mBranch = 0; /* 자월 기본 (12/7~1/5) */
    for (const t of TERMS) { if (mo > t[0] || (mo === t[0] && d >= t[1])) mBranch = t[2]; }
    const mOffset = ((mBranch - 2) % 12 + 12) % 12;
    const mStem = ((yStem % 5) * 2 + 2 + mOffset) % 10;
    const dayIdx = ((jdn(y, mo, d) + 49) % 60 + 60) % 60;
    const dStem = dayIdx % 10, dBranch = dayIdx % 12;
    let hour = null;
    const tm = /^(\d{1,2}):(\d{2})$/.exec(time || '');
    if (tm && +tm[1] <= 23) {
      const hb = Math.floor(((+tm[1] + 1) % 24) / 2);
      hour = { stem: ((dStem % 5) * 2 + hb) % 10, branch: hb };
    }
    const pillars = [
      { label: '년주', sub: '뿌리·조상', stem: yStem, branch: yBranch },
      { label: '월주', sub: '사회·부모', stem: mStem, branch: mBranch },
      { label: '일주', sub: '나 자신', stem: dStem, branch: dBranch }
    ];
    if (hour) pillars.push({ label: '시주', sub: '자식·말년', stem: hour.stem, branch: hour.branch });
    const els = { '목': 0, '화': 0, '토': 0, '금': 0, '수': 0 };
    pillars.forEach(p => { els[STEM_EL[p.stem]]++; els[BRANCH_EL[p.branch]]++; });
    const now = new Date();
    const age = now.getFullYear() - y - ((now.getMonth() + 1 < mo || (now.getMonth() + 1 === mo && now.getDate() < d)) ? 1 : 0);
    const thisYearStem = ((now.getFullYear() - 4) % 10 + 10) % 10, thisYearBranch = ((now.getFullYear() - 4) % 12 + 12) % 12;
    return { pillars, els, animal: ANIMALS[yBranch], yStem, yBranch, dStem, age,
      yearName: STEMS[yStem] + BRANCHES[yBranch], thisYear: STEMS[thisYearStem] + BRANCHES[thisYearBranch] + '년' };
  }



  /* ---------- 만세력 자세히 보기: 십성·지장간·12운성·합충형파해·신살·대운/세운/월운 ---------- */
  const STEM_YY = [1,0,1,0,1,0,1,0,1,0]; /* 1 양 0 음 */
  const EL_ORDER = ['목','화','토','금','수'];
  const JIJANGGAN = [[9],[5,7,9],[4,2,0],[1],[1,9,4],[4,6,2],[2,5,3],[3,1,5],[4,8,6],[7],[6,3,4],[4,0,8]];
  const SIPSIN_DESC = {'비견':'나와 같은 기운, 동료·경쟁·자립','겁재':'나와 같지만 다른 결, 승부·추진','식신':'내가 낳는 기운, 표현·먹복·여유','상관':'재능과 표현, 변화·자유','편재':'움직이는 재물, 사업·기회','정재':'꾸준한 재물, 성실·관리','편관':'압박과 도전, 권위·결단','정관':'명예와 질서, 직장·신뢰','편인':'독특한 지혜, 직감·연구','정인':'배움과 보호, 문서·어머니'};
  function sipsin(dayStem, targetStem) {
    const d = EL_ORDER.indexOf(STEM_EL[dayStem]), t = EL_ORDER.indexOf(STEM_EL[targetStem]);
    const same = STEM_YY[dayStem] === STEM_YY[targetStem];
    if (d === t) return same ? '비견' : '겁재';
    if ((d + 1) % 5 === t) return same ? '식신' : '상관';
    if ((d + 2) % 5 === t) return same ? '편재' : '정재';
    if ((t + 2) % 5 === d) return same ? '편관' : '정관';
    return same ? '편인' : '정인';
  }
  const UNSUNG = ['장생','목욕','관대','건록','제왕','쇠','병','사','묘','절','태','양'];
  const UNSUNG_START = [11,6,2,9,2,9,5,0,8,3];
  function unsung(stem, branch) {
    const start = UNSUNG_START[stem];
    const idx = STEM_YY[stem] ? ((branch - start) % 12 + 12) % 12 : ((start - branch) % 12 + 12) % 12;
    return UNSUNG[idx];
  }
  const NAPEUM = ['해중금','노중화','대림목','노방토','검봉금','산두화','간하수','성두토','백랍금','양류목','천중수','옥상토','벽력화','송백목','장류수','사중금','산하화','평지목','벽상토','금박금','복등화','천하수','대역토','차천금','상자목','대계수','사중토','천상화','석류목','대해수'];
  const STEM_COMBINE = [[0,5,'갑기합 토'],[1,6,'을경합 금'],[2,7,'병신합 수'],[3,8,'정임합 목'],[4,9,'무계합 화']];
  const BR_COMBINE = [[0,1,'자축합 토'],[2,11,'인해합 목'],[3,10,'묘술합 화'],[4,9,'진유합 금'],[5,8,'사신합 수'],[6,7,'오미합 화']];
  const BR_TRIPLE = [[8,0,4,'신자진 수국'],[11,3,7,'해묘미 목국'],[2,6,10,'인오술 화국'],[5,9,1,'사유축 금국']];
  const BR_CLASH = [[0,6,'자오충'],[1,7,'축미충'],[2,8,'인신충'],[3,9,'묘유충'],[4,10,'진술충'],[5,11,'사해충']];
  const BR_PUNISH = [[2,5,8,'인사신 삼형'],[1,10,7,'축술미 삼형'],[0,3,'자묘형']];
  const BR_BREAK = [[0,9,'자유파'],[6,3,'오묘파'],[4,1,'진축파'],[10,7,'술미파'],[2,11,'인해파'],[5,8,'사신파']];
  const BR_HARM = [[0,7,'자미해'],[1,6,'축오해'],[2,5,'인사해'],[3,4,'묘진해'],[8,11,'신해해'],[9,10,'유술해']];
  function relations(man) {
    const stems = man.pillars.map(p => p.stem), branches = man.pillars.map(p => p.branch);
    const out = [];
    const pair = (list, vals, kind) => list.forEach(r => { if (vals.includes(r[0]) && vals.includes(r[1])) out.push(kind + ' ' + r[2]); });
    pair(STEM_COMBINE, stems, '천간합'); pair(BR_COMBINE, branches, '지지육합');
    BR_TRIPLE.forEach(r => { const n = r.slice(0,3).filter(b => branches.includes(b)).length; if (n === 3) out.push('삼합 ' + r[3]); else if (n === 2) out.push('반합 기운 ' + r[3]); });
    pair(BR_CLASH, branches, '충'); pair(BR_BREAK, branches, '파'); pair(BR_HARM, branches, '해');
    BR_PUNISH.forEach(r => { const vals = r.slice(0, -1); if (vals.every(b => branches.includes(b))) out.push('형 ' + r[r.length - 1]); });
    [4,6,9,11].forEach(b => { if (branches.filter(x => x === b).length >= 2) out.push('자형 ' + BRANCHES[b] + BRANCHES[b] + '형'); });
    return out;
  }
  function sinsal(man) {
    const out = [], branches = man.pillars.map(p => p.branch);
    const base = [man.yBranch, man.pillars[2].branch];
    const grp = b => [8,0,4].includes(b) ? 0 : [11,3,7].includes(b) ? 1 : [2,6,10].includes(b) ? 2 : 3;
    const dohwa = [9,0,3,6], yeokma = [2,5,8,11], hwagae = [4,7,10,1];
    base.forEach(b => {
      if (branches.includes(dohwa[grp(b)])) out.push('도화살(인기·매력)');
      if (branches.includes(yeokma[grp(b)])) out.push('역마살(이동·변화)');
      if (branches.includes(hwagae[grp(b)])) out.push('화개살(예술·종교·고독)');
    });
    const cheoneul = {0:[1,7],4:[1,7],6:[1,7],1:[0,8],5:[0,8],2:[11,9],3:[11,9],7:[2,6],8:[3,5],9:[3,5]}[man.dStem] || [];
    if (cheoneul.some(b => branches.includes(b))) out.push('천을귀인(귀인의 도움)');
    const munchang = [5,6,8,9,8,9,11,0,2,3][man.dStem];
    if (branches.includes(munchang)) out.push('문창귀인(학문·문서)');
    const yangin = [3,4,6,7,6,7,9,10,0,1][man.dStem];
    if (branches.includes(yangin)) out.push('양인살(강한 추진력, 칼·수술 주의)');
    const dayP = man.pillars[2], dayName = STEMS[dayP.stem] + BRANCHES[dayP.branch];
    if (['경진','경술','임진','무술'].includes(dayName)) out.push('괴강살(강한 카리스마)');
    const idx60 = ((jdnFromPillar(dayP) % 60) + 60) % 60;
    const gongmang = [[10,11],[8,9],[6,7],[4,5],[2,3],[0,1]][Math.floor(idx60 / 10)];
    if (gongmang.some(b => branches.includes(b))) out.push('공망 ' + gongmang.map(b => BRANCHES[b]).join('·') + '(비움과 채움의 자리)');
    return Array.from(new Set(out));
  }
  function jdnFromPillar(p) { for (let i = 0; i < 60; i++) if (i % 10 === p.stem && i % 12 === p.branch) return i; return 0; }
  function daeun(man, birthSolar, gender) {
    const yangYear = STEM_YY[man.yStem] === 1;
    const forward = gender === 'f' ? !yangYear : yangYear;
    const v = parseYmd(birthSolar); let num = 5;
    if (v) {
      const birth = new Date(v.y, v.m - 1, v.d);
      const termDates = [];
      for (let yy = v.y - 1; yy <= v.y + 1; yy++) TERMS.forEach(t => termDates.push(new Date(yy, t[0] - 1, t[1])));
      termDates.sort((a, b) => a - b);
      const target = forward ? termDates.find(d => d > birth) : termDates.filter(d => d <= birth).pop();
      if (target) num = Math.max(1, Math.min(10, Math.round(Math.abs(target - birth) / 864e5 / 3) || 1));
    }
    const mP = man.pillars[1], list = [];
    for (let i = 1; i <= 10; i++) {
      const step = forward ? i : -i;
      const stem = ((mP.stem + step) % 10 + 10) % 10, branch = ((mP.branch + step) % 12 + 12) % 12;
      list.push({ age: num + (i - 1) * 10, stem, branch, sipsin: sipsin(man.dStem, stem) });
    }
    return { forward, num, list };
  }
  function seunList(man, years) {
    const nowY = new Date().getFullYear(), out = [];
    for (let i = 0; i < (years || 10); i++) {
      const y = nowY + i, stem = ((y - 4) % 10 + 10) % 10, branch = ((y - 4) % 12 + 12) % 12;
      out.push({ y, stem, branch, sipsin: sipsin(man.dStem, stem) });
    }
    return out;
  }
  function wolunList(man) {
    const nowY = new Date().getFullYear(), yStem = ((nowY - 4) % 10 + 10) % 10, out = [];
    for (let i = 0; i < 12; i++) {
      const branch = (2 + i) % 12, stem = ((yStem % 5) * 2 + 2 + i) % 10;
      out.push({ label: BRANCHES[branch] + '월', stem, branch, sipsin: sipsin(man.dStem, stem) });
    }
    return out;
  }
  function manDetailHtml(man, birthInfo, f) {
    if (!man) return '';
    const rows = man.pillars.map(p => {
      const jj = JIJANGGAN[p.branch].map(s => STEMS[s] + '(' + sipsin(man.dStem, s) + ')').join(' · ');
      return '<div class="ft-detail-row"><b>' + p.label + ' ' + STEM_H[p.stem] + BRANCH_H[p.branch] + ' ' + STEMS[p.stem] + BRANCHES[p.branch] + '</b>' +
        '<span>천간 십성 ' + (p.label === '일주' ? '일간(나)' : sipsin(man.dStem, p.stem)) + ' · 지지 십성 ' + sipsin(man.dStem, JIJANGGAN[p.branch][JIJANGGAN[p.branch].length - 1]) +
        ' · 12운성 ' + unsung(man.dStem, p.branch) + ' · 납음 ' + NAPEUM[Math.floor(jdnFromPillar(p) / 2)] + '</span>' +
        '<span>지장간 ' + jj + '</span></div>';
    }).join('');
    const rel = relations(man), sal = sinsal(man);
    const du = daeun(man, birthInfo ? birthInfo.solar : '', f.gender);
    const elStrong = Object.keys(man.els).sort((a, b) => man.els[b] - man.els[a]);
    return '<div class="ft-detail"><h3>만세력 자세히 보기</h3>' + rows +
      '<div class="ft-kv"><div><span>일간 성향</span><b>' + STEMS[man.dStem] + (STEM_YY[man.dStem] ? '양' : '음') + ' ' + STEM_EL[man.dStem] + ' — ' + EL_DESC[STEM_EL[man.dStem]] + '</b></div>' +
      '<div><span>오행 강약</span><b>강한 오행 ' + elStrong[0] + ' · 약한 오행 ' + elStrong[elStrong.length - 1] + '</b></div>' +
      '<div><span>십성 풀이</span><b>' + Array.from(new Set(man.pillars.filter(p => p.label !== '일주').map(p => sipsin(man.dStem, p.stem)))).map(s => s + ': ' + SIPSIN_DESC[s]).join(' / ') + '</b></div>' +
      '<div><span>합충형파해</span><b>' + (rel.length ? rel.join(' · ') : '두드러진 합충형파해 없음') + '</b></div>' +
      '<div><span>신살</span><b>' + (sal.length ? sal.join(' · ') : '두드러진 신살 없음') + '</b></div></div>' +
      '<h4>대운 (' + (du.forward ? '순행' : '역행') + ' · 대운수 약 ' + du.num + '세' + (f.gender ? '' : ' · 성별을 고르면 방향이 정확해져요') + ')</h4>' +
      '<div class="ft-un-grid">' + du.list.map(d => '<div><span>' + d.age + '세~</span><b>' + STEMS[d.stem] + BRANCHES[d.branch] + '</b><small>' + d.sipsin + '</small></div>').join('') + '</div>' +
      '<h4>세운 (올해부터 10년)</h4><div class="ft-un-grid">' + seunList(man, 10).map(d => '<div><span>' + d.y + '년</span><b>' + STEMS[d.stem] + BRANCHES[d.branch] + '</b><small>' + d.sipsin + '</small></div>').join('') + '</div>' +
      '<h4>월운 (올해 절기월)</h4><div class="ft-un-grid">' + wolunList(man).map(d => '<div><span>' + d.label + '</span><b>' + STEMS[d.stem] + BRANCHES[d.branch] + '</b><small>' + d.sipsin + '</small></div>').join('') + '</div>' +
      '<p class="ft-note">십성·지장간·12운성·납음·합충형파해·신살·대운/세운/월운은 전통 명리 자료를 바탕으로 한 참고 풀이예요. 대운수는 절기 근사 계산이라 실제와 1세 안팎 차이가 날 수 있어요.</p></div>';
  }
  function fortDetailHtml(f, fort) {
    const r = rng(hash(fort.key + '|detail'));
    const extra = [['인연운', pick(r, FORTUNE_TEXT.love)], ['문서·계약운', pick(r, EXTRA_TEXT.doc)], ['이동·여행운', pick(r, EXTRA_TEXT.travel)],
      ['쇼핑운', pick(r, EXTRA_TEXT.shopping)], ['사업·장사운', pick(r, EXTRA_TEXT.business)], ['학업·시험운', pick(r, EXTRA_TEXT.study)],
      ['가정운', pick(r, EXTRA_TEXT.family)], ['행운의 행동', pick(r, EXTRA_TEXT.action)], ['행운의 아이템', pick(r, EXTRA_TEXT.item)], ['행운의 장소', pick(r, EXTRA_TEXT.place)]];
    return '<div class="ft-detail"><h3>운세 자세히 보기</h3>' +
      '<div class="ft-kv"><div><span>오전 운세</span><b>' + esc(pick(r, TIME_TEXT.morning)) + '</b></div>' +
      '<div><span>오후 운세</span><b>' + esc(pick(r, TIME_TEXT.afternoon)) + '</b></div>' +
      '<div><span>저녁 운세</span><b>' + esc(pick(r, TIME_TEXT.evening)) + '</b></div>' +
      extra.map(e => '<div><span>' + e[0] + '</span><b>' + esc(e[1]) + '</b></div>').join('') +
      '<div><span>이번 달 운세</span><b>' + esc(pick(r, MONTH_TEXT)) + ' ' + esc(pick(r, FORTUNE_TEXT.wealth)) + '</b></div>' +
      '<div><span>올해 운세 흐름</span><b>' + esc(pick(r, MONTH_TEXT)) + ' ' + esc(pick(r, FORTUNE_TEXT.total)) + '</b></div>' +
      '<div><span>내년 흐름</span><b>' + esc(pick(r, MONTH_TEXT)) + ' ' + esc(pick(r, FORTUNE_TEXT.work)) + '</b></div></div>' +
      '<h4>이번 주 운세 흐름</h4><div class="ft-un-grid">' +
      weekScores(fort.key).map(d => '<div><span>' + d.label + '</span><b>' + d.score + '점</b></div>').join('') + '</div></div>';
  }


  /* ---------- 운세 자료 확장: 분야별·행운·궁합 ---------- */
  const EXTRA_TEXT = {
    business: ['사업·장사는 단골의 마음이 복을 부르는 날이에요. 인사를 먼저 건네 보세요.','새 거래처·새 상품을 살피기 좋은 날이에요. 작게 시험해 보세요.','가격보다 신뢰가 이기는 날이에요. 약속을 꼭 지켜 보세요.','홍보 한 줄이 손님을 부르는 날이에요. 사진과 글을 올려 보세요.','재고와 장부를 정리하면 돈의 흐름이 보이는 날이에요.'],
    study: ['집중이 잘 되는 날이에요. 어려운 과목부터 펴 보세요.','복습이 실력이 되는 날이에요. 어제 배운 것을 적어 보세요.','시험·자격 준비에 좋은 날이에요. 기출 한 세트를 풀어 보세요.','선생님·선배에게 묻는 것이 빠른 길인 날이에요.','암기보다 이해가 남는 날이에요. 소리 내어 읽어 보세요.'],
    travel: ['가까운 나들이가 기운을 바꾸는 날이에요. 물과 바람을 가까이해 보세요.','이동 중 좋은 소식이 닿는 날이에요. 이어폰 너머 세상을 살펴보세요.','먼 길은 서두르지 않는 편이 좋은 날이에요. 여유를 두고 출발하세요.','낯선 장소에서 인연이 스치는 날이에요. 미소를 준비해 두세요.'],
    doc: ['문서·계약은 꼼꼼히 읽을수록 복이 되는 날이에요.','신청·접수 마감을 챙기면 기회가 열리는 날이에요.','서명 전에 숫자 한 번 더 확인하면 안심되는 날이에요.','자격증·증명서 발급을 챙기기 좋은 날이에요.'],
    shopping: ['꼭 필요한 물건이 좋은 가격에 보이는 날이에요. 목록을 들고 가세요.','충동구매를 한 번 참으면 재물이 지키는 날이에요.','오래 쓸 물건을 고르기 좋은 날이에요. 품질을 먼저 보세요.','선물 고르기에 안목이 빛나는 날이에요.'],
    family: ['집안 어른께 안부 한 통이 복을 부르는 날이에요.','가족과 밥 한 끼가 마음을 잇는 날이에요.','집 정리 한 구석이 기운을 맑게 하는 날이에요.','아이·가족의 작은 성취를 칭찬하면 복이 커지는 날이에요.'],
    action: ['아침에 창을 열어 환기하기','따뜻한 물 한 잔 천천히 마시기','미뤄 둔 연락 한 통 보내기','책상 한 구석 정리하기','감사한 사람에게 짧은 문자 보내기','10분 산책하며 하늘 보기','지갑 속 영수증 정리하기','소원 한 줄 적어 두기'],
    item: ['노란 손수건','작은 동전 지갑','향긋한 차 한 잔','붉은 실 팔찌','메모지와 펜','따뜻한 양말','반짝이는 열쇠고리','좋아하는 향수 한 방울'],
    place: ['물가·강변','햇볕 드는 창가','오래된 시장 골목','조용한 카페','나무 많은 공원','높은 곳 전망','책이 많은 공간','집안 가장 밝은 자리']
  };
  const YUKHAP = {0:1,1:0,2:11,11:2,3:10,10:3,4:9,9:4,5:8,8:5,6:7,7:6};
  const EL_GEN = {'목':'화','화':'토','토':'금','금':'수','수':'목'};
  const EL_CLASH = {'목':'토','토':'수','수':'화','화':'금','금':'목'};
  function compatScore(a,b){
    if(a===b) return 82;
    const r=rng(hash('compat|'+Math.min(a,b)+'|'+Math.max(a,b)));
    let base=62+Math.floor(r()*20);
    const mates=[0,1,2].map(k=>(a%4)+k*4);
    if(mates.indexOf(b)>=0) base+=14;
    if(YUKHAP[a]===b) base+=12;
    if((a+6)%12===b) base-=16;
    const ea=BRANCH_EL[a], eb=BRANCH_EL[b];
    if(EL_GEN[ea]===eb||EL_GEN[eb]===ea) base+=6;
    if(EL_CLASH[ea]===eb||EL_CLASH[eb]===ea) base-=6;
    return Math.max(45,Math.min(98,base));
  }
  function weekScores(seedKey){
    const out=[], base=new Date();
    for(let i=0;i<7;i++){ const d=new Date(base.getFullYear(),base.getMonth(),base.getDate()+i);
      const r=rng(hash(seedKey+'|week|'+d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()));
      out.push({label:(d.getMonth()+1)+'/'+d.getDate()+'('+'일월화수목금토'[d.getDay()]+')', score:58+Math.floor(r()*41)}); }
    return out;
  }
  function zodiacDetailHtml(idx, z, myZodiac){
    const r=rng(hash(AT.dayKey()+'|zodiac-detail|'+idx));
    const now=new Date(), ym=now.getFullYear()+'년 '+(now.getMonth()+1)+'월';
    const compat=ANIMALS.map((a,i)=>({i,score:compatScore(idx,i)})).sort((a,b)=>b.score-a.score);
    const rank=zodiacRanking();
    return '<div class="ft-detail"><h3>'+ANIMALS[idx]+'띠 자세히 보기</h3>'+
    '<div class="ft-kv">'+
    '<div><span>띠 성향</span><b>'+ANIMAL_TRAIT[idx]+' · '+BRANCH_EL[idx]+'의 기운 — '+EL_DESC[BRANCH_EL[idx]]+'</b></div>'+
    '<div><span>오전 운세</span><b>'+esc(pick(r,TIME_TEXT.morning))+'</b></div>'+
    '<div><span>오후 운세</span><b>'+esc(pick(r,TIME_TEXT.afternoon))+'</b></div>'+
    '<div><span>저녁 운세</span><b>'+esc(pick(r,TIME_TEXT.evening))+'</b></div>'+
    '<div><span>사업·장사운</span><b>'+esc(pick(r,EXTRA_TEXT.business))+'</b></div>'+
    '<div><span>학업·시험운</span><b>'+esc(pick(r,EXTRA_TEXT.study))+'</b></div>'+
    '<div><span>인연운</span><b>'+esc(pick(r,FORTUNE_TEXT.love))+'</b></div>'+
    '<div><span>문서·계약운</span><b>'+esc(pick(r,EXTRA_TEXT.doc))+'</b></div>'+
    '<div><span>이동·여행운</span><b>'+esc(pick(r,EXTRA_TEXT.travel))+'</b></div>'+
    '<div><span>쇼핑운</span><b>'+esc(pick(r,EXTRA_TEXT.shopping))+'</b></div>'+
    '<div><span>가정운</span><b>'+esc(pick(r,EXTRA_TEXT.family))+'</b></div>'+
    '<div><span>'+ym+' '+ANIMALS[idx]+'띠 월운</span><b>'+esc(pick(r,MONTH_TEXT))+' '+esc(pick(r,FORTUNE_TEXT.total))+'</b></div>'+
    '<div><span>'+now.getFullYear()+'년 '+ANIMALS[idx]+'띠 연운</span><b>'+esc(pick(r,MONTH_TEXT))+' '+esc(pick(r,FORTUNE_TEXT.wealth))+'</b></div>'+
    '<div><span>'+(now.getFullYear()+1)+'년 흐름</span><b>'+esc(pick(r,MONTH_TEXT))+' '+esc(pick(r,FORTUNE_TEXT.work))+'</b></div>'+
    '<div><span>행운의 행동</span><b>'+esc(pick(r,EXTRA_TEXT.action))+'</b></div>'+
    '<div><span>행운의 아이템</span><b>'+esc(pick(r,EXTRA_TEXT.item))+'</b></div>'+
    '<div><span>행운의 장소</span><b>'+esc(pick(r,EXTRA_TEXT.place))+'</b></div>'+
    '<div><span>오늘의 조심</span><b>'+esc(pick(r,CAUTIONS))+'</b></div></div>'+
    '<h4>이번 주 '+ANIMALS[idx]+'띠 운세 흐름</h4><div class="ft-un-grid">'+
      weekScores('zodiac|'+idx).map(d=>'<div><span>'+d.label+'</span><b>'+d.score+'점</b></div>').join('')+'</div>'+
    '<h4>'+ANIMALS[idx]+'띠 궁합 (잘 맞는 순서)</h4><div class="ft-un-grid">'+
      compat.map(c=>'<div><span>'+ANIMAL_EMOJI[c.i]+' '+ANIMALS[c.i]+'띠'+(c.i===myZodiac?' · 내 띠':'')+'</span><b>'+c.score+'점</b><small>'+
        (z.mates.indexOf(c.i)>=0?'삼합':YUKHAP[idx]===c.i?'육합':z.clash===c.i?'충 · 조심':'')+'</small></div>').join('')+'</div>'+
    '<h4>오늘 12띠 전체 순위</h4><div class="ft-un-grid">'+
      rank.map((zz,i)=>'<div><span>'+(i+1)+'위 '+ANIMAL_EMOJI[zz.idx]+'</span><b>'+ANIMALS[zz.idx]+'띠</b><small>'+zz.grade+' '+zz.avg+'점</small></div>').join('')+'</div>'+
    '<p class="ft-note">띠별 운세와 궁합은 전통 띠 자료(삼합·육합·충·오행)를 바탕으로 한 참고 풀이예요.</p></div>';
  }
  function nameDetailHtml(name){
    if(!name) return '';
    const missing=['목','화','토','금','수'].filter(el=>!name.els[el]);
    const rows=name.per.map(p=>'<div class="ft-detail-row"><b>'+esc(p.ch)+' · '+p.strokes+'획</b><span>첫소리 '+p.cho+' · 소리 오행 '+p.el+' — '+EL_DESC[p.el]+'</span></div>').join('');
    return '<div class="ft-detail"><h3>이름 풀이 자세히 보기</h3>'+rows+
    '<div class="ft-kv">'+
    '<div><span>총 획수·수리</span><b>'+name.total+'획 · '+name.suri+'수리 — '+(name.good?'길한 흐름으로 풀리는 수리예요.':'차분히 다지며 키우는 흐름으로 풀리는 수리예요.')+'</b></div>'+
    '<div><span>소리 오행 분포</span><b>'+Object.keys(name.els).map(k=>k+' '+name.els[k]).join(' · ')+'</b></div>'+
    '<div><span>채우면 좋은 오행</span><b>'+(missing.length?missing.join('·')+' 기운을 색·소품·생활 습관으로 채워 보면 좋아요.':'다섯 오행이 고루 들어 있어요.')+'</b></div>'+
    (name.flow?'<div><span>세종대왕 작명법</span><b>'+(name.flow.ok?'소리의 오행이 서로 살리는 좋은 이름으로 풀려요.':'소리 오행의 흐름을 한 번 더 살펴보면 좋은 이름이에요.')+'</b></div>':'')+
    '</div><p class="ft-note">획수는 한글 자모 획수 기준 참고 풀이예요. 한자 이름은 한자 획수와 뜻을 함께 살펴 주세요.</p></div>';
  }

  /* ---------- 띠별 운세 (12띠 오늘의 운세) ---------- */
  const ANIMAL_EMOJI = ['🐭','🐮','🐯','🐰','🐲','🐍','🐴','🐑','🐵','🐔','🐶','🐷'];
  const ANIMAL_TRAIT = ['재치와 순발력','끈기와 성실함','용기와 추진력','온화함과 섬세함','기상과 리더십','지혜와 집중력',
    '열정과 자유로움','따뜻함과 예술성','재주와 유연함','꼼꼼함과 성실함','의리와 충직함','복과 넉넉함'];
  const ZODIAC_TEXT = [
    '오늘은 {trait}이 빛나는 날이에요. 먼저 움직이면 좋은 흐름을 잡아요.',
    '{trait}을 살리면 막힌 일이 풀리는 날이에요. 차분히 한 걸음씩 가 보세요.',
    '주변의 응원이 힘이 되는 날이에요. {trait}으로 답하면 복이 돌아와요.',
    '작은 기회가 크게 자라는 날이에요. {trait}을 믿고 시작해 보세요.',
    '마음을 비울수록 길이 보이는 날이에요. {trait}이 길잡이가 돼요.'];
  function zodiacFortune(idx) {
    const r = rng(hash(AT.dayKey() + '|zodiac|' + idx));
    const score = () => 58 + Math.floor(r() * 41);
    const cats = [
      ['총운', score(), pick(r, FORTUNE_TEXT.total)],
      ['재물운', score(), pick(r, FORTUNE_TEXT.wealth)],
      ['애정운', score(), pick(r, FORTUNE_TEXT.love)],
      ['건강운', score(), pick(r, FORTUNE_TEXT.health)],
      ['일·학업운', score(), pick(r, FORTUNE_TEXT.work)]
    ];
    const avg = Math.round(cats.reduce((a, c) => a + c[1], 0) / cats.length);
    const grade = avg >= 90 ? '대길' : avg >= 82 ? '길' : avg >= 74 ? '평길' : '평온';
    const mates = [0,1,2].map(k => (idx % 4) + k * 4).filter(i => i !== idx);
    return { idx, cats, avg, grade, color: pick(r, LUCKY_COLORS), num: 1 + Math.floor(r() * 45),
      dir: pick(r, LUCKY_DIRS), food: pick(r, LUCKY_FOODS), caution: pick(r, CAUTIONS),
      text: pick(r, ZODIAC_TEXT).replace('{trait}', ANIMAL_TRAIT[idx]),
      mates, clash: (idx + 6) % 12 };
  }
  function zodiacRanking() {
    return ANIMALS.map((_, i) => zodiacFortune(i)).sort((a, b) => b.avg - a.avg || a.idx - b.idx);
  }

  /* ---------- 화면 (한 페이지 통합) ---------- */
  const today0 = () => new Date();
  const sparks = n => Array.from({ length: n }, (_, i) =>
    '<i class="ft-spark" style="left:' + ((i * 37 + 9) % 94) + '%;top:' + ((i * 53 + 12) % 82) + '%;animation-delay:' + (i * 0.37).toFixed(2) + 's"></i>').join('');
  const scoreBar = (label, score, text, i) =>
    '<div class="ft-score" style="animation-delay:' + (i * 90) + 'ms"><div class="ft-score-head"><span>' + label + '</span><b>' + score + '점</b></div>' +
    '<div class="ft-bar"><i style="width:' + score + '%"></i></div><p>' + esc(text) + '</p></div>';

  S.fortune = function (st) {
    const f = F(st);
    const fort = todayFortune(f);
    const revealed = f.revealed === fort.key;
    const name = nameReading(f.name);
    const birthInfo = resolveBirth(f);
    const man = manseryeok(birthInfo ? birthInfo.solar : '', f.time);
    const todayLunar = solarToLunar(today0());
    const myZodiac = man ? man.yBranch : -1;
    const selZodiac = f.zodiac >= 0 ? f.zodiac : (myZodiac >= 0 ? myZodiac : 0);
    const zFort = zodiacFortune(selZodiac);
    const zRank = zodiacRanking().findIndex(z => z.idx === selZodiac) + 1;
    const today = new Date();
    const dateLabel = today.getFullYear() + '년 ' + (today.getMonth() + 1) + '월 ' + today.getDate() + '일';

    const fortuneHtml = revealed
      ? '<div class="ft-grade"><div class="ft-grade-ring"><span>' + fort.grade + '</span><small>' + fort.avg + '점</small></div>' +
        '<div class="ft-lucky"><div><span>행운의 색</span><b><i class="ft-dot" style="background:' + fort.color[1] + '"></i>' + fort.color[0] + '</b></div>' +
        '<div><span>행운의 숫자</span><b>' + fort.num + '</b></div><div><span>행운의 방향</span><b>' + fort.dir + '</b></div>' +
        '<div><span>행운의 음식</span><b>' + fort.food + '</b></div></div></div>' +
        fort.cats.map((c, i) => scoreBar(c[0], c[1], c[2], i)).join('') +
        '<p class="ft-caution">' + ic('info', 'ic--s') + ' 오늘의 조심: ' + esc(fort.caution) + '</p>' +
        '<button class="btn btn--secondary wide" data-act="ft-fort-detail" style="margin-top:10px">' + (f.fortDetail ? '운세 자세히 접기' : '운세 자세히 보기 (시간대·분야·월운·연운)') + '</button>' +
        (f.fortDetail ? fortDetailHtml(f, fort) : '')
      : '<div class="ft-flip" id="ftFlip" role="button" tabindex="0" aria-label="오늘의 운세 카드 열기"><div class="ft-flip-in">' +
        '<div class="ft-face ft-face--front"><div class="ft-ring12">' + BRANCH_H.map((b, i) => '<span style="transform:rotate(' + (i * 30) + 'deg) translateY(-52px) rotate(' + (-i * 30) + 'deg)">' + b + '</span>').join('') + '</div>' +
        '<div class="ft-face-big">運</div><p>카드를 눌러 오늘의 운세를 열어 보세요</p></div></div></div>' +
        '<button class="btn btn--gold wide" data-act="ft-reveal" style="margin-top:12px">' + ic('sparkle', 'ic--s') + ' 오늘의 운세 열기</button>';

    const nameHtml = name
      ? '<div class="ft-name-chars">' + name.per.map((p, i) =>
          '<div class="ft-name-char" style="animation-delay:' + (i * 110) + 'ms"><b>' + esc(p.ch) + '</b><span>' + p.el + ' · ' + p.strokes + '획</span></div>').join('') + '</div>' +
        '<div class="ft-kv"><div><span>총 획수</span><b>' + name.total + '획</b></div>' +
        '<div><span>수리</span><b>' + name.suri + '수리 · ' + (name.good ? '길한 흐름' : '차분히 다지는 흐름') + '</b></div>' +
        '<div><span>소리 오행</span><b>' + Object.keys(name.els).map(k => k + ' ' + name.els[k]).join(' · ') + '</b></div></div>' +
        (name.flow ? '<p class="ft-note">' + (name.flow.ok ? '세종대왕 작명법으로는 소리의 오행이 서로 살리는 좋은 이름으로 풀려요.' : '세종대왕 작명법으로는 소리 오행의 흐름을 한 번 더 살펴보면 좋은 이름이에요.') +
          ' <button class="link" data-go="namecheck">작명 탭에서 자세히 보기</button></p>' : '') +
        '<button class="btn btn--secondary wide" data-act="ft-name-detail" style="margin-top:10px">' + (f.nameDetail ? '이름 풀이 자세히 접기' : '이름 풀이 자세히 보기 (글자별 획수·오행·수리)') + '</button>' +
        (f.nameDetail ? nameDetailHtml(name) : '') +
        '<p class="ft-note">획수는 한글 자모 획수 기준의 참고 풀이예요. 한자 이름은 한자 획수와 뜻을 함께 살펴 주세요.</p>'
      : '<p class="ft-empty">위에 이름을 넣으면 획수와 소리 오행으로 풀어 드려요.</p>';

    const manHtml = man
      ? '<div class="ft-pillars">' + man.pillars.map((p, i) =>
          '<div class="ft-pillar' + (p.label === '일주' ? ' is-me' : '') + '" style="animation-delay:' + (i * 120) + 'ms">' +
          '<span class="ft-pillar-label">' + p.label + '<small>' + p.sub + '</small></span>' +
          '<b class="ft-pillar-h">' + STEM_H[p.stem] + BRANCH_H[p.branch] + '</b>' +
          '<span class="ft-pillar-k">' + STEMS[p.stem] + BRANCHES[p.branch] + '</span>' +
          '<span class="ft-pillar-el">' + STEM_EL[p.stem] + ' · ' + BRANCH_EL[p.branch] + '</span></div>').join('') + '</div>' +
        (birthInfo ? '<div class="ft-kv"><div><span>양력 생일</span><b>' + fmtSolar(birthInfo.solar) + '</b></div>' +
        '<div><span>음력 생일</span><b>' + (birthInfo.lunar ? fmtLunar(birthInfo.lunar) : '변환 불가') + '</b></div></div>' : '') +
        '<div class="ft-kv"><div><span>띠</span><b>' + man.animal + '띠 · ' + man.yearName + '년생</b></div>' +
        '<div><span>일간</span><b>' + STEMS[man.dStem] + '(' + STEM_H[man.dStem] + ') · ' + STEM_EL[man.dStem] + ' — ' + EL_DESC[STEM_EL[man.dStem]] + '</b></div>' +
        '<div><span>나이</span><b>만 ' + man.age + '세 · 올해는 ' + man.thisYear + '</b></div></div>' +
        '<div class="ft-els">' + ['목', '화', '토', '금', '수'].map((el, i) => {
            const n = man.els[el], max = Math.max.apply(null, Object.values(man.els)) || 1;
            return '<div class="ft-el" style="animation-delay:' + (i * 80) + 'ms"><span>' + EL_H[el] + ' ' + el + '</span>' +
              '<div class="ft-bar ft-bar--el el-' + el + '"><i style="width:' + Math.round(n / max * 100) + '%"></i></div><b>' + n + '</b></div>';
          }).join('') + '</div>' +
        '<p class="ft-note">' + (Object.keys(man.els).filter(k => man.els[k] === 0).length
            ? '비어 있는 오행은 ' + Object.keys(man.els).filter(k => man.els[k] === 0).join('·') + '이에요. 그 기운을 생활 속에서 채워 보면 좋아요.'
            : '다섯 오행이 고루 자리 잡은 사주예요.') + '</p>' +
        (man.pillars.length < 4 ? '<p class="ft-note">태어난 시간을 넣으면 시주까지 함께 볼 수 있어요.</p>' : '') +
        '<button class="btn btn--secondary wide" data-act="ft-man-detail" style="margin-top:10px">' + (f.manDetail ? '만세력 자세히 접기' : '만세력 자세히 보기 (십성·지장간·대운·세운·신살)') + '</button>' +
        (f.manDetail ? manDetailHtml(man, birthInfo, f) : '')
      : '<p class="ft-empty">위에 생년월일을 양력 또는 음력으로 넣으면 변환한 양력·음력 생일과 년주·월주·일주·시주, 오행을 보여 드려요.</p>';


    const zodiacHtml =
      '<div class="ft-zodiac-grid">' + ANIMALS.map((a, i) =>
        '<button type="button" class="ft-zodiac-btn' + (i === selZodiac ? ' is-sel' : '') + (i === myZodiac ? ' is-mine' : '') +
        '" data-act="ft-zodiac" data-id="' + i + '" style="animation-delay:' + (i * 45) + 'ms" aria-pressed="' + (i === selZodiac) + '">' +
        '<span class="ft-zodiac-emoji">' + ANIMAL_EMOJI[i] + '</span><b>' + a + '띠</b>' +
        '<small>' + BRANCH_H[i] + ' · ' + zodiacFortune(i).avg + '점</small>' +
        (i === myZodiac ? '<em>내 띠</em>' : '') + '</button>').join('') + '</div>' +
      '<div class="ft-zodiac-detail" key="' + selZodiac + '">' +
      '<div class="ft-grade"><div class="ft-grade-ring ft-grade-ring--zodiac"><span class="ft-zodiac-big">' + ANIMAL_EMOJI[selZodiac] + '</span><small>' + ANIMALS[selZodiac] + '띠 · ' + zFort.grade + ' ' + zFort.avg + '점</small></div>' +
      '<div class="ft-lucky"><div><span>오늘 12띠 순위</span><b>' + zRank + '위 / 12띠</b></div>' +
      '<div><span>행운의 색</span><b><i class="ft-dot" style="background:' + zFort.color[1] + '"></i>' + zFort.color[0] + '</b></div>' +
      '<div><span>행운의 숫자</span><b>' + zFort.num + '</b></div><div><span>행운의 방향</span><b>' + zFort.dir + '</b></div>' +
      '<div><span>행운의 음식</span><b>' + zFort.food + '</b></div>' +
      '<div><span>잘 맞는 띠</span><b>' + zFort.mates.map(i => ANIMALS[i] + '띠').join(' · ') + '</b></div>' +
      '<div><span>조심할 띠</span><b>' + ANIMALS[zFort.clash] + '띠</b></div></div></div>' +
      '<p class="ft-zodiac-text">' + esc(zFort.text) + '</p>' +
      zFort.cats.map((c, i) => scoreBar(c[0], c[1], c[2], i)).join('') +
      '<p class="ft-caution">' + ic('info', 'ic--s') + ' 오늘의 조심: ' + esc(zFort.caution) + '</p>' +
      '<button class="btn btn--secondary wide" data-act="ft-zodiac-detail" style="margin-top:10px">' + (f.zodiacDetail ? '띠별 운세 자세히 접기' : ANIMALS[selZodiac] + '띠 자세히 보기 (시간대·분야·월운·연운·궁합·순위)') + '</button>' +
      (f.zodiacDetail ? zodiacDetailHtml(selZodiac, zFort, myZodiac) : '') +
      (myZodiac < 0 ? '<p class="ft-note">생년월일을 넣으면 내 띠가 자동으로 강조돼요.</p>' : '') + '</div>';

    return '<div class="screen ft-wrap">' + appbar({ eyebrow: '알지톡 운세', title: '오늘의 운세 · 띠별 운세 · 이름 · 만세력' }) +
      '<main class="content" style="gap:12px">' +
      '<section class="ft-hero"><div class="ft-rays"></div><canvas class="ft-fx" data-ft-fx></canvas>' + sparks(12) +
      '<div class="ft-hero-in"><span class="pill pill--gold">' + ic('sparkle', 'ic--xs') + ' 양력 ' + dateLabel + (todayLunar ? ' · 음력 ' + fmtLunar(todayLunar) : '') + '</span>' +
      '<h2>한 화면에서 보는<br>오늘의 운세</h2>' +
      '<p class="cap">이름과 생년월일시를 양력 또는 음력으로 넣으면 변환 결과와 함께 오늘의 운세, 띠별 운세, 이름 풀이, 만세력이 한꺼번에 열려요.</p>' +
      '<div class="ft-inputs">' +
      '<label>이름 (한글)<input id="ftName" type="text" value="' + esc(f.name) + '" maxlength="5" placeholder="예) 홍길동" autocomplete="off" spellcheck="false"></label>' +
      '<div class="ft-cal" role="group" aria-label="생년월일 기준 선택">' +
      '<span class="ft-cal-label">생년월일 기준</span>' +
      '<button type="button" class="ft-cal-btn' + (f.cal !== 'lunar' ? ' is-on' : '') + '" data-act="ft-cal" data-id="solar" aria-pressed="' + (f.cal !== 'lunar') + '">☀️ 양력</button>' +
      '<button type="button" class="ft-cal-btn' + (f.cal === 'lunar' ? ' is-on' : '') + '" data-act="ft-cal" data-id="lunar" aria-pressed="' + (f.cal === 'lunar') + '">🌙 음력</button>' +
      (f.cal === 'lunar' ? '<button type="button" class="ft-cal-btn ft-cal-btn--leap' + (f.leap ? ' is-on' : '') + '" data-act="ft-leap" aria-pressed="' + !!f.leap + '">윤달</button>' : '') +
      '</div>' +
      birthPickerHtml(f) +
      (birthInfo ? '<div class="ft-convert" aria-live="polite"><div><span>☀️ 양력</span><b>' + fmtSolar(birthInfo.solar) + '</b></div>' +
        '<div class="ft-convert-arrow">⇄</div><div><span>🌙 음력</span><b>' + (birthInfo.lunar ? fmtLunar(birthInfo.lunar) : '변환 불가') + '</b></div></div>'
        : (f.birth ? '<p class="cap">이 날짜는 변환할 수 없어요. ' + (f.cal === 'lunar' ? '음력 날짜와 윤달 여부를 확인해 주세요.' : '양력 날짜를 확인해 주세요.') + '</p>' : '')) +
      sijeonHtml(f) +
      '<div class="ft-cal" role="group" aria-label="성별 선택 (대운 방향)"><span class="ft-cal-label">성별 (대운 방향용, 선택)</span>' +
      '<button type="button" class="ft-cal-btn' + (f.gender === 'm' ? ' is-on' : '') + '" data-act="ft-gender" data-id="m" aria-pressed="' + (f.gender === 'm') + '">남성</button>' +
      '<button type="button" class="ft-cal-btn' + (f.gender === 'f' ? ' is-on' : '') + '" data-act="ft-gender" data-id="f" aria-pressed="' + (f.gender === 'f') + '">여성</button></div>' +
      '</div><button class="btn btn--gold wide" data-act="ft-apply">' + ic('sparkle', 'ic--s') + ' 운세 · 띠별 운세 · 이름 · 만세력 한꺼번에 보기</button>' +
      '<p class="cap" style="margin-top:8px">입력한 정보는 이 기기에만 저장돼요.</p></div></section>' +

      '<section class="card ft-card"><div class="ft-card-head"><span class="pill pill--gold">' + ic('sun', 'ic--xs') + ' 오늘의 운세</span>' +
      '<span class="cap">' + (f.name ? esc(f.name) + '님' : '주인님') + '의 ' + dateLabel + '</span></div>' + fortuneHtml + '</section>' +

      '<section class="card ft-card"><div class="ft-card-head"><span class="pill pill--gold">' + ic('sparkle', 'ic--xs') + ' 띠별 운세</span>' +
      '<span class="cap">' + ANIMALS[selZodiac] + '띠 · 오늘 ' + zRank + '위</span></div>' + zodiacHtml + '</section>' +

      '<section class="card ft-card"><div class="ft-card-head"><span class="pill pill--gold">' + ic('brush', 'ic--xs') + ' 이름 풀이</span>' +
      (name ? '<span class="cap">' + esc(name.clean) + '</span>' : '') + '</div>' + nameHtml + '</section>' +

      '<section class="card ft-card"><div class="ft-card-head"><span class="pill pill--gold">' + ic('moon', 'ic--xs') + ' 만세력</span>' +
      (man ? '<span class="cap">' + man.animal + '띠 · 일간 ' + STEMS[man.dStem] + STEM_EL[man.dStem] + '</span>' : '') + '</div>' + manHtml + '</section>' +

      '<p class="cap" style="text-align:center">운세와 이름 풀이는 재미와 참고용이에요. 결과를 보장하지 않아요.<br>' +
      '음력 생일은 양력으로 변환해 만세력을 계산해요. 절기 경계일과 출생 지역 시차에서는 실제와 다를 수 있어요.</p>' +
      '</main>' + tabbar('fortune') + '</div>';
  };

  /* 홈 카드 */
  X.home.push(function (st) {
    const f = F(st), fort = todayFortune(f);
    return '<div class="card card--gold card--tap" style="width:100%;flex-direction:row;align-items:center;gap:12px;text-align:left" data-go="fortune" role="button" tabindex="0">' +
      '<span class="row-ic" style="background:#241447;color:#FFE9A8;font-weight:900">運</span>' +
      '<div class="row-main"><div class="row-title">오늘의 운세 · 띠별 운세 · 이름 · 만세력</div>' +
      '<div class="row-sub" style="color:var(--gold-ink)">' + (f.revealed === fort.key ? '오늘 운세 ' + fort.grade + ' · ' + fort.avg + '점' : '한 화면에서 한꺼번에 열어 보기') + '</div></div>' + ic('chevR', 'ic--s') + '</div>';
  });

  function captureInputs(f) {
    const ph = A().phone; if (!ph) return;
    const n = ph.querySelector('#ftName');
    if (n) f.name = String(n.value || '').replace(/[^가-힣]/g, '').slice(0, 5);
    const by = ph.querySelector('#ftBirthY'), bm = ph.querySelector('#ftBirthM'), bd = ph.querySelector('#ftBirthD');
    if (by && bm && bd) {
      const y = +by.value, m = +bm.value;
      let d = +bd.value;
      if (y && m && d) { d = Math.min(d, daysInMonth(y, m, f.cal)); f.birth = ymd(y, m, d); }
      else if (!y && !m && !d) f.birth = '';
      /* 일부만 고른 상태에서는 기존 값을 지우지 않고 선택이 완성될 때 반영한다 */
    }
  }

  Object.assign(X.acts, {
    'ft-reveal': () => {
      const st = A().state(), f = F(st); captureInputs(f);
      f.revealed = todayFortune(f).key; A().save(); A().render();
      A().toast('오늘의 운세가 열렸어요', 'sparkle');
    },
    'ft-zodiac': (el) => {
      const st = A().state(), f = F(st); captureInputs(f);
      const i = parseInt(el && el.dataset ? el.dataset.id : '', 10);
      if (!(i >= 0 && i <= 11)) return;
      f.zodiac = i; A().save(); A().render();
      A().toast(ANIMALS[i] + '띠 운세를 열었어요', 'sparkle');
    },
    'ft-cal': (el) => {
      const st = A().state(), f = F(st);
      captureInputs(f);
      f.cal = (el && el.dataset && el.dataset.id === 'lunar') ? 'lunar' : 'solar';
      if (f.cal !== 'lunar') f.leap = false;
      A().save(); A().render();
      A().toast(f.cal === 'lunar' ? '음력 생일로 입력해 주세요' : '양력 생일로 입력해 주세요', 'sparkle');
    },
    'ft-leap': () => {
      const st = A().state(), f = F(st);
      captureInputs(f);
      f.leap = !f.leap;
      A().save(); A().render();
    },
    'ft-decade': (el) => {
      const st = A().state(), f = F(st);
      captureInputs(f);
      const dec = parseInt(el && el.dataset ? el.dataset.id : '', 10);
      if (!(dec >= 1900 && dec <= THIS_YEAR)) return;
      const v = parseYmd(f.birth) || { y: dec, m: 1, d: 1 };
      const y = Math.min(dec, THIS_YEAR);
      f.birth = ymd(y, v.m, Math.min(v.d, daysInMonth(y, v.m, f.cal)));
      A().save(); A().render();
      A().toast(dec + '년대로 맞췄어요. 해·월·일을 눌러서 정확히 골라 주세요', 'sparkle');
    },
    'ft-sijeon': (el) => {
      const st = A().state(), f = F(st);
      captureInputs(f);
      const i = parseInt(el && el.dataset ? el.dataset.id : '', 10);
      f.time = (i >= 0 && i <= 11) ? SIJEON[i][3] : '';
      A().save(); A().render();
      A().toast(i >= 0 && i <= 11 ? SIJEON[i][0] + '(' + SIJEON[i][2] + ')로 골랐어요' : '태어난 시를 모름으로 뒀어요', 'sparkle');
    },
    'ft-man-detail': () => { const st = A().state(), f = F(st); captureInputs(f); f.manDetail = !f.manDetail; A().save(); A().render(); },
    'ft-fort-detail': () => { const st = A().state(), f = F(st); captureInputs(f); f.fortDetail = !f.fortDetail; f.revealed = todayFortune(f).key; A().save(); A().render(); },
    'ft-zodiac-detail': () => { const st = A().state(), f = F(st); captureInputs(f); f.zodiacDetail = !f.zodiacDetail; A().save(); A().render(); },
    'ft-name-detail': () => { const st = A().state(), f = F(st); captureInputs(f); f.nameDetail = !f.nameDetail; A().save(); A().render(); },
    'ft-gender': (el) => { const st = A().state(), f = F(st); captureInputs(f); const g = el && el.dataset ? el.dataset.id : ''; f.gender = f.gender === g ? '' : g; A().save(); A().render(); },
    'ft-apply': () => {
      const st = A().state(), f = F(st);
      captureInputs(f);
      f.revealed = todayFortune(f).key;
      A().save(); A().render();
      const info = resolveBirth(f);
      A().toast(info ? '양력 ' + fmtSolar(info.solar) + (info.lunar ? ' · 음력 ' + fmtLunar(info.lunar) : '') : '운세·띠별 운세·이름·만세력을 한꺼번에 열었어요', 'sparkle');
    }
  });

  /* 파티클 · 3D 틸트 · 플립 */
  X.after.fortune = function (st, phone) {
    const canvas = phone.querySelector('[data-ft-fx]');
    if (canvas && canvas.getContext) {
      const ctx = canvas.getContext('2d');
      let w = 0, h = 0, raf = 0, alive = true;
      const resize = () => { const r = canvas.parentElement.getBoundingClientRect(); w = canvas.width = Math.max(2, r.width); h = canvas.height = Math.max(2, r.height); };
      resize();
      const calmFx = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const ps = Array.from({ length: calmFx ? 0 : 28 }, () => ({ x: Math.random(), y: Math.random(), r: 0.8 + Math.random() * 2.2, s: 0.0006 + Math.random() * 0.0018, o: 0.25 + Math.random() * 0.75 }));
      const tick = () => {
        if (!alive || !document.body.contains(canvas)) { cancelAnimationFrame(raf); return; }
        if (document.hidden) { raf = requestAnimationFrame(tick); return; }
        ctx.clearRect(0, 0, w, h);
        ps.forEach(p => { p.y -= p.s; if (p.y < -0.02) { p.y = 1.02; p.x = Math.random(); }
          ctx.beginPath(); ctx.arc(p.x * w, p.y * h, p.r, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(255,214,110,' + p.o + ')'; ctx.shadowColor = 'rgba(233,185,73,.9)'; ctx.shadowBlur = 8; ctx.fill(); });
        raf = requestAnimationFrame(tick);
      };
      tick();
      X.leave.fortune = () => { alive = false; cancelAnimationFrame(raf); };
    }
    const hero = phone.querySelector('.ft-hero');
    if (hero) {
      hero.addEventListener('pointermove', e => {
        const r = hero.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        hero.style.setProperty('--mx', ((x + 0.5) * 100) + '%');
        hero.style.setProperty('--my', ((y + 0.5) * 100) + '%');
        const inn = hero.querySelector('.ft-hero-in');
        if (inn) inn.style.transform = 'perspective(900px) rotateY(' + (x * 5) + 'deg) rotateX(' + (-y * 5) + 'deg)';
      });
      hero.addEventListener('pointerleave', () => { const inn = hero.querySelector('.ft-hero-in'); if (inn) inn.style.transform = ''; });
    }
    const flip = phone.querySelector('#ftFlip');
    if (flip) flip.addEventListener('click', () => { flip.classList.add('is-flipped'); setTimeout(() => X.acts['ft-reveal'](), 420); });
    ['#ftBirthY', '#ftBirthM', '#ftBirthD'].forEach(sel => {
      const el = phone.querySelector(sel); if (!el) return;
      el.addEventListener('change', () => {
        const st = A().state(), f = F(st);
        const y = +(phone.querySelector('#ftBirthY') || {}).value, m = +(phone.querySelector('#ftBirthM') || {}).value, d = +(phone.querySelector('#ftBirthD') || {}).value;
        captureInputs(f);
        if (y && m && d) { A().save(); A().render(); }
        else if (y && m) { /* 일 선택지를 그 달 일수에 맞게 다시 그림 (고른 해·월 유지) */
          const keep = f.birth; f.birth = ymd(y, m, Math.min(d || 1, daysInMonth(y, m, f.cal)));
          A().save(); A().render();
          const dEl = phone.querySelector('#ftBirthD'); if (dEl && !d) { dEl.value = ''; }
          if (!d) { const st2 = A().state(), f2 = F(st2); f2.birth = keep; A().save(); }
        }
      });
    });
    ['#ftName'].forEach(sel => {
      const el = phone.querySelector(sel); if (!el) return;
      el.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); X.acts['ft-apply'](); } });
    });
  };

  window.ATFortune = { today: todayFortune, zodiac: zodiacFortune, zodiacRanking, name: nameReading, manseryeok, sipsin, unsung, relations, sinsal, daeun, seunList, wolunList, solarToLunar, lunarToSolar, resolveBirth, state: F, sijeon: SIJEON, sijeonIndex, daysInMonth };
})();
