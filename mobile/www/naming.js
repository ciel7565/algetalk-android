/* 알지톡 한글이름 작명 — 세종대왕 작명법 (첨부 자료 "세종대왕작명법" 33쪽의 규칙 그대로)

   1) 소리오행: 이름을 첫소리·받침 순서로 늘어놓고 닿소리마다 오행을 붙인다
        木 ㄱㅋ · 火 ㄴㄷㄹㅌ · 土 ㅇㅎ · 金 ㅅㅈㅊ · 水 ㅁㅂㅍ          (된소리는 예사소리와 같은 오행)
        상생  水→木→火→土→金→水       상극  木剋土 · 土剋水 · 水剋火 · 火剋金 · 金剋木
   2) 성씨 유형에 따라 이웃한 소리끼리의 관계를 본다
        ① 받침 있는 상생 성씨(김·정·박·원)  이름 전체가 상생이어야 한다
        ② 받침 있는 상극 성씨(강·남·임·전)  마법1 통관(성 다음 글자 첫소리가 둘을 이어 주는 오행)
                                            마법2 성의 받침부터 끝까지 상생   마법3 처음부터 끝까지 모두 상극
        ③ 받침 없는 성씨(고·이·최·배)       모두 상생이거나 모두 상극 (섞이면 안 됨)
        ④ 같은 오행 성씨(황·홍)             상생으로 잇는다 (상극 금지)
   3) 음양: 거센소리·된소리 = 양, 예사소리 = 음 / 밝은 모음(ㅏㅑㅗㅛ) = 양, 어두운 모음(ㅓㅕㅜㅠㅡ) = 음 — 고루 섞이면 좋다
   자료에 없는 부분은 앱에서 이렇게 정했다(화면에도 적어 둔다): 같은 오행이 이웃하면(비화) 상생도 상극도 아닌 것으로 보고,
   겹모음은 모음조화에 따라 나누며(ㅐㅘㅚ 양 · ㅔㅝㅟㅢ 음 · ㅣ 중성), 두 글자 성은 성의 마지막 글자로 유형을 정한다. */
