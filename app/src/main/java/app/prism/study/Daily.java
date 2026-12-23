package app.prism.study;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Date;
import java.util.Locale;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/* The optional daily reminder. It shows a line that PRISM wrote while it was open, at the time you chose.
   Days without a line are silent, so it stops by itself if you stop opening the app. */
public class Daily extends BroadcastReceiver {
    static final String OPEN = "app.prism.study.OPEN_DAILY";
    static final String TEXT = "daily";
    private static final String RING = "app.prism.study.DAILY";
    private static final String CHANNEL = "daily";

    private static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences("daily", Context.MODE_PRIVATE);
    }

    static void store(Context c, String json) {
        prefs(c).edit().putString("plan", json).apply();
        schedule(c);
        DailyWidget.refresh(c);
    }

    private static JSONObject plan(Context c) {
        try {
            return new JSONObject(prefs(c).getString("plan", "{}"));
        } catch (JSONException e) {
            return new JSONObject();
        }
    }

    /* The line for today, or null if there isn't one. */
    static String lineToday(Context c) {
        String today = today();
        JSONArray lines = plan(c).optJSONArray("lines");
        for (int i = 0; lines != null && i < lines.length(); i++) {
            JSONObject line = lines.optJSONObject(i);
            if (line != null && today.equals(line.optString("d"))) return line.optString("t");
        }
        return null;
    }

    private static String today() {
        return new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date());
    }

    static long nextTime(int hour, int minute, long now) {
        Calendar t = Calendar.getInstance();
        t.setTimeInMillis(now);
        t.set(Calendar.HOUR_OF_DAY, hour);
        t.set(Calendar.MINUTE, minute);
        t.set(Calendar.SECOND, 0);
        t.set(Calendar.MILLISECOND, 0);
        if (t.getTimeInMillis() <= now) t.add(Calendar.DATE, 1);
        return t.getTimeInMillis();
    }

    private static void schedule(Context c) {
        AlarmManager alarms = c.getSystemService(AlarmManager.class);
        PendingIntent ring = PendingIntent.getBroadcast(c, 0, new Intent(c, Daily.class).setAction(RING),
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        if (alarms == null) return;
        alarms.cancel(ring);
        JSONObject plan = plan(c);
        if (!plan.optBoolean("on")) return;
        // Not exact, which needs no special permission and is kinder to the battery.
        alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,
                nextTime(plan.optInt("hour", 18), plan.optInt("minute", 30), System.currentTimeMillis()), ring);
    }

    /* Opens PRISM at today's question. Each caller has its own code, so one doesn't replace the other's text. */
    static PendingIntent open(Context c, int code, String text) {
        Intent open = new Intent(c, MainActivity.class).setAction(OPEN).putExtra(TEXT, text)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        return PendingIntent.getActivity(c, code, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private static void show(Context c) {
        JSONObject plan = plan(c);
        String text = lineToday(c);
        NotificationManager all = c.getSystemService(NotificationManager.class);
        if (!plan.optBoolean("on") || text == null || today().equals(plan.optString("done"))
                || all == null || !all.areNotificationsEnabled()) return;
        all.createNotificationChannel(new NotificationChannel(CHANNEL, "One question a day",
                NotificationManager.IMPORTANCE_DEFAULT));
        all.notify(1, new Notification.Builder(c, CHANNEL)
                .setSmallIcon(R.drawable.ic_daily)
                .setContentTitle("Five minutes?")
                .setContentText(text)
                .setStyle(new Notification.BigTextStyle().bigText(text))
                .setContentIntent(open(c, 1, text))
                .setAutoCancel(true)
                .build());
    }

    @Override
    public void onReceive(Context c, Intent intent) {
        if (RING.equals(intent.getAction())) show(c);
        // After a restart, an update or a clock change, Android has forgotten the time, so it's set again.
        schedule(c);
        DailyWidget.refresh(c);
    }
}
