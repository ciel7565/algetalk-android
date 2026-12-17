/* 정안수·장독대 100일 기도문화(K-컬처) · 제단 특수부적 · 카드형 실물 주문 문의
   실제 결제/배송 연동 전: 주문은 '문의 접수(기기 저장·복사)'만 하며 가짜 결제·카드 입력 없음. */
(function(){
'use strict';const AT=window.AT,X=window.ATX;if(!AT||!X)return;
const S=AT.screens,esc=AT.escHtml,appbar=AT.appbar,tabbar=AT.tabbar,ic=AT.ic,A=()=>window.ATApp;
const INTRO='예전 할머니께서는 장독대에 정안수(맑은 물)를 떠 놓고, 자식과 가정의 안녕과 집안에서 이루어지는 인사만사를 지극정성으로 빌어 소원을 성취하셨습니다. 100일 동안 정갈한 온 마음을 다해 기도하던 이 방식은 한국의 모든 백성이 한결같이 행하던 소원성취 기도문화로, 북두칠성과 삼신할머니, 전택(집터)의 안녕을 향한 간절한 정성이었습니다. 알지톡은 이 한국문화(K-컬처)를 오늘의 화면 위에 재현합니다.';
/* 0.35.1 용량 최적화: 장군 그림 100장 중 바이트가 완전히 같은 중복을 제거하고
   날짜→대표 파일 매핑으로 같은 그림을 그대로 보여 준다 (약 3.3MB 절감) */
const GEN=[1,1,1,1,5,5,5,8,8,10,10,10,10,14,14,14,14,18,18,18,18,22,23,23,23,23,27,27,29,30,31,32,33,34,29,30,31,32,33,34,29,30,31,32,33,34,29,30,31,32,33,34,29,30,31,32,33,34,29,30,31,32,33,34,29,30,31,32,33,34,29,30,31,32,33,34,29,30,31,32,33,34,29,30,31,32,33,34,29,30,31,32,33,34,29,30,31,32,33,100];
const STARS=[['탐랑',18,92],['거문',58,74],['녹존',98,82],['문곡',132,58],['염정',174,42],['무곡',216,52],['파군',252,24]];
function jangdok(day,r,extra,rest){
 const a=day<=28, star=a?STARS[Math.floor((day-1)/4)]:null;
 const label=a?('북두칠성 '+star[0]+' · 28숙 성군'):('진택 제'+(day-28)+'령부 · 전택의 안녕');
 return '<section class="jangdok" aria-label="장독대 정안수 기도 화면"><div class="jd-stage"><img class="jd-photo" decoding="async" src="img/jd-cover.webp" alt="달과 북두칠성 아래 장독대 항아리와 정안수 그릇 전체 사진">'+
 '<img class="sky-tal" decoding="async" src="img/tal-burn/'+String(day).padStart(3,'0')+'.webp" alt="장독대 우측에 여백 있게 모신 제'+day+'일 세로 기도부적"></div>'+
 '<div class="jd-copy"><span class="pill pill--gold">제'+day+'일 · '+esc(label)+'</span><h3>장독대 정안수 기도</h3><p>'+esc(r&&r.n?r.n:'오늘의 기도')+'<br>맑은 물에 마음을 비추고 북두칠성·삼신할머니께 가정의 안녕을 빕니다.</p></div>'+
 (extra?'<div class="jd-detail">'+extra+'</div>':'')+
 '<div class="jd-foot">간절 · 일념 · 신념으로, 조급하지 않게 100일을 이어 갑니다</div></section>'+
 '<figure class="jd-general-card" aria-label="제'+day+'일 기도 장군 그림"><img class="jd-general" loading="lazy" decoding="async" src="img/general/'+String(GEN[day-1]||day).padStart(3,'0')+'.webp" alt="제'+day+'일 기도 장군 그림"></figure>'+
 (rest?'<div class="jd-rest">'+rest+'</div>':'');
}
function introCard(){return '<section class="heritage-card"><span class="pill pill--gold">한국 소원성취 기도문화 · K-컬처</span><h3>할머니의 장독대 정안수 기도</h3><p>'+esc(INTRO)+'</p><p><b>구성:</b> 제1~28일 북두칠성·28숙 성군 기도 + 제29~100일 진택 72령부(가정·집터의 평안). 매일 기도가 끝나면 천신께 다시 발원하고 부적을 소각합니다.</p>'+'</section>';}
function altar(n,name){if(n===7)return '';return '<figure class="altar"><img loading="lazy" decoding="async" src="img/altar/a'+String(n).padStart(2,'0')+'.webp" alt="제단에 모신 '+esc(name)+' 부적 문양"><figcaption><b>제단 기도</b> · 제단 위에 '+esc(name)+'의 부적 문양을 모시고, 맑은 몸과 정갈한 마음으로 기도문구를 읽습니다.</figcaption></figure>';}
function orderCard(){return '';}
window.AT_HERITAGE={introCard:introCard,jangdok:jangdok,altar:altar,orderCard:orderCard,INTRO:INTRO};
S.cardorder=function(st){
 const o=st.cardOrder||{}, list=Array.isArray(st.cardInquiries)?st.cardInquiries:[];
 return '<div class="screen">'+appbar({back:true,eyebrow:'카드형 실물 특수부적',title:'주문 문의'})+'<main class="content" style="gap:12px">'+
 '<div class="card-preview"><b>'+esc(o.item||'특수목적부적')+'</b><span>카드 크기 제작 · 국내/해외 택배 문의</span><small>결제 연동 전 · 주문 문의 접수</small></div>'+
 '<div class="card"><h3 class="h3">배송 문의 정보</h3><p class="cap">입력 내용은 이 기기에 저장되고, 복사해 문의로 보낼 수 있습니다. 실제 주문·결제·배송은 연동 후 별도 안내합니다.</p><div class="order-grid">'+
 '<label>부적 종류<input id="coItem" value="'+esc(o.item||'')+'" placeholder="예: 문재신 초재만당부"></label>'+
 '<label>받는 분<input id="coName" value="'+esc(o.name||'')+'" autocomplete="name"></label>'+
 '<label>국가<input id="coCountry" value="'+esc(o.country||'대한민국')+'" autocomplete="country-name"></label>'+
 '<label>주소(외국 포함)<textarea id="coAddr" rows="3" autocomplete="street-address">'+esc(o.addr||'')+'</textarea></label>'+
 '<label>연락처/이메일<input id="coContact" value="'+esc(o.contact||'')+'" autocomplete="email"></label>'+
 '<label>수량<select id="coQty">'+[1,2,3,5,10].map(q=>'<option '+(+o.qty===q?'selected':'')+'>'+q+'</option>').join('')+'</select></label>'+
 '<label>요청 사항<textarea id="coMemo" rows="2">'+esc(o.memo||'')+'</textarea></label></div>'+
 '<button class="btn btn--gold wide" data-act="card-order-save">문의 내용 저장·복사</button></div>'+
 (list.length?'<div class="card"><h3 class="h3">접수한 문의 '+list.length+'건</h3>'+list.slice(0,5).map(x=>'<p class="cap">'+esc(x.item)+' · '+esc(x.country)+' · '+x.qty+'장 · '+new Date(x.at).toLocaleDateString('ko-KR')+'</p>').join('')+'</div>':'')+
 '</main>'+tabbar('tal')+'</div>';
};
Object.assign(X.acts,{
 'card-order':el=>{const st=A().state();st.cardOrder=Object.assign({},st.cardOrder,{item:el.dataset.name||'특수목적부적'});A().save();A().go('cardorder');},
 'card-order-save':()=>{
   const v=id=>{const e=document.getElementById(id);return e?e.value.trim():'';};
   const o={item:v('coItem'),name:v('coName'),country:v('coCountry'),addr:v('coAddr'),contact:v('coContact'),qty:+v('coQty')||1,memo:v('coMemo'),at:Date.now(),id:'o'+Date.now().toString(36),status:'접수'};
   if(!o.item||!o.name||!o.country||!o.addr||!o.contact){A().toast('부적·받는 분·국가·주소·연락처를 입력해 주세요','info');return;}
   const st=A().state();st.cardOrder=o;if(!Array.isArray(st.cardInquiries))st.cardInquiries=[];st.cardInquiries.unshift(o);A().save();
   const txt='[알지톡 카드형 실물 특수부적 주문 문의]\n부적: '+o.item+'\n수량: '+o.qty+'장\n받는 분: '+o.name+'\n국가: '+o.country+'\n주소: '+o.addr+'\n연락처: '+o.contact+'\n요청: '+o.memo;
   if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(txt).catch(()=>{});
   A().toast('주문 문의를 저장하고 복사했어요 · 결제 연동 전입니다','check');A().render();
 }
});
})();
