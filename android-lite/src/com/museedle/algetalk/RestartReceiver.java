package com.museedle.algetalk;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** 0.41.5 자동 재시작 — 재생 의도가 저장돼 있고 서비스가 죽어 있을 때만
 *  앱을 다시 띄운다(웹 재생 상태가 localStorage에 남아 있어 틱이 이어진다).
 *  살아 있으면 15분 뒤 다시 확인하는 감시 알람만 건다. */
public class RestartReceiver extends BroadcastReceiver {
    @Override public void onReceive(Context c, Intent intent) {
        if (!PlaybackService.intentSaved(c)) return;
        if (PlaybackService.running) { PlaybackService.scheduleRestart(c, 15 * 60 * 1000L); return; }
        try {
            Intent open = new Intent(c, MainActivity.class);
            open.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
            open.putExtra("autoResume", true);
            c.startActivity(open);
        } catch (Exception ignored) { }
        PlaybackService.scheduleRestart(c, 15 * 60 * 1000L);
    }
}
