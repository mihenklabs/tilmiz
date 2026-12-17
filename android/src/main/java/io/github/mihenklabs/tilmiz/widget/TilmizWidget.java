// Ana ekran widget'ı: bugün bekleyen tekrar sayısı, seri ve günün kelimesi. Dokununca Çalış açılır.
// Veriyi web sayfası (src/notify.js, {type:"tilmiz-widget"}) PlanBridge üzerinden gönderir; burada yalnızca saklanır
// ve gösterilir. Tekrar sayısı bekleyen kelimelerin zamanlarından hesaplandığı için uygulama açılmasa da güncel kalır.
package io.github.mihenklabs.tilmiz.widget;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.view.View;
import android.widget.RemoteViews;

import org.json.JSONArray;
import org.json.JSONObject;

import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Date;
import java.util.Locale;

import io.github.mihenklabs.tilmiz.LauncherActivity;
import io.github.mihenklabs.tilmiz.R;

public class TilmizWidget extends AppWidgetProvider {
    private static final String PREFS = "tilmiz-widget";

    /** Web tarafından gelen veriyi sakla ve bütün widget'ları yenile. */
    public static void save(Context ctx, JSONObject m) {
        ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString("data", m.toString()).apply();
        refresh(ctx);
    }

    public static void refresh(Context ctx) {
        AppWidgetManager am = AppWidgetManager.getInstance(ctx);
        int[] ids = am.getAppWidgetIds(new ComponentName(ctx, TilmizWidget.class));
        if (ids.length > 0) new TilmizWidget().onUpdate(ctx, am, ids);
    }

    @Override
    public void onUpdate(Context ctx, AppWidgetManager am, int[] ids) {
        RemoteViews v = build(ctx);
        for (int id : ids) am.updateAppWidget(id, v);
    }

    private static String day(Date d) { return new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(d); }

    static RemoteViews build(Context ctx) {
        RemoteViews v = new RemoteViews(ctx.getPackageName(), R.layout.tilmiz_widget);
        JSONObject m;
        try { m = new JSONObject(ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString("data", "{}")); }
        catch (Exception e) { m = new JSONObject(); }

        long now = System.currentTimeMillis();
        // Bekleyen tekrar: gönderildiği andaki sayı + o andan sonra zamanı gelenler
        int due = m.optInt("due", 0);
        JSONArray next = m.optJSONArray("next");
        if (next != null) for (int i = 0; i < next.length(); i++) if (next.optLong(i) <= now) due++;

        Calendar c = Calendar.getInstance();
        String today = day(c.getTime());
        c.add(Calendar.DAY_OF_YEAR, -1);
        String yesterday = day(c.getTime());
        String last = m.optString("last", "");
        int streak = m.optInt("streak", 0);

        String top;
        if (!m.has("streak")) top = "Tilmiz Arapça";
        else if (today.equals(last)) top = "🔥 " + streak + " gün · bugün çalıştın";
        else if (yesterday.equals(last) && streak > 0) top = "🔥 " + streak + " gün · bugün devam et";
        else top = "Bugün birkaç kelimeyle başla";
        v.setTextViewText(R.id.w_top, top);
        v.setTextViewText(R.id.w_due, !m.has("streak") ? "Çalışmak için dokun" : due > 0 ? due + " kelime tekrar bekliyor" : "Bekleyen tekrar yok");

        // Günün kelimesi: bugünün tarihine ait kayıt
        String ar = "", tr = "";
        JSONArray words = m.optJSONArray("words");
        if (words != null) for (int i = 0; i < words.length(); i++) {
            JSONObject w = words.optJSONObject(i);
            if (w != null && today.equals(w.optString("d"))) { ar = w.optString("ar"); tr = w.optString("tr"); break; }
        }
        v.setTextViewText(R.id.w_ar, ar);
        v.setTextViewText(R.id.w_tr, tr);
        v.setViewVisibility(R.id.w_word, ar.isEmpty() ? View.GONE : View.VISIBLE);

        Uri url = Uri.parse(ctx.getString(R.string.launchUrl)).buildUpon().fragment("calis").build();
        Intent open = new Intent(ctx, LauncherActivity.class).setAction(Intent.ACTION_VIEW).setData(url)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        v.setOnClickPendingIntent(R.id.w_root, PendingIntent.getActivity(ctx, 7701, open,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
        return v;
    }
}
