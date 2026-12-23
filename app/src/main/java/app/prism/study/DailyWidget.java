package app.prism.study;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.widget.RemoteViews;

/* The home screen widget: today's question. Tapping it opens PRISM there. */
public class DailyWidget extends AppWidgetProvider {
    @Override
    public void onUpdate(Context c, AppWidgetManager all, int[] ids) {
        for (int id : ids) all.updateAppWidget(id, view(c));
    }

    static void refresh(Context c) {
        AppWidgetManager all = AppWidgetManager.getInstance(c);
        if (all != null) all.updateAppWidget(new ComponentName(c, DailyWidget.class), view(c));
    }

    private static RemoteViews view(Context c) {
        String text = Daily.lineToday(c);
        if (text == null || text.isEmpty()) text = "What are you curious about today?";
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.daily_widget);
        v.setTextViewText(R.id.daily_text, text);
        v.setOnClickPendingIntent(R.id.daily_box, Daily.open(c, 2, text));
        return v;
    }
}
