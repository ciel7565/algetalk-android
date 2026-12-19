/* 네이티브 셸 연결 — Capacitor로 감쌌을 때만 동작한다 (브라우저·android-lite에서는 아무것도 안 함)
   Android 하드웨어 뒤로가기 → 웹 화면 히스토리(ATApp.handleBack) → 더 갈 곳이 없으면
   소리를 모두 멈추고 앱을 종료한다(백그라운드 재생 방지). */
(function () {
  var C = window.Capacitor;
  if (!C || !C.isNativePlatform || !C.isNativePlatform()) return;
  var App = C.Plugins && C.Plugins.App;
  if (!App) return;
  App.addListener('backButton', function () {
    var handled = false;
    try { handled = !!(window.ATApp && window.ATApp.handleBack()); } catch (e) { handled = false; }
    if (handled) return;
    try { if (window.ATApp && window.ATApp.pause) window.ATApp.pause(); } catch (e) { }
    try { if (window.ATEngine && window.ATEngine.stopAll) window.ATEngine.stopAll(); } catch (e) { }
    try { if (window.ATEngine && window.ATEngine.stopBgm) window.ATEngine.stopBgm(); } catch (e) { }
    App.exitApp();
  });
  /* 앱이 백그라운드로 갈 때도 소리를 끊는다 — 화면이 꺼져도 재생이 이어지는 것을 막는다 */
  /* 웹뷰가 가려지면(다른 앱 전환·화면 꺼짐) 소리를 끊는다 — 유튜브와 겹쳐 흐르지 않게 */
  function backgroundPlayOff() {
    try { var s = JSON.parse(localStorage.getItem('algetalk-proto-v5') || 'null'); return !!(s && s.settings && s.settings.backgroundPlay === false); } catch (e) { return false; }
  }
  document.addEventListener('visibilitychange', function () {
    if (document.hidden && backgroundPlayOff()) {
      try { if (window.ATApp && window.ATApp.pause) window.ATApp.pause(); } catch (e) { }
      try { if (window.ATEngine && window.ATEngine.stopAll) window.ATEngine.stopAll(); } catch (e) { }
      try { if (window.ATEngine && window.ATEngine.stopBgm) window.ATEngine.stopBgm(); } catch (e) { }
    }
  });

  if (App.addListener) {
    App.addListener('pause', function () { if (!backgroundPlayOff()) return;
      try { if (window.ATApp && window.ATApp.pause) window.ATApp.pause(); } catch (e) { }
      try { if (window.ATEngine && window.ATEngine.stopAll) window.ATEngine.stopAll(); } catch (e) { }
      try { if (window.ATEngine && window.ATEngine.stopBgm) window.ATEngine.stopBgm(); } catch (e) { }
    });
    App.addListener('appStateChange', function (state) {
      if (state && state.isActive === false && backgroundPlayOff()) {
        try { if (window.ATApp && window.ATApp.pause) window.ATApp.pause(); } catch (e) { }
        try { if (window.ATEngine && window.ATEngine.stopAll) window.ATEngine.stopAll(); } catch (e) { }
        try { if (window.ATEngine && window.ATEngine.stopBgm) window.ATEngine.stopBgm(); } catch (e) { }
      }
    });
  }
})();
