/* 0.15.3: 화면 전환 등장, 카드 3D 틸트, 금빛 파티클 (reduced-motion 존중) */
(function(){
  "use strict";
  var reduced = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  function enhance(root){
    if(!root || !root.querySelectorAll) return;
    var screens = root.querySelectorAll(".screen:not(.mp-done)");
    screens.forEach(function(s){ s.classList.add("mp-done","mp-enter");
      var c=s.querySelector(".content"); if(c) c.classList.add("mp-stagger"); });
    if(reduced) return;
    root.querySelectorAll(".card:not(.mp-tilt),[class*='talisman-card']:not(.mp-tilt)").forEach(function(el){
      el.classList.add("mp-tilt");
      el.addEventListener("pointermove",function(e){
        var r=el.getBoundingClientRect(); if(!r.width) return;
        var x=(e.clientX-r.left)/r.width-.5, y=(e.clientY-r.top)/r.height-.5;
        el.style.transform="perspective(900px) rotateY("+(x*10)+"deg) rotateX("+(-y*10)+"deg) translateY(-3px)";
      });
      el.addEventListener("pointerleave",function(){ el.style.transform=""; });
    });
  }
  function particles(){
    if(reduced || document.getElementById("mp-particles")) return;
    var cv=document.createElement("canvas"); cv.id="mp-particles"; document.body.appendChild(cv);
    var ctx=cv.getContext("2d"), W,H,ps=[];
    function size(){ W=cv.width=innerWidth; H=cv.height=innerHeight; }
    size(); addEventListener("resize",size);
    for(var i=0;i<42;i++) ps.push({x:Math.random(),y:Math.random(),r:.8+Math.random()*2.2,s:.12+Math.random()*.35,o:.25+Math.random()*.6,p:Math.random()*6.28});
    var t=0,last=0;
    (function loop(ts){ requestAnimationFrame(loop);
      /* 0.39.0 배경 파티클 최적화: 숨김·알지팡 게임 중에는 그리지 않고, 평소에도 30fps로 제한해 게임 랙 방지 */
      if(document.hidden || document.querySelector(".pg-board")) return;
      if(ts && ts-last<33) return; last=ts||0; t+=.032; ctx.clearRect(0,0,W,H);
      ps.forEach(function(p){ p.y-=p.s/H*2; if(p.y<-.02){p.y=1.02;p.x=Math.random();}
        var x=p.x*W+Math.sin(t+p.p)*14, y=p.y*H, a=p.o*(.6+.4*Math.sin(t*2+p.p));
        ctx.beginPath(); ctx.arc(x,y,p.r,0,6.29);
        ctx.fillStyle="rgba(255,214,120,"+a.toFixed(3)+")"; ctx.fill(); });
    })();
  }
  function boot(){ enhance(document); particles();
    /* 0.33.0 최적화: HUD 숫자·타일 등 잦은 DOM 변경마다 전체를 훑지 않음.
       새 화면(.screen)이 들어올 때만 enhance — 게임 중 프레임 비용 제거. */
    var pending=false;
    new MutationObserver(function(ms){
      if(pending) return;
      for(var i=0;i<ms.length;i++){ var ns=ms[i].addedNodes;
        for(var j=0;j<ns.length;j++){ var n=ns[j];
          if(n.nodeType===1 && (n.classList.contains("screen") || (n.querySelector && n.querySelector(".screen:not(.mp-done)")))){
            pending=true;
            requestAnimationFrame(function(){ pending=false; enhance(document); });
            return;
          } } }
    }).observe(document.body,{childList:true,subtree:true}); }
  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",boot); else boot();
})();
