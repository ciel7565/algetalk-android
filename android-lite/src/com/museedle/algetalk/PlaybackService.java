package com.museedle.algetalk;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.os.Build;
import android.os.IBinder;
import android.content.SharedPreferences;
import android.os.PowerManager;
import android.os.SystemClock;

/** 소원 재생을 화면 꺼짐·다른 앱 전환에도 이어 가기 위한 포그라운드 서비스.
 *  재생 자체는 WebView(WebAudio)가 하고, 이 서비스는 프로세스·CPU가
 *  백그라운드에서 죽지 않게 붙잡고 재생 중 알림을 띄운다. */
public class PlaybackService extends Service {
    public static final String ACTION_STOP = "com.museedle.algetalk.STOP_PLAYBACK";
    static volatile boolean running = false;
    static final String PREFS = "at_playback";
    static final String KEY_INTENT = "playIntent";

    /* 0.41.5 재생 의도 저장 — 재생을 켠 상태로 앱이 종료(스와이프 제거 등)돼도
       자동 재시작할 수 있게 네이티브에 남긴다. 일시정지·알림 정지 시 지운다. */
    static void saveIntent(Context c, boolean on) {
        try { c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putBoolean(KEY_INTENT, on).apply(); }
        catch (Exception ignored) { }
    }
    static boolean intentSaved(Context c) {
        try { return c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getBoolean(KEY_INTENT, false); }
        catch (Exception e) { return false; }
    }
    /* 재시작 예약 — AlarmManager(inexact, Doze에서도 깨움). 강제종료 상태에서는
       알람도 함께 취소돼 동작하지 않는다(OS 정책, 어떤 앱도 우회 불가). */
    static void scheduleRestart(Context c, long delayMs) {
        try {
            AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
            if (am == null) return;
            Intent i = new Intent(c, RestartReceiver.class);
            PendingIntent pi = PendingIntent.getBroadcast(c, 41, i,
                PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0));
            long at = SystemClock.elapsedRealtime() + delayMs;
            if (Build.VERSION.SDK_INT >= 23) am.setAndAllowWhileIdle(AlarmManager.ELAPSED_REALTIME_WAKEUP, at, pi);
            else am.set(AlarmManager.ELAPSED_REALTIME_WAKEUP, at, pi);
        } catch (Exception ignored) { }
    }
    static void cancelRestart(Context c) {
        try {
            AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
            if (am == null) return;
            Intent i = new Intent(c, RestartReceiver.class);
            PendingIntent pi = PendingIntent.getBroadcast(c, 41, i,
                PendingIntent.FLAG_NO_CREATE | (Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0));
            if (pi != null) { am.cancel(pi); pi.cancel(); }
        } catch (Exception ignored) { }
    }
    private PowerManager.WakeLock wakeLock;

    @Override public IBinder onBind(Intent i) { return null; }

    @Override public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent != null && ACTION_STOP.equals(intent.getAction())) {
            saveIntent(this, false);
            cancelRestart(this);
            Intent stop = new Intent(ACTION_STOP);
            stop.setPackage(getPackageName());
            sendBroadcast(stop);
            stopSelf();
            return START_NOT_STICKY;
        }
        // 0.41.6 알림 권한 거부/채널 끔이어도 서비스는 죽지 않는다.
        // 알림 객체는 OS 요구로 만들지만 표시 여부는 시스템이 결정하고,
        // 채널 생성·알림 빌드 실패가 서비스 시작을 막지 않게 전부 감싼다.
        NotificationManager nm = null;
        try { nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE); } catch (Exception ignored) { }
        if (Build.VERSION.SDK_INT >= 26 && nm != null) { try {
            // 0.41.5 알림 최소: 가장 낮은 중요도·무음·진동/배지 없음.
            // 포그라운드 서비스 알림 자체는 OS 필수라 완전히 숨길 수는 없다.
            NotificationChannel ch = new NotificationChannel("playback_min", "재생", NotificationManager.IMPORTANCE_MIN);
            ch.setDescription("재생 중 표시");
            ch.setSound(null, null);
            ch.enableVibration(false);
            ch.setShowBadge(false);
            ch.setLockscreenVisibility(Notification.VISIBILITY_SECRET);
            nm.createNotificationChannel(ch);
            try { nm.deleteNotificationChannel("playback"); } catch (Exception ignored) { }
        } catch (Exception ignored) { } }
        Intent open = new Intent(this, MainActivity.class);
        open.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent openPi = PendingIntent.getActivity(this, 1, open,
            PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0));
        Intent stopIntent = new Intent(this, PlaybackService.class).setAction(ACTION_STOP);
        PendingIntent stopPi = PendingIntent.getService(this, 2, stopIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0));
        Notification.Builder b = Build.VERSION.SDK_INT >= 26
            ? new Notification.Builder(this, "playback_min") : new Notification.Builder(this);
        Notification n = b.setContentTitle("알지톡")
            .setContentText("재생 중")
            .setPriority(Notification.PRIORITY_MIN)
            .setVisibility(Notification.VISIBILITY_SECRET)
            .setShowWhen(false)
            .setOnlyAlertOnce(true)
            .setCategory(Notification.CATEGORY_SERVICE)
            .setSmallIcon(android.R.drawable.ic_media_play)
            .setContentIntent(openPi)
            .setOngoing(true)
            .addAction(android.R.drawable.ic_media_pause, "정지", stopPi)
            .build();
        boolean fg = false;
        try {
            if (Build.VERSION.SDK_INT >= 29) startForeground(41, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);
            else startForeground(41, n);
            fg = true;
        } catch (Exception e) {
            try { startForeground(41, n); fg = true; } catch (Exception ignored) { }
        }
        if (!fg && intentSaved(this)) {
            // 포그라운드 승격 실패 시 크래시 없이 자동 재시작으로 복구 시도
            scheduleRestart(this, 5000);
        }
        try {
            PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
            if (pm != null && wakeLock == null) {
                wakeLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "algetalk:playback");
                wakeLock.setReferenceCounted(false);
            }
            if (wakeLock != null && !wakeLock.isHeld()) wakeLock.acquire();
        } catch (Exception ignored) { }
        running = true;
        return START_STICKY;
    }

    /* 0.41.5 최근 앱에서 스와이프로 지워도 재생 의도가 남아 있으면
       잠시 뒤 앱을 다시 띄워 재생을 이어간다. */
    @Override public void onTaskRemoved(Intent rootIntent) {
        if (intentSaved(this)) scheduleRestart(this, 3000);
        super.onTaskRemoved(rootIntent);
    }

    @Override public void onDestroy() {
        running = false;
        try { if (wakeLock != null && wakeLock.isHeld()) wakeLock.release(); } catch (Exception ignored) { }
        wakeLock = null;
        super.onDestroy();
    }
}
