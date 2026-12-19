package com.museedle.algetalk;

import android.Manifest;
import android.app.Activity;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.provider.Settings;
import android.content.Context;
import android.content.BroadcastReceiver;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.media.AudioAttributes;
import android.media.AudioFocusRequest;
import android.media.AudioManager;
import android.os.Build;
import android.os.Process;
import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import java.util.Locale;
import android.util.Log;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowManager;
import android.view.Window;
import android.webkit.ConsoleMessage;
import android.webkit.PermissionRequest;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceError;

import java.io.IOException;
import java.io.InputStream;
import java.util.HashMap;
import java.util.Map;

/**
 * 알지톡 데모 셸 (Gradle 없이 빌드하는 최소 WebView 래퍼).
 *
 * - assets/www/ 의 웹 앱을 가상 https 출처(https://app.algetalk.local/)로 서빙한다.
 *   https 출처여야 WebView가 '보안 컨텍스트'로 보고 getUserMedia(마이크)를 허용한다.
 * - 웹이 마이크를 요청하면 런타임 권한(RECORD_AUDIO)을 받은 뒤에만 허용한다.
 * - 뒤로가기는 웹의 window.ATApp.handleBack()에 먼저 묻고, 웹이 처리하지 않으면 앱을 닫는다.
 *
 * 한계: 화면이 꺼지거나 앱이 백그라운드로 가면 OS가 재생을 멈출 수 있다.
 * 백그라운드 연속 재생은 포그라운드 서비스 + MediaSession이 필요하다 (HANDOFF/03 참고).
 */
public class MainActivity extends Activity {
    static final String HOST = "app.algetalk.local";
    static final String START = "https://" + HOST + "/index.html";
    static final int REQ_MIC = 7;
    static final int BG = 0xFFF6F5FB;

    private WebView web;
    private PermissionRequest pendingMic;
    private AudioManager audioManager;
    private Object focusRequest;                 // AudioFocusRequest (API 26+) — 이전 버전은 null
    private TextToSpeech tts;                    // 발음 듣기 — WebView에는 speechSynthesis가 없어 네이티브 TTS로 읽는다
    private boolean ttsReady = false;
    private boolean mixWithOthers = false;
    private boolean keepPlaying = false;   // 0.41.4 재생 중에는 백그라운드에서도 멈추지 않는다
    private BroadcastReceiver stopReceiver;   // 0.36.7 알지팡: 유튜브 등 다른 앱과 함께 듣기(포커스 미요청)
    private String pendingTtsText = null, pendingTtsLang = null;

    /* 오디오 포커스 — 유튜브·음악 앱이 소리를 내기 시작하면 우리 앱은 포커스를 잃고
       재생을 스스로 멈춘다. 그래서 알지톡 녹음이 다른 앱 소리와 겹쳐 흐르지 않는다.
       (앱이 소리를 낼 때 포커스를 요청하고, 잃으면 즉시 stopAll + 재생 정지) */
    private final AudioManager.OnAudioFocusChangeListener focusListener =
        new AudioManager.OnAudioFocusChangeListener() {
            @Override public void onAudioFocusChange(int change) {
                if (true) {   /* 0.41.21 포커스를 잃어도 재생을 멈추지 않는다 — 겹쳐 들려도 전부 각각 재생 보장 */
                    final boolean lost = change == AudioManager.AUDIOFOCUS_LOSS
                        || change == AudioManager.AUDIOFOCUS_LOSS_TRANSIENT
                        || change == AudioManager.AUDIOFOCUS_LOSS_TRANSIENT_CAN_DUCK;
                    if (web != null) web.post(new Runnable() { @Override public void run() {
                        web.evaluateJavascript("(function(){try{if(window.ATNativeOtherAudio)ATNativeOtherAudio(" + lost + ");}catch(e){}})()", null);
                    }});
                    return;
                }
                if (change == AudioManager.AUDIOFOCUS_LOSS
                        || change == AudioManager.AUDIOFOCUS_LOSS_TRANSIENT
                        || change == AudioManager.AUDIOFOCUS_LOSS_TRANSIENT_CAN_DUCK) {
                    stopPlaybackFromNative();
                }
            }
        };

