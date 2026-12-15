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
    if (typeof f.zodiac !== 'number' || f.zodiac < 0 || f.zodiac > 11) f.zodiac = -1;
    if (f.cal !== 'lunar') f.cal = 'solar';   /* 생년월일 입력 기준: solar 양력 / lunar 음력 */
    if (typeof f.leap !== 'boolean') f.leap = false;   /* 음력 윤달 여부 */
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
      '욕심을 내려놓을수록 길이 열리는 날이에요. 가볍게, 그러나 꾸준히 가 보세요.'],
    wealth: ['지갑을 여닫는 손끝에 신중함이 필요한 날이에요. 꼭 필요한 것만 고르세요.',
      '작은 수입의 씨앗이 보이는 날이에요. 기록해 두면 다음 기회가 돼요.',
      '나눔이 재물운을 키우는 날이에요. 작은 베풂이 돌아와요.',
      '충동구매만 피하면 재물 흐름이 안정되는 날이에요.'],
    love: ['따뜻한 말 한마디가 관계를 빛내는 날이에요.',
      '상대의 이야기를 끝까지 들어 주면 마음이 가까워지는 날이에요.',
      '솔직한 표현이 오해를 푸는 날이에요. 미루지 말고 전해 보세요.',
      '혼자만의 시간도 소중한 날이에요. 나를 돌보는 마음이 인연운을 밝혀요.'],
    health: ['물 한 잔과 가벼운 스트레칭이 하루를 가볍게 하는 날이에요.',
      '무리하지 말고 리듬을 지키면 컨디션이 오르는 날이에요.',
      '따뜻하게 먹고 일찍 쉬면 내일이 더 맑아지는 날이에요.',
      '햇볕 아래 짧은 산책이 기운을 채우는 날이에요.'],
    work: ['집중력이 살아나는 날이에요. 어려운 일부터 처리해 보세요.',
      '협업에서 빛나는 날이에요. 의견을 나누면 답이 보여요.',
      '정리 정돈이 일운을 여는 날이에요. 책상부터 맑게 해 보세요.',
      '새로운 시도가 어울리는 날이에요. 작게 시작해 보세요.']
  };
  const LUCKY_COLORS = [['황금빛', '#E9B949'], ['자수정 보라', '#7C5CD6'], ['루비 붉은빛', '#C62F4D'], ['비취 초록', '#2E9E7B'], ['청옥 파랑', '#2F6FD0'], ['진주 흰빛', '#EDE6D6'], ['호박 주황', '#E07B2A'], ['먹빛 검정', '#2B2440']];
  const LUCKY_DIRS = ['동쪽', '서쪽', '남쪽', '북쪽', '동남쪽', '서남쪽', '동북쪽', '서북쪽'];
  const LUCKY_FOODS = ['따뜻한 국물 요리', '노란 과일', '견과류 한 줌', '향긋한 차', '달콤한 떡', '신선한 채소', '구수한 밥상'];
  const CAUTIONS = ['급한 결정은 한 박자 쉬고 내리세요.', '말실수를 조심하면 하루가 편안해요.', '잃어버리기 쉬운 날이니 소지품을 챙기세요.', '무리한 약속은 줄이는 편이 좋아요.', '감정이 앞설 때는 깊이 숨 쉬어 보세요.'];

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
        '<p class="ft-caution">' + ic('info', 'ic--s') + ' 오늘의 조심: ' + esc(fort.caution) + '</p>'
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
        (man.pillars.length < 4 ? '<p class="ft-note">태어난 시간을 넣으면 시주까지 함께 볼 수 있어요.</p>' : '')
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
      const st = A().state(), f = F(st);
      f.revealed = todayFortune(f).key; A().save(); A().render();
      A().toast('오늘의 운세가 열렸어요', 'sparkle');
    },
    'ft-zodiac': (el) => {
      const st = A().state(), f = F(st);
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
      const ps = Array.from({ length: 42 }, () => ({ x: Math.random(), y: Math.random(), r: 0.8 + Math.random() * 2.2, s: 0.0006 + Math.random() * 0.0018, o: 0.25 + Math.random() * 0.75 }));
      const tick = () => {
        if (!alive || !document.body.contains(canvas)) { cancelAnimationFrame(raf); return; }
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

  window.ATFortune = { today: todayFortune, zodiac: zodiacFortune, zodiacRanking, name: nameReading, manseryeok, solarToLunar, lunarToSolar, resolveBirth, state: F, sijeon: SIJEON, sijeonIndex, daysInMonth };
})();
