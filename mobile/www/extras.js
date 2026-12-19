/* 알지톡 더보기 도구 — 출석·감사일기·호흡·확언·꿈해몽·통합검색·통계·백업·접근성·상장 보관함
   전부 기기 안에서만 동작한다. 결제·로그인·본인인증 가짜 흐름 없음. */
(function(){
'use strict';
const AT=window.AT,X=window.ATX; if(!AT||!X)return;
const S=AT.screens,ic=AT.ic,esc=AT.escHtml,appbar=AT.appbar,tabbar=AT.tabbar;
const A=()=>window.ATApp;
const today=()=>AT.dayKey();
function E(st){ if(!st.extras||typeof st.extras!=='object')st.extras={};
 const e=st.extras;
 if(!Array.isArray(e.checkins))e.checkins=[]; if(!Array.isArray(e.diary))e.diary=[];
 if(!Array.isArray(e.affFav))e.affFav=[]; if(!Array.isArray(e.surFav))e.surFav=[];
 if(typeof e.diaryQ!=='string')e.diaryQ=''; if(typeof e.dreamQ!=='string')e.dreamQ='';
 if(typeof e.searchQ!=='string')e.searchQ=''; if(!e.breath)e.breath='444';
 if(!e.font)e.font='normal'; if(typeof e.contrast!=='boolean')e.contrast=false;
 if(typeof e.calm!=='boolean')e.calm=false; if(!e.affIdx)e.affIdx=0;
 if(!e.reminder)e.reminder='07:00'; return e; }
function applyAccess(st){ const e=E(st),h=document.documentElement;
 h.classList.toggle('ex-font-lg',e.font==='large'); h.classList.toggle('ex-font-xl',e.font==='xlarge');
 h.classList.toggle('ex-contrast',!!e.contrast); h.classList.toggle('ex-calm',!!e.calm); }
const AFFIRM=['나는 오늘도 한 걸음 나아간다','내 소원은 이미 길 위에 있다','나는 차분하고 단단하다','오늘의 정성이 내일의 복이 된다','나는 사랑받고 사랑할 줄 안다','내 몸은 건강해지고 있다','나는 기회를 알아보고 잡는다','나는 감사로 하루를 연다','내 마음은 맑고 밝다','나는 끝까지 해내는 사람이다','오늘도 좋은 일이 나를 찾는다','나는 나를 믿는다','내 가정은 평안하다','나는 풍요를 받아들일 준비가 됐다','나는 어제보다 나아졌다','내 기도는 하늘에 닿는다','나는 용기 있게 시작한다','오늘은 내 날이다','나는 인연을 소중히 한다','나는 웃으며 감사한다','내 이름처럼 빛나게 산다','나는 흔들려도 다시 선다','정성은 반드시 돌아온다','나는 지금 이 순간에 집중한다'];
const DREAMS=[['뱀','재물·인연의 기운으로 보는 꿈. 큰 뱀이면 큰 기회, 물리면 구설 조심'],['돼지','재물과 복이 들어오는 길몽으로 본다'],['용','큰 성취·승진·태몽으로 보는 대표 길몽'],['호랑이','권위·귀인·큰 일을 맡을 기운'],['물','맑은 물은 재물·건강, 탁한 물은 근심 정리 신호'],['불','열정·재물·변화. 집에 불나면 번창으로 본다'],['돈','뜻밖의 수입·기회. 줍는 꿈은 행운'],['금','재물운 상승, 귀한 인연'],['아기','새 시작·태몽·기쁜 소식'],['결혼','인연·계약·새 출발'],['시험','준비한 일의 평가, 합격 기운 점검'],['떨어지는','불안 해소 과정, 현실 점검 필요'],['날으는','자유·성취·답답함 해소'],['이빨','가족 건강·말조심 신호로 본다'],['머리카락','근심 정리, 새 마음가짐'],['집','가정·기반·이사 운'],['차','인생의 방향·일 추진력'],['길','진로·선택의 갈림길'],['산','목표·인내·큰 성취'],['바다','넓은 기회, 마음의 깊이'],['비','걱정 씻김·재물, 폭우는 감정 정리'],['눈','순수·새 시작·기다림'],['꽃','인연·기쁨·결실'],['나무','성장·가문·건강'],['과일','결실·수입·태몽'],['밥','생활 안정·복'],['조상','집안 기운·돌봄·감사 인사'],['귀신','미뤄둔 근심·정리할 일'],['죽음','끝이 아니라 새 시작·전환으로 본다'],['피','재물·생명력으로 보는 경우가 많다'],['옷','체면·새 역할·이미지 변화'],['신발','새 출발·인연·직장 이동'],['열쇠','해결책·기회·비밀의 문'],['문','기회·선택·새 단계'],['다리','연결·도움·건너갈 시기'],['강','인생 흐름·재물 이동'],['달','소원·여성 인연·마음의 빛'],['별','희망·인기·귀인'],['태양','성공·명예·활력'],['무지개','희망·약속·좋은 소식'],['개','충성·친구·지킴이'],['고양이','독립·직감·여성 인연'],['말','추진력·승진·소식'],['소','근면·재물·집안 복'],['닭','새벽 소식·근면·태몽'],['새','소식·자유·인연'],['물고기','재물·풍요·태몽'],['거북','장수·안정·복'],['학','장수·고귀함·기쁜 소식'],['나비','인연·변화·아름다운 소식'],['벌','근면·재물·사람 모임'],['거미','인연줄·재물·기다림'],['쥐','재물·다산·작은 기회'],['토끼','순수·인연·태몽'],['여우','지혜·주의할 인연'],['늑대','경쟁·경계·본능'],['곰','든든함·재물·태몽'],['사자','권위·용기·리더십'],['코끼리','큰 복·인내·귀인'],['원숭이','재치·변화·장난 조심']];
const head=(t,sub)=>appbar({back:true,title:t,eyebrow:sub||'더보기 도구'});
const row=(route,icon,title,sub)=>'<button class="row ex-row" data-go="'+route+'"><span class="row-ic">'+ic(icon)+'</span><span class="row-main"><span class="row-title">'+title+'</span><span class="row-sub">'+sub+'</span></span>'+ic('chevR','ic--s')+'</button>';

S.extras=function(st){ const e=E(st),done=e.checkins.indexOf(today())>=0;
 return '<div class="screen">'+appbar({back:true,title:'더보기 도구',eyebrow:'알지톡'})+
 '<main class="content" style="gap:12px"><div class="card card--gold"><h3 class="h3">오늘도 정성 한 스푼</h3><p class="body" style="color:var(--ink-2)">출석·감사일기·호흡·확언으로 하루를 채우고, 꿈해몽·통합검색·백업까지 한곳에서 써요.</p>'+
 '<button class="btn btn--primary" data-act="ex-checkin"'+(done?' disabled':'')+'>'+(done?'오늘 출석 완료':'오늘 출석하기')+'</button></div>'+
 '<div class="list list--card">'+
 row('excheckin','check','출석 달력','연속 출석 '+streak(e)+'일 · 총 '+e.checkins.length+'일')+
 row('exdiary','edit','감사일기','감사한 일을 적고 찾아보기 · '+e.diary.length+'개')+
 row('exbreath','waves','호흡 명상','4-4-4 · 4-7-8 호흡 타이머')+
 row('exaffirm','sparkle','오늘의 확언','카드 뽑기 · 저장 · 복사')+
 row('exdream','moon','꿈해몽 사전','키워드 '+DREAMS.length+'개 검색')+
 row('exsearch','search','통합 검색','성씨·황금부적·책·꿈 한 번에')+
 row('excerts','brush','상장증서 보관함','저장한 이름으로 증서 다시 보기')+
 row('exstats','trend','내 기록 통계','소원·기도·작명·출석 한눈에')+
 row('exbackup','download','백업 · 복원','내 기록 파일로 저장하고 되살리기')+
 row('exaccess','sliders','접근성 · 알림','글자 크기·고대비·모션 줄이기·알림 시간')+
 '</div><p class="cap">모든 기록은 이 기기에만 저장돼요. 백업 파일은 본인이 보관해 주세요.</p></main>'+tabbar('home')+'</div>'; };
function streak(e){ let n=0,d=new Date(); const set=new Set(e.checkins);
 if(!set.has(AT.dayKey(d)))d.setDate(d.getDate()-1);
 while(set.has(AT.dayKey(d))){n++;d.setDate(d.getDate()-1);} return n; }
S.excheckin=function(st){ const e=E(st),now=new Date(),y=now.getFullYear(),m=now.getMonth();
 const first=new Date(y,m,1).getDay(),days=new Date(y,m+1,0).getDate(); let cells='';
 for(let i=0;i<first;i++)cells+='<span></span>';
 for(let d=1;d<=days;d++){ const k=y+'-'+String(m+1).padStart(2,'0')+'-'+String(d).padStart(2,'0');
  cells+='<span class="ex-day'+(e.checkins.indexOf(k)>=0?' is-on':'')+(k===today()?' is-today':'')+'">'+d+'</span>'; }
 return '<div class="screen">'+head('출석 달력')+'<main class="content" style="gap:12px">'+
 '<div class="card" style="text-align:center"><div class="ex-big">'+streak(e)+'일 연속</div><p class="cap">총 출석 '+e.checkins.length+'일</p>'+
 '<button class="btn btn--primary" data-act="ex-checkin"'+(e.checkins.indexOf(today())>=0?' disabled':'')+'>'+(e.checkins.indexOf(today())>=0?'오늘 출석 완료':'오늘 출석하기')+'</button></div>'+
 '<div class="card"><h3 class="h3">'+y+'년 '+(m+1)+'월</h3><div class="ex-cal"><span>일</span><span>월</span><span>화</span><span>수</span><span>목</span><span>금</span><span>토</span>'+cells+'</div></div></main></div>'; };
S.exdiary=function(st){ const e=E(st),q=e.diaryQ.trim();
 const list=e.diary.filter(x=>!q||x.text.indexOf(q)>=0);
 return '<div class="screen">'+head('감사일기')+'<main class="content" style="gap:12px">'+
 '<div class="card"><label class="label" for="exDiaryIn">오늘 감사한 일</label><textarea class="input" id="exDiaryIn" rows="3" maxlength="500" placeholder="예) 가족이 건강해서 감사합니다"></textarea>'+
 '<button class="btn btn--primary" data-act="ex-diary-add">일기 저장</button></div>'+
 '<div class="field"><input class="input" id="exDiaryQ" value="'+esc(e.diaryQ)+'" placeholder="일기 검색"></div>'+
 (list.length?list.map(x=>'<div class="card"><div class="section-head"><span class="cap">'+esc(x.day)+'</span><button class="iconbtn iconbtn--ghost" data-act="ex-diary-del" data-id="'+x.id+'" aria-label="삭제">'+ic('trash','ic--s')+'</button></div><p class="body">'+esc(x.text)+'</p></div>').join('')
 :'<div class="empty-box">'+ic('edit')+'<p class="body">아직 일기가 없어요. 오늘 감사한 일 하나만 적어 보세요.</p></div>')+
 '</main></div>'; };
S.exbreath=function(st){ const e=E(st);
 const opt=(v,t)=>'<button class="chip'+(e.breath===v?' is-on':'')+'" data-act="ex-breath-mode" data-v="'+v+'">'+t+'</button>';
 return '<div class="screen">'+head('호흡 명상')+'<main class="content" style="gap:12px">'+
 '<div class="chips">'+opt('444','4-4-4 안정')+opt('478','4-7-8 수면')+opt('box','박스 4-4-4-4')+'</div>'+
 '<div class="card" style="text-align:center"><div class="ex-breath" id="exBreathCircle"><span id="exBreathLabel">준비</span></div>'+
 '<p class="cap" id="exBreathCount">시작을 누르면 안내가 나와요</p>'+
 '<div class="btn-row"><button class="btn btn--primary" data-act="ex-breath-start">시작</button><button class="btn btn--outline" data-act="ex-breath-stop">멈추기</button></div></div>'+
 '<p class="cap">어지러우면 바로 멈추고 평소 호흡으로 돌아오세요.</p></main></div>'; };
S.exaffirm=function(st){ const e=E(st),txt=AFFIRM[e.affIdx%AFFIRM.length],fav=e.affFav.indexOf(txt)>=0;
 return '<div class="screen">'+head('오늘의 확언')+'<main class="content" style="gap:12px">'+
 '<div class="card card--gold ex-affirm"><div class="cap">오늘의 확언</div><div class="ex-big">'+esc(txt)+'</div></div>'+
 '<div class="btn-row"><button class="btn btn--primary" data-act="ex-affirm-next">다른 확언 뽑기</button>'+
 '<button class="btn btn--outline" data-act="ex-affirm-fav">'+(fav?'저장됨':'저장')+'</button>'+
 '<button class="btn btn--outline" data-act="ex-copy" data-v="'+esc(txt)+'">복사</button></div>'+
 (e.affFav.length?'<div class="card"><h3 class="h3">저장한 확언</h3>'+e.affFav.map(x=>'<p class="body">· '+esc(x)+'</p>').join('')+'</div>':'')+
 '</main></div>'; };
S.exdream=function(st){ const e=E(st),q=e.dreamQ.trim();
 const list=DREAMS.filter(x=>!q||x[0].indexOf(q)>=0||x[1].indexOf(q)>=0);
 return '<div class="screen">'+head('꿈해몽 사전','재미로 보는 전통 풀이')+'<main class="content" style="gap:12px">'+
 '<div class="field"><input class="input" id="exDreamQ" value="'+esc(e.dreamQ)+'" placeholder="꿈 키워드 검색 · 예) 뱀, 돼지, 물"></div>'+
 (list.length?list.map(x=>'<div class="card"><h3 class="h3">'+esc(x[0])+' 꿈</h3><p class="body" style="color:var(--ink-2)">'+esc(x[1])+'</p></div>').join('')
 :'<div class="empty-box">'+ic('search')+'<p class="body">찾는 키워드가 없어요.</p></div>')+
 '<p class="cap">꿈해몽은 전통적으로 전해지는 재미 풀이예요. 중요한 결정은 현실 정보로 판단해 주세요.</p></main></div>'; };
S.exsearch=function(st){ const e=E(st),q=e.searchQ.trim().toLowerCase(); let out='';
 if(q){
  if(window.ATName)out+=window.ATName.surnameInfo.filter(x=>x[0].indexOf(q)>=0||x[1].toLowerCase().indexOf(q)>=0).slice(0,20)
   .map(x=>'<button class="row ex-row" data-act="ex-go-sur" data-v="'+esc(x[0])+'"><span class="row-main"><span class="row-title">'+esc(x[0])+' 씨</span><span class="row-sub">'+esc(x[1])+' · '+esc(x[2])+'</span></span>'+ic('chevR','ic--s')+'</button>').join('');
  out+=DREAMS.filter(x=>x[0].indexOf(q)>=0).map(x=>'<button class="row ex-row" data-go="exdream"><span class="row-main"><span class="row-title">'+esc(x[0])+' 꿈</span><span class="row-sub">'+esc(x[1])+'</span></span></button>').join('');
  const books=(st.catalog||[]).filter(b=>(b.title+b.sub).toLowerCase().indexOf(q)>=0);
  out+=books.map(b=>'<button class="row ex-row" data-go="store"><span class="row-main"><span class="row-title">'+esc(b.title)+'</span><span class="row-sub">전자책 · '+esc(b.sub)+'</span></span></button>').join('');
  if('황금부적 부적 기도 100일'.indexOf(q)>=0||q.length>=2)out+='<button class="row ex-row" data-go="gold"><span class="row-main"><span class="row-title">황금부적 컬렉션 15종</span><span class="row-sub">부적 탭에서 보기</span></span></button>';
 }
 return '<div class="screen">'+head('통합 검색')+'<main class="content" style="gap:12px">'+
 '<div class="field"><input class="input" id="exSearchQ" value="'+esc(e.searchQ)+'" placeholder="성씨 · 꿈 · 책 · 부적 검색"></div>'+
 (q?'<div class="list list--card">'+(out||'<p class="cap" style="padding:12px">결과가 없어요.</p>')+'</div>':'<p class="cap">예) 김, Kim, 뱀, 부적</p>')+
 '</main></div>'; };
S.excerts=function(st){ const saved=window.ATName?window.ATName.saved(st):[];
 return '<div class="screen">'+head('상장증서 보관함','작명')+'<main class="content" style="gap:12px">'+
 (saved.length?saved.map(x=>'<div class="card"><div class="section-head"><div><div class="ex-name">'+esc(x.sur+x.given)+'</div><div class="cap">'+esc(window.ATName.fullEng(x.sur,x.given))+'</div></div>'+
 '<button class="btn btn--sm btn--primary" data-act="ex-cert-open" data-sur="'+esc(x.sur)+'" data-given="'+esc(x.given)+'">증서 보기</button></div></div>').join('')
 :'<div class="empty-box">'+ic('brush')+'<p class="body">저장한 이름이 없어요. 작명 탭에서 이름을 저장해 보세요.</p><button class="btn btn--primary" data-go="naming">작명하러 가기</button></div>')+
 '<p class="cap">증서 양식·뜻풀이 자료를 받으면 이 보관함 증서에도 반영할게요.</p></main></div>'; };
S.exstats=function(st){ const e=E(st),saved=window.ATName?window.ATName.saved(st).length:0;
 const gold=st.gold||{},tal=st.talisman||st.tal||{};
 const packs=Array.isArray(tal.packs)?tal.packs:[];
 const used=packs.reduce((a,p)=>a+(p.used||0),0);
 const cell=(t,v)=>'<div class="card ex-stat"><div class="ex-big">'+v+'</div><div class="cap">'+t+'</div></div>';
 return '<div class="screen">'+head('내 기록 통계')+'<main class="content" style="gap:12px"><div class="ex-grid">'+
 cell('소원', (st.wishes||[]).length+'개')+cell('오늘 재생',(st.todayPlays||0).toLocaleString()+'번')+
 cell('연속 기록',(st.streak||0)+'일')+cell('출석',e.checkins.length+'일')+
 cell('감사일기',e.diary.length+'개')+cell('저장한 이름',saved+'개')+
 cell('황금부적 본 것',((gold.seen||[]).length)+' / 15종')+cell('태워 올린 부적',used+'장')+
 '</div><button class="btn btn--primary" data-go="growth">성장 기록 자세히 보기</button></main></div>'; };
S.exbackup=function(){ return '<div class="screen">'+head('백업 · 복원')+'<main class="content" style="gap:12px">'+
 '<div class="card"><h3 class="h3">백업 파일 만들기</h3><p class="body" style="color:var(--ink-2)">소원·기도·작명·일기 등 이 기기 기록을 JSON 파일로 저장해요. 비밀번호·결제 정보는 들어 있지 않아요.</p>'+
 '<button class="btn btn--primary" data-act="ex-backup">'+ic('download','ic--s')+' 백업 다운로드</button></div>'+
 '<div class="card"><h3 class="h3">백업 되살리기</h3><p class="body" style="color:var(--ink-2)">백업 파일을 고르면 지금 기록을 그 파일 내용으로 바꿔요. 먼저 지금 기록도 백업해 두세요.</p>'+
 '<input type="file" id="exRestoreFile" accept="application/json,.json" class="input"></div></main></div>'; };
S.exaccess=function(st){ const e=E(st);
 const seg=(v,t)=>'<button class="chip'+(e.font===v?' is-on':'')+'" data-act="ex-font" data-v="'+v+'">'+t+'</button>';
 const tog=(act,on,t,sub)=>'<div class="section-head"><div class="row-main"><div class="row-title">'+t+'</div><div class="row-sub">'+sub+'</div></div><button class="toggle'+(on?' is-on':'')+'" role="switch" aria-checked="'+on+'" data-act="'+act+'"></button></div>';
 return '<div class="screen">'+head('접근성 · 알림')+'<main class="content" style="gap:12px">'+
 '<div class="card"><h3 class="h3">글자 크기</h3><div class="chips">'+seg('normal','보통')+seg('large','크게')+seg('xlarge','아주 크게')+'</div>'+
 tog('ex-contrast',e.contrast,'고대비','글자와 배경 대비를 높여요')+
 tog('ex-calm',e.calm,'모션 줄이기','움직이는 효과를 줄여요')+'</div>'+
 '<div class="card"><h3 class="h3">기도 알림 시간</h3><p class="body" style="color:var(--ink-2)">앱을 열어 둔 동안 이 시간이 되면 알려 드려요. 기기 알림 권한이 있으면 함께 써요.</p>'+
 '<input type="time" class="input" id="exReminder" value="'+esc(e.reminder)+'">'+
 '<button class="btn btn--primary" data-act="ex-reminder-save">알림 시간 저장</button></div>'+
 '<div class="card"><h3 class="h3">앱 정보</h3><p class="body">알지톡 '+(window.AT_VERSION||'')+'<br>기록은 이 기기에 저장돼요.</p>'+
 '<button class="btn btn--outline" data-act="ex-cache-clear">화면 캐시 비우기</button></div></main></div>'; };

/* 호흡 타이머 */
let breathTimer=null;
function stopBreath(){ if(breathTimer){clearTimeout(breathTimer);breathTimer=null;} }
function breathStep(phases,i,count){
 const label=document.getElementById('exBreathLabel'),circle=document.getElementById('exBreathCircle'),cnt=document.getElementById('exBreathCount');
 if(!label||!circle){stopBreath();return;}
 const p=phases[i%phases.length];
 label.textContent=p[0]; cnt.textContent=(count+1)+'번째 호흡 · '+p[0]+' '+p[1]+'초';
 circle.style.transitionDuration=p[1]+'s';
 circle.classList.toggle('is-in',p[2]==='in'); circle.classList.toggle('is-out',p[2]==='out');
 breathTimer=setTimeout(()=>breathStep(phases,i+1,count+(i%phases.length===phases.length-1?1:0)),p[1]*1000);
}
X.leave.exbreath=stopBreath;
function bindInput(id,fn){ const el=document.getElementById(id); if(el)el.addEventListener('input',()=>fn(el.value)); }
X.after.exdiary=(st,phone)=>{ const q=phone.querySelector('#exDiaryQ');
 if(q)q.addEventListener('input',()=>{E(A().state()).diaryQ=q.value;const pos=q.selectionStart;A().render();const n=document.getElementById('exDiaryQ');if(n){n.focus();try{n.setSelectionRange(pos,pos);}catch(e){}}}); };
X.after.exdream=(st,phone)=>{ const q=phone.querySelector('#exDreamQ');
 if(q)q.addEventListener('input',()=>{E(A().state()).dreamQ=q.value;const pos=q.selectionStart;A().render();const n=document.getElementById('exDreamQ');if(n){n.focus();try{n.setSelectionRange(pos,pos);}catch(e){}}}); };
X.after.exsearch=(st,phone)=>{ const q=phone.querySelector('#exSearchQ');
 if(q)q.addEventListener('input',()=>{E(A().state()).searchQ=q.value;const pos=q.selectionStart;A().render();const n=document.getElementById('exSearchQ');if(n){n.focus();try{n.setSelectionRange(pos,pos);}catch(e){}}}); };
X.after.exbackup=(st,phone)=>{ const f=phone.querySelector('#exRestoreFile'); if(!f)return;
 f.addEventListener('change',()=>{ const file=f.files&&f.files[0]; if(!file)return;
  file.text().then(t=>{ try{ const o=JSON.parse(t);
    if(!o||!Array.isArray(o.wishes))throw new Error('bad');
    /* 0.39.2 모든 부분 해금은 관리자만 — 백업 파일로 관리자·프리미엄·관리자 지급 묶음을 가져올 수 없다 */
    delete o.admin;
    if(!A().state().admin){ if(o.user){o.user.premium=false;o.user.manager=false;}
      if(o.tal&&Array.isArray(o.tal.packs))o.tal.packs=o.tal.packs.filter(x=>!(x&&String(x.id||'').indexOf('ADM-')===0));
      /* 0.39.3 백업으로 관리자·운영자·욕설·음란단어 닉네임을 가져올 수 없다(관리자만 가능) */
      if(o.sns){ o.sns.nickAdmin=false; if(o.sns.nick&&window.ATNickCheck&&window.ATNickCheck(o.sns.nick,false))o.sns.nick=''; } }
    localStorage.setItem('algetalk-proto-v5',JSON.stringify(o));
    A().toast('백업을 되살렸어요 · 앱을 다시 열어 주세요','check');
   }catch(e){ A().toast('백업 파일 형식이 아니에요','info'); } }); }); };

Object.assign(X.acts,{
 'ex-checkin':()=>{ const st=A().state(),e=E(st);
  if(e.checkins.indexOf(today())<0){e.checkins.push(today());A().save();A().render();A().toast('출석 완료 · '+streak(e)+'일 연속','check');} },
 'ex-diary-add':()=>{ const st=A().state(),e=E(st),inp=document.getElementById('exDiaryIn');
  const text=(inp?inp.value:'').trim(); if(!text){A().toast('감사한 일을 적어 주세요','info');return;}
  e.diary.unshift({id:Date.now(),day:today(),text:text.slice(0,500)}); A().save();A().render();A().toast('감사일기를 저장했어요','edit'); },
 'ex-diary-del':el=>{ const e=E(A().state()); e.diary=e.diary.filter(x=>String(x.id)!==el.dataset.id); A().save();A().render(); },
 'ex-breath-mode':el=>{ stopBreath(); E(A().state()).breath=el.dataset.v; A().save();A().render(); },
 'ex-breath-start':()=>{ stopBreath(); const mode=E(A().state()).breath;
  const phases=mode==='478'?[['들이쉬기',4,'in'],['멈추기',7,'hold'],['내쉬기',8,'out']]
   :mode==='box'?[['들이쉬기',4,'in'],['멈추기',4,'hold'],['내쉬기',4,'out'],['멈추기',4,'hold']]
   :[['들이쉬기',4,'in'],['멈추기',4,'hold'],['내쉬기',4,'out']];
  breathStep(phases,0,0); },
 'ex-breath-stop':()=>{ stopBreath(); const l=document.getElementById('exBreathLabel'); if(l)l.textContent='멈춤'; },
 'ex-affirm-next':()=>{ const e=E(A().state()); e.affIdx=(e.affIdx+1+Math.floor(Math.random()*5))%AFFIRM.length; A().save();A().render(); },
 'ex-affirm-fav':()=>{ const e=E(A().state()),txt=AFFIRM[e.affIdx%AFFIRM.length],i=e.affFav.indexOf(txt);
  if(i>=0)e.affFav.splice(i,1); else e.affFav.unshift(txt); A().save();A().render(); },
 'ex-copy':el=>{ const v=el.dataset.v||'';
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(v).then(()=>A().toast('복사했어요','copy'),()=>A().toast('복사하지 못했어요','info'));
  else A().toast('이 기기에서는 복사를 지원하지 않아요','info'); },
 'ex-go-sur':el=>{ if(window.ATName){ const n=window.ATName.state(A().state()); n.sur=el.dataset.v; n.two=[]; n.certGiven=''; } A().go('naming'); },
 'ex-cert-open':el=>{ if(window.ATName){ const n=window.ATName.state(A().state()); n.sur=el.dataset.sur; n.certGiven=el.dataset.given; } A().go('namecert'); },
 'ex-backup':()=>{ const st=A().state(); const copy=JSON.parse(JSON.stringify(st)); delete copy.admin; delete copy.recLimits; delete copy.subs; if(copy.user&&st.admin)copy.user.premium=false; if(copy.tal&&Array.isArray(copy.tal.packs))copy.tal.packs=copy.tal.packs.filter(x=>!(x&&String(x.id||'').indexOf('ADM-')===0)); /* 0.39.2 관리자 해금은 백업에 넣지 않는다 */
  const blob=new Blob([JSON.stringify(copy,null,2)],{type:'application/json'});
  const a=document.createElement('a'); a.href=URL.createObjectURL(blob);
  a.download='알지톡-백업-'+today()+'.json'; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),4000); A().toast('백업 파일을 만들었어요','download'); },
 'ex-font':el=>{ const st=A().state(); E(st).font=el.dataset.v; applyAccess(st); A().save();A().render(); },
 'ex-contrast':()=>{ const st=A().state(),e=E(st); e.contrast=!e.contrast; applyAccess(st); A().save();A().render(); },
 'ex-calm':()=>{ const st=A().state(),e=E(st); e.calm=!e.calm; applyAccess(st); A().save();A().render(); },
 'ex-reminder-save':()=>{ const st=A().state(),e=E(st),inp=document.getElementById('exReminder');
  if(inp&&inp.value)e.reminder=inp.value; A().save();
  if(window.Notification&&Notification.permission==='default')Notification.requestPermission().catch(()=>{});
  A().toast('알림 시간을 저장했어요 · '+e.reminder,'bell'); },
 'ex-cache-clear':()=>{ if(window.caches)caches.keys().then(ks=>Promise.all(ks.map(k=>caches.delete(k)))).then(()=>A().toast('캐시를 비웠어요','check'));
  else A().toast('비울 캐시가 없어요','info'); }
});
X.home.push(function(st){ const e=E(st),done=e.checkins.indexOf(today())>=0;
 return '<button class="card ex-home" data-go="extras"><span class="row-main"><span class="row-title">더보기 도구</span><span class="row-sub">출석 '+(done?'완료':'하기')+' · 감사일기 · 호흡 · 꿈해몽 · 백업</span></span>'+ic('chevR','ic--s')+'</button>'; });
/* 저장된 접근성 설정 적용 + 알림 시간 확인(앱 열린 동안, 하루 한 번) */
try{ const raw=JSON.parse(localStorage.getItem('algetalk-proto-v5')||'null'); if(raw)applyAccess(raw); }catch(e){}
setInterval(()=>{ try{ const st=A()&&A().state(); if(!st)return; const e=E(st),now=new Date();
 const hm=String(now.getHours()).padStart(2,'0')+':'+String(now.getMinutes()).padStart(2,'0');
 if(hm===e.reminder&&e.remindedDay!==today()){ e.remindedDay=today(); A().save(); A().toast('기도 시간이에요 · 오늘의 정성을 올려 보세요','bell');
  if(window.Notification&&Notification.permission==='granted')new Notification('알지톡',{body:'기도 시간이에요'}); }
}catch(err){} },60000);
window.ATExtras={state:E,streak:streak,dreams:DREAMS,affirm:AFFIRM};
})();