    private void stopPlaybackFromNative() {
        if (web == null) return;
        web.post(new Runnable() {
            @Override public void run() {
                web.evaluateJavascript(
                    "(function(){try{if(window.ATNativeAudioLost)ATNativeAudioLost();" +
                    "if(window.ATEngine){ATEngine.stopAll&&ATEngine.stopAll();ATEngine.stopBgm&&ATEngine.stopBgm();}" +
                    "if(window.ATApp&&ATApp.state){var s=ATApp.state();s.playing=false;ATApp.save&&ATApp.save();}" +
                    "if(window.ATApp&&ATApp.refresh)ATApp.refresh();}catch(e){}})()", null);
            }
        });
    }

    /** 웹에서 부르는 네이티브 다리 — 오디오 포커스 + 기기 볼륨 읽기/감시. */
    public class NativeBridge {
        /* 기기 미디어 볼륨을 0~1 로 돌려준다. 웹은 이 값으로 앱 볼륨을 보정해서
           폰 볼륨을 올리고 내려도 알지톡 소리 크기가 따라 변하지 않게 만든다. */
        @JavascriptInterface
        public float getDeviceVolume() {
            if (audioManager == null) audioManager = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
            if (audioManager == null) return 1f;
            int cur = audioManager.getStreamVolume(AudioManager.STREAM_MUSIC);
            int max = Math.max(1, audioManager.getStreamMaxVolume(AudioManager.STREAM_MUSIC));
            return Math.max(0f, Math.min(1f, (float) cur / (float) max));
        }

        @JavascriptInterface
        public void requestAudioFocus() {
            runOnUiThread(new Runnable() {
                @Override public void run() { grabFocus(); }
            });
        }
        /* 0.41.4 한번 재생을 누르면 멈추지 않게: 포그라운드 서비스를 켜고
           화면 꺼짐·다른 앱 전환에도 WebView 타이머와 오디오를 살려 둔다. */
        @JavascriptInterface
        public void setKeepAlive(final boolean on) {
            runOnUiThread(new Runnable() {
                @Override public void run() {
                    keepPlaying = on;
                    PlaybackService.saveIntent(MainActivity.this, on);
                    if (on) PlaybackService.scheduleRestart(MainActivity.this, 15 * 60 * 1000L);
                    else PlaybackService.cancelRestart(MainActivity.this);
                    Intent i = new Intent(MainActivity.this, PlaybackService.class);
                    try {
                        if (on) {
                            // 0.41.6 알림 권한을 요청하지 않는다 — 권한 거부/채널 끔이어도
                            // 포그라운드 서비스는 동작하고 알림만 표시되지 않는다.
                            if (Build.VERSION.SDK_INT >= 26) startForegroundService(i); else startService(i);
                        } else stopService(i);
                    } catch (Exception ignored) { }
                }
            });
        }
        @JavascriptInterface
        public boolean isKeepAlive() { return keepPlaying; }

