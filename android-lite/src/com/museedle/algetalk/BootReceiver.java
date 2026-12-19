package com.museedle.algetalk;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** 0.41.5 재부팅 후에도 재생 의도가 남아 있으면 자동 재시작을 예약한다. */
public class BootReceiver extends BroadcastReceiver {
    @Override public void onReceive(Context c, Intent intent) {
        if (PlaybackService.intentSaved(c)) PlaybackService.scheduleRestart(c, 5000);
    }
}
