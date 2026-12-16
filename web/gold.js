/* 알지톡 황금부적 컬렉션 — 부적 15종 갤러리 · 카테고리/검색 · 즐겨찾기 · 오늘의 부적 · 연소 미리보기 연결
   모션: 3D 틸트(터치/자이로) · 카드 플립 · 황금 파티클 캔버스 · 빛줄기 스윕 · 패럴랙스 · 스태거 등장
   전 기능 무료, 가격/결제 표시 없음. 효능 문구는 보장 표현 없이 "기원"으로만 쓴다. */
(function () {
  'use strict';
  const AT = window.AT, X = window.ATX;
  if (!AT || !X) return;
  const S = AT.screens, ic = AT.ic, esc = AT.escHtml, appbar = AT.appbar, tabbar = AT.tabbar;
  const A = () => window.ATApp;
  const IMG = n => 'img/gold/g' + String(n).padStart(2, '0') + '.webp';

  const CATS = [
    ['all', '전체'], ['wealth', '재물·사업'], ['health', '건강·장수'], ['exam', '합격·학업'],
    ['home', '가정·평안'], ['ward', '액운소멸'], ['fame', '인기·관계'], ['fav', '마음에 담은 부적']
  ];
  const catName = k => (CATS.find(c => c[0] === k) || CATS[0])[1];

  /* 이름·설명·기도문구는 첨부 문서(부적별 설명+기도문구) 기준. 7번 질병소멸 가내평안부는 문서에 없어 기존 문구 유지 */
  const ITEMS = [
    { n: 1, name: "문재신 초재만당부", cat: 'wealth', desc: "황금빛 배경 위 구름을 타고 강림한 문재신(文財神)이 양손에 황금 원보와 옥여의를 쥐고 있어 정당하고 지혜로운 부의 축적을 상징하며, 우측의 재원광진(財源廣進), 초재진보(招財進寶), 금옥만당(金玉滿堂)의 세 구절이 재물의 유입·확장·보존이라는 완전한 순환 구조를 이루고 있습니다.", kw: '사업 재물 금옥만당 재신 돈 장사' },
    { n: 2, name: "관성제군 상고흥왕부", cat: 'wealth', desc: "신의와 지략, 수호의 상징이자 상업의 수호신으로 추앙받는 관성제군(관우)이 지혜의 경전과 만사형통의 황금 여의를 동시에 쥐고 있어 정당한 상도의 승리와 재물 수호를 뜻합니다. 여기에 상고흥왕(사업 번창), 재원광진(재물 유입), 적옥퇴금(거대한 부의 축적)이 결합하여 사업체의 폭발적인 성장과 흔들리지 않는 자산 축적을 이루는 부적입니다", kw: '관우 재물 재원광진 돈 사업' },
    { n: 3, name: "홍옥신호 십조황금노적부", cat: 'wealth', desc: "온몸에 10조 원의 거대한 재물 축적을 상징하는 황금노적가리부적을 품은 호랑이(홍옥신호)가 황금 호박 ‘복(福)’ 주머니를 직접 물어다 주고있습니다. 여기에 길한 소식과 장수를 전하는 황금 쌍학(두루미), 그리고 좌측 하단의 ‘십조원 소원성취(十兆元 所願成就)’ 염원을 하나로 집약하여 곳간에 낱알이 산처럼 쌓이듯 10조 원에 이르는 막대한 부와 간절한 소원이 온전히 이루어진다는 뜻이있습니다.", kw: '적갑 황금 노적가리 재물 부자 호랑이' },
    { n: 4, name: "장원급제 출세성취부", cat: 'exam', desc: "‘합격·취업·승진(合格·就業·昇進)’과 중앙의 세 필 준마(삼준마), 상단의 ‘합격(合格)’ 그리고 좌우 상단의 ‘장원학(壯元學)’과 ‘등용문(登龍門)’ 도상이 집약되어있습니다. 세 필의 천리마가 지체 없이 질주하여 입신양명의 관문인 등용문을 단숨에 뛰어넘듯, 시험의 합격과 원하는 직장 취업, 나아가 직위 승진까지 막힘없이 성취한다는 뜻이있습니다.", kw: '장원급제 합격 승진 취업 시험 말' },
    { n: 5, name: "삼족오 성왕 가화만사성부", cat: 'home', desc: "하늘과 태양의 사자인 삼족오와 북두칠성, 붉은 태양, 그리고 제왕의 위엄과 자비로 가정을 보살피는 루비 성왕(국조·천제)의 도상을 결합하고, 하단의 핵심 가르침인 ‘가화만사성(家和萬事成)’을 집약되었습니다. 모든 복의 근원은 집안의 화목에 있다는 진리 아래, 어둠과 불화를 태양의 빛으로 걷어내고 온 가족이 한마음으로 번영과 성취를 이룬다는 뜻이있습니다.", kw: '조왕성 가정 탈 소멸 무량대복 가화만사성' },
    { n: 6, name: "호토화합 대인관계원만부", cat: 'fame', desc: "강인함과 위엄을 상징하는 보석 호랑이와 온유함과 지혜를 상징하는 백옥 토끼가 다정하게 어우러진 도상은 서로 다른 성향과 입장의 사람들이 갈등 없이 조화를 이루는 상생(相生)의 극치를 보여줍니다. 여기에 기쁜 소식과 귀인을 부르는 소나무 위의 까치, 인연을 묶어주는 루비 매듭 부적, 그리고 하단의 ‘대인관계원만(大人關係圓滿)’ 문구를 하나로 집약하여 가정과 직장, 사업 등 모든 인간관계에서 시비가 사라지고 귀인의 도움과 화목이 깃든다는 뜻이있습니다.", kw: '대인관계 원만 사람 인연 호랑이 토끼' },
    { n: 7, name: '질병소멸 가내평안부', cat: 'health', desc: '질병은 물러가고 집안에는 평안이 깃들기를 기원하는 부적입니다.', kw: '질병소멸 가내평안 건강 장수 거북' },
    { n: 8, name: "수복강녕 선학연실 무병장수부", cat: 'health', desc: "십장생의 으뜸 선학(두루미)과 다산·장수·생명력을 상징하는 비취 연잎 및 연밥(연실), 그리고 수복(壽福) 부적 문양의 상징성이 결합되어, 질병과 재액을 물리치고 온 가족이 천수를 누리며 평안하고 복된 삶을 이어간다는 의미가 집약되어있습니다.", kw: '수복강녕 장수 건강 학 복' },
    { n: 9, name: "가운만사 태극팔괘 행복성취부", cat: 'home', desc: "도상의 핵심인 복희씨와 태극팔괘의 음양오행 조화, 오색 보석 날개를 펼친 신령한 봉황, 그리고 중심에 자리한 ‘행복(幸福)’의 상징성을 결합하였습니다. 집안의 모든 기운을 조화롭게 다스려 액운과 불화를 잠재우고, 온 가족의 건강과 행복, 나아가 집안이 추진하는 모든 일이 뜻대로 이루어진다는 의미가있습니다.", kw: '가운 번성 번창 가정 행복' },
    { n: 10, name: "문서계약성사부", cat: 'wealth', desc: "부동산 매매, 사업 제휴, 취업 및 합격, 입찰과 투자 계약 등 문서와 도장으로 오가는 모든 약속이 신의 속에 막힘없이 성사되고 큰 이익으로 이어진다는 뜻이있습니다.", kw: '문서체결 인수 계약 문서 성사' },
    { n: 11, name: "삼두응호 탁진삼재부", cat: 'ward', desc: "예로부터 삼재팔난(三災八難)을 물리치는 가장 강력한 전통 도상인 삼두일족응(머리 셋 달린 매)과 백수의 왕 호랑이가 결합하여 하늘과 땅의 액운을 동시에 제압하는 형상입니다. 여기에 부적에 새겨진 ‘탁진삼재귀(啄盡三災鬼)’와 ‘삼재소멸(三災消滅)’, 그리고 비취 영산 정상에 좌정한 신령의 수호 기운을 더해 모든 재난과 액살을 뿌리째 쪼아 소멸시킨다는 의미가있습니다.", kw: '삼재 액운 소멸 무탈' },
    { n: 12, name: "구사대길 관재구설소멸부", cat: 'ward', desc: "‘관재구설소멸(官災口舌消滅)’과, 몸통 전체에 ‘구사(驅邪)·대길(大吉)’ 및 벽사 부적을 품고 사악한 기운을 물리치는 붉은 루비 호랑이(홍옥신호)의 위엄을 하나로 집약되어있습니다. 관청·법률·계약상의 분쟁이나 억울한 시비, 주변의 험담과 모함으로 인한 구설수를 호랑이의 포효와 루비의 정화 기운으로 소멸시키고 몸과 가정을 온전히 지켜낸다는 뜻이있습니다.", kw: '관재구설 시비 소멸 소송 다툼' },
    { n: 13, name: "만인래집 구독자무량증가부", cat: 'fame', desc: "핵심 목표인 ‘구독자수무량증가(購讀者數無量增加)’와 좌우의 ‘중인래집(衆人來集)’, ‘만인애경(萬人愛敬)’, ‘인기대길(人氣大吉)’의 기운을 집약되었습니다. 연꽃 위 황금 카메라에서 뻗어 나오는 무한대(∞)의 빛줄기와 오색 보석 선녀들의 춤사위가 전 세계 시청자와 구독자의 마음을 사로잡아 채널과 브랜드로 구름처럼 모여들게 한다는 뜻이있습니다.", kw: '대중인기 구독자 인기 유튜버 무량증가' },
    { n: 14, name: "세종대왕 훈민개지부", cat: 'exam', desc: "백성을 사랑하는 마음으로 세상에서 가장 과학적이고 배우기 쉬운 문자를 창제하신 세종대왕의 성덕과, 정인지의 『훈민정음 해례본』 서문에 나오는 “이학이습(易學易習)·지자조석(智者朝夕)·우자순일(愚者旬日)”의 핵심 구절을 결합하였습니다. 오색 보석 자모의 조화로운 기운을 통해 한국어와 글을 배우는 모든 이의 지혜가 열리고 학업과 시험에서 막힘없이 뜻을 이루게 한다는 의미가 있습니다", kw: '학업성취 공부 세종 한국어 시험' },
    { n: 15, name: "만복 부귀장생돈부", cat: 'wealth', desc: "예로부터 다산과 풍요, 재복의 상징인 황금돼지를 가장 고귀한 보석인 붉은 루비(홍옥)로 형상화하고, 몸통에 새겨진 ‘만복(萬福)’의 부적 문양과 상단의 ‘부귀영화 불로장생(富貴榮華 不老長生)’ 길상어를 하나로 집약하였습니다. 전통적인 금괴와 현대적 디지털 자산(금화)을 아우르며 복주머니로 재물을 끌어당기는 도상의 기운을 반영하여, 재산 증식과 건강 장수를 동시에 기원합니다.", kw: '복돼지 사업번창 재물 복 돈' }
  ];
  const item = n => ITEMS.find(i => i.n === n) || ITEMS[0];
  /* 기도문 — 첨부 문서의 부적별 기도문구 그대로 (7번만 기존 문구) */
  const PRAYERS = {
    1: ["문재신 초재만당부 (文財神 招財滿堂符) 기도문구", "거룩하시고 자비로우신 문재신 존상 앞에 오늘 맑은 몸과 정갈한 마음으로 두 손 모아 간절히 발원하나이다.\n\n찬란한 황금빛 서기 속에 면류관과 용포를 갖추시고, 양손에는 복록의 상징인 황금 원보와 만사형통의 옥여의(如意)를 품으신 채 상서로운 구름을 밟고 강림하신 문재신님이시여, 오늘 이 시간 저의 지극한 정성과 염원을 굽어살피시어 막혔던 재물의 물꼬를 사방으로 활짝 열어주시옵소서.\n\n붉은 루비 보석처럼 영롱하게 빛나는 부적의 신묘한 기운이 제 삶과 터전에 깊이 감응하여, 먼저 재원광진(財源廣進)의 덕목대로 제가 행하는 모든 일과 사업, 그리고 구상하는 모든 계획마다 얽혔던 장애와 막힘이 눈 녹듯 사라지게 하옵소서. 마른 대지에 단비가 스며들듯 동서남북 사방팔방에서 재물의 근원이 넓고 깊게 트여 마르지 않는 샘물처럼 끊임없이 흘러들어오게 하시옵소서.\n\n또한 초재진보(招財進寶)의 영험하신 위력으로 저를 돕는 귀한 인연과 천금 같은 좋은 기회들이 제 발로 찾아들게 하시며, 작은 노력과 정성에도 하늘이 돕는 큰 결실이 맺히게 하옵소서. 그릇된 판단으로 인한 헛된 손실이나 예기치 못한 재난, 구설과 시비는 문재신님의 위엄 아래 그림자조차 범접하지 못하도록 굳건히 막아주시고 지켜주시옵소서.\n\n나아가 어렵게 모아들인 재물과 귀한 복록이 바람 앞의 티끌처럼 흩어지지 않고 금옥만당(金玉滿堂)의 빛나는 성취로 온전히 이어지게 하옵소서. 저의 가정과 일터에 언제나 평안과 화목의 기운이 깃들고, 곳간마다 금과 옥 같은 귀한 보화와 기쁨이 차고 넘쳐 자손 대대로 풍요와 안정을 누리게 하옵소서.\n\n문재신님이시여, 저 또한 눈앞의 이익만을 탐하는 어리석음에 빠지지 않고 맑은 지혜와 바른 도리로 재물을 다스리겠나이다. 스스로 부지런히 땀 흘려 정당한 가치를 일구고, 저에게 허락하신 크고 작은 복록을 사랑하는 가족과 어려운 이웃에게도 따뜻하게 나눌 줄 아는 넉넉하고 덕스러운 마음을 지니겠나이다.\n\n오늘 부적의 신령한 기운을 마주하며 올리는 저의 이 간절한 기도가 하늘과 땅에 온전히 닿아, 마음속에 품은 뜻과 바라는 모든 소원이 옥여의의 기운처럼 막힘없이 여의(如意)하게 이루어지기를 지극한 정성으로 기원하옵나이다."],
    2: ["관성제군 상고흥왕부 (關聖帝君 商賈興旺符) 기도문구", "거룩하시고 위엄 높으신 무재신 관성제군 존상 앞에 오늘 맑은 몸과 정갈한 마음으로 두 손 모아 지극히 발원하나이다.\n\n찬란한 황금빛 서기 속에 녹색 용포와 빛나는 금갑을 두르시고, 왼손에는 하늘의 이치를 꿰뚫는 지혜의 경전을, 오른손에는 만사형통의 황금 여의(如意)를 굳게 쥐신 채 좌정하신 관성제군님이시여, 오늘 이 시간 저의 간절한 염원과 정성을 굽어살피시어 사업과 재물의 앞길을 가로막는 모든 어둠을 걷어내 주시옵소서.\n\n붉은 루비 보석처럼 영롱하게 타오르는 부적의 신묘한 기운이 제 삶과 일터에 깊이 감응하여, 먼저 상고흥왕(商賈興旺)의 덕목대로 제가 운영하는 사업과 거래, 그리고 추진하는 모든 일마다 활력이 넘치고 날로 번창하게 하옵소서. 귀한 고객과 뜻이 맞는 협력자들이 구름처럼 모여들게 하시고, 하는 일마다 신의와 명성을 얻어 경쟁 속에서도 흔들림 없는 으뜸의 자리에 우뚝 서게 하시옵소서.\n\n또한 재원광진(財源廣進)의 영험하신 위력으로 막혔던 거래와 재물의 물꼬가 동서남북 사방으로 활짝 트이게 하옵소서. 마른 계곡에 큰 물줄기가 흘러넘치듯 다양한 경로로 정당한 수익과 귀한 기회가 끊임없이 유입되게 하시고, 관성제군님의 서릿발 같은 위엄으로 악연과 배신, 구설과 시비, 예기치 못한 손실과 재난은 문턱조차 넘지 못하도록 철통같이 막아주시고 지켜주시옵소서.\n\n나아가 땀 흘려 일군 귀한 결실이 한순간에 흩어지지 않고 적옥퇴금(積玉堆金)의 빛나는 성취로 온전히 이어지게 하옵소서. 옥이 쌓이고 황금이 산처럼 불어나듯 저의 자산과 곳간이 날마다 두텁고 단단하게 채워지게 하시어, 가정에는 평안과 웃음이 넘치고 일터에는 풍요와 안정이 영원히 깃들게 하옵소서.\n\n관성제군님이시여, 저 또한 재물 앞에서 신의를 저버리지 않고 맑은 지혜와 바른 도리로 세상을 대하겠나이다. 부지런히 정진하여 정당한 가치를 일구고, 얻은 복록을 사랑하는 가족과 이웃에 베풀며 덕을 쌓는 삶을 살아가겠나이다.\n\n오늘 부적의 신령한 기운을 우러러 올리는 저의 이 간절한 기도가 하늘과 땅에 온전히 닿아, 마음속에 품은 큰 뜻과 바라는 모든 소원이 황금 여의의 기운처럼 막힘없이 여의(如意)하게 성취되기를 간절히 기원하옵나이다."],
    3: ["홍옥신호 십조황금노적부 (紅玉神虎 十兆黃金露積符) 기도문구", "거룩하시고 위엄 높으신 산중의 제왕 홍옥신호(紅玉神虎) 신령님과 상서로운 황금 쌍학, 그리고 천지신명 앞에 오늘 맑은 몸과 정갈한 마음으로 두 손 모아 지극히 발원하나이다.\n\n찬란한 황금빛 서기 속에 붉은 태양의 양기를 품으시고, 푸른 산과 옥빛 파도를 딛고 서서 황금 호박의 복(福) 주머니를 굳게 무신 채 강림하신 붉은 보석 호랑이님이시여, 오늘 이 시간 저의 간절한 염원과 정성을 굽어살피시어 삶과 사업의 앞길에 10조 원의 거대한 복록이 쌓이는 문을 활짝 열어주시옵소서.\n\n영롱한 루비빛으로 빛나는 부적의 신묘한 기운이 제 삶과 터전에 깊이 감응하여, 먼저 호랑이의 몸에 새겨진 황금노적가리부적의 위엄대로 저의 곳간과 자산마다 10조 원의 거대한 재물이 황금 낱알처럼 산더미같이 차곡차곡 쌓여 올라가게 하옵소서. 좌측 하단에 새겨진 십조원 소원성취(十兆元 所願成就)의 덕목대로 제가 행하는 모든 일과 사업, 그리고 구상하는 큰 계획마다 하늘이 돕는 대운이 깃들게 하시고, 신령한 호랑이가 황금 복주머니를 물어다 주듯 동서남북 사방팔방에서 막대한 수익과 귀한 기회, 신의 있는 협력자들이 물밀듯이 모여들게 하시옵소서.\n\n또한 비취 소나무의 굳건한 정기(精氣)와 붉은 호랑이의 용맹한 기운으로 앞길을 가로막는 재난과 헛된 손실, 시비와 구설, 방해꾼은 문턱조차 넘지 못하도록 철통같이 막아주시고 지켜주시옵소서. 하늘을 나는 한 쌍의 황금 두루미가 기쁜 소식과 건강장수의 기운을 물어다 주듯, 가정에는 언제나 평안과 화목의 웃음꽃이 피어나고 온 식구가 무병장수의 복을 누리게 하옵소서.\n\n신령한 호랑이님이시여, 저 또한 거대한 재물 앞에서도 교만하지 않고 맑은 지혜와 바른 도리로 복록을 다스리겠나이다. 스스로 성실히 정진하여 정당한 가치를 일구고, 허락하신 황금노적가리의 큰 복을 가족과 이웃, 나아가 세상에 선한 덕으로 베푸는 넉넉한 삶을 살아가겠나이다.\n\n오늘 부적의 상서로운 기운을 바라보며 올리는 저의 이 간절한 기도가 하늘과 땅에 온전히 닿아, 마음속에 품은 큰 뜻과 바라는 모든 소원이 10조 원의 황금노적가리처럼 막힘없이 성취되기를 지극한 정성으로 기원하옵나이다."],
    4: ["장원급제 출세성취부(壯元及第 出世成就符) 기도문구", "거룩하시고 신령하신 문창제군(文昌帝君)과 입신양명의 수호신령님, 그리고 천지신명 앞에 오늘 맑은 몸과 정갈한 마음으로 두 손 모아 지극히 발원하나이다.\n\n찬란한 황금빛 서기 속에 장원학의 학당과 찬란한 태양이 비추는 등용문(登龍門)의 관문을 세우시고, 몸에 신묘한 부적 문양을 품은 붉은 루비 삼준마가 힘차게 도약하는 상서로운 도상 앞에, 오늘 이 시간 저의 간절한 염원과 정성을 올려드리나이다.\n\n영롱한 루비빛으로 빛나는 부적의 신묘한 기운이 제 마음과 앞길에 깊이 감응하여, 먼저 합격(合格)의 덕목대로 제가 준비하는 모든 시험과 자격, 면접과 평가마다 하늘이 돕는 총명함과 침착함이 깃들게 하옵소서. 갈고닦은 실력이 단 하나의 실수도 없이 온전히 발휘되게 하시고, 난관과 경쟁 속에서도 장원급제의 영광처럼 빛나는 합격의 기쁨을 당당히 거머쥐게 하시옵소서.\n\n또한 취업(就業)의 영험하신 가호로 저의 재능과 진가를 알아보고 귀하게 여기는 좋은 일터와 귀인이 제 발로 찾아들게 하옵소서. 막혔던 진로의 문이 동서남북 사방으로 활짝 열려 제가 뜻하는 바 이상적인 직장과 자리로 순조롭게 나아가게 하시고, 앞길을 가로막는 불운과 시비, 구설과 방해는 삼준마의 거침없는 발굽 아래 흔적도 없이 흩어지게 지켜주시옵소서.\n\n나아가 승진(昇進)의 빛나는 성취대로, 맡은 바 직무마다 탁월한 성과를 이루고 윗사람의 두터운 신망과 동료의 존경을 한몸에 받아 등용문을 오르는 용처럼 영예로운 지위 상승과 출세의 길을 걷게 하옵소서.\n\n신령님이시여, 저 또한 요행만을 바라지 않고 맑은 지혜와 성실한 땀방울로 스스로를 갈고닦겠나이다. 얻은 지위와 성취를 통해 사회에 유익을 전하고 가족과 이웃에게 기쁨과 복록을 나누는 덕스러운 삶을 살아가겠나이다.\n\n오늘 부적의 상서로운 기운을 바라보며 올리는 저의 이 간절한 기도가 하늘과 땅에 온전히 닿아, 합격과 취업, 승진의 모든 소원이 대길하게 이루어지기를 지극한 정성으로 기원하옵나이다."],
    5: ["삼족오 성왕 가화만사성부 (三足烏 聖王 家和萬事成符) 기도문구", "거룩하시고 위엄 높으신 천상의 성왕님과 태양의 신조 삼족오, 그리고 북두칠성과 천지신명 앞에 오늘 맑은 몸과 정갈한 마음으로 두 손 모아 지극히 발원하나이다.\n\n찬란한 황금빛 서기 속에 붉은 루비 광배를 두르시고, ‘왕(王)’의 위엄을 갖춘 보좌에 앉아 자비로운 눈빛으로 굽어보시는 성왕님이시여, 또한 북두칠성의 정기를 받아 힘찬 날개를 펼친 삼족오와 붉은 태양의 상서로운 도상 앞에, 오늘 이 시간 저의 간절한 염원과 정성을 올려드리나이다.\n\n영롱한 루비빛으로 빛나는 부적의 신묘한 기운이 제 마음과 가정에 깊이 감응하여, 먼저 가화만사성(家和萬事成)의 덕목대로 저희 집안의 모든 구성원이 서로 아끼고 존중하며 깊은 사랑으로 하나 되게 하옵소서. 붉은 태양이 어둠을 걷어내듯 가정 내의 오해와 다툼, 서운함과 냉랭한 기운은 눈 녹듯 사라지게 하시고, 부부 간에는 변치 않는 신뢰와 애정이 넘치며 부모는 강녕하고 자녀들은 지혜롭고 바르게 성장하여 문지방마다 웃음꽃이 피어나게 하시옵소서.\n\n또한 하늘과 땅을 잇는 삼족오의 영험하신 가호로 저희 가정이 뜻하고 계획하는 모든 일과 사업, 학업과 직장의 앞길마다 하늘이 돕는 귀한 인연과 좋은 기회가 이어지게 하옵소서. 집안의 화목한 기운이 단단한 반석이 되어 재물의 복록이 끊임없이 모여들게 하시고, 예기치 못한 재난과 질병, 구설과 시비는 부적의 맑고 단단한 보석 기운에 부딪혀 그림자조차 범접하지 못하도록 철통같이 막아주시고 지켜주시옵소서.\n\n성왕님이시여, 저 또한 가정의 화목이 곧 만복의 근원임을 깊이 새기며, 먼저 따뜻한 말과 넓은 포용으로 가족을 섬기고 사랑하겠나이다. 허락하신 평안과 복록을 이웃과 세상에도 기꺼이 나누는 덕스러운 가문을 일구어가겠나이다.\n\n오늘 부적의 상서로운 기운을 바라보며 올리는 저의 이 간절한 기도가 하늘과 땅에 온전히 닿아, 저희 가정이 대대로 화목하고 온 식구가 건강과 행복 속에서 만사성취의 빛나는 결실을 누리기를 지극한 정성으로 기원하옵나이다."],
    6: ["호토화합 대인관계원만부 (虎兎和合 大人關係圓滿符) 기도문구", "거룩하시고 자비로우신 인연과 화합의 수호신령님, 그리고 천지신명 앞에 오늘 맑은 몸과 정갈한 마음으로 두 손 모아 지극히 발원하나이다.\n\n찬란한 황금빛 서기 속에 붉은 루비 태양의 따스한 온기를 비추시고, 사철 푸른 소나무 위의 길한 까치와 다정하게 어우러진 보석 호랑이 및 백옥 토끼의 상서로운 도상 앞에, 오늘 이 시간 저의 간절한 염원과 정성을 올려드리나이다.\n\n영롱한 루비빛으로 빛나는 부적의 신묘한 기운이 제 마음과 삶에 깊이 감응하여, 먼저 대인관계원만(大人關係圓滿)의 덕목대로 제가 만나는 모든 사람과의 인연이 부드럽고 조화롭게 풀리게 하옵소서. 호랑이의 든든한 위엄과 백토끼의 온화한 포용력이 하나로 어우러지듯, 가정에서는 부부와 부모·자녀 간에 깊은 이해와 사랑이 샘솟게 하시고, 직장과 사업의 터전에서는 상사와 동료, 거래처와 고객 모두가 한마음으로 신뢰하며 화합하는 복된 관계를 이루게 하시옵소서.\n\n또한 좌우를 감싼 붉은 루비 매듭 부적의 영험하신 가호로 저를 돕고 이끌어줄 귀한 인연과 좋은 벗들이 제 발로 찾아들게 하옵소서. 소나무 위 까치가 기쁜 소식을 물어다 주듯 반가운 연락과 화해의 기운이 넘쳐나게 하시고, 오해와 불화, 시기와 모함, 악연과 구설은 부적의 맑고 단단한 보석 기운에 부딪혀 그림자조차 범접하지 못하도록 철통같이 막아주시고 지켜주시옵소서.\n\n신령님이시여, 저 또한 상대를 탓하거나 편견에 사로잡히지 않고 넓은 아량과 진심 어린 배려로 사람을 대하겠나이다. 먼저 따뜻한 말과 겸손한 태도로 신뢰를 쌓으며, 만나는 모든 인연에게 기쁨과 유익을 나누는 덕스러운 삶을 살아가겠나이다.\n\n오늘 부적의 상서로운 기운을 바라보며 올리는 저의 이 간절한 기도가 하늘과 땅에 온전히 닿아, 모든 인간관계가 원만하게 성취되고 평안과 웃음이 가득한 복된 삶을 누리기를 지극한 정성으로 기원하옵나이다."],
    7: ['질병소멸 가내평안 발원 기도문', '건강과 평안을 주관하시는 신령께 지극한 정성으로 발원하옵나이다. ‘건강장수 가내평안(健康長壽 家內平安)’의 글귀처럼 질병은 물러가고 집안에는 평안이 깃들게 하옵소서. 아픈 곳은 치유의 기운으로 감싸 주시고, 가족 모두가 무탈하게 하루하루를 보내게 하옵소서. 거북의 긴 수명처럼 오래도록 건강한 삶이 이어지게 하옵소서.'],
    8: ["수복강녕 선학연실 무병장수부 (壽福康寧 仙鶴蓮實 無病長壽符) 기도문구", "거룩하시고 상서로우신 수복장수의 신령님과 상서로운 선학(仙鶴), 그리고 천지신명 앞에 오늘 맑은 몸과 정갈한 마음으로 두 손 모아 지극히 발원하나이다.\n\n찬란한 황금빛 서기 속에 붉은 루비 태양의 생명력을 품으시고, 푸른 파도를 딛고 서서 오색 자개 날개를 활짝 펼친 채 생명과 다복의 연밥을 문 신령한 선학이시여, 오늘 이 시간 저의 간절한 염원과 정성을 굽어살피시어 저희 가정과 가족 모두에게 하늘이 내리는 무병장수와 평안의 빛을 비추어 주시옵소서.\n\n붉은 보석처럼 영롱하게 빛나는 부적의 신묘한 기운이 제 몸과 삶에 깊이 감응하여, 먼저 수복강녕장수부(壽福康寧長壽符)의 덕목대로 저와 사랑하는 부모님, 배우자와 자녀들의 몸과 마음에 깃든 크고 작은 병마와 통증, 근심과 우환이 아침 안개 걷히듯 깨끗하게 사라지게 하옵소서. 연밥의 충만한 생명력과 비취 연잎의 맑은 정기(精氣)가 오장육부와 혈맥마다 스며들어 날마다 지치지 않는 활력과 건강한 기운이 샘솟게 하시고, 예기치 못한 사고와 재액, 흉살은 좌우에 새겨진 루비 수복 부적의 위엄 아래 문턱조차 넘지 못하도록 철통같이 막아주시고 지켜주시옵소서.\n\n나아가 오래 사는 복(壽)과 더불어 온갖 복록(福)과 마음의 평안(康寧)이 함께 어우러져, 가정에는 언제나 화목과 웃음꽃이 피어나고 하는 일마다 순조롭게 풀려 풍요롭고 안정된 노후와 자손 대대의 번영을 누리게 하시옵소서.\n\n천지신명이시여, 저 또한 생명의 귀함을 깊이 새기며 몸과 마음을 맑고 바르게 돌보겠나이다. 원망과 분노를 내려놓고 감사와 사랑으로 가족과 이웃을 대하며, 허락하신 건강과 복록을 세상에 따뜻한 덕으로 나누는 복된 삶을 살아가겠나이다.\n\n오늘 부적의 상서로운 기운을 바라보며 올리는 저의 이 간절한 기도가 하늘과 땅에 온전히 닿아, 저희 가족 모두가 백수(白壽)의 건강과 만복을 누리며 평안한 삶을 이어가기를 지극한 정성으로 기원하옵나이다."],
    9: ["가운만사 태극팔괘 행복성취부 (家運萬事太極八卦 幸福成就符) 기도문구", "거룩하시고 신령하신 태극팔괘의 성인 복희씨와 상서로운 오색 봉황, 그리고 천지신명 앞에 오늘 맑은 몸과 정갈한 마음으로 두 손 모아 지극히 발원하나이다.\n\n찬란한 황금빛 서기 속에 상서로운 구름을 두르시고, 오색 보석의 찬란한 날개를 활짝 펼친 신조(神鳥)와 음양오행의 이치를 품은 태극팔괘를 받드신 성인께서, 오늘 이 시간 저의 간절한 염원과 정성을 굽어살피시어 저희 가정과 삶의 터전에 만복의 빛을 비추어 주시옵소서.\n\n붉은 루비 보석처럼 영롱하게 빛나는 부적의 신묘한 기운이 제 삶과 집안에 깊이 감응하여, 먼저 가운만사여의부(家運萬事如意符)의 덕목대로 저희 집안의 막혔던 운수가 동서남북 사방으로 활짝 트이게 하옵소서. 집안 식구들이 계획하고 행하는 모든 일과 학업, 직장과 사업마다 하늘이 돕는 귀한 인연과 좋은 기회가 이어지게 하시어, 뜻하는 바 모든 소원이 막힘없이 여의(如意)하게 성취되게 하시옵소서.\n\n또한 중앙에 빛나는 행복(幸福)의 글귀와 태극팔괘의 원만한 조화로 가정의 모든 불화와 근심, 예기치 못한 질병과 사고, 구설과 시비, 재물의 손실은 우측 부적의 신묘한 위엄 아래 그림자조차 범접하지 못하도록 철통같이 막아주시고 지켜주시옵소서. 부부 간에는 깊은 신뢰와 사랑이 넘치고, 부모는 강녕하며 자녀들은 바르고 지혜롭게 성장하여, 문지방을 넘나들 때마다 웃음꽃과 평안이 가득한 복된 가정을 이루게 하옵소서.\n\n천지신명이시여, 저 또한 욕심과 조급함을 내려놓고 맑은 지혜와 따뜻한 사랑으로 가정을 돌보겠나이다. 가족 서로를 아끼고 존중하며, 집안에 깃든 크고 작은 복록을 어려운 이웃과도 기꺼이 나눌 줄 아는 넉넉하고 덕스러운 삶을 살아가겠나이다.\n\n오늘 부적의 신령한 기운을 바라보며 올리는 저의 이 간절한 기도가 하늘과 땅에 온전히 닿아, 저희 가정이 대대로 번영하고 온 식구가 건강과 행복 속에서 만사형통의 결실을 누리기를 지극한 정성으로 기원하옵나이다."],
    10: ["문서계약성사부 (文書契約成事符) 기도문구", "거룩하시고 신령하신 문서와 계약의 수호신령님, 그리고 천지신명 앞에 오늘 맑은 몸과 정갈한 마음으로 두 손 모아 지극히 발원하나이다.\n\n찬란한 황금빛 서기 속에 상서로운 구름을 두르시고, 붉은 루비 보석의 칙령(勅令) 부적 아래 양측 귀인이 함께 붓을 들어 계약을 쓰고 비취 옥새로 굳건한 성약(成約)의 도장을 찍으시는 신령한 모습 앞에, 오늘 이 시간 저의 간절한 염원과 정성을 올려드리나이다.\n\n영롱한 루비빛으로 빛나는 부적의 신묘한 기운이 제 삶과 터전에 깊이 감응하여, 먼저 문서대길(文書大吉)의 덕목대로 제가 작성하고 마주하는 모든 문서와 서류, 계약과 약정마다 하늘이 돕는 큰 길운이 깃들게 하옵소서. 부동산 매매와 임대차, 사업의 제휴와 수주, 입찰과 투자, 그리고 취업과 시험의 합격 문서에 이르기까지 모든 문서의 흐름이 막힘없이 순조롭게 풀려 저에게 가장 유리하고 복된 결과로 이어지게 하시옵소서.\n\n또한 계약성사(契約成事)의 영험하신 위력으로 저와 뜻을 함께할 신의 있는 귀인과 좋은 거래처가 제 발로 찾아들게 하옵소서. 서로의 마음이 하나로 합치되어 지체되던 협상은 단번에 타결되고, 불리한 조건이나 숨겨진 독소 조항, 배신과 파기, 관재와 구설은 옥새의 단단한 위엄 아래 그림자조차 범접하지 못하도록 철통같이 막아주시고 지켜주시옵소서.\n\n신령님이시여, 저 또한 문서와 약속 앞에서 신의를 생명처럼 여기며 맑은 지혜와 바른 도리로 세상을 대하겠나이다. 눈앞의 작은 이익에 눈이 어두워 그릇된 판단을 내리지 않도록 지혜의 눈을 밝혀주시고, 정당하게 성사시킨 계약의 결실로 저와 가족의 삶이 풍요로워짐은 물론 함께 손잡은 상대방과 이웃에게도 유익과 기쁨이 돌아가는 상생의 복을 일구겠나이다.\n\n오늘 부적의 신령한 기운을 바라보며 올리는 저의 이 간절한 기도가 하늘과 땅에 온전히 닿아, 마음속에 품은 뜻과 간절히 바라는 모든 문서와 계약이 대길(大吉)하게 성사되어 빛나는 성취로 이루어지기를 지극한 정성으로 기원하옵나이다."],
    11: ["삼두응호 탁진삼재부 (三頭鷹虎 啄盡三災符) 기도문구", "거룩하시고 위엄 높으신 영산의 신령님과 벽사의 영물 삼두응·신호(神虎) 앞에 오늘 맑은 몸과 정갈한 마음으로 두 손 모아 지극히 발원하나이다.\n\n찬란한 황금빛 서기 속에 비취 영산과 자개 층계를 밟고 오르시어, 붉은 루비 보석의 강렬한 광채로 하늘과 땅의 모든 사악한 기운을 제압하시는 신령한 영물들이시여, 오늘 이 시간 저의 간절한 염원과 정성을 굽어살피시어 삶과 가정에 드리운 일체의 액운과 어둠을 걷어내 주시옵소서.\n\n붉은 보석처럼 영롱하고 단단하게 빛나는 부적의 신묘한 기운이 제 몸과 터전에 깊이 감응하여, 먼저 탁진삼재귀(啄盡三災鬼)의 위엄대로 들삼재·눌삼재·날삼재의 온갖 재액과 흉살, 그리고 앞길을 가로막는 보이지 않는 악귀와 방해꾼들이 삼두매의 날카로운 부리에 쪼여 흔적도 없이 소멸되게 하옵소서. 또한 산중의 제왕인 붉은 호랑이의 용맹한 포효 아래 관재와 구설, 시비와 모함, 뜻밖의 사고와 질병이 문턱조차 넘지 못하도록 철통같이 막아주시고 지켜주시옵소서.\n\n나아가 삼재소멸(三災消滅)의 영험하신 가호로 물과 불과 바람의 재난, 재물의 손실과 인간관계의 풍파까지 모두 눈 녹듯 사라지게 하옵소서. 부적 좌우의 붉은 매듭이 모든 흉운을 단단히 결박하여 흩어지게 하듯, 위기는 기회로 바뀌고 근심은 평안으로 전환되어 제 삶의 모든 걸음마다 하늘이 돕는 길운(吉運)과 귀인의 도움만이 함께하게 하시옵소서.\n\n영산의 신령님이시여, 저 또한 스스로 마음을 맑고 바르게 닦아 어리석음과 경솔함을 경계하겠나이다. 매사에 삼가고 덕을 베풀며 정직하게 정진하여, 재난을 피하는 데 그치지 않고 복록을 스스로 일구는 튼튼한 삶을 살아가겠나이다.\n\n오늘 부적의 신령한 기운을 바라보며 올리는 저의 이 간절한 기도가 천지신명께 온전히 닿아, 저와 사랑하는 가족 모두가 삼재팔난에서 완전히 벗어나 무병장수와 가내평안, 만사형통의 빛나는 복록을 누리게 되기를 지극한 정성으로 기원하옵나이다."],
    12: ["구사대길 관재구설소멸부 (驅邪大吉 官災口舌消滅符) 기도문구", "거룩하시고 위엄 높으신 산중의 제왕 홍옥신호(紅玉神虎) 신령님과 천지신명 앞에 오늘 맑은 몸과 정갈한 마음으로 두 손 모아 지극히 발원하나이다.\n\n찬란한 황금빛 대지 위에 영롱한 붉은 보석의 강렬한 광채를 띠시고, 온몸에 신묘한 구사(驅邪)와 대길(大吉)의 부적 문양을 품으신 채 사악한 기운을 제압하시는 신령한 호랑이님이시여, 오늘 이 시간 저의 간절한 염원과 정성을 굽어살피시어 삶과 가정의 앞길에 드리운 일체의 시비와 재난을 걷어내 주시옵소서.\n\n붉은 루비처럼 맑고 단단하게 빛나는 부적의 신묘한 기운이 제 몸과 터전에 깊이 감응하여, 먼저 관재구설소멸(官災口舌消滅)의 위엄대로 저를 괴롭히거나 가로막는 모든 관재수와 법적 분쟁, 억울한 누명과 오해가 산왕의 우렁찬 포효 앞에 눈 녹듯 사라지게 하옵소서. 또한 등 뒤에서 수군거리는 남들의 입방아와 근거 없는 험담, 시기와 모함, 악의적인 구설이 호랑이의 날카로운 발톱 아래 흔적도 없이 흩어지게 하시며, 얽혔던 문서와 송사는 순리대로 명쾌하게 풀려 저에게 정당하고 평온한 결말이 돌아오게 하시옵소서.\n\n나아가 부적 내부에 새겨진 구사(驅邪)의 영험하신 가호로 원한을 품은 악연과 해를 끼치려는 방해꾼은 문턱조차 넘지 못하도록 철통같이 막아주시고, 오직 저의 진심을 알아주고 올바른 길로 이끌어주는 귀한 인연과 대길(大吉)의 복록만이 곁에 머물게 지켜주시옵소서.\n\n신령한 호랑이님이시여, 저 또한 스스로 말과 행동을 삼가며 맑은 지혜와 바른 도리로 세상을 대하겠나이다. 감정과 조급함에 휩쓸려 화를 부르지 않도록 마음을 단단히 다스리고, 정직하고 당당한 자세로 덕을 쌓으며 평온한 삶을 일구어가겠나이다.\n\n오늘 부적의 신령한 기운을 바라보며 올리는 저의 이 간절한 기도가 하늘과 땅에 온전히 닿아, 모든 관재와 구설이 완전히 소멸되고 가내 평안과 만사형통의 빛나는 안정을 누리기를 지극한 정성으로 기원하옵나이다."],
    13: ["만인래집 구독자무량증가부 (萬人來集 購讀者無量增加符) 기도문구", "거룩하시고 신령하신 문예와 인기의 수호신령님, 그리고 천상의 오색 선녀와 천지신명 앞에 오늘 맑은 몸과 정갈한 마음으로 두 손 모아 지극히 발원하나이다.\n\n찬란한 황금빛 서기 속에 연꽃 좌대 위 황금 카메라가 눈부신 빛을 발하고, 다이아몬드 재생의 보석과 무한대(∞)의 빛줄기가 사방으로 뻗어나가는 신묘한 도상 앞에, 오늘 이 시간 저의 간절한 염원과 정성을 올려드리나이다.\n\n영롱한 루비빛으로 빛나는 부적의 신묘한 기운이 제 채널과 창작의 터전에 깊이 감응하여, 먼저 칙령 중인래집(勅令 衆人來集)의 위엄대로 동서남북 사방팔방에서 수많은 시청자와 팬들이 물밀듯이 모여들게 하옵소서. 오색 보석 한복을 입은 일곱 선녀의 아름다운 춤사위가 대중의 시선과 마음을 단번에 사로잡듯, 제가 정성껏 만들고 선보이는 모든 영상과 콘텐츠마다 하늘의 영감이 깃들어 보는 이들에게 깊은 감동과 즐거움, 유익함을 전하게 하시옵소서.\n\n또한 만인애경(萬人愛敬)과 인기대길(人氣大吉)의 영험하신 가호로 저의 채널과 브랜드가 날마다 높은 조회수와 추천을 얻어 널리 퍼져나가게 하옵소서. 악의적인 비방과 시비, 구설과 불운은 루비 매듭 부적의 단단한 위엄 아래 그림자조차 범접하지 못하도록 철통같이 막아주시고, 오직 따뜻한 응원과 신의 있는 협력자, 귀한 인연들만이 구름처럼 뒤따르는 만인수종(萬人隨從)의 복을 허락하여 주시옵소서.\n\n나아가 최하단에 새겨진 구독자수무량증가(購讀者數無量增加)의 빛나는 성취대로, 저의 구독자와 팔로워가 날마다 마르지 않는 샘물처럼 한량없이 늘어나며 그 결실이 풍요로운 수익과 명예로 온전히 이어지게 하옵소서.\n\n신령님이시여, 저 또한 인기와 숫자에만 취하지 않고 맑은 지혜와 진정성 있는 태도로 세상에 선한 영향력을 전하는 창작자가 되겠나이다. 오늘 부적의 상서로운 기운을 바라보며 올리는 저의 이 간절한 기도가 하늘과 땅에 온전히 닿아, 뜻하는 바 모든 창작의 소원이 대길하게 이루어지기를 지극한 정성으로 기원하옵나이다."],
    14: ["세종대왕 훈민개지부 (世宗大王 訓民開智符) 기도문구", "거룩하시고 어지신 성군 세종대왕 존상 앞에 맑은 마음과 정성을 다하여 두 손 모아 발원하나이다.\n\n찬란한 황금빛 서기 속에 자개 두루마리의 훈민정음 서문을 펼치시고, 백성을 아끼는 애민의 지혜로 강림하신 세종대왕님이시여, 오늘 저의 배움에 대한 간절한 염원을 굽어살피시어 막혔던 지혜의 눈과 귀를 활짝 열어주시옵소서.\n\n오색 보석으로 빛나는 한글 자모와 붉은 루비 부적의 신묘한 기운이 제 마음과 머리에 깊이 감응하여, 이학이습(易學易習)의 가르침대로 어렵고 낯설던 글과 말이 물 흐르듯 쉽고 명쾌하게 이해되게 하옵소서. 또한 지자조석(智者朝夕) 우자순일(愚者旬日)의 영험함으로 하루아침에 이치를 깨닫는 총명함을 허락하시어, 배운 내용을 잊지 않고 온전히 제 것으로 익히며 실력과 성적이 날로 일취월장하게 하시옵소서.\n\n한국어 공부를 비롯한 모든 학업과 시험의 길에서 조급함과 두려움은 사라지고 평온한 집중력이 깃들게 하시며, 땀 흘려 노력한 만큼 값진 합격과 성취의 열매를 맺게 지켜주시옵소서.\n\n저 또한 게으름을 경계하고 겸손한 자세로 부지런히 정진하여, 익힌 지혜와 언어로 세상과 따뜻하게 소통하고 주변에 유익함을 나누는 사람이 되겠나이다. 오늘 올리는 이 정성이 하늘과 성군의 뜻에 닿아 뜻하는 바 모든 배움의 소원이 원만히 이루어지기를 간절히 기원하옵나이다."],
    15: ["만복 부귀장생돈부 (紅玉萬福 富貴長生豚符) 기도문구", "거룩하시고 상서로우신 만복의 영물, 홍옥 황금돼지 신령님과 천지신명 앞에 오늘 맑은 몸과 정갈한 마음으로 두 손 모아 지극히 발원하나이다.\n\n찬란한 황금빛 서기 속에 영롱한 붉은 보석의 광채를 띠시고, 몸에는 신묘한 만복(萬福)의 부적 문양을 품으신 채 황금과 보화의 언덕 위에 우뚝 서신 신령한 복돼지님이시여, 오늘 이 시간 저의 간절한 염원과 정성을 굽어살피시어 삶과 가정의 앞길에 복록의 문을 활짝 열어주시옵소서.\n\n붉은 루비처럼 강렬하게 빛나는 부적의 신묘한 기운이 제 삶과 터전에 깊이 감응하여, 먼저 부귀영화(富貴榮華)의 덕목대로 제가 행하는 모든 일과 사업, 그리고 투자와 경제 활동마다 막혔던 물꼬가 시원하게 트이게 하옵소서. 복돼지가 입에 문 귀한 재물을 복주머니에 가득 채워 넣듯, 사방팔방에서 정당한 수익과 귀한 기회, 뜻밖의 횡재와 묵직한 자산이 끊임없이 굴러들어와 곳간마다 차고 넘치게 하시옵소서. 헛된 손실과 재난, 시비와 구설은 부적의 맑고 단단한 보석 기운에 부딪혀 그림자조차 범접하지 못하도록 굳건히 지켜주시옵소서.\n\n또한 불로장생(不老長生)의 영험하신 가호로 저와 사랑하는 가족 모두의 몸과 마음에 깃든 크고 작은 병마와 근심이 눈 녹듯 사라지게 하옵소서. 날마다 맑은 정기(精氣)가 솟아나 지치지 않는 건강과 젊음을 누리게 하시며, 가정에는 언제나 화목과 웃음꽃이 피어나고 자손 대대로 평안과 번영이 이어지게 하시옵소서.\n\n신령한 복돼지님이시여, 저 또한 들어온 복록에 자만하거나 탐욕에 빠지지 않고 맑은 지혜와 감사하는 마음으로 재물을 바르게 다스리겠나이다. 스스로 성실히 정진하여 가치를 일구고, 허락하신 만복을 가족과 이웃에게 따뜻하게 나누며 덕을 쌓는 복된 삶을 살아가겠나이다.\n\n오늘 부적의 상서로운 기운을 바라보며 올리는 저의 이 간절한 기도가 하늘과 땅에 온전히 닿아, 마음속에 품은 뜻과 바라는 모든 소원이 부귀영화와 불로장생의 빛나는 결실로 원만히 이루어지기를 지극한 정성으로 기원하옵나이다."],
  };
  const prayerOf = it => PRAYERS[it.n] || PRAYERS[1];
  /* 기도 제한: 기도문·7분 기도는 구입 시에만 가능. 관리자만 모든 제한 해제 */
  const prayAccess = st => !!(st && st.admin) || !!(window.ATTal && window.ATTal.prayerAccess && window.ATTal.prayerAccess(st));


  function G(st) {
    if (!st.gold || typeof st.gold !== 'object') st.gold = {};
    const g = st.gold;
    if (!Array.isArray(g.fav)) g.fav = [];
    if (!Array.isArray(g.seen)) g.seen = [];
    if (!Array.isArray(g.recent)) g.recent = [];
    if (!g.cat) g.cat = 'all';
    if (typeof g.q !== 'string') g.q = '';
    if (!g.sel) g.sel = 1;
    if (!g.burned || typeof g.burned !== 'object') g.burned = {};
    if (typeof g.prayWish !== 'string') g.prayWish = '';
    if (!g.praySel) g.praySel = 0;
    if (typeof g.autoBurn !== 'boolean') g.autoBurn = false;   /* 기도 종료 후 자동 소각 옵션 (사용자 선택, 기본 끔=수동) */
    return g;
  }
  /* 오늘의 부적: 날짜 해시로 매일 한 장 (같은 날엔 항상 같은 부적) */
  function todayItem() {
    const k = AT.dayKey(); let h = 0;
    for (let i = 0; i < k.length; i++) h = (h * 31 + k.charCodeAt(i)) >>> 0;
    return ITEMS[h % ITEMS.length];
  }
  const sparks = n => Array.from({ length: n }, (_, i) =>
    '<i class="gold-spark" style="left:' + ((i * 37 + 9) % 94) + '%;top:' + ((i * 53 + 12) % 82) + '%;animation-delay:' + (i * 0.37).toFixed(2) + 's"></i>').join('');

  function card(it, g, i) {
    const fav = g.fav.indexOf(it.n) >= 0, seen = g.seen.indexOf(it.n) >= 0;
    return '<div class="gold-card" role="button" tabindex="0" data-act="gold-open" data-n="' + it.n + '" data-search="' + esc((it.name + ' ' + it.kw + ' ' + catName(it.cat)).toLowerCase()) + '" style="animation-delay:' + (i * 55) + 'ms" aria-label="' + esc(it.name) + '">' +
      '<div class="ph"><img src="' + IMG(it.n) + '" alt="' + esc(it.name) + '" loading="lazy" decoding="async" draggable="false"><span class="shine"></span><span class="sweep" style="animation-delay:' + (i * 0.6) + 's"></span></div>' +
      (seen ? '<span class="gold-seen">열어 본 부적</span>' : '') +
      '<button class="gold-fav' + (fav ? ' is-on' : '') + '" data-act="gold-fav" data-n="' + it.n + '" aria-label="마음에 담기 ' + (fav ? '해제' : '추가') + '">' + ic('heart', 'ic--s') + '</button>' +
      '<div class="nm">' + esc(it.name) + '</div><div class="ct">' + catName(it.cat) + '</div></div>';
  }

  S.gold = function (st) {
    const g = G(st), t = todayItem();
    const list = ITEMS.filter(it => g.cat === 'all' ? true : g.cat === 'fav' ? g.fav.indexOf(it.n) >= 0 : it.cat === g.cat);
    const pct = Math.round(g.seen.length / ITEMS.length * 100);
    const recent = g.recent.slice(0, 8).map(n => item(n));
    return '<div class="screen gold-wrap">' + appbar({ back: true, eyebrow: '알지톡 황금부적', title: '황금부적 컬렉션' }) +
      '<main class="content" style="gap:12px">' +
      '<section class="gold-hero"><div class="rays"></div><canvas class="gold-fx" data-gold-fx></canvas>' + sparks(10) +
      '<div class="gold-hero-in"><div class="gold-today"><div class="gold-flip"><div class="gold-flip-in"><div class="gold-face"><img decoding="async" src="' + IMG(t.n) + '" alt="오늘의 부적 ' + esc(t.name) + '" draggable="false"></div></div></div></div>' +
      '<div style="flex:1;min-width:0"><span class="pill pill--gold">' + ic('sparkle', 'ic--xs') + ' 오늘의 부적</span>' +
      '<h2>' + esc(t.name) + '</h2><p class="cap">' + esc(t.desc) + '</p>' +
      '<div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap"><button class="btn btn--gold btn--sm" data-act="gold-open" data-n="' + t.n + '">부적 열어 보기</button>' +
      '<button class="btn btn--sm" style="background:rgba(255,255,255,.14);color:#FFEFC0" data-act="gold-random">' + ic('refresh', 'ic--xs') + ' 다른 부적 뽑기</button>' +
      '<button class="btn btn--sm" style="background:rgba(255,255,255,.14);color:#FFEFC0" data-act="gold-today-pray">' + ic('flame', 'ic--xs') + ' 오늘의 기도 7분</button></div></div></div>' +
      '<div style="position:relative;z-index:1;margin-top:12px"><div class="section-head"><span class="cap" style="color:#FFEFC0;font-weight:800">컬렉션 진행도 ' + g.seen.length + ' / ' + ITEMS.length + '종</span><span class="cap" style="color:#E6D9FF">' + pct + '%</span></div>' +
      '<div class="gold-prog"><i style="width:' + pct + '%"></i></div>' +
      (pct >= 100 ? '<p class="cap" style="color:#FFE9A8;margin-top:6px">열다섯 종의 황금부적을 모두 만났습니다. 컬렉션이 완성되었어요.</p>' : '') + '</div></section>' +
      '<label class="gold-search">' + ic('search', 'ic--s') + '<input id="goldQ" type="search" placeholder="부적 이름이나 소원으로 찾아보기 (예: 합격, 재물)" value="' + esc(g.q) + '" aria-label="부적 검색"></label>' +
      '<div class="chips chips--scroll" role="group" aria-label="부적 카테고리">' +
      CATS.map(c => '<button class="chip' + (g.cat === c[0] ? ' is-on' : '') + '" data-act="gold-cat" data-cat="' + c[0] + '">' + c[1] + (c[0] === 'fav' && g.fav.length ? ' ' + g.fav.length : '') + '</button>').join('') + '</div>' +
      (recent.length ? '<div><div class="section-head"><h3 class="h3">최근에 열어 본 부적</h3></div><div class="gold-recent">' +
        recent.map(it => '<button data-act="gold-open" data-n="' + it.n + '"><img src="' + IMG(it.n) + '" alt="" loading="lazy" decoding="async" draggable="false"><span>' + esc(it.name) + '</span></button>').join('') + '</div></div>' : '') +
      '<div class="gold-grid" id="goldGrid">' +
      (list.length ? list.map((it, i) => card(it, g, i)).join('')
        : '<div class="gold-empty">' + ic('heart') + '<p>아직 마음에 담은 부적이 없습니다.<br>마음에 드는 부적의 하트를 눌러 담아 보세요.</p></div>') +
      '<div class="gold-empty" id="goldNoResult" style="display:none">' + ic('search') + '<p>찾으시는 부적이 보이지 않습니다. 다른 말로 찾아 보세요.</p></div></div>' +
      (window.AT_FREE ? '' : '<div class="card gold-buy"><h3 class="h3">통합 쇼핑몰 · 실물 부적 구입문의</h3><p class="body" style="color:var(--ink-2)">특수목적부적을 카드 크기로 제작해 주문자 주소(외국 포함)로 택배 발송하는 서비스를 준비하고 있습니다. 지금은 주문 문의만 접수합니다.</p><button class="btn btn--gold wide" style="margin-top:10px" data-go="store">' + ic('sparkle', 'ic--s') + ' 쇼핑몰에서 구입문의</button></div>') +
      '<p class="cap" style="text-align:center">부적을 누르면 크게 감상하고, 정성을 담아 태워 올리는 미리보기도 하실 수 있습니다. 감상은 무료' + (window.AT_FREE ? '예요.' : '이고, 기도는 구입 시 시작할 수 있습니다.') + '</p>' +
      '</main>' + tabbar('tal') + '</div>';
  };

  S.golddetail = function (st) {
    const g = G(st), it = item(g.sel), fav = g.fav.indexOf(it.n) >= 0;
    const others = ITEMS.filter(x => x.cat === it.cat && x.n !== it.n);
    return '<div class="screen gold-wrap">' + appbar({ back: true, eyebrow: '황금부적 · ' + catName(it.cat), title: it.name }) +
      '<main class="content" style="gap:12px">' +
      '<section class="gold-stage altar-stage"><canvas class="gold-fx" data-gold-fx></canvas><div class="halo"></div><div class="ring"></div><div class="ring r2"></div>' + sparks(18) +
      '<div class="gold-flip altar-flip" id="goldFlip" role="button" tabindex="0" aria-label="제단 카드 뒤집어 설명 보기"><div class="gold-flip-in">' +
      '<div class="gold-face altar-face"><img decoding="async" src="' + (it.n===7?IMG(it.n):'img/altar/a'+String(it.n).padStart(2,'0')+'.webp') + '" alt="제단에 모신 ' + esc(it.name) + ' 부적 문양" draggable="false"><span class="shine"></span><span class="sweep"></span><span class="altar-smoke"></span><span class="altar-candle c1"></span><span class="altar-candle c2"></span>' +
      '<span class="altar-cap"><b>제단 기도</b> · 제단 위에 ' + esc(it.name) + '의 부적 문양을 모시고, 맑은 몸과 정갈한 마음으로 기도문구를 읽습니다.</span></div>' +
      '<div class="gold-face gold-face--back altar-back"><span class="pill pill--gold">' + catName(it.cat) + '</span><div class="big">' + esc(it.name) + '</div><p class="cap">' + esc(it.desc) + '</p><p class="cap">마음을 모아 정성껏 기원해 보세요.<br>다시 누르면 제단 앞면으로 돌아옵니다.</p><p class="cap altar-note">효능을 보장하는 부적이 아니라, 정성을 모아 기원하는 마음을 담는 부적입니다.</p></div>' +
      '</div></div>' +
      '<p class="cap" style="position:relative;z-index:1;text-align:center;color:#E6D9FF;margin-top:14px">제단 카드를 눌러 뒤집고, 손가락으로 끌어 돌려 보세요. 촛불빛과 빛 반사가 따라 움직입니다</p></section>' +
      (window.AT_FREE ? '' : (prayAccess(st) ? '<div class="card gold-pray"><span class="pill pill--gold">' + ic('flame', 'ic--xs') + ' 기도문</span><h3 class="h3" style="margin-top:8px">' + esc(prayerOf(it)[0]) + '</h3>' +
      '<p class="body gold-pray-text">' + esc(prayerOf(it)[1]) + '</p>' +
      '<p class="cap" style="margin-top:8px">오늘의 기도문구에 자신의 기도내용을 더해, 화면을 보며 7분간 같은 내용을 반복해 읊조리면 기도가 완성됩니다.</p>' +
      '<button class="btn btn--gold wide" style="margin-top:10px" data-act="gold-pray" data-n="' + it.n + '">' + ic('flame', 'ic--s') + ' 7분 기도 시작하기</button></div>'
      : '<div class="card gold-pray"><span class="pill pill--gold">' + ic('lock', 'ic--xs') + ' 기도문</span><h3 class="h3" style="margin-top:8px">기도는 구입 시 시작할 수 있어요</h3>' +
      '<p class="body">기도문과 7분 기도는 부적을 구입하시면 열려요. 구입 기능은 준비 중이라 지금은 구입할 수 없어요.</p>' +
      '<button class="btn btn--gold wide" style="margin-top:10px" data-act="gold-buy" data-n="' + it.n + '">' + ic('sparkle', 'ic--s') + ' 구입 안내 보기</button></div>')) +
      (window.AT_FREE ? '' : '<div class="card gold-buy"><h3 class="h3">실물 부적 구입</h3><p class="body" style="color:var(--ink-2)">이 부적을 <b>카드 크기</b>로 제작해 주문자 주소(외국 포함)로 택배 발송하는 서비스를 준비하고 있습니다. 실제 결제·배송 연동 전이라 지금은 주문 문의만 접수하며, 결제나 카드 입력은 받지 않습니다.</p>' +
      '<div class="shop-actions" style="margin-top:10px"><button class="btn btn--secondary" data-act="shop-add" data-kind="talisman" data-id="' + it.n + '">장바구니 담기</button><button class="btn btn--gold" data-act="shop-buy" data-kind="talisman" data-id="' + it.n + '">' + ic('sparkle', 'ic--s') + ' 바로 구입문의</button></div></div>') +
      '<div class="gold-actions">' +
      '<button class="btn btn--gold wide" data-act="gold-burn" data-n="' + it.n + '">' + ic('flame', 'ic--s') + ' 정성 담아 태워 올리기</button>' +
      '<button class="btn btn--secondary" data-act="gold-fav" data-n="' + it.n + '">' + ic('heart', 'ic--s') + (fav ? ' 담기 해제' : ' 마음에 담기') + '</button>' +
      '<button class="btn btn--secondary" data-act="gold-flipbtn">' + ic('refresh', 'ic--s') + ' 뒤집어 감상하기</button></div>' +
      (others.length ? '<div><div class="section-head"><h3 class="h3">같은 기원을 담은 부적</h3></div><div class="gold-recent">' +
        others.map(x => '<button data-act="gold-open" data-n="' + x.n + '"><img src="' + IMG(x.n) + '" alt="" loading="lazy" decoding="async" draggable="false"><span>' + esc(x.name) + '</span></button>').join('') + '</div></div>' : '') +
      '</main>' + tabbar('tal') + '</div>';
  };


  /* 오늘의 기도 — 기도문구를 보며 7분간 반복 읊조리는 화면 */
  S.goldpray = function (st) {
    const g = G(st), it = g.praySel ? item(g.praySel) : todayItem(), pr = prayerOf(it);
    if (!prayAccess(st)) {
      return '<div class="screen gold-wrap">' + appbar({ back: true, eyebrow: '오늘의 기도', title: '7분 기도' }) +
        '<main class="content content--center" style="justify-content:center;gap:12px;text-align:center"><h2 class="h2">기도는 구입 시 시작할 수 있어요</h2>' +
        '<p class="body" style="color:var(--ink-2)">부적을 구입하시면 기도문과 7분 기도를 이용할 수 있어요. 구입 기능은 준비 중이라 지금은 구입할 수 없어요.</p></main>' +
        '<div class="cta"><button class="btn btn--gold wide" data-act="gold-buy">구입 안내 보기</button></div>' + tabbar('tal') + '</div>';
    }
    return '<div class="screen gold-wrap">' + appbar({ back: true, eyebrow: '오늘의 기도 · ' + esc(it.name), title: '7분 기도' }) +
      '<main class="content" style="gap:12px">' +
      '<section class="gold-stage gold-pray-stage"><canvas class="gold-fx" data-gold-fx></canvas><div class="halo"></div><div class="ring"></div>' + sparks(14) +
      '<img decoding="async" class="gold-pray-img" src="' + IMG(it.n) + '" alt="' + esc(it.name) + '" draggable="false">' +
      '<div class="gold-pray-ring" aria-hidden="true"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="54" class="gp-track"/><circle cx="60" cy="60" r="54" class="gp-bar" id="gpBar"/></svg>' +
      '<div class="gold-pray-time" id="gpTime">7:00</div></div>' +
      '<p class="cap" style="position:relative;z-index:1;text-align:center;color:#E6D9FF">기도문구를 보며 같은 내용을 천천히 반복해 읊조려 보세요.<br>7분이 지나면 오늘의 기도가 완성됩니다.</p></section>' +
      (window.AT_HERITAGE?window.AT_HERITAGE.altar(it.n,it.name):'') + '<div class="card gold-pray"><span class="pill pill--gold">' + ic('flame', 'ic--xs') + ' 오늘의 기도문구</span><h3 class="h3" style="margin-top:8px">' + esc(pr[0]) + '</h3>' +
      '<p class="body gold-pray-text gold-pray-text--big">' + esc(pr[1]) + '</p></div>' +
      '<div class="card"><h3 class="h3">나의 기도내용 더하기</h3><p class="cap" style="margin:4px 0 8px">오늘의 기도문구에 자신의 기도내용을 추가해서 함께 기도해 보세요.</p>' +
      '<textarea id="gpWish" class="gold-pray-wish" rows="3" placeholder="예: 우리 가족이 건강하고, 하는 일이 순조롭게 풀리기를 기원합니다" aria-label="나의 기도내용">' + esc(g.prayWish) + '</textarea></div>' +
      '<div class="card"><h3 class="h3">기도 종료 후 소각 방식</h3>' +
      '<p class="cap" style="margin:4px 0 8px">' + (g.autoBurn
        ? '자동 소각이 켜져 있어요. 7분 기도가 끝나면 부적이 자동으로 소각돼요.'
        : '자동 소각이 꺼져 있어요. 기도가 끝나면 수동 소각·삭제 중에서 직접 고를 수 있어요.') + '</p>' +
      '<div class="chips" role="group" aria-label="자동 소각 설정">' +
      '<button class="chip' + (g.autoBurn ? ' is-on' : '') + '" data-act="gold-autoburn" data-v="on" aria-pressed="' + !!g.autoBurn + '">자동 소각 켜기</button>' +
      '<button class="chip' + (!g.autoBurn ? ' is-on' : '') + '" data-act="gold-autoburn" data-v="off" aria-pressed="' + !g.autoBurn + '">자동 소각 끄기 (수동)</button></div></div>' +
      '<div class="gold-pray-done" id="gpDone" style="display:none">' + ic('sparkle', 'ic--s') + ' 7분 기도가 완성되었습니다. 당신의 정성이 하늘에 올라갔습니다.' +
      '<div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap;justify-content:center">' +
      '<button class="btn btn--gold btn--sm" data-act="gold-manual-burn" data-n="' + it.n + '">' + ic('flame', 'ic--s') + ' 수동 소각하기</button>' +
      '<button class="btn btn--secondary btn--sm" data-act="gold-manual-delete" data-n="' + it.n + '">소각 기록 삭제</button></div></div>' +
      '<div class="gold-actions"><button class="btn btn--gold wide" id="gpToggle">' + ic('flame', 'ic--s') + ' 기도 시작</button>' +
      '<button class="btn btn--secondary" id="gpReset">처음부터</button>' +
      '<button class="btn btn--secondary" data-act="gold-pray-back">부적으로 돌아가기</button></div>' +
      '</main>' + tabbar('tal') + '</div>';
  };

  /* 홈 카드 */
  X.home.push(function (st) {
    const g = G(st), t = todayItem();
    return '<div class="card card--gold card--tap" style="width:100%;flex-direction:row;align-items:center;gap:12px;text-align:left" data-go="gold" role="button" tabindex="0">' +
      '<img decoding="async" src="' + IMG(t.n) + '" alt="" width="54" height="54" style="width:54px;height:54px;object-fit:cover;border-radius:12px;flex:none;box-shadow:0 8px 18px rgba(107,74,0,.3)">' +
      '<div class="row-main"><div class="row-title">황금부적 컬렉션 15종</div><div class="row-sub" style="color:var(--gold-ink)">오늘의 부적 · ' + esc(t.name) + ' · ' + g.seen.length + '/15종 만남</div></div>' + ic('chevR', 'ic--s') + '</div>';
  });

  Object.assign(X.acts, {
    'gold-cat': el => { G(A().state()).cat = el.dataset.cat; A().render(); },
    'gold-open': el => {
      const st = A().state(), g = G(st), n = +el.dataset.n || 1;
      g.sel = n;
      if (g.seen.indexOf(n) < 0) g.seen.push(n);
      g.recent = [n].concat(g.recent.filter(x => x !== n)).slice(0, 8);
      A().save(); A().go('golddetail');
    },
    'gold-fav': el => {
      const st = A().state(), g = G(st), n = +el.dataset.n;
      const i = g.fav.indexOf(n);
      if (i >= 0) { g.fav.splice(i, 1); A().toast('마음에 담은 부적에서 뺐습니다', 'heart'); }
      else { g.fav.push(n); A().toast('마음에 담았습니다', 'heart'); }
      A().save(); A().render();
    },
    'gold-random': () => {
      const st = A().state(), g = G(st);
      let n = 1 + Math.floor(Math.random() * ITEMS.length);
      if (n === todayItem().n) n = n % ITEMS.length + 1;
      g.sel = n;
      if (g.seen.indexOf(n) < 0) g.seen.push(n);
      g.recent = [n].concat(g.recent.filter(x => x !== n)).slice(0, 8);
      A().save(); A().go('golddetail'); A().toast('인연의 황금부적을 뽑았습니다', 'sparkle');
    },
    'gold-flipbtn': () => { if (window.__goldFlipToggle) window.__goldFlipToggle(); },
    'gold-burn': el => {
      const it = item(+el.dataset.n), st = A().state(), g = G(st);
      if (window.ATTal && window.ATTal.burnPreview) {
        window.ATTal.burnPreview(IMG(it.n), it.name, () => { A().render(); });
      } else A().toast('연소 효과를 불러오지 못했습니다', 'info');
    },
    'gold-pray': el => { const st = A().state(), g = G(st); if (!prayAccess(st)) { A().toast('기도는 부적을 구입하시면 시작할 수 있어요 · 구입 준비 중', 'lock'); return; } g.praySel = +el.dataset.n || 1; A().save(); A().go('goldpray'); },
    'gold-today-pray': () => { const st = A().state(), g = G(st); if (!prayAccess(st)) { A().toast('기도는 부적을 구입하시면 시작할 수 있어요 · 구입 준비 중', 'lock'); return; } g.praySel = todayItem().n; A().save(); A().go('goldpray'); },
    'gold-back': () => { const st = A().state(); st.history = st.history.filter(r => r !== 'golddetail' && r !== 'goldpray'); st.route = 'gold'; A().render(); },
    'gold-pray-back': () => { const st = A().state(); st.history = st.history.filter(r => r !== 'goldpray'); st.route = 'golddetail'; A().render(); },
    'gold-autoburn': el => {
      const st = A().state(), g = G(st); g.autoBurn = el.dataset.v === 'on'; A().save(); A().render();
      A().toast(g.autoBurn ? '자동 소각을 켰어요 · 기도가 끝나면 바로 소각돼요' : '자동 소각을 껐어요 · 기도가 끝나면 수동으로 고를 수 있어요', 'flame');
    },
    'gold-manual-burn': el => {
      const it = item(+el.dataset.n), st = A().state(), g = G(st);
      g.burned[it.n] = Date.now(); A().save();
      if (window.ATTal && window.ATTal.burnPreview) window.ATTal.burnPreview(IMG(it.n), it.name, () => { A().render(); });
      else A().toast('연소 효과를 불러오지 못했습니다', 'info');
    },
    'gold-manual-delete': el => {
      const it = item(+el.dataset.n), st = A().state(), g = G(st);
      if (A().sheet) A().sheet('소각 기록을 삭제할까요?', '「' + esc(it.name) + '」의 소각 기록을 이 기기에서 지워요. 부적 감상과 기도는 그대로 할 수 있어요.', '삭제하기', () => {
        delete g.burned[it.n]; A().save(); A().toast('소각 기록을 삭제했어요', 'check');
      }, true);
    },
    'gold-buy': el => { const st=A().state(); st.cardOrder=Object.assign({},st.cardOrder,{item:(el&&el.dataset.n)?item(+el.dataset.n).name:'특수목적부적'}); A().save(); A().go('cardorder'); },
  });

  /* ---------- 모션: 파티클 캔버스 · 3D 틸트 · 자이로 · 패럴랙스 · 검색 ---------- */
  let raf = 0, gyroBound = false;
  function particles(phone) {
    cancelAnimationFrame(raf);
    const cvs = phone.querySelectorAll('canvas[data-gold-fx]');
    if (!cvs.length) return;
    const calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const layers = Array.from(cvs).map(cv => {
      const r = cv.parentElement.getBoundingClientRect();
      cv.width = Math.max(2, r.width); cv.height = Math.max(2, r.height);
      const n = calm ? 26 : 64;
      return {
        cv, ctx: cv.getContext('2d'),
        ps: Array.from({ length: n }, () => ({
          x: Math.random() * cv.width, y: Math.random() * cv.height,
          r: 0.8 + Math.random() * 2.4, vy: -(0.14 + Math.random() * 0.5),
          vx: (Math.random() - 0.5) * 0.24, ph: Math.random() * 6.28, sp: 0.008 + Math.random() * 0.02
        }))
      };
    });
    let t = 0;
    (function loop() {
      if (!document.body.contains(phone) || !phone.querySelector('canvas[data-gold-fx]')) return;
      t++;
      layers.forEach(L => {
        const { ctx, cv } = L;
        ctx.clearRect(0, 0, cv.width, cv.height);
        L.ps.forEach(p => {
          p.y += p.vy; p.x += p.vx + Math.sin(t * p.sp + p.ph) * 0.22;
          if (p.y < -6) { p.y = cv.height + 6; p.x = Math.random() * cv.width; }
          if (p.x < -6) p.x = cv.width + 6; if (p.x > cv.width + 6) p.x = -6;
          const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * p.sp * 2 + p.ph));
          const grd = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 4);
          grd.addColorStop(0, 'rgba(255,246,222,' + (0.95 * tw) + ')');
          grd.addColorStop(0.4, 'rgba(255,214,110,' + (0.55 * tw) + ')');
          grd.addColorStop(1, 'rgba(233,185,73,0)');
          ctx.fillStyle = grd;
          ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 4, 0, 6.29); ctx.fill();
        });
      });
      raf = requestAnimationFrame(loop);
    })();
  }
  function tilt(phone) {
    /* 카드: 포인터/터치 틸트 (등장 애니메이션 종료 후 transform 이 살아나도록 CSS fill 조정) */
    phone.querySelectorAll('.gold-card').forEach(el => {
      let rafT = 0;
      const move = (cx, cy) => {
        const r = el.getBoundingClientRect();
        const px = Math.max(0, Math.min(1, (cx - r.left) / r.width)), py = Math.max(0, Math.min(1, (cy - r.top) / r.height));
        el.style.setProperty('--mx', (px * 100) + '%');
        el.style.setProperty('--my', (py * 100) + '%');
        cancelAnimationFrame(rafT);
        rafT = requestAnimationFrame(() => {
          el.style.transition = 'transform .12s ease-out';
          el.style.transform = 'perspective(700px) rotateY(' + ((px - 0.5) * 22).toFixed(2) + 'deg) rotateX(' + ((0.5 - py) * 18).toFixed(2) + 'deg) translateY(-4px) scale(1.02)';
        });
      };
      const reset = () => { el.style.transition = 'transform .45s cubic-bezier(.2,.9,.3,1.3)'; el.style.transform = ''; };
      el.addEventListener('pointermove', e => move(e.clientX, e.clientY));
      el.addEventListener('pointerdown', e => move(e.clientX, e.clientY));
      el.addEventListener('pointerleave', reset);
      el.addEventListener('pointerup', reset);
      el.addEventListener('touchmove', e => { const t = e.touches[0]; if (t) move(t.clientX, t.clientY); }, { passive: true });
      el.addEventListener('touchend', reset);
    });
    /* 상세 부적: 드래그로 3D 회전 + 관성 + 놓으면 천천히 자동 회전, 탭하면 뒤집기 */
    const flip = phone.querySelector('#goldFlip');
    if (flip) {
      const inner = flip.querySelector('.gold-flip-in');
      let ry = 0, rx = 0, vy = 0, dragging = false, moved = 0, lx = 0, ly = 0, lastT = 0, idle = 0;
      const calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const apply = () => {
        const base = flip.classList.contains('is-flipped') ? 180 : 0;
        inner.style.transform = 'rotateY(' + (base + ry).toFixed(2) + 'deg) rotateX(' + rx.toFixed(2) + 'deg)';
        inner.style.setProperty('--mx', (50 + Math.max(-42, Math.min(42, ry * 1.4))) + '%');
        inner.style.setProperty('--my', (50 - Math.max(-42, Math.min(42, rx * 1.6))) + '%');
      };
      inner.style.transition = 'none';
      flip.style.touchAction = 'pan-y';
      flip.addEventListener('pointerdown', e => { dragging = true; moved = 0; lx = e.clientX; ly = e.clientY; vy = 0; idle = 0; try { flip.setPointerCapture(e.pointerId); } catch (err) {} });
      flip.addEventListener('pointermove', e => {
        if (!dragging) return;
        const dx = e.clientX - lx, dy = e.clientY - ly; lx = e.clientX; ly = e.clientY;
        moved += Math.abs(dx) + Math.abs(dy);
        ry += dx * 0.55; rx = Math.max(-32, Math.min(32, rx - dy * 0.35)); vy = dx * 0.55;
        apply();
      });
      let downAt = 0;
      flip.addEventListener('pointerdown', () => { downAt = Date.now(); });
      const toggleFlip = () => {
        flip.classList.toggle('is-flipped');
        ry = 0; rx = 0; vy = 0; idle = 0;
        inner.style.transition = 'transform .95s cubic-bezier(.25,.85,.3,1.18)';   // 확실히 체감되는 3D 뒤집기
        apply();
        setTimeout(() => { inner.style.transition = 'none'; }, 980);
      };
      window.__goldFlipToggle = toggleFlip;
      const endDrag = e => {
        const wasDrag = moved > 14;
        dragging = false; idle = 0;
        if (!wasDrag && Date.now() - downAt < 450) toggleFlip();   // 짧은 탭 = 뒤집기 (click 이벤트와 무관하게 보장)
        moved = 0;
      };
      flip.addEventListener('pointerup', endDrag);
      flip.addEventListener('pointercancel', () => { dragging = false; moved = 0; });
      /* 관성 + 자동 회전 루프 */
      (function spin(now) {
        if (!document.body.contains(flip)) return;
        if (!dragging) {
          if (Math.abs(vy) > 0.05) { ry += vy; vy *= 0.94; rx *= 0.96; apply(); }
          else if (!calm && now - lastT > 16) {
            idle++;
            if (idle > 90) { ry = Math.sin(now / 1400) * 16; rx = Math.sin(now / 1900) * 6; apply(); }  // 가만히 두면 천천히 흔들리며 빛남
          }
        }
        lastT = now;
        requestAnimationFrame(spin);
      })(performance.now());
    }
    /* 자이로: 기기 기울임으로 상세 부적 빛 이동 (권한이 필요한 기기는 조용히 건너뜀) */
    if (!gyroBound && window.DeviceOrientationEvent) {
      gyroBound = true;
      let gyroRaf = 0, gyroEv = null;
      window.addEventListener('deviceorientation', e => {
        gyroEv = e; if (gyroRaf) return;
        gyroRaf = requestAnimationFrame(() => { gyroRaf = 0; const e = gyroEv;
        const f = A().phone.querySelector('#goldFlip .gold-flip-in');
        if (!f || e.gamma == null) return;
        const gx = Math.max(-1, Math.min(1, e.gamma / 32)), gy = Math.max(-1, Math.min(1, ((e.beta || 45) - 45) / 32));
        f.style.setProperty('--mx', (50 + gx * 42) + '%');
        f.style.setProperty('--my', (50 + gy * 42) + '%');
        });
      }, { passive: true });
    }
  }
  function parallax(phone) {
    const content = phone.querySelector('.content'), hero = phone.querySelector('.gold-hero-in'), stage = phone.querySelector('.gold-stage .gold-flip');
    if (!content || (!hero && !stage)) return;
    let scrollRaf = 0;
    content.addEventListener('scroll', () => {
      if (scrollRaf) return;
      scrollRaf = requestAnimationFrame(() => { scrollRaf = 0;
      const y = content.scrollTop;
      if (hero) hero.style.transform = 'translateY(' + Math.min(26, y * 0.16) + 'px)';
      if (stage) stage.style.translate = '0 ' + Math.min(20, y * 0.1) + 'px';
      });
    }, { passive: true });
  }
  function search(phone, st) {
    const inp = phone.querySelector('#goldQ');
    if (!inp) return;
    const apply = () => {
      const q = inp.value.trim().toLowerCase(); G(st).q = inp.value; A().save();
      let shown = 0;
      phone.querySelectorAll('#goldGrid .gold-card').forEach(c => {
        const on = !q || (c.dataset.search || '').indexOf(q) >= 0;
        c.style.display = on ? '' : 'none'; if (on) shown++;
      });
      const none = phone.querySelector('#goldNoResult');
      if (none) none.style.display = shown ? 'none' : '';
    };
    inp.addEventListener('input', apply);
    if (inp.value) apply();
  }
  const after = (st, phone) => { particles(phone); tilt(phone); parallax(phone); search(phone, st); };
  X.after.gold = after;
  X.after.golddetail = after;
  X.leave.gold = () => cancelAnimationFrame(raf);
  X.leave.golddetail = () => cancelAnimationFrame(raf);


  /* 뒤로가기: 부적 상세/기도에서 누르면 목록(상세)으로 — 앱 종료 아님 */
  X.back.push(function (st) {
    if (st.route === 'golddetail') { st.history = st.history.filter(r => r !== 'golddetail' && r !== 'goldpray'); st.route = 'gold'; A().render(); return true; }
    if (st.route === 'goldpray') { st.history = st.history.filter(r => r !== 'goldpray'); st.route = 'golddetail'; A().render(); return true; }
    return false;
  });
  /* 앱 내 뒤로 버튼도 같은 규칙으로 (appbar의 data-act 교체) */
  function fixBackBtn(phone, act) {
    const b = phone.querySelector('.appbar [data-act="back"]');
    if (b) b.dataset.act = act;
  }
  /* 7분 기도 타이머 */
  let prayInt = 0;
  function prayTimer(phone, st) {
    const timeEl = phone.querySelector('#gpTime'), bar = phone.querySelector('#gpBar'),
      btn = phone.querySelector('#gpToggle'), reset = phone.querySelector('#gpReset'),
      done = phone.querySelector('#gpDone'), wish = phone.querySelector('#gpWish');
    if (!timeEl || !btn) return;
    clearInterval(prayInt); prayInt = 0;
    const TOTAL = 7 * 60, CIRC = 2 * Math.PI * 54;
    let left = TOTAL, running = false, endAt = 0;
    if (bar) { bar.style.strokeDasharray = CIRC; bar.style.strokeDashoffset = CIRC; }
    const draw = () => {
      const m = Math.floor(left / 60), sec = left % 60;
      timeEl.textContent = m + ':' + String(sec).padStart(2, '0');
      if (bar) bar.style.strokeDashoffset = CIRC * (left / TOTAL);
    };
    const stop = () => { running = false; clearInterval(prayInt); prayInt = 0; };
    const finish = () => {
      stop(); left = 0; draw();
      btn.innerHTML = '다시 기도하기';
      if (done) done.style.display = '';
      A().toast('7분 기도가 완성되었습니다', 'sparkle');
      /* cheerBurst는 render를 일으켜 완료 선택지를 지우므로 기도 완료에서는 호출하지 않는다 */
      /* 자동 소각 켜짐: 기도 종료 즉시 소각 / 꺼짐: 완료 화면의 수동 소각·삭제 버튼으로 선택 */
      const g = G(st);
      if (g.autoBurn) {
        const it = g.praySel ? item(g.praySel) : todayItem();
        g.burned[it.n] = Date.now(); A().save();
        setTimeout(() => {
          if (window.ATTal && window.ATTal.burnPreview) window.ATTal.burnPreview(IMG(it.n), it.name, () => { A().render(); });
        }, 900);
      }
    };
    btn.addEventListener('click', () => {
      if (running) { stop(); btn.innerHTML = '이어서 기도하기'; return; }
      if (left <= 0) { left = TOTAL; if (done) done.style.display = 'none'; }
      running = true; endAt = Date.now() + left * 1000;
      btn.innerHTML = '일시정지';
      clearInterval(prayInt);
      prayInt = setInterval(() => {
        left = Math.max(0, Math.round((endAt - Date.now()) / 1000));
        draw();
        if (left <= 0) finish();
      }, 250);
    });
    if (reset) reset.addEventListener('click', () => { stop(); left = TOTAL; draw(); btn.innerHTML = '기도 시작'; if (done) done.style.display = 'none'; });
    if (wish) wish.addEventListener('input', () => { G(st).prayWish = wish.value; A().save(); });
    draw();
  }
  const afterPray = (st, phone) => { particles(phone); fixBackBtn(phone, 'gold-pray-back'); prayTimer(phone, st); };
  X.after.goldpray = afterPray;
  X.leave.goldpray = () => { cancelAnimationFrame(raf); clearInterval(prayInt); prayInt = 0; };
  const afterDetail = X.after.golddetail;
  X.after.golddetail = (st, phone) => { afterDetail(st, phone); fixBackBtn(phone, 'gold-back'); };

  /* 일초선생 프로필 클릭 시 전체사진 보기 */
  if (!window.__dosaProfileBound) {
    window.__dosaProfileBound = true;
    document.addEventListener('click', e => {
      const img = e.target.closest && e.target.closest('.dosa-face, .dosa-hero-img');
      if (!img) return;
      const phone = A().phone || document.body;
      const old = phone.querySelector('.dosa-full-ov'); if (old) old.remove();
      const ov = document.createElement('div');
      ov.className = 'dosa-full-ov'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', '일초선생 전체사진');
      ov.innerHTML = '<img decoding="async" src="img/dosa-full.webp" alt="일초선생 전체사진"><div class="dosa-full-name">일초선생</div><button class="dosa-full-close" aria-label="닫기">닫기</button>';
      ov.addEventListener('click', () => ov.remove());
      phone.appendChild(ov);
    });
  }

  window.ATGOLD = { items: ITEMS, cats: CATS, today: todayItem, state: G };
})();