(function () {
  'use strict';
  const AT = window.AT, X = window.ATX;
  if (!AT || !X) return;
  const S = AT.screens, ic = AT.ic, esc = AT.escHtml, appbar = AT.appbar, tabbar = AT.tabbar;
  const A = () => window.ATApp;

  /* ---------- 엔진 ---------- */
  const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'.split('');
  const JUNG = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ'.split('');
  const JONG = ['', 'ㄱ', 'ㄲ', 'ㄳ', 'ㄴ', 'ㄵ', 'ㄶ', 'ㄷ', 'ㄹ', 'ㄺ', 'ㄻ', 'ㄼ', 'ㄽ', 'ㄾ', 'ㄿ', 'ㅀ', 'ㅁ', 'ㅂ', 'ㅄ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
  const JONG1 = { 'ㄳ': 'ㄱ', 'ㄵ': 'ㄴ', 'ㄶ': 'ㄴ', 'ㄺ': 'ㄹ', 'ㄻ': 'ㄹ', 'ㄼ': 'ㄹ', 'ㄽ': 'ㄹ', 'ㄾ': 'ㄹ', 'ㄿ': 'ㄹ', 'ㅀ': 'ㄹ', 'ㅄ': 'ㅂ' };   // 겹받침은 앞 소리로
  const SAVE_MAX = 30;                                          // 저장할 수 있는 이름 수 (서버 me/sync 도 30개까지 받는다)
  const EL = { 'ㄱ': 'wood', 'ㅋ': 'wood', 'ㄲ': 'wood', 'ㄴ': 'fire', 'ㄷ': 'fire', 'ㄹ': 'fire', 'ㅌ': 'fire', 'ㄸ': 'fire', 'ㅇ': 'earth', 'ㅎ': 'earth',
    'ㅅ': 'metal', 'ㅈ': 'metal', 'ㅊ': 'metal', 'ㅆ': 'metal', 'ㅉ': 'metal', 'ㅁ': 'water', 'ㅂ': 'water', 'ㅍ': 'water', 'ㅃ': 'water' };
  const ELN = { wood: ['木', '나무'], fire: ['火', '불'], earth: ['土', '흙'], metal: ['金', '쇠'], water: ['水', '물'] };
  const GEN = { water: 'wood', wood: 'fire', fire: 'earth', earth: 'metal', metal: 'water' };     // 앞이 뒤를 살린다
  const KILL = { wood: 'earth', earth: 'water', water: 'fire', fire: 'metal', metal: 'wood' };     // 앞이 뒤를 누른다
  const YANG_C = 'ㅋㅌㅍㅊㅎㄲㄸㅃㅆㅉ', YANG_V = 'ㅏㅑㅗㅛㅐㅒㅘㅙㅚ', YIN_V = 'ㅓㅕㅜㅠㅡㅔㅖㅝㅞㅟㅢ';
  const rel = (a, b) => a === b ? 'same' : (GEN[a] === b || GEN[b] === a) ? 'good' : 'bad';
  const relText = (a, b) => a === b ? ELN[a][0] + '·' + ELN[b][0] + ' 같은 오행' : GEN[a] === b ? ELN[a][0] + '生' + ELN[b][0] : GEN[b] === a ? ELN[b][0] + '生' + ELN[a][0] : KILL[a] === b ? ELN[a][0] + '剋' + ELN[b][0] : ELN[b][0] + '剋' + ELN[a][0];
  const isHangul = s => /^[가-힣]+$/.test(s);
  function split(ch) {
    const c = ch.charCodeAt(0) - 0xAC00;
    if (c < 0 || c > 11171) return null;
    const jo = JONG[c % 28];
    return { ch: ch, cho: CHO[Math.floor(c / 588)], jung: JUNG[Math.floor((c % 588) / 28)], jong: JONG1[jo] || jo };
  }
  /* 복성 — 오늘날 이어지는 복성 + 창설·귀화 복성 + 옛 기록의 복성까지 */
  const DOUBLE = ['남궁', '황보', '제갈', '사공', '선우', '서문', '독고', '동방',
    '어금', '망절', '무본', '황목', '등정', '장곡', '강전', '소봉', '서촌', '흑치', '석말', '사마', '을지'];
  /* 한국 성씨 전체 목록 (통계청·성씨 목록 기준, 복성·희귀 성·두음 표기 포함) — 복성 자동 인식·결과 계산용 (선택 UI 없음, 직접 입력만) */
  const SURNAMES = ('가 간 갈 감 강 개 견 경 계 고 곡 곤 골 공 곽 관 교 구 국 군 굴 궁 궉 권 근 금 기 길 김 ' +
    '나 라 난 란 낙 락 남 낭 랑 내 노 로 뇌 뢰 누 루 ' +
    '다 단 담 당 대 도 독 돈 동 두 등 ' +
    '류 리 림 려 마 막 만 매 맹 명 모 목 묘 무 묵 문 미 민 ' +
    '박 반 방 배 백 범 벽 변 보 복 봉 부 분 비 빈 빙 ' +
    '사 삼 상 새 색 서 석 선 설 섭 성 소 손 송 수 숙 순 승 시 신 심 십 즙 ' +
    '아 안 애 야 양 어 언 엄 여 연 련 염 렴 엽 영 예 오 옥 온 옹 완 왕 요 용 룡 우 운 원 위 유 육 륙 윤 은 음 이 인 임 ' +
    '자 잠 장 저 전 점 정 제 조 존 종 좌 주 준 증 지 진 ' +
    '차 창 채 척 천 초 총 최 추 춘 쾌 탁 탄 태 파 판 팽 편 평 포 표 풍 피 필 ' +
    '하 학 한 함 해 허 헌 현 형 호 홍 화 환 황 후 훈 흥 치').split(' ').concat(DOUBLE);
  const SURNAME_SET = new Set(SURNAMES);

  /* 성씨 194개 — 첨부 자료 「한국의 성씨 목록」(통계청 인구주택총조사 기준, 한글·영어 로마자·대표 한자) 그대로 */
  const SURNAME_INFO = [["가","Ga / Ka","賈"],["간","Gan / Kan","簡"],["갈","Gal / Kal","葛"],["감","Gam / Kam","甘"],["강","Kang / Gang","姜, 康, 强, 剛"],["강전","Gangjeon / Kangjeon","岡田 (복성)"],["개","Gae / Kae","介"],["견","Gyeon / Kyeon","甄, 堅"],["경","Gyeong / Kyeong","慶, 景, 京"],["계","Gye / Kye","桂"],["고","Go / Ko","高"],["곡","Gok / Kok","曲"],["공","Gong / Kong","孔, 公"],["곽","Gwak / Kwak","郭"],["관","Gwan / Kwan","管, 關"],["교","Gyo / Kyo","橋, 喬"],["구","Gu / Koo / Ku","具, 丘, 邱"],["국","Guk / Kook / Kuk","鞠, 國, 菊"],["군","Gun / Kun","君"],["궁","Gung / Kung","弓"],["궉","Gwok / Kwok","鴌"],["권","Kwon / Gwon","權"],["근","Geun / Keun","斤"],["금","Geum / Keum","琴, 金"],["기","Gi / Ki","奇, 箕"],["길","Gil / Kil","吉"],["김","Kim / Gim","金"],["나","Na / Ra","羅"],["난","Nan","欒"],["남","Nam","南"],["남궁","Namgung / Namkoong","南宮 (복성)"],["낭","Nang","浪"],["내","Nae","乃, 奈"],["노","Noh / No / Ro","盧, 魯, 路"],["뇌","Noe","雷"],["누","Nu","樓"],["단","Dan","段, 單"],["담","Dam","譚"],["당","Dang","唐"],["대","Dae","大"],["도","Do","都, 陶, 道"],["독고","Dokgo","獨孤 (복성)"],["돈","Don","頓"],["동","Dong","董, 童"],["동방","Dongbang","東方 (복성)"],["두","Du / Doo","杜"],["라","Ra / Na","羅"],["란","Ran","欒"],["랑","Rang","浪"],["려","Ryeo / Yeo","呂"],["로","Ro / Noh","盧, 魯, 路"],["뢰","Roe","雷"],["류","Ryu / Yoo / Yu","柳, 劉"],["리","Ri / Lee / Yi","李"],["림","Rim / Lim / Im","林"],["마","Ma","馬, 麻"],["만","Man","萬"],["망절","Mangjeol","網切 (복성)"],["매","Mae","梅"],["맹","Maeng","孟"],["명","Myeong / Myung","明"],["모","Mo","牟, 毛"],["목","Mok","睦"],["묘","Myo","苗"],["묵","Muk","墨"],["문","Moon / Mun","文"],["미","Mi","米"],["민","Min","閔"],["박","Park / Bak / Pak","朴"],["반","Ban / Pan","潘, 班"],["방","Bang / Pang","方, 房, 龐, 邦"],["배","Bae / Pae","裵"],["백","Baek / Paik / Baik","白"],["번","Beon","樊"],["범","Beom / Bum","范, 凡"],["변","Byun / Byeon","邊, 卞"],["보","Bo","保, 寶"],["복","Bok","卜"],["봉","Bong","奉, 鳳"],["부","Bu / Boo","夫, 傅"],["비","Bi","丕"],["빈","Bin","賓, 彬"],["빙","Bing","氷"],["사","Sa","史, 謝, 司"],["사공","Sagong","司空 (복성)"],["산","San","山"],["삼","Sam","森, 杉"],["상","Sang","尙"],["서","Seo / Suh","徐, 西"],["서문","Seomun","西門 (복성)"],["석","Seok / Suk","石, 昔"],["선","Seon / Sun","宣"],["선우","Seonu / Sunwoo","鮮于 (복성)"],["설","Seol / Sul","薛, 偰"],["섭","Seop / Sub","葉"],["성","Sung / Seong","成"],["소","So","蘇, 邵"],["소봉","Sobong","小峰 (복성)"],["손","Son / Sohn","孫"],["송","Song","宋, 松"],["수","Su / Soo","水, 洙"],["순","Sun / Soon","荀, 舜, 淳, 順"],["승","Seung","昇, 承"],["시","Si / Shi","柴, 施"],["신","Shin / Sin","申, 辛, 愼"],["심","Shim / Sim","沈"],["십","Sip","什"],["아","Ah / A","阿"],["안","Ahn / An","安"],["애","Ae","艾"],["야","Ya","夜"],["양","Yang / Ryang","梁, 楊"],["어","Eo / Uh","魚"],["어금","Eogeum","魚金 (복성)"],["엄","Eom / Um","嚴"],["여","Yeo / Ryeo","呂, 余"],["연","Yeon / Youn","延, 連, 燕"],["염","Yeom / Yum","廉"],["엽","Yeop / Yup","葉"],["영","Yeong / Young","永, 榮, 影"],["예","Ye","芮"],["오","Oh / O","吳"],["옥","Ok","玉"],["온","On","溫"],["옹","Ong","邕, 雍"],["왕","Wang","王"],["요","Yo","姚"],["용","Yong","龍"],["우","Woo / U","禹, 于"],["운","Un / Woon","雲, 芸"],["원","Won","元, 袁, 苑"],["위","Wi","魏, 韋"],["유","Yoo / Yu / Ryu","柳, 劉, 兪, 庾"],["육","Yuk / Yook","陸"],["윤","Yoon / Yun","尹"],["은","Eun","殷"],["음","Eum","陰"],["이","Lee / Yi / Rhee","李, 伊, 異"],["인","In","印"],["임","Lim / Im / Yim","林, 任"],["자","Ja","慈"],["장","Jang / Chang","張, 蔣, 章, 莊"],["전","Jeon / Jun / Chun","全, 田, 錢"],["점","Jeom","占"],["정","Jung / Jeong / Chung","鄭, 丁, 程"],["제","Je","諸"],["제갈","Jegal","諸葛 (복성)"],["조","Jo / Cho","趙, 曺"],["종","Jong","宗, 鍾"],["좌","Jwa","左"],["주","Joo / Ju / Chu","周, 朱"],["준","Jun / Joon","俊"],["즙","Jeup","汁"],["증","Jeung","曾, 增"],["지","Ji / Jee","池, 智"],["진","Jin / Chin","陳, 秦, 晉, 眞"],["차","Cha","車"],["창","Chang","昌, 倉"],["채","Chae","蔡"],["천","Cheon / Chun","千, 天"],["초","Cho","楚, 初"],["총","Chong","叢"],["최","Choi / Choe","崔"],["추","Choo / Chu","秋, 鄒"],["쾌","Kwae","快"],["탁","Tak","卓"],["탄","Tan","彈"],["태","Tae","太"],["판","Pan","判"],["팽","Paeng","彭"],["편","Pyeon / Pyun","片"],["평","Pyeong / Pyung","平"],["포","Po","包"],["표","Pyo","表"],["풍","Poong / Pung","風, 馮"],["피","Pi","皮"],["필","Pil","弼"],["하","Ha","河, 夏"],["학","Hak","學"],["한","Han","韓, 漢"],["함","Ham","咸"],["해","Hae","海"],["허","Heo / Hur / Huh","許"],["현","Hyun / Hyeon","玄"],["형","Hyeong / Hyung","邢"],["호","Ho","扈, 胡, 鎬"],["홍","Hong","洪"],["화","Hwa","化"],["환","Hwan","桓"],["황","Hwang","黃"],["황목","Hwangmok","荒木 (복성)"],["황보","Hwangbo","皇甫 (복성)"],["후","Hu / Hoo","侯, 后"],["흥","Heung","興"]];
  const SUR_INFO = {}; SURNAME_INFO.forEach(x => { SUR_INFO[x[0]] = x; });
  /* 한글 음절 → 영어 발음 표기 (국립국어원 로마자 표기법 기준 간이 변환) */
  const ROM_CHO = ['g','kk','n','d','tt','r','m','b','pp','s','ss','','j','jj','ch','k','t','p','h'];
  const ROM_JUNG = ['a','ae','ya','yae','eo','e','yeo','ye','o','wa','wae','oe','yo','u','wo','we','wi','yu','eu','ui','i'];
  const ROM_JONG = ['','k','k','k','n','n','n','t','l','k','m','l','l','l','p','l','m','p','p','t','t','ng','t','t','k','t','p','t'];
  function romanSyl(ch){ const c=ch.charCodeAt(0)-0xAC00; if(c<0||c>11171) return ch;
    return ROM_CHO[Math.floor(c/588)] + ROM_JUNG[Math.floor((c%588)/28)] + ROM_JONG[c%28]; }
  const cap = t => t ? t.charAt(0).toUpperCase()+t.slice(1) : t;
  const roman = hangul => cap(String(hangul||'').split('').map(romanSyl).join(''));
  const romanHyphen = hangul => String(hangul||'').split('').map(romanSyl).map(cap).join('-');
  /* 성씨 영어 표기: 자료의 대표 표기(첫 번째) 우선, 없으면 로마자 변환 */
  const surEng = sur => SUR_INFO[sur] ? SUR_INFO[sur][1].split('/')[0].trim() : roman(sur);
  const surEngAll = sur => SUR_INFO[sur] ? SUR_INFO[sur][1] : roman(sur);
  const fullEng = (sur,given) => surEng(sur) + ' ' + roman(given);

  /* 이름 풀이: analyze('김', '수연') → { ok, type, rule, nodes, rels, why[], yy } */
  function analyze(sur, given) {
    const full = sur + given;
    if (!isHangul(sur) || !isHangul(given) || sur.length > 2 || given.length < 1 || given.length > 3) return null;
    const syl = full.split('').map(split), nodes = [];
    syl.forEach((s, i) => {
      nodes.push({ j: s.cho, el: EL[s.cho], syl: i, pos: 'cho' });
      if (s.jong) nodes.push({ j: s.jong, el: EL[s.jong], syl: i, pos: 'jong' });
    });
    const rels = nodes.slice(1).map((n, i) => rel(nodes[i].el, n.el));
    /* 복성은 성의 마지막 글자로 유형을 정하므로 판정도 마지막 글자부터 본다.
       (제갈·선우처럼 성 안의 소리 관계만으로 추천이 0개가 되지 않게) */
    const startNode = nodes.findIndex(n => n.syl === sur.length - 1);
    const jrels = rels.slice(startNode);
    const bad = jrels.indexOf('bad') >= 0, good = jrels.indexOf('good') >= 0;
    const last = syl[sur.length - 1], a = EL[last.cho], b = last.jong ? EL[last.jong] : null;
    const type = !b ? 'open' : a === b ? 'same' : rel(a, b) === 'good' ? 'gen' : 'clash';
    const name = i => '‘' + syl[nodes[i].syl].ch + '’의 ' + (nodes[i].pos === 'cho' ? '첫소리 ' : '받침 ') + nodes[i].j + '(' + ELN[nodes[i].el][0] + ')';
    const firstBad = () => { const i = startNode + jrels.indexOf('bad'); return name(i) + '과 ' + name(i + 1) + '이 부딪혀요 (' + relText(nodes[i].el, nodes[i + 1].el) + ')'; };
    const firstGood = () => { const i = startNode + jrels.indexOf('good'); return name(i) + '과 ' + name(i + 1) + '은 상생이에요 (' + relText(nodes[i].el, nodes[i + 1].el) + ')'; };
    let ok = false, rule = '', why = [];
    if (type === 'gen' || type === 'same') {
      ok = !bad; rule = ok ? 'flow' : '';
      why.push(ok ? (good ? '성부터 이름 끝까지 모든 소리가 상생으로 이어져요.' : '같은 오행이 이어져 부딪히는 소리가 없어요.') : firstBad() + '. 이 성씨는 이름 전체가 상생이어야 해요.');
    } else if (type === 'open') {
      if (!bad) { ok = true; rule = 'flow'; why.push(good ? '모든 소리가 상생으로 이어져요.' : '같은 오행이 이어져 부딪히는 소리가 없어요.'); }
      else if (!good) { ok = true; rule = 'allclash'; why.push('처음부터 끝까지 모두 상극이라 한결같아요. 받침 없는 성씨는 모두 상극인 이름도 좋아요.'); }
      else why.push('상생과 상극이 섞였어요. ' + firstGood() + ', 그런데 ' + firstBad() + '. 받침 없는 성씨는 모두 상생이거나 모두 상극이어야 해요.');
    } else {
      const ctrl = KILL[a] === b ? a : b, med = GEN[ctrl];                                   // 누르는 쪽 → 통관 오행 → 눌리는 쪽
      const mid = syl[sur.length], jongAt = nodes.findIndex(n => n.syl === sur.length - 1 && n.pos === 'jong');
      const after = rels.slice(jongAt).indexOf('bad') < 0;
      if (EL[mid.cho] === med) { ok = true; rule = 'bridge'; why.push('성 안의 상극(' + relText(a, b) + ')을 ‘' + mid.ch + '’의 첫소리 ' + mid.cho + '(' + ELN[med][0] + ')가 이어 줘요 — 통관(마법 1).'); }
      else if (after) { ok = true; rule = 'after'; why.push('성의 받침 ' + last.jong + '(' + ELN[b][0] + ')부터 이름 끝까지 상생으로 이어져요 — 마법 2.'); }
      else if (!good) { ok = true; rule = 'allclash'; why.push('처음부터 끝까지 모두 상극이라 한결같아요 — 마법 3.'); }
      else why.push('성 안에 상극(' + relText(a, b) + ')이 있는데, 통관 오행 ' + ELN[med][0] + '(' + Object.keys(EL).filter(k => EL[k] === med && CHO.indexOf(k) >= 0 && YANG_C.indexOf(k) < 0).concat(Object.keys(EL).filter(k => EL[k] === med && 'ㅋㅌㅍㅊㅎ'.indexOf(k) >= 0)).join('·') + ')으로 시작하지도, 받침부터 상생으로 이어지지도, 모두 상극이지도 않아요.');
    }
    let cy = 0, cn = 0, vy = 0, vn = 0;
    nodes.forEach(n => { if (YANG_C.indexOf(n.j) >= 0) cy++; else cn++; });
    syl.forEach(s => { if (YANG_V.indexOf(s.jung) >= 0) vy++; else if (YIN_V.indexOf(s.jung) >= 0) vn++; });
    return { ok: ok, type: type, rule: rule, why: why, sur: sur, given: given, syl: syl, nodes: nodes, rels: rels, bad: jrels.filter(r => r === 'bad').length, good: jrels.filter(r => r === 'good').length,
      yy: { cy: cy, cn: cn, vy: vy, vn: vn, vowel: vy > 0 && vn > 0, cons: cy > 0 && cn > 0 } };
  }

  const TYPE = {
    gen: ['받침 있는 상생 성씨', '성의 첫소리와 받침이 서로 살리는 사이예요. 이름의 모든 소리가 상생으로 이어져야 해요.'],
    clash: ['받침 있는 상극 성씨', '성 안에서 첫소리와 받침이 부딪혀요. ① 통관: 성 다음 글자의 첫소리가 둘을 이어 주는 오행 ② 받침부터 끝까지 상생 ③ 처음부터 끝까지 모두 상극 — 셋 중 하나면 좋아요.'],
    open: ['받침 없는 성씨', '모든 소리가 상생이거나, 모든 소리가 상극이어야 해요. 섞이면 안 돼요.'],
    same: ['같은 오행 성씨', '성의 첫소리와 받침이 같은 오행이에요. 이름은 상생으로 잇고 상극은 피해요.']
  };
  const RULE = { flow: '전체 상생', bridge: '통관 · 마법 1', after: '받침부터 상생 · 마법 2', allclash: '전체 상극' };

  /* ---------- 이름 재료 ---------- */
  /* 순우리말 이름 — [이름, 느낌(f 여 · m 남 · u 두루), 흔히 쓰는 뜻] */
  const PURE = [['가람', 'u', '강'], ['가온', 'u', '세상의 가운데'], ['가을', 'u', '가을'], ['고은', 'f', '고운'], ['그루', 'm', '나무 한 그루'], ['나래', 'f', '날개'], ['나리', 'f', '나리꽃'], ['나봄', 'f', '봄에 태어난'],
    ['노을', 'u', '노을'], ['누리', 'u', '온 세상'], ['다래', 'f', '다래 열매'], ['다솜', 'f', '사랑'], ['다온', 'u', '좋은 일이 다 온다'], ['단비', 'f', '꼭 필요할 때 내리는 비'], ['도담', 'u', '야무지고 탐스럽게'], ['두리', 'u', '둥글게 어울려'],
    ['라온', 'u', '즐거운'], ['마루', 'm', '꼭대기 · 하늘'], ['미르', 'm', '용'], ['미리내', 'f', '은하수'], ['바다', 'u', '바다'], ['보람', 'u', '보람'], ['보라', 'f', '보랏빛'], ['보미', 'f', '봄에 태어난'], ['빛나', 'f', '빛나다'],
    ['사랑', 'f', '사랑'], ['새봄', 'f', '새봄'], ['새롬', 'f', '새로움'], ['샛별', 'f', '새벽 금성'], ['소담', 'f', '탐스러운'], ['소리', 'f', '소리'], ['슬기', 'u', '슬기'], ['시내', 'u', '시냇물'], ['아라', 'f', '바다'], ['아람', 'u', '탐스럽게 익은 열매'],
    ['아롱', 'f', '아롱아롱 빛나는'], ['아름', 'f', '아름다움'], ['아리', 'f', '곱고 아리따운'], ['여름', 'u', '여름 · 열매'], ['예슬', 'f', '예쁘고 슬기로운'], ['우리', 'u', '우리'], ['윤슬', 'f', '햇빛에 반짝이는 잔물결'], ['이든', 'm', '착하고 어진'],
    ['이슬', 'f', '이슬'], ['잎새', 'f', '나뭇잎'], ['진솔', 'u', '참되고 솔직한'], ['초롱', 'f', '맑고 또렷한'], ['푸름', 'u', '푸르름'], ['하나', 'f', '하나'], ['하늘', 'u', '하늘'], ['하람', 'u', '하늘이 내린 사람'], ['하랑', 'u', '함께 높이'],
    ['하루', 'u', '하루'], ['한결', 'm', '한결같은'], ['한별', 'u', '크고 밝은 별'], ['한빛', 'u', '큰 빛'], ['한솔', 'm', '큰 소나무'], ['한울', 'm', '큰 울타리 · 온 누리'], ['해나', 'f', '해가 나다'], ['해든', 'u', '해가 든'], ['해솔', 'u', '해처럼 밝고 솔처럼 푸른'],
    ['별', 'u', '별'], ['봄', 'f', '봄'], ['솔', 'u', '소나무'], ['온', 'u', '모든 · 온전한'], ['결', 'u', '고운 결'], ['담', 'u', '담다'], ['든', 'u', '속이 든'],
    ['가람', 'u', '강'], ['가온누리', 'u', '세상의 가운데'], ['고운', 'f', '고운'], ['그림', 'u', '그림'], ['기쁨', 'u', '기쁨'], ['나눔', 'u', '나눔'], ['나루', 'u', '나루터'],
    ['나무', 'u', '나무'], ['내음', 'u', '향기'], ['노래', 'u', '노래'], ['누림', 'u', '누림'], ['다님', 'u', '다님'], ['달빛', 'u', '달빛'], ['달님', 'u', '달님'],
    ['도란', 'u', '도란도란'], ['두레', 'u', '두레'], ['라라', 'f', '즐거운 소리'], ['마음', 'u', '마음'], ['모아', 'u', '모아'], ['미소', 'f', '미소'],
    ['바람', 'u', '바람'], ['바른', 'u', '바른'], ['별빛', 'u', '별빛'], ['별하', 'u', '별처럼 높은'], ['보듬', 'u', '보듬다'], ['봄빛', 'f', '봄빛'],
    ['빛가람', 'u', '빛나는 강'], ['사랑', 'f', '사랑'], ['새나', 'f', '새처럼 나는'], ['새빛', 'u', '새로운 빛'], ['새솔', 'u', '새 소나무'], ['샘물', 'u', '샘물'],
    ['소나', 'f', '소나무처럼'], ['소망', 'u', '소망'], ['솔바람', 'u', '소나무 바람'], ['솔빛', 'u', '소나무 빛'], ['수리', 'u', '높이 나는'], ['숨결', 'u', '숨결'],
    ['아라온', 'u', '바다처럼 즐거운'], ['아리솔', 'f', '곱고 푸른'], ['아침', 'u', '아침'], ['여울', 'u', '여울'], ['연두', 'u', '연둣빛'], ['예담', 'f', '예쁘게 담다'],
    ['예솔', 'f', '예쁜 소나무'], ['온누리', 'u', '온 세상'], ['온새미로', 'u', '자연 그대로'], ['우리', 'u', '우리'], ['윤빛', 'u', '윤나는 빛'], ['은하', 'f', '은하'],
    ['이레', 'u', '일곱'], ['이룸', 'u', '이룸'], ['자람', 'u', '자람'], ['자운', 'u', '자줏빛 구름'], ['조은', 'u', '좋은'], ['지음', 'u', '지음'],
    ['차오름', 'u', '차오름'], ['찬솔', 'u', '찬 소나무'], ['찬하', 'u', '찬 하늘'], ['초아', 'f', '초처럼 맑은'], ['초원', 'u', '초원'], ['푸른', 'u', '푸른'],
    ['하나', 'f', '하나'], ['하늘', 'u', '하늘'], ['하람', 'u', '하늘이 내린'], ['하린', 'f', '하늘처럼 맑은'], ['한가람', 'u', '큰 강'], ['한나래', 'u', '큰 날개'],
    ['한누리', 'u', '큰 세상'], ['한바다', 'u', '큰 바다'], ['한빛', 'u', '큰 빛'], ['한울', 'm', '큰 울타리'], ['해가람', 'u', '해와 강'], ['해나래', 'u', '해와 날개'],
    ['해누리', 'u', '해와 세상'], ['해빛', 'u', '햇빛'], ['해아', 'u', '해처럼'], ['햇살', 'u', '햇살'], ['호수', 'u', '호수'], ['희망', 'u', '희망']];
  /* 자주 쓰는 이름 글자 — 앞 글자·뒤 글자, 여자 느낌·남자 느낌 */
  const FIRST = { f: '서지예유은아소다나채세수연가보해하윤민주혜효희시이라리새슬채린별봄온율설현진경미정효경숙영자순옥화선미경애란숙자', m: '민준도현지서우건태승성재정진시하은윤동상경규기강찬한선영주이로태호석범철영수광명병철종대인호재' };
  const SECOND = { f: '연은아윤서현진원린율나희영인빈주지수경리미솔슬봄별온랑람하해린아정숙자순옥화선미경애란혜경', m: '준우현호훈민원진석성혁환후재찬율빈겸건규기영수한결온담솔호석범철광명병종대인재' };
  const SOLO = { f: '솔봄별온율린설은윤진현아연서지수민채다예유하소나리미경희영인빈주원랑람해새슬', m: '준진현민솔온율결담훈건산한우호석범철태승성재정시하은윤동상경규기강찬선영주이로' };
  const POPULAR = '서연 서윤 지우 서현 민서 하은 하윤 윤서 지유 지민 채원 수아 지아 서아 다은 예은 수빈 지윤 소율 예린 민준 서준 도윤 예준 시우 하준 주원 지호 지후 준우 준서 도현 건우 현우 우진 선우 유준 연우 서진 정우 은우 이준 시윤 민재 현준'.split(' ');
  const rng = seed => { let s = (seed * 2654435761) >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; };

  /* 이름 추천: 규칙을 통과한(O) 이름만, 점수 순 */
  function suggest(sur, opt) {
    opt = opt || {};
    const g = opt.gender === 'f' || opt.gender === 'm' ? opt.gender : 'all', len = opt.len === '1' || opt.len === '2' ? opt.len : 'any';
    const cand = new Map();
    const add = (given, kind, tag, mean) => { if (!cand.has(given)) cand.set(given, { given: given, kind: kind, tag: tag, mean: mean || '' }); };
    PURE.forEach(p => { if ((g === 'all' || p[1] === 'u' || p[1] === g) && (len === 'any' || p[0].length === +len)) add(p[0], 'pure', p[1], p[2]); });
    if (!opt.pure) {
      (g === 'all' ? ['f', 'm'] : [g]).forEach(k => {
        if (len !== '1') FIRST[k].split('').forEach(x => SECOND[k].split('').forEach(y => { if (x !== y) add(x + y, 'combo', k); }));
        if (len !== '2') SOLO[k].split('').forEach(x => add(x, 'combo', k));
      });
    }
    const rand = rng((opt.seed | 0) + 7), out = [];
    cand.forEach(c => {
      if (c.given.indexOf(sur.slice(-1)) >= 0) return;                                        // 성과 같은 글자가 들어간 이름은 뺀다
      const r = analyze(sur, c.given); if (!r || !r.ok) return;
      let score = 50 + (r.rule === 'flow' ? 20 : r.rule === 'after' ? 15 : r.rule === 'bridge' ? (r.bad <= 1 ? 16 : 9) : 8) + (r.yy.vowel ? 10 : 0) + (r.yy.cons ? 5 : 0) + (c.kind === 'pure' ? 5 : 0) + (POPULAR.indexOf(c.given) >= 0 ? 6 : 0) + r.good * 2;
      score += rand() * 7;                                                                    // 비슷한 점수끼리는 "다른 이름 더 보기"마다 순서가 달라진다
      out.push(Object.assign(c, { r: r, score: score }));
    });
    if (!out.length && !opt._wide) {
      /* 희귀 성·좁은 조건에서도 결과가 나오게 재료와 글자 수를 넓혀 다시 찾는다 */
      const wide = suggest(sur, { gender: 'all', len: 'any', pure: false, seed: opt.seed, limit: opt.limit, _wide: true });
      if (wide.length) return wide;
    }
    return out.sort((x, y) => y.score - x.score).slice(0, opt.limit || 24);
  }
  /* 성과 이름 나누기: 두 글자 성(남궁·선우…)으로 시작하고 뒤에 이름이 남으면 두 글자 성으로 본다 */
  function splitName(full) {
    full = String(full || '').replace(/[^가-힣]/g, '');
    if (full.length < 2 || full.length > 5) return null;
    const n = DOUBLE.indexOf(full.slice(0, 2)) >= 0 && full.length >= 3 ? 2 : 1;
    return { sur: full.slice(0, n), given: full.slice(n) };
  }

  /* ---------- 상태 ---------- */
  function N(st) {
    if (!st.naming || typeof st.naming !== 'object') st.naming = {};
    const n = st.naming;
    if (typeof n.sur !== 'string') n.sur = '';
    if (['all', 'f', 'm'].indexOf(n.gender) < 0) n.gender = 'all';
    if (['any', '1', '2'].indexOf(n.len) < 0) n.len = '2';
    n.pure = !!n.pure; n.seed = n.seed | 0 || 1;
    if (!Array.isArray(n.saved)) n.saved = [];
    if (!Array.isArray(n.two)) n.two = []; if (typeof n.certGiven !== 'string') n.certGiven=''; if (typeof n.surQ !== 'string') n.surQ='';
    if (n.saved.length > SAVE_MAX) n.saved.length = SAVE_MAX;   // 예전에 더 많이 저장해 둔 기기
    return n;
  }
  const validSur = s => isHangul(s) && s.length >= 1 && s.length <= 2;

  /* ---------- 부품 ---------- */
  const FACE = 'img/dosa-face.webp';
  const dosa = html => '<div class="dosa"><img decoding="async" class="dosa-face" src="' + FACE + '" alt="일초선생" width="60" height="60"><div class="dosa-say"><span class="dosa-name">일초선생</span>' + html + '</div></div>';
  const REL = { good: ['生', 'is-good', '상생'], bad: ['剋', 'is-bad', '상극'], same: ['=', 'is-same', '같은 오행'] };
  function chain(r, upto) {
    let h = '<div class="nm-chain" role="img" aria-label="' + esc(r.syl.map(s => s.ch).join('')) + '의 소리오행 흐름">', ni = 0;
    r.syl.forEach((s, si) => {
      if (upto && si >= upto) return;
      const mine = r.nodes.filter(n => n.syl === si);
      h += '<span class="nm-grp">';
      if (si > 0) { const x = REL[r.rels[ni - 1]]; h += '<span class="nm-rel ' + x[1] + '" title="' + x[2] + '">' + x[0] + '</span>'; }
      h += '<span class="nm-syl"><b>' + esc(s.ch) + '</b>';
      mine.forEach((n, k) => {
        if (k > 0) { const x = REL[r.rels[ni - 1]]; h += '<span class="nm-rel ' + x[1] + '" title="' + x[2] + '">' + x[0] + '</span>'; }
        h += '<span class="nm-j el-' + n.el + '">' + n.j + '<small>' + ELN[n.el][0] + '</small></span>'; ni++;
      });
      h += '</span></span>';
    });
    return h + '</div>';
  }
  const legend = '<div class="nm-legend">' + Object.keys(ELN).map(k => '<span><i class="el-' + k + '"></i>' + ELN[k][0] + ' ' + Object.keys(EL).filter(j => EL[j] === k && 'ㄲㄸㅃㅆㅉ'.indexOf(j) < 0).join('') + '</span>').join('') + '</div>';
  const verdict = r => '<span class="verdict ' + (r.ok ? 'is-o' : 'is-x') + '">' + ic(r.ok ? 'check' : 'x', 'ic--s') + (r.ok ? ' 좋은 이름 · ' + RULE[r.rule] : ' 다시 살펴볼 이름') + '</span>';
  const yyPills = r => '<div class="nm-yy"><span class="pill pill--xs ' + (r.yy.vowel ? 'pill--green' : 'pill--muted') + '">모음 양 ' + r.yy.vy + ' · 음 ' + r.yy.vn + '</span><span class="pill pill--xs ' + (r.yy.cons ? 'pill--green' : 'pill--muted') + '">닿소리 거센·된 ' + r.yy.cy + ' · 예사 ' + r.yy.cn + '</span></div>';
  function typeCard(sur) {
    if (!validSur(sur)) return '<p class="cap">성을 한글로 넣으면 성씨 유형과 지을 때 지킬 규칙을 알려 드려요. (한 글자 또는 두 글자)</p>';
    const r = analyze(sur, '가'), t = TYPE[r.type];
    return '<div class="section-head"><h3 class="h3">' + esc(sur) + ' 씨 · ' + t[0] + '</h3></div>' + chain(r, sur.length) + '<p class="body" style="color:var(--ink-2)">' + t[1] + '</p>';
  }
  const seg = (path, cur, opts) => '<div class="seg" role="group">' + opts.map(o => '<button class="' + (cur === o[0] ? 'is-on' : '') + '" data-set="' + path + '" data-val="' + o[0] + '" aria-pressed="' + (cur === o[0]) + '">' + o[1] + '</button>').join('') + '</div>';


  /* ---------- 성씨 선택 · 이름 2개 · 상장증서 ---------- */
  function surGrid(q, cur){
    q=String(q||'').trim().toLowerCase();
    const list=SURNAME_INFO.filter(x=>!q||x[0].indexOf(q)>=0||x[1].toLowerCase().indexOf(q)>=0);
    if(!list.length) return '<p class="cap">찾는 성씨가 없어요. 한글 또는 영어로 다시 찾아 보세요.</p>';
    return list.map(x=>'<button class="nm-surpick'+(x[0]===cur?' is-on':'')+'" data-act="nm-pick-sur" data-v="'+esc(x[0])+'" aria-pressed="'+(x[0]===cur)+'"><b>'+esc(x[0])+'</b><small>'+esc(x[1].split('/')[0].trim())+'</small></button>').join('');
  }
  function surShow(sur){
    if(!validSur(sur)) return '<p class="cap">아래에서 성씨를 선택하면 한글과 영어 발음이 나와요.</p>';
    const info=SUR_INFO[sur];
    return '<div class="nm-surshow"><div class="nm-surshow-ko">'+esc(sur)+'</div><div class="nm-surshow-en">'+esc(surEngAll(sur))+'</div>'+
      (info?'<div class="cap">대표 한자 '+esc(info[2])+'</div>':'')+
      '<button class="btn btn--xs btn--outline" data-act="nm-speak" data-v="'+esc(sur)+'">발음 듣기</button></div>';
  }
  function twoCards(st){
    const n=N(st);
    if(!n.two.length||!validSur(n.sur)) return '';
    return '<div class="nm-two">'+n.two.slice(0,2).map((g,i)=>{ const r=analyze(n.sur,g); return '<div class="card nm-twocard"><div class="cap">이름 '+(i+1)+'</div>'+
      '<div class="nm-twoko">'+esc(n.sur+g)+'</div><div class="nm-twoen">'+esc(fullEng(n.sur,g))+'</div><div class="cap">'+esc(romanHyphen(n.sur+g))+'</div>'+
      (r?verdict(r):'')+'<div class="btn-row"><button class="btn btn--sm btn--outline" data-act="nm-speak" data-v="'+esc(n.sur+g)+'">발음 듣기</button>'+
      '<button class="btn btn--sm btn--primary" data-act="nm-cert" data-given="'+esc(g)+'">이 이름 선택</button></div></div>'; }).join('')+'</div>'+
      '<p class="cap">소리 내어 발음해 보고 마음에 드는 이름을 선택하면 상장증서를 보여 드려요. 뜻풀이 양식은 준비 중이에요.</p>';
  }
  function certHtml(st){
    const n=N(st), g=n.certGiven, sur=n.sur, r=g?analyze(sur,g):null, pure=g?PURE.find(p=>p[0]===g):null;
    const today=new Date(), date=today.getFullYear()+'년 '+(today.getMonth()+1)+'월 '+today.getDate()+'일';
    return '<div class="nm-cert" id="nmCert"><div class="nm-cert-in">'+
      '<div class="nm-cert-title">상 장 증 서</div><div class="nm-cert-sub">CERTIFICATE OF NAME</div>'+
      '<p class="nm-cert-body">아래 이름은 성씨의 소리와 오행의 원리에 따라<br>정성껏 지은 이름임을 증명합니다.</p>'+
      '<div class="nm-cert-ko">'+esc(sur+g)+'</div><div class="nm-cert-en">'+esc(fullEng(sur,g))+'</div>'+
      '<div class="cap">'+esc(romanHyphen(sur+g))+(SUR_INFO[sur]?' · '+esc(sur)+'('+esc(SUR_INFO[sur][2])+')':'')+'</div>'+
      '<p class="nm-cert-mean">'+(pure?esc('순우리말 ‘'+pure[0]+'’ — '+pure[2]):'뜻풀이는 준비 중이에요.')+(r&&r.ok?'<br>'+esc(RULE[r.rule])+'의 이름':'')+'</p>'+
      '<div class="nm-cert-date">'+date+'</div><div class="nm-cert-sign">알지톡 · 일초선생<span class="nm-seal">일초</span></div>'+
      '</div></div>';
  }
  function downloadCert(st){
    const n=N(st), sur=n.sur, g=n.certGiven; if(!g) return;
    const cv=document.createElement('canvas'); cv.width=1240; cv.height=1754; const x=cv.getContext('2d');
    x.fillStyle='#FFFDF4'; x.fillRect(0,0,1240,1754);
    x.strokeStyle='#B8862B'; x.lineWidth=10; x.strokeRect(48,48,1144,1658);
    x.lineWidth=3; x.strokeRect(78,78,1084,1598);
    x.fillStyle='#2B2118'; x.textAlign='center';
    x.font='700 92px sans-serif'; x.fillText('상 장 증 서',620,300);
    x.font='600 34px sans-serif'; x.fillStyle='#8A6D2F'; x.fillText('CERTIFICATE OF NAME',620,365);
    x.fillStyle='#4A3B2A'; x.font='400 40px sans-serif';
    x.fillText('아래 이름은 성씨의 소리와 오행의 원리에 따라',620,520);
    x.fillText('정성껏 지은 이름임을 증명합니다.',620,585);
    x.fillStyle='#1E160E'; x.font='700 190px sans-serif'; x.fillText(sur+g,620,850);
    x.font='600 72px sans-serif'; x.fillStyle='#6B5320'; x.fillText(fullEng(sur,g),620,970);
    x.font='400 40px sans-serif'; x.fillStyle='#6B5B45'; x.fillText(romanHyphen(sur+g),620,1050);
    const pure=PURE.find(p=>p[0]===g);
    x.font='400 42px sans-serif'; x.fillText(pure?('순우리말 ‘'+pure[0]+'’ — '+pure[2]):'뜻풀이는 준비 중이에요.',620,1200);
    const t=new Date(); x.font='400 44px sans-serif'; x.fillStyle='#2B2118';
    x.fillText(t.getFullYear()+'년 '+(t.getMonth()+1)+'월 '+t.getDate()+'일',620,1420);
    x.font='700 52px sans-serif'; x.fillText('알지톡 · 일초선생',620,1530);
    x.strokeStyle='#C0392B'; x.lineWidth=5; x.beginPath(); x.arc(930,1500,72,0,Math.PI*2); x.stroke();
    x.fillStyle='#C0392B'; x.font='700 44px sans-serif'; x.fillText('일초',930,1516);
    const done=blob=>{ if(!blob){A().toast('증서를 만들지 못했어요','info');return;}
      const a=document.createElement('a'); a.href=URL.createObjectURL(blob);
      a.download='알지톡-상장증서-'+sur+g+'.png'; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(()=>URL.revokeObjectURL(a.href),4000); A().toast('상장증서를 다운로드했어요','download'); };
    if(cv.toBlob) cv.toBlob(done,'image/png'); else A().toast('이 기기에서는 다운로드를 지원하지 않아요','info');
  }
  /* ---------- 작명 탭 ---------- */
  S.naming = function (st) {
    const n = N(st), ok = validSur(n.sur);
    const saved = n.saved.length ? '<div class="card"><div class="section-head"><h3 class="h3">저장한 이름</h3><span class="cap">' + n.saved.length + '개</span></div><div class="list">' +
      n.saved.slice(0, SAVE_MAX).map((x, i) => '<div class="row" style="padding:10px 0' + (i === Math.min(SAVE_MAX, n.saved.length) - 1 ? ';border-bottom:0' : '') + '"><div class="row-main" data-act="nm-open" data-sur="' + esc(x.sur) + '" data-given="' + esc(x.given) + '" role="button" tabindex="0"><div class="row-title" style="font-weight:700;font-size:17px">' + esc(x.sur + x.given) + '</div></div><button class="btn btn--xs btn--ghost" data-act="nm-unsave" data-i="' + i + '" aria-label="' + esc(x.sur + x.given) + ' 지우기">' + ic('trash', 'ic--s') + '</button></div>').join('') + '</div></div>' : '';
    return '<div class="screen">' + appbar({ title: '한글이름 작명', eyebrow: '세종대왕 작명법', right: '<button class="iconbtn" data-go="nameguide" aria-label="작명법 설명">' + ic('info') + '</button>' }) +
      '<main class="content" style="gap:12px">' +
      dosa('성씨를 알려 주게. 훈민정음 <b>소리의 오행</b>이 서로 살리는 이름을 골라 주겠네.') +
      '<div class="card"><div class="field"><label for="nmSur">성(姓)</label><div class="nm-sur"><input class="input" id="nmSur" value="' + esc(n.sur) + '" maxlength="2" inputmode="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="김 · 제갈 · 선우" aria-describedby="nmType"><span class="cap">한글 한 글자 또는 두 글자<br>복성·희귀 성 모두 가능해요</span></div></div>' +
      '<div id="nmSurShow">' + surShow(n.sur) + '</div>' +
      '<div id="nmType" aria-live="polite" style="display:flex;flex-direction:column;gap:8px">' + typeCard(n.sur) + '</div>' +
      '<div class="field"><label for="nmSurQ">성씨 선택 (194개)</label><input class="input" id="nmSurQ" value="' + esc(n.surQ) + '" autocomplete="off" spellcheck="false" placeholder="한글 또는 영어로 찾기 · 예) 김, Kim, 제갈"></div>' +
      '<div class="nm-surgrid" id="nmSurGrid">' + surGrid(n.surQ, n.sur) + '</div></div>' +
      '<div class="card card--gold"><h3 class="h3">결제 후 이름 2개 생성</h3><p class="body" style="color:var(--ink-2)">선택한 성씨에 맞는 원리(소리오행)로 이름 2개를 만들어 드려요. 한글 아래 영어 발음을 함께 보여 드리고, 발음해 보고 선택하면 상장증서를 다운로드할 수 있어요.</p>' +
      (st.admin ? '<button class="btn btn--primary" data-act="nm-two"' + (ok?'':' disabled') + '>관리자 테스트 · 이름 2개 생성</button>'
                : '<button class="btn btn--primary" data-act="nm-two">결제하고 이름 2개 받기 · 결제 준비 중</button><p class="cap">결제 기능은 준비 중이라 지금은 결제할 수 없어요.</p>') +
      twoCards(st) + '</div>' +
      '<div class="card"><div class="field"><label>이름 느낌</label>' + seg('naming.gender', n.gender, [['all', '두루'], ['f', '여자 이름'], ['m', '남자 이름']]) + '</div>' +
      '<div class="field"><label>글자 수</label>' + seg('naming.len', n.len, [['2', '두 글자'], ['1', '외자'], ['any', '상관없음']]) + '</div>' +
      '<div class="section-head"><div class="row-main"><div class="row-title">순우리말 이름만</div><div class="row-sub">하늘 · 가람 · 다온처럼 뜻이 있는 우리말</div></div><button class="toggle' + (n.pure ? ' is-on' : '') + '" role="switch" aria-checked="' + n.pure + '" aria-label="순우리말 이름만" data-set="naming.pure"></button></div></div>' +
      '<div class="card card--soft"><div class="label">소리오행</div>' + legend + '<p class="cap">상생 水→木→火→土→金→水 · 상극 木剋土 · 土剋水 · 水剋火 · 火剋金 · 金剋木</p></div>' +
      saved + '</main>' +
      '<div class="cta"><button class="btn btn--primary" id="nmGo" data-act="nm-suggest"' + (ok ? '' : ' disabled') + '>' + ic('brush', 'ic--s') + ' 이름 추천받기</button><button class="btn btn--outline" data-go="namecheck">이미 있는 이름 풀이하기</button></div>' + tabbar('naming') + '</div>';
  };

  S.namelist = function (st) {
    const n = N(st);
    if (!validSur(n.sur)) return S.naming(st);
    const list = suggest(n.sur, { gender: n.gender, len: n.len, pure: n.pure, seed: n.seed }), t = TYPE[analyze(n.sur, '가').type];
    const isSaved = g => n.saved.some(x => x.sur === n.sur && x.given === g);
    const cards = list.map(c => '<div class="card nm-card"><div class="section-head"><div class="nm-name">' + esc(n.sur + c.given) + (c.mean ? '<small>' + esc(c.mean) + '</small>' : '') + '</div>' +
      '<button class="iconbtn' + (isSaved(c.given) ? '' : ' iconbtn--ghost') + '" data-act="nm-save" data-given="' + esc(c.given) + '" aria-label="' + esc(n.sur + c.given) + (isSaved(c.given) ? ' 저장 취소' : ' 저장') + '" aria-pressed="' + isSaved(c.given) + '" style="' + (isSaved(c.given) ? 'color:var(--gold-ink);background:var(--gold-soft);border-color:transparent' : '') + '">' + ic('star') + '</button></div>' +
      chain(c.r) + '<div class="section-head">' + verdict(c.r) + '<button class="link" data-act="nm-open" data-sur="' + esc(n.sur) + '" data-given="' + esc(c.given) + '">풀이 ' + ic('chevR', 'ic--xs') + '</button></div>' + yyPills(c.r) + '</div>').join('');
    return '<div class="screen">' + appbar({ back: true, title: esc(n.sur) + ' 씨 이름 추천', eyebrow: t[0] }) +
      '<main class="content" style="gap:12px">' +
      '<p class="cap">' + t[1] + '</p>' +
      (cards || '<div class="empty-box">' + ic('search') + '<p class="body">이 조건으로는 규칙에 맞는 이름을 찾지 못했어요.<br>이름 느낌이나 글자 수를 바꿔 보세요.</p></div>') +
      (cards ? '<p class="cap">추천 이름은 자주 쓰는 이름 글자와 순우리말 이름 가운데 작명법 규칙을 통과한 것만 골랐어요. 뜻(한자)과 집안 돌림자는 따로 살펴 주세요.</p>' : '') +
      '</main><div class="cta"><button class="btn btn--secondary" data-act="nm-more">' + ic('refresh', 'ic--s') + ' 다른 이름 더 보기</button></div></div>';
  };

  S.namedetail = function (st) {
    const n = N(st), c = n.cur, r = c ? analyze(c.sur, c.given) : null;
    if (!r) return S.naming(st);
    const t = TYPE[r.type], saved = n.saved.some(x => x.sur === c.sur && x.given === c.given), pure = PURE.find(p => p[0] === c.given);
    const pairs = r.rels.map((x, i) => '<li>' + r.nodes[i].j + '(' + ELN[r.nodes[i].el][0] + ') → ' + r.nodes[i + 1].j + '(' + ELN[r.nodes[i + 1].el][0] + ') : <b style="color:' + (x === 'good' ? 'var(--green-ink)' : x === 'bad' ? 'var(--red-ink)' : 'var(--ink-3)') + '">' + REL[x][2] + '</b> <span class="cap">' + relText(r.nodes[i].el, r.nodes[i + 1].el) + '</span></li>').join('');
    const chk = [[true, '성씨 유형', t[0]], [r.ok, '닿소리 오행 흐름', r.ok ? RULE[r.rule] : '규칙에 맞지 않아요'],
      [r.yy.vowel || r.yy.cons, '음양 조화', (r.yy.vowel ? '밝은 모음과 어두운 모음이 섞였어요' : '모음이 한쪽으로 기울었어요') + ' · ' + (r.yy.cons ? '거센·된소리와 예사소리가 섞였어요' : '닿소리 세기가 한 가지예요')],
      [null, '소리와 뜻', pure ? '순우리말 ‘' + pure[0] + '’ — ' + pure[2] : '소리 내어 불러 보고, 뜻(한자)은 따로 살펴 주세요']];
    return '<div class="screen">' + appbar({ back: true, title: '이름 풀이', eyebrow: '세종대왕 작명법' }) +
      '<main class="content" style="gap:12px">' +
      '<div class="card' + (r.ok ? ' card--green' : '') + '" style="align-items:flex-start"><div class="nm-name" style="font-size:32px" id="nmFull">' + esc(c.sur + c.given) + '</div>' + verdict(r) + '<p class="body">' + r.why.map(esc).join(' ') + '</p></div>' +
      '<div class="card"><h3 class="h3">소리오행 흐름</h3>' + chain(r) + legend + '<ul class="bul" style="font-size:13.5px">' + pairs + '</ul></div>' +
      '<div class="card"><h3 class="h3">' + t[0] + '</h3><p class="body" style="color:var(--ink-2)">' + t[1] + '</p></div>' +
      '<div class="card"><h3 class="h3">마지막 점검</h3><ul class="stepline">' + chk.map(x => '<li><span class="n" style="' + (x[0] === true ? 'background:var(--green-soft);color:var(--green-ink)' : x[0] === false ? 'background:var(--red-soft);color:var(--red-ink)' : '') + '">' + ic(x[0] === true ? 'check' : x[0] === false ? 'x' : 'info', 'ic--xs') + '</span><div class="row-main"><div class="row-title">' + x[1] + '</div><div class="row-sub">' + esc(x[2]) + '</div></div></li>').join('') + '</ul>' + yyPills(r) + '</div>' +
      '<p class="cap">같은 오행이 이웃하면 상생도 상극도 아닌 것으로, 겹모음은 모음조화에 따라 음양을 나눴어요(앱 기준).</p></main>' +
      '<div class="cta"><div class="btn-row"><button class="btn ' + (saved ? 'btn--gold' : 'btn--primary') + '" data-act="nm-save" data-sur="' + esc(c.sur) + '" data-given="' + esc(c.given) + '">' + ic('star', 'ic--s') + (saved ? ' 저장됨' : ' 저장') + '</button>' +
      '<button class="btn btn--secondary" data-act="nm-share">' + ic('chat', 'ic--s') + ' 광장에 자랑</button></div></div></div>';
  };

  S.namecert = function (st) {
    const n = N(st);
    if (!validSur(n.sur) || !n.certGiven) return S.naming(st);
    return '<div class="screen">' + appbar({ back: true, title: '상장증서', eyebrow: '선택한 이름' }) +
      '<main class="content" style="gap:12px">' + certHtml(st) +
      '<p class="cap">증서 양식과 뜻풀이는 준비 중이에요. 지금은 기본 양식으로 보여 드려요.</p></main>' +
      '<div class="cta"><div class="btn-row"><button class="btn btn--outline" data-act="nm-speak" data-v="' + esc(n.sur + n.certGiven) + '">발음 듣기</button>' +
      '<button class="btn btn--primary" data-act="nm-cert-download">' + ic('download', 'ic--s') + ' 상장증서 다운로드</button></div></div></div>';
  };

  S.namecheck = function (st) {
    const n = N(st);
    return '<div class="screen">' + appbar({ back: true, title: '이름 풀이하기', eyebrow: '세종대왕 작명법' }) +
      '<main class="content" style="gap:12px">' + dosa('성과 이름을 붙여서 넣게. 소리의 오행이 서로 살리는지 풀어 주겠네.') +
      '<div class="card"><div class="field"><label for="nmFullIn">성과 이름 (한글 2~5자)</label><input class="input" id="nmFullIn" value="' + esc(n.check || '') + '" maxlength="5" autocomplete="off" spellcheck="false" placeholder="예) 김수연" style="font-size:22px;font-weight:700;text-align:center;letter-spacing:.06em"></div>' +
      '<p class="cap">복성(남궁 · 황보 · 제갈 · 사공 · 선우 · 서문 · 독고 · 동방 · 어금 · 망절 …)은 자동으로 알아봐요. 성을 직접 적어 넣으면 돼요.</p></div>' +
      '<div class="card card--soft"><div class="label">자료 속 보기</div><div class="chips">' + ['김수연', '정려원', '강태공', '임금조', '전숙임', '고태우', '이기숙', '황세연', '제갈다나', '선우다나', '남궁민수', '황보미라'].map(x => '<button class="chip" data-act="nm-ex" data-v="' + x + '">' + x + '</button>').join('') + '</div></div>' +
      '</main><div class="cta"><button class="btn btn--primary" data-act="nm-check">풀이 보기</button></div></div>';
  };

  S.nameguide = function () {
    const ex = (sur, given) => { const r = analyze(sur, given); return '<div style="display:flex;flex-direction:column;gap:4px">' + chain(r) + '<span class="cap">' + esc(sur + given) + ' — ' + (r.ok ? '좋은 이름 (' + RULE[r.rule] + ')' : '맞지 않는 이름') + '</span></div>'; };
    const sec = (k, a, b) => '<div class="card"><h3 class="h3">' + TYPE[k][0] + '</h3><p class="body" style="color:var(--ink-2)">' + TYPE[k][1] + '</p>' + a.map(x => ex(x[0], x[1])).join('') + (b ? '<p class="cap">' + b + '</p>' : '') + '</div>';
    return '<div class="screen">' + appbar({ back: true, title: '세종대왕 작명법', eyebrow: '소리로 짓는 한글 이름' }) +
      '<main class="content" style="gap:12px">' +
      '<div class="card card--soft"><h3 class="h3">소리오행</h3><p class="body">이름을 <b>첫소리 → 받침</b> 순서로 늘어놓고, 닿소리마다 오행을 붙여 이웃한 소리끼리의 관계를 봐요.</p>' + legend +
      '<p class="cap">상생(서로 살림) 水→木→火→土→金→水<br>상극(서로 누름) 木剋土 · 土剋水 · 水剋火 · 火剋金 · 金剋木</p></div>' +
      sec('gen', [['김', '수연'], ['정', '려원'], ['박', '상현']]) +
      sec('clash', [['강', '태공'], ['임', '금조'], ['전', '숙임']], '통관: 木剋土는 火, 土剋水는 金, 水剋火는 木, 火剋金은 土, 金剋木은 水가 이어 줘요.') +
      sec('open', [['고', '태우'], ['이', '기숙'], ['최', '나윤']]) +
      sec('same', [['황', '세연'], ['홍', '미나']]) +
      '<div class="card"><h3 class="h3">음양 조화</h3><p class="body" style="color:var(--ink-2)">거센소리(ㅋㅌㅍㅊㅎ)·된소리는 양, 예사소리는 음. 밝은 모음(ㅏㅑㅗㅛ)은 양, 어두운 모음(ㅓㅕㅜㅠㅡ)은 음. 한쪽으로 치우치지 않고 고루 섞이면 좋아요.</p></div>' +
      '<div class="card"><h3 class="h3">마지막 점검</h3><ol class="bul"><li>성씨 유형을 확인한다</li><li>닿소리 오행의 흐름을 본다</li><li>음양이 고루 섞였는지 본다</li><li>소리 내어 불러 보고 뜻을 살핀다</li></ol></div>' +
      '</main></div>';
  };

  /* ---------- 동작 ---------- */
  const hangulOnly = (v, max) => String(v || '').replace(/[^가-힣]/g, '').slice(0, max);
  X.after.naming = function (st, phone) {
    const inp = phone.querySelector('#nmSur'), box = phone.querySelector('#nmType'), go = phone.querySelector('#nmGo');
    if (!inp) return;
    const sync = () => {                                        // 한글 조합 중에는 화면을 통째로 다시 그리지 않고 안내만 바꾼다
      const v = hangulOnly(inp.value, 2), n = N(A().state());
      if (v === n.sur) return;
      n.sur = v; box.innerHTML = typeCard(v); const ss=phone.querySelector('#nmSurShow'); if(ss) ss.innerHTML=surShow(v); const gr=phone.querySelector('#nmSurGrid'); if(gr) gr.innerHTML=surGrid(n.surQ,v); go.disabled = !validSur(v); A().save();
    };
    inp.addEventListener('input', sync);
    inp.addEventListener('compositionend', sync);
    inp.addEventListener('blur', () => { const v = hangulOnly(inp.value, 2); if (inp.value !== v) inp.value = v; sync(); });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); inp.blur(); if (validSur(N(A().state()).sur)) X.acts['nm-suggest'](); } });
    const q = phone.querySelector('#nmSurQ'), gr = phone.querySelector('#nmSurGrid');
    if (q && gr) q.addEventListener('input', () => { const n = N(A().state()); n.surQ = q.value; gr.innerHTML = surGrid(q.value, n.sur); });
  };
  X.after.namecheck = function (st, phone) {
    const inp = phone.querySelector('#nmFullIn'); if (!inp) return;
    inp.addEventListener('input', () => { N(A().state()).check = hangulOnly(inp.value, 5); });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); inp.blur(); X.acts['nm-check'](); } });
  };
  function toggleSave(n, sur, given) {
    const i = n.saved.findIndex(x => x.sur === sur && x.given === given);
    if (i >= 0) { n.saved.splice(i, 1); return false; }
    if (n.saved.length >= SAVE_MAX) return null;                // 가득 참 — 조용히 옛 이름을 지우지 않고 알려 준다
    n.saved.unshift({ sur: sur, given: given, at: AT.dayKey() });
    return true;
  }
  Object.assign(X.acts, {
    'nm-suggest': () => {
      const st = A().state(), n = N(st), inp = A().phone.querySelector('#nmSur');
      if (inp) n.sur = hangulOnly(inp.value, 2);
      if (!validSur(n.sur)) { A().toast('성을 한글로 넣어 주세요', 'info'); return; }
      n.count = (n.count | 0) + 1; A().go('namelist');
    },
    'nm-pick-sur': el => { const n = N(A().state()); n.sur = hangulOnly(el.dataset.v, 2); n.two = []; n.certGiven=''; A().save(); A().render(); },
    'nm-two': () => {
      const st = A().state(), n = N(st);
      if (!st.admin) { A().toast('결제 기능은 준비 중입니다 · 지금은 결제할 수 없어요', 'lock'); return; }
      if (!validSur(n.sur)) { A().toast('먼저 성씨를 선택해 주세요', 'info'); return; }
      n.seed++; const list = suggest(n.sur, { gender: n.gender, len: '2', pure: n.pure, seed: n.seed, limit: 2 });
      n.two = list.map(c => c.given); A().save(); A().render();
      A().toast(n.two.length ? '이름 ' + n.two.length + '개를 만들었어요' : '이름을 만들지 못했어요', 'sparkle');
    },
    'nm-speak': el => {
      const v = hangulOnly(el.dataset.v, 5); if (!v) return;
      try { const u = new SpeechSynthesisUtterance(v); u.lang = 'ko-KR'; u.rate = 0.85; speechSynthesis.cancel(); speechSynthesis.speak(u); }
      catch (e) { A().toast('이 기기에서는 발음 듣기를 지원하지 않아요', 'info'); }
    },
    'nm-cert': el => { const n = N(A().state()); n.certGiven = hangulOnly(el.dataset.given, 3); A().save(); A().go('namecert'); },
    'nm-cert-download': () => downloadCert(A().state()),
    'nm-more': () => { const n = N(A().state()); n.seed++; A().render(); const c = A().phone.querySelector('.content'); if (c) c.scrollTop = 0; A().toast('다른 이름을 골랐어요', 'refresh'); },
    'nm-open': el => { const n = N(A().state()); n.cur = { sur: hangulOnly(el.dataset.sur, 2), given: hangulOnly(el.dataset.given, 3) }; A().go('namedetail'); },
    'nm-save': el => {
      const st = A().state(), n = N(st), sur = hangulOnly(el.dataset.sur || n.sur, 2), given = hangulOnly(el.dataset.given, 3);
      if (!analyze(sur, given)) return;
      const on = toggleSave(n, sur, given);
      if (on === null) { A().toast('이름은 ' + SAVE_MAX + '개까지 저장할 수 있어요 · 저장한 이름을 지운 뒤 다시 눌러 주세요', 'info'); return; }
      A().render(); A().toast(on ? sur + given + ' 저장했어요' : '저장을 지웠어요', on ? 'star' : 'trash');
    },
    'nm-unsave': el => { const n = N(A().state()); n.saved.splice(+el.dataset.i, 1); A().render(); },
    'nm-ex': el => { const p = splitName(el.dataset.v); if (!p) return; const n = N(A().state()); n.check = el.dataset.v; n.cur = p; A().go('namedetail'); },
    'nm-check': () => {
      const st = A().state(), n = N(st), inp = A().phone.querySelector('#nmFullIn'), p = splitName(inp ? inp.value : n.check);
      if (!p || !analyze(p.sur, p.given)) { A().toast('성과 이름을 한글 2~5자로 넣어 주세요', 'info'); return; }
      n.check = p.sur + p.given; n.cur = p; n.count = (n.count | 0) + 1; A().go('namedetail');
    },
    'nm-share': () => {
      const c = N(A().state()).cur, r = c && analyze(c.sur, c.given); if (!r) return;
      const txt = '세종대왕 작명법으로 풀어 본 이름 「' + c.sur + c.given + '」 — ' + (r.ok ? RULE[r.rule] + '의 좋은 이름이래요.' : '소리오행을 다시 살펴보래요.');
      if (window.ATSns) window.ATSns.compose('name', txt); else A().toast('광장 기능을 불러오지 못했어요', 'info');
    }
  });

  window.ATName = { analyze: analyze, suggest: suggest, splitName: splitName, surnames: SURNAMES, surnameInfo: SURNAME_INFO, surEng: surEng, roman: roman, fullEng: fullEng, doubleSurnames: DOUBLE, state: N, saved: st => N(st).saved.slice(0, SAVE_MAX) };
})();
