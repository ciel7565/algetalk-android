/* 네이티브 셸 연결 — Capacitor로 감쌌을 때만 동작한다 (브라우저·android-lite에서는 아무것도 안 함)
   Android 하드웨어 뒤로가기 → 웹 화면 히스토리(ATApp.handleBack) → 더 갈 곳이 없으면 앱 종료 */
(function () {
  var C = window.Capacitor;
  if (!C || !C.isNativePlatform || !C.isNativePlatform()) return;
  var App = C.Plugins && C.Plugins.App;
  if (!App) return;
  App.addListener('backButton', function () {
    if (!(window.ATApp && window.ATApp.handleBack())) App.exitApp();
  });
})();