        /* 0.41.6 알림이 켜져 있는지(권한+채널) — 꺼져 있어도 재생은 유지된다 */
        @JavascriptInterface
        public boolean notificationsEnabled() {
            try {
                NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
                if (nm == null || !nm.areNotificationsEnabled()) return false;
                if (Build.VERSION.SDK_INT >= 26) {
                    NotificationChannel ch = nm.getNotificationChannel("playback_min");
                    if (ch != null && ch.getImportance() == NotificationManager.IMPORTANCE_NONE) return false;
                }
                return true;
            } catch (Exception e) { return false; }
        }
        @JavascriptInterface
        public void openNotificationSettings() {
            runOnUiThread(new Runnable() {
                @Override public void run() {
                    try {
                        Intent i;
                        if (Build.VERSION.SDK_INT >= 26) {
                            i = new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS);
                            i.putExtra(Settings.EXTRA_APP_PACKAGE, getPackageName());
                        } else {
                            i = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS);
                            i.setData(Uri.parse("package:" + getPackageName()));
                        }
                        startActivity(i);
                    } catch (Exception e) {
                        try {
                            Intent i = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS);
                            i.setData(Uri.parse("package:" + getPackageName()));
                            startActivity(i);
                        } catch (Exception ignored) { }
                    }
                }
            });
        }

        @JavascriptInterface
        public void abandonAudioFocus() {
            runOnUiThread(new Runnable() {
                @Override public void run() { dropFocus(); }
            });
        }

        /* 0.36.7 다른 앱(유튜브 등)과 함께 듣기 — 켜면 오디오 포커스를 요청하지 않고
           이미 잡은 포커스도 놓아, 다른 앱 소리가 중단·덕킹되지 않고 함께 들린다.
           기기 볼륨은 건드리지 않는다(앱 내부 배경음/효과음 게인으로만 조절).
           끄면 다음 재생부터 다시 포커스를 요청해 게임 소리가 우선한다. */
        @JavascriptInterface
        public void setMixWithOthers(final boolean mix) {
            runOnUiThread(new Runnable() {
                @Override public void run() {
                    mixWithOthers = mix;
                    if (mix) dropFocus();
                }
            });
        }

        /* 0.36.7 다른 앱이 소리를 내고 있는지 — 활성 재생 구성이 우리 것(ownPlaying이면 1개)
           보다 많으면 다른 앱 재생 중으로 본다. 웹은 이때 게임 배경음만 자동으로 낮춰
           유튜브 소리와 겹쳐 시끄럽지 않게 한다. */
        @JavascriptInterface
        public boolean isOtherAudioActive(boolean ownPlaying) {
            if (audioManager == null) audioManager = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
            if (audioManager == null) return false;
            try {
                if (Build.VERSION.SDK_INT >= 26) {
                    /* 0.41.16 우리 앱(같은 UID) 소리는 빼고 다른 앱 재생만 정확히 감지 */
                    int myUid = Process.myUid();
                    java.util.List<android.media.AudioPlaybackConfiguration> cfgs =
                        audioManager.getActivePlaybackConfigurations();
                    try {   /* UID가 공개 API가 아니라 반사로 읽고, 막히면 개수 기준으로 폴백 */
                        java.lang.reflect.Method m = android.media.AudioPlaybackConfiguration.class
                            .getDeclaredMethod("getClientUid");
                        m.setAccessible(true);
                        for (android.media.AudioPlaybackConfiguration c : cfgs) {
                            Object uid = m.invoke(c);
                            if (uid instanceof Integer && ((Integer) uid).intValue() != myUid) return true;
                        }
                        return false;
                    } catch (Exception ignored2) {
                        return false; /* 0.41.20 자기 재생 구성이 여러 개면 다른 앱으로 오인해 영구 무음되던 버그 — UID를 못 읽으면 포커스 콜백만 믿는다 */
                    }
                }
            } catch (Exception ignored) { }
            return !ownPlaying && audioManager.isMusicActive();
        }

        /* 발음 듣기: 웹이 speak(텍스트, "ko-KR"|"en-US")로 부르면 기기 TTS 엔진이 읽는다.
           엔진 준비 전이면 대기시켜 준비되는 즉시 읽고, 음성 데이터가 없으면 false를 돌려준다. */
        @JavascriptInterface
        public boolean speak(final String text, final String lang) {
            if (text == null || text.trim().isEmpty()) return false;
            runOnUiThread(new Runnable() {
                @Override public void run() { speakInternal(text.trim(), lang); }
            });
            return true;
        }
        @JavascriptInterface
        public void stopSpeaking() {
            runOnUiThread(new Runnable() {
                @Override public void run() { if (tts != null) tts.stop(); }
            });
        }
    }

    private void initTts() {
        try {
            tts = new TextToSpeech(this, new TextToSpeech.OnInitListener() {
                @Override public void onInit(int status) {
                    ttsReady = (status == TextToSpeech.SUCCESS);
                    if (ttsReady && pendingTtsText != null) {
                        String t = pendingTtsText, l = pendingTtsLang;
                        pendingTtsText = null; pendingTtsLang = null;
                        speakInternal(t, l);
                    }
                }
            });
        } catch (Exception ignored) { tts = null; ttsReady = false; }
    }

    private void speakInternal(String text, String lang) {
        if (tts == null) { initTts(); }
        if (tts == null || !ttsReady) { pendingTtsText = text; pendingTtsLang = lang; return; }
        Locale loc = (lang != null && lang.startsWith("en")) ? Locale.US : Locale.KOREA;
        int r = tts.setLanguage(loc);
        if (r == TextToSpeech.LANG_MISSING_DATA || r == TextToSpeech.LANG_NOT_SUPPORTED) {
            // 해당 언어 음성이 없으면 설치 화면을 열어 주고, 기본 언어로라도 읽는다
            try {
                Intent i = new Intent(TextToSpeech.Engine.ACTION_INSTALL_TTS_DATA);
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                startActivity(i);
            } catch (Exception ignored) { }
            tts.setLanguage(Locale.getDefault());
        }
        tts.setSpeechRate(0.85f);
        tts.setPitch(1.0f);
        grabFocus();
        if (Build.VERSION.SDK_INT >= 21) {
            android.os.Bundle params = new android.os.Bundle();
            params.putInt(TextToSpeech.Engine.KEY_PARAM_STREAM, AudioManager.STREAM_MUSIC);
            tts.speak(text, TextToSpeech.QUEUE_FLUSH, params, "algetalk-name");
        } else {
            java.util.HashMap<String, String> params = new java.util.HashMap<String, String>();
            params.put(TextToSpeech.Engine.KEY_PARAM_STREAM, String.valueOf(AudioManager.STREAM_MUSIC));
            tts.speak(text, TextToSpeech.QUEUE_FLUSH, params);
        }
    }

    private void grabFocus() {
        if (true) return;   // 0.41.5 다른 앱과 연동하지 않는다 — 오디오 포커스를 요청하지 않아 다른 앱 소리를 끊지 않는다
        if (mixWithOthers) return;
        if (audioManager == null) audioManager = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
        if (audioManager == null) return;
        if (Build.VERSION.SDK_INT >= 26) {
            if (focusRequest == null) {
                AudioAttributes attrs = new AudioAttributes.Builder()
                        .setUsage(AudioAttributes.USAGE_MEDIA)
                        .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
                        .build();
                focusRequest = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK)
                        .setAudioAttributes(attrs)
                        .setOnAudioFocusChangeListener(focusListener)
                        .build();
            }
            audioManager.requestAudioFocus((AudioFocusRequest) focusRequest);
        } else {
            audioManager.requestAudioFocus(focusListener, AudioManager.STREAM_MUSIC,
                    AudioManager.AUDIOFOCUS_GAIN);
        }
    }

    private void dropFocus() {
        if (audioManager == null) return;
        if (Build.VERSION.SDK_INT >= 26) {
            if (focusRequest != null) audioManager.abandonAudioFocusRequest((AudioFocusRequest) focusRequest);
        } else {
            audioManager.abandonAudioFocus(focusListener);
        }
    }

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        Window w = getWindow();
        // 전체화면(edge-to-edge): 상태바·내비게이션바 뒤까지 화면을 쓰고, 여백은 웹 safe-area가 맡는다
        if (Build.VERSION.SDK_INT >= 30) w.setDecorFitsSystemWindows(false);
        if (Build.VERSION.SDK_INT >= 28) {
            WindowManager.LayoutParams lp = w.getAttributes();
            lp.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            w.setAttributes(lp);
        }
        w.setStatusBarColor(BG);
        w.setNavigationBarColor(BG);
        int flags = View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
        if (Build.VERSION.SDK_INT >= 26) flags |= 0x00000010; // View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR (API 26)
        w.getDecorView().setSystemUiVisibility(flags);

        web = new WebView(this);
        web.setBackgroundColor(BG);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);              // localStorage (화면 상태)
        s.setDatabaseEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setTextZoom(100);                        // 데모: 디자인 그대로. 접근성(글자 크기) 대응은 정식 버전 과제
        s.setCacheMode(WebSettings.LOAD_DEFAULT);
        s.setOffscreenPreRaster(true);             // 화면 밖 래스터 미리 그리기(스크롤 부드럽게)
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setDisplayZoomControls(false);
        s.setSaveFormData(false);
        s.setGeolocationEnabled(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        if (Build.VERSION.SDK_INT >= 26) s.setSafeBrowsingEnabled(true);
        web.setLayerType(View.LAYER_TYPE_HARDWARE, null);

        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req) {
                Uri u = req.getUrl();
                if (!HOST.equals(u.getHost())) return null;
                String path = u.getPath();
                if (path == null || path.isEmpty() || "/".equals(path)) path = "/index.html";
                if (path.contains("..")) return notFound();
                try {
                    InputStream in = getAssets().open("www" + path);
                    String mime = mime(path);
                    boolean text = mime.startsWith("text/") || mime.endsWith("javascript") || mime.endsWith("json");
                    WebResourceResponse res = new WebResourceResponse(mime, text ? "utf-8" : null, in);
                    Map<String, String> h = new HashMap<String, String>();
                    h.put("Cache-Control", "no-cache");
                    res.setResponseHeaders(h);
                    return res;
                } catch (IOException e) {
                    return notFound();
                }
            }

            @Override
            @SuppressWarnings("deprecation") // API 23 SDK로 컴파일하므로 String 버전을 쓴다. 24+에서도 기본 구현이 이 메서드를 호출한다
            public boolean shouldOverrideUrlLoading(WebView view, String url) {
                Uri u = Uri.parse(url);
                if (HOST.equals(u.getHost())) return false;
                try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception ignored) { }
                return true;
            }

            @Override
            public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
                // WebView 렌더러가 죽어도 앱 전체가 종료되지 않게 새 화면으로 복구
                try { view.loadUrl(START); } catch (Exception ignored) { }
                return true;
            }

            @Override
            public void onReceivedError(WebView view, WebResourceRequest req, WebResourceError err) {
                if (req != null && req.isForMainFrame()) {
                    try { view.loadUrl(START); } catch (Exception ignored) { }
                }
            }
        });

        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onPermissionRequest(final PermissionRequest req) {
                runOnUiThread(new Runnable() {
                    @Override
                    public void run() {
                        boolean mic = false;
                        for (String r : req.getResources()) if (PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(r)) mic = true;
                        if (!mic || !HOST.equals(req.getOrigin().getHost())) { req.deny(); return; }
                        if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) {
                            req.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE});
                        } else {
                            if (pendingMic != null) pendingMic.deny();
                            pendingMic = req;
                            requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, REQ_MIC);
                        }
                    }
                });
            }

            @Override
            public boolean onConsoleMessage(ConsoleMessage m) {
                Log.d("algetalk", m.message() + " @" + m.sourceId() + ":" + m.lineNumber());
                return true;
            }
        });

        web.addJavascriptInterface(new NativeBridge(), "ATNativeAudio");
        initTts();   // 발음 듣기용 TTS 엔진을 미리 준비해 첫 클릭부터 바로 들리게 한다
        stopReceiver = new BroadcastReceiver() {
            @Override public void onReceive(Context c, Intent i) {
                keepPlaying = false;
                PlaybackService.saveIntent(c, false);
                PlaybackService.cancelRestart(c);
                if (web != null) web.evaluateJavascript(
                    "(function(){try{if(window.ATApp&&ATApp.stopFromNotification)ATApp.stopFromNotification();}catch(e){}})()", null);
            }
        };
        try {
            IntentFilter f = new IntentFilter(PlaybackService.ACTION_STOP);
            if (Build.VERSION.SDK_INT >= 33) registerReceiver(stopReceiver, f, Context.RECEIVER_NOT_EXPORTED);
            else registerReceiver(stopReceiver, f);
        } catch (Exception ignored) { }
        setContentView(web);
        // 예측형 뒤로가기(Android 13+)도 웹 히스토리로 연동한다
        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT,
                new android.window.OnBackInvokedCallback() {
                    @Override public void onBackInvoked() { onBackPressed(); }
                });
        }
        // 업데이트 후 옛 WebView 캐시가 새 화면과 섞여 실행이 깨지는 것을 막는다 (버전당 1회)
        try {
            int vc = getPackageManager().getPackageInfo(getPackageName(), 0).versionCode;
            android.content.SharedPreferences sp = getSharedPreferences("at", MODE_PRIVATE);
            if (sp.getInt("cacheVc", 0) != vc) { web.clearCache(true); sp.edit().putInt("cacheVc", vc).apply(); }
        } catch (Exception ignored) { }
        if (saved != null && web.restoreState(saved) != null) { /* restored */ }
        else web.loadUrl(START);
        if (getIntent() != null && getIntent().getBooleanExtra("autoResume", false)) {
            keepPlaying = PlaybackService.intentSaved(this);
            web.postDelayed(new Runnable() {
                @Override public void run() { if (keepPlaying) moveTaskToBack(true); }
            }, 2500);
        }
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] perms, int[] results) {
        if (code != REQ_MIC || pendingMic == null) return;
        if (results.length > 0 && results[0] == PackageManager.PERMISSION_GRANTED) {
            pendingMic.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE});
        } else {
            pendingMic.deny();
        }
        pendingMic = null;
    }

    @Override
    public void onBackPressed() {
        // 1) 웹이 화면 히스토리를 처리할 수 있으면 넘긴다. 2) 아니면 소리를 모두 끊고 앱을 닫는다.
        //    (홈에서 뒤로가기 = 앱 종료. 백그라운드에 재생이 남지 않도록 먼저 멈춘다.)
        web.evaluateJavascript("(window.ATApp && ATApp.handleBack()) ? '1' : '0'", new ValueCallback<String>() {
            @Override
            public void onReceiveValue(String v) {
                if ("\"1\"".equals(v)) return;
                if (keepPlaying) { moveTaskToBack(true); return; }  // 재생 중 뒤로가기 = 백그라운드로, 재생은 계속
                web.evaluateJavascript(
                    "(function(){try{if(window.ATEngine){ATEngine.stopAll&&ATEngine.stopAll();ATEngine.stopBgm&&ATEngine.stopBgm();}" +
                    "if(window.ATApp&&ATApp.pause)ATApp.pause();}catch(e){}return '1';})()", null);
                moveTaskToBack(false);
                finish();
            }
        });
    }

    @Override
    protected void onPause() {
        super.onPause();
        if (tts != null) tts.stop();
        if (keepPlaying) return;   // 재생 중: WebView·타이머·오디오를 그대로 살려 둔다
        dropFocus();
        if (web != null) {
            web.onPause();
            web.pauseTimers();
            web.evaluateJavascript(
                "(function(){try{if(window.ATEngine){ATEngine.stopAll&&ATEngine.stopAll();ATEngine.stopBgm&&ATEngine.stopBgm();}" +
                "if(window.ATApp&&ATApp.pause)ATApp.pause();}catch(e){}})()", null);
        }
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (web != null) { web.onResume(); web.resumeTimers(); }
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        web.saveState(out);
    }


    @Override
    public void onTrimMemory(int level) {
        super.onTrimMemory(level);
        if (web != null && level >= TRIM_MEMORY_RUNNING_LOW) web.clearCache(false);
    }

    @Override
    protected void onDestroy() {
        try { if (stopReceiver != null) unregisterReceiver(stopReceiver); } catch (Exception ignored) { }
        if (tts != null) { tts.stop(); tts.shutdown(); tts = null; }
        dropFocus();
        if (web != null) { web.stopLoading(); web.destroy(); }
        super.onDestroy();
    }

    static WebResourceResponse notFound() {
        return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", new HashMap<String, String>(), null);
    }

    static String mime(String p) {
        String l = p.toLowerCase();
        if (l.endsWith(".html")) return "text/html";
        if (l.endsWith(".js")) return "application/javascript";
        if (l.endsWith(".css")) return "text/css";
        if (l.endsWith(".json")) return "application/json";
        if (l.endsWith(".woff2")) return "font/woff2";
        if (l.endsWith(".woff")) return "font/woff";
        if (l.endsWith(".svg")) return "image/svg+xml";
        if (l.endsWith(".png")) return "image/png";
        if (l.endsWith(".jpg") || l.endsWith(".jpeg")) return "image/jpeg";
        if (l.endsWith(".webp")) return "image/webp";
        if (l.endsWith(".wav")) return "audio/wav";
        if (l.endsWith(".mp3")) return "audio/mpeg";
        if (l.endsWith(".webmanifest")) return "application/manifest+json";
        if (l.endsWith(".txt")) return "text/plain";
        return "application/octet-stream";
    }
}
