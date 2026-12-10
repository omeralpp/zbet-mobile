package expo.modules.btbwidget;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.text.format.DateFormat;
import android.util.SizeF;
import android.view.View;
import android.widget.RemoteViews;

import org.json.JSONObject;

import java.util.Date;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

public class BtbNotificationWidgetProvider extends AppWidgetProvider {
    private static final String PREFERENCES = "btb_next_notification_widget";
    private static final String KEY_TITLE = "title";
    private static final String KEY_BODY = "body";
    private static final String KEY_ROUTE = "route";
    private static final String KEY_RATING = "rating";
    private static final String KEY_MATCH_ID = "match_id";
    private static final String KEY_MATCH_DATE = "match_date";
    private static final String KEY_MATCH_TIME = "match_time";
    private static final String KEY_UPDATED_AT = "updated_at";
    /**
     * Three sizes, each fitting its content, in both styles (2026-12-09, Codex review):
     * FULL keeps the 48dp shortcuts from the declared minHeight (156dp), COMPACT the file tab
     * and one match line (about 92dp), SLIM one line on a 6dp padding: the
     * 14sp minute plate (about 25dp) or the 22dp title plus 12dp fits 40dp.
     */
    static final int SLIM = 0;
    static final int COMPACT = 1;
    static final int FULL = 2;
    /** FULL with room for a two-line Gotham decision; the classic layout is the same as FULL. */
    static final int FULL_TALL = 3;
    static final float COMPACT_MIN_DP = 92f;
    // Equal to btb_widget_info.xml minHeight: a launcher that places the
    // widget at its declared default size shows the shortcuts.
    static final float FULL_MIN_DP = 156f;
    // Gotham at 156dp leaves 25dp for the decision under its title: one
    // 13sp line (about 15dp, 20dp at 1.3x font). Two lines need about 31dp
    // (40dp at 1.3x); from 172dp the row has 41dp.
    static final float FULL_TALL_MIN_DP = 172f;
    private static final Pattern MINUTE = Pattern.compile(
            "^(\\d{1,3}(?:\\+\\d{1,2})?)['′]\\s*(?:·\\s*)?(.*)$");

    @Override
    public void onUpdate(
            Context context,
            AppWidgetManager appWidgetManager,
            int[] appWidgetIds) {
        for (int appWidgetId : appWidgetIds) {
            appWidgetManager.updateAppWidget(
                    appWidgetId,
                    createResponsiveViews(context, appWidgetManager, appWidgetId));
        }
    }

    @Override
    public void onAppWidgetOptionsChanged(
            Context context,
            AppWidgetManager appWidgetManager,
            int appWidgetId,
            Bundle newOptions) {
        appWidgetManager.updateAppWidget(
                appWidgetId,
                createResponsiveViews(context, appWidgetManager, appWidgetId));
    }

    static int tierForHeight(float heightDp) {
        if (heightDp <= 0) {
            return FULL;
        }
        return heightDp >= FULL_TALL_MIN_DP ? FULL_TALL : heightDp >= FULL_MIN_DP ? FULL
                : heightDp >= COMPACT_MIN_DP ? COMPACT : SLIM;
    }

    /**
     * Android 12+ picks the layout for the size the host really gives, in
     * each orientation and on any launcher. Older versions get one layout per
     * orientation: landscape is the short MIN_HEIGHT, portrait MAX_HEIGHT.
     */
    private static RemoteViews createResponsiveViews(
            Context context, AppWidgetManager manager, int appWidgetId) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            Map<SizeF, RemoteViews> sizes = new HashMap<>();
            sizes.put(new SizeF(120f, 40f), createViews(context, SLIM));
            sizes.put(new SizeF(120f, COMPACT_MIN_DP), createViews(context, COMPACT));
            sizes.put(new SizeF(120f, FULL_MIN_DP), createViews(context, FULL));
            sizes.put(new SizeF(120f, FULL_TALL_MIN_DP), createViews(context, FULL_TALL));
            return new RemoteViews(sizes);
        }
        Bundle options = manager.getAppWidgetOptions(appWidgetId);
        if (options == null) {
            return createViews(context, FULL);
        }
        int landscape = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT, 0);
        int portrait = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, 0);
        return new RemoteViews(
                createViews(context, tierForHeight(landscape)),
                createViews(context, tierForHeight(portrait)));
    }

    @Override
    public void onEnabled(Context context) {
        updateAllWidgets(context);
    }

    public static void storeAndUpdate(Context context, JSONObject payload) {
        String title = cleanText(
                payload.optString(
                        "title",
                        context.getString(R.string.btb_widget_default_title)),
                context.getString(R.string.btb_widget_default_title));
        String body = cleanText(
                payload.optString(
                        "body",
                        context.getString(R.string.btb_widget_default_body)),
                context.getString(R.string.btb_widget_default_body));
        String route = normalizeRoute(payload.optString("route", "home"));
        int rating = payload.optInt("rating", 0);
        String matchId = cleanValue(payload.optString("match_id", ""));
        String matchDate = cleanValue(payload.optString("match_date", ""));
        String matchTime = cleanValue(payload.optString("match_time", ""));

        context.getSharedPreferences(PREFERENCES, Context.MODE_PRIVATE)
                .edit()
                .putString(KEY_TITLE, title)
                .putString(KEY_BODY, body)
                .putString(KEY_ROUTE, route)
                .putInt(KEY_RATING, rating >= 1 && rating <= 5 ? rating : 0)
                .putString(KEY_MATCH_ID, matchId)
                .putString(KEY_MATCH_DATE, matchDate)
                .putString(KEY_MATCH_TIME, matchTime)
                .putLong(KEY_UPDATED_AT, System.currentTimeMillis())
                .apply();

        updateAllWidgets(context);
    }

    public static void clearStoredData(Context context) {
        context.getSharedPreferences(PREFERENCES, Context.MODE_PRIVATE)
                .edit()
                .clear()
                .apply();
        updateAllWidgets(context);
    }

    public static void updateAllWidgets(Context context) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        ComponentName provider =
                new ComponentName(context, BtbNotificationWidgetProvider.class);
        for (int widgetId : manager.getAppWidgetIds(provider)) {
            manager.updateAppWidget(widgetId, createResponsiveViews(context, manager, widgetId));
        }
    }

    private static RemoteViews createViews(Context context, int tier) {
        SharedPreferences preferences =
                context.getSharedPreferences(PREFERENCES, Context.MODE_PRIVATE);
        String title = preferences.getString(
                KEY_TITLE,
                context.getString(R.string.btb_widget_default_title));
        String body = preferences.getString(
                KEY_BODY,
                context.getString(R.string.btb_widget_default_body));
        String route = normalizeRoute(preferences.getString(KEY_ROUTE, "home"));
        int rating = preferences.getInt(KEY_RATING, 0);
        String matchId = preferences.getString(KEY_MATCH_ID, "");
        String matchDate = preferences.getString(KEY_MATCH_DATE, "");
        String matchTime = preferences.getString(KEY_MATCH_TIME, "");
        long updatedAt = preferences.getLong(KEY_UPDATED_AT, 0);

        BtbWidgetTheme.Palette palette = BtbWidgetTheme.resolve(context);
        if (!palette.gotham) {
            return createClassicViews(context, tier, palette, title, body, route, rating,
                    matchId, matchDate, matchTime, updatedAt);
        }
        RemoteViews views = new RemoteViews(
                context.getPackageName(),
                R.layout.btb_notification_widget_gotham);
        views.setInt(
                R.id.btb_widget_root,
                "setBackgroundResource",
                palette.backgroundDrawable);
        String line = body.replaceFirst("^✅\\s*", "✓ ");
        // A live notification body starts with the match minute
        // ("67' · market · quote"); the minute moves onto the ink plate.
        Matcher minute = MINUTE.matcher(line);
        if (minute.matches()) {
            views.setTextViewText(R.id.btb_widget_minute, minute.group(1) + "′");
            views.setContentDescription(R.id.btb_widget_minute, minute.group(1) + ". dakika");
            views.setViewVisibility(R.id.btb_widget_minute, View.VISIBLE);
            if (!minute.group(2).isEmpty()) {
                line = minute.group(2);
            }
        } else {
            views.setViewVisibility(R.id.btb_widget_minute, View.GONE);
        }
        boolean slim = tier == SLIM;
        // SLIM: one line on a reduced padding; the decision joins the title.
        views.setTextViewText(R.id.btb_widget_title, slim ? title + " · " + line : title);
        views.setTextViewText(R.id.btb_widget_body, line);
        views.setViewVisibility(R.id.btb_widget_body, slim ? View.GONE : View.VISIBLE);
        views.setInt(R.id.btb_widget_body, "setMaxLines", tier == FULL_TALL ? 2 : 1);
        views.setViewVisibility(R.id.btb_widget_header, slim ? View.GONE : View.VISIBLE);
        views.setViewVisibility(R.id.btb_widget_actions, tier >= FULL ? View.VISIBLE : View.GONE);
        if (slim) {
            float density = context.getResources().getDisplayMetrics().density;
            int vertical = Math.round(6 * density);
            int horizontal = Math.round(12 * density);
            views.setViewPadding(R.id.btb_widget_root, horizontal, vertical, horizontal, vertical);
            views.setTextViewTextSize(
                    R.id.btb_widget_minute, android.util.TypedValue.COMPLEX_UNIT_SP, 14);
            views.setViewVisibility(R.id.btb_widget_rating, View.GONE);
        }
        views.setTextViewText(R.id.btb_widget_file_label, context.getString(
                isPositiveInteger(matchId) ? R.string.btb_widget_file_match
                        : "super".equals(route) ? R.string.btb_widget_file_super
                        : "toto".equals(route) ? R.string.btb_widget_file_toto
                        : R.string.btb_widget_file_home));
        views.setTextColor(R.id.btb_widget_file_label, palette.muted);
        views.setInt(R.id.btb_widget_rule, "setBackgroundColor", palette.track);
        views.setTextViewText(R.id.btb_widget_rating, getStars(rating));
        views.setTextColor(R.id.btb_widget_title, palette.text);
        views.setTextColor(R.id.btb_widget_body, palette.text);
        views.setTextColor(R.id.btb_widget_updated, palette.subtle);
        views.setTextColor(R.id.btb_widget_rating, palette.gold);
        styleShortcut(views, R.id.btb_widget_super, "super".equals(route), palette);
        styleShortcut(views, R.id.btb_widget_toto, "toto".equals(route), palette);
        styleShortcut(views, R.id.btb_widget_open,
                !"super".equals(route) && !"toto".equals(route), palette);
        views.setViewVisibility(
                R.id.btb_widget_rating,
                !slim && rating >= 1 && rating <= 5 ? View.VISIBLE : View.GONE);
        views.setTextViewText(
                R.id.btb_widget_updated,
                updatedAt > 0
                        ? context.getString(
                                R.string.btb_widget_updated,
                                DateFormat.getTimeFormat(context).format(
                                        new Date(updatedAt)))
                        : context.getString(R.string.btb_widget_ready));
        bindOpenIntents(context, views, route, matchId, matchDate, matchTime);
        return views;
    }

    /**
     * The accepted widget (classic style), fitted to the same three heights:
     * FULL as before, COMPACT without the shortcuts on one body line, SLIM
     * one line "title · body" on a reduced padding.
     */
    private static RemoteViews createClassicViews(
            Context context, int tier, BtbWidgetTheme.Palette palette,
            String title, String body, String route, int rating,
            String matchId, String matchDate, String matchTime, long updatedAt) {
        RemoteViews views = new RemoteViews(
                context.getPackageName(),
                R.layout.btb_notification_widget);
        views.setInt(
                R.id.btb_widget_root,
                "setBackgroundResource",
                palette.backgroundDrawable);
        String line = body.replaceFirst("^✅\\s*", "✓ ");
        boolean slim = tier == SLIM;
        views.setTextViewText(R.id.btb_widget_title, slim ? title + " · " + line : title);
        views.setTextViewText(R.id.btb_widget_body, line);
        views.setViewVisibility(R.id.btb_widget_body, slim ? View.GONE : View.VISIBLE);
        views.setInt(R.id.btb_widget_body, "setMaxLines", tier >= FULL ? 2 : 1);
        views.setViewVisibility(R.id.btb_widget_actions, tier >= FULL ? View.VISIBLE : View.GONE);
        views.setViewVisibility(R.id.btb_widget_icon, slim ? View.GONE : View.VISIBLE);
        views.setViewVisibility(R.id.btb_widget_updated, slim ? View.GONE : View.VISIBLE);
        if (slim) {
            float density = context.getResources().getDisplayMetrics().density;
            int vertical = Math.round(6 * density);
            int horizontal = Math.round(12 * density);
            views.setViewPadding(R.id.btb_widget_root, horizontal, vertical, horizontal, vertical);
        }
        views.setTextViewText(R.id.btb_widget_rating, getStars(rating));
        views.setTextColor(R.id.btb_widget_title, palette.text);
        views.setTextColor(R.id.btb_widget_body, palette.text);
        views.setTextColor(R.id.btb_widget_updated, palette.subtle);
        views.setTextColor(R.id.btb_widget_rating, palette.gold);
        styleShortcut(views, R.id.btb_widget_super, "super".equals(route), palette);
        styleShortcut(views, R.id.btb_widget_toto, "toto".equals(route), palette);
        styleShortcut(views, R.id.btb_widget_open,
                !"super".equals(route) && !"toto".equals(route), palette);
        views.setViewVisibility(
                R.id.btb_widget_rating,
                !slim && rating >= 1 && rating <= 5 ? View.VISIBLE : View.GONE);
        views.setTextViewText(
                R.id.btb_widget_updated,
                updatedAt > 0
                        ? context.getString(
                                R.string.btb_widget_updated,
                                DateFormat.getTimeFormat(context).format(
                                        new Date(updatedAt)))
                        : context.getString(R.string.btb_widget_ready));
        bindOpenIntents(context, views, route, matchId, matchDate, matchTime);
        return views;
    }

    private static void bindOpenIntents(
            Context context, RemoteViews views, String route,
            String matchId, String matchDate, String matchTime) {
        Uri contentUri = buildTargetUri(
                route,
                matchId,
                matchDate,
                matchTime,
                "",
                "");
        views.setOnClickPendingIntent(
                R.id.btb_widget_root,
                createOpenIntent(context, contentUri, 5100));
        views.setOnClickPendingIntent(
                R.id.btb_widget_open,
                createOpenIntent(context, routeUri("live"), 5101));
        views.setOnClickPendingIntent(
                R.id.btb_widget_super,
                createOpenIntent(context, routeUri("super"), 5102));
        views.setOnClickPendingIntent(
                R.id.btb_widget_toto,
                createOpenIntent(context, routeUri("toto"), 5103));
    }

    private static void styleShortcut(
            RemoteViews views, int id, boolean primary, BtbWidgetTheme.Palette palette) {
        views.setTextColor(id, primary ? palette.onAccent : palette.text);
        views.setInt(id, "setBackgroundResource",
                primary ? palette.primaryButtonDrawable : palette.secondaryButtonDrawable);
    }

    static PendingIntent createOpenIntent(
            Context context,
            Uri uri,
            int requestCode) {
        Intent intent = new Intent(Intent.ACTION_VIEW, uri);
        intent.setPackage(context.getPackageName());
        intent.addFlags(
                Intent.FLAG_ACTIVITY_NEW_TASK |
                Intent.FLAG_ACTIVITY_CLEAR_TOP |
                Intent.FLAG_ACTIVITY_SINGLE_TOP);

        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            flags |= PendingIntent.FLAG_IMMUTABLE;
        }
        return PendingIntent.getActivity(context, requestCode, intent, flags);
    }

    static Uri buildTargetUri(
            String route,
            String matchId,
            String matchDate,
            String matchTime,
            String totoGcNo,
            String totoVersion) {
        if (isPositiveInteger(matchId) &&
                isDate(matchDate) &&
                isTime(matchTime)) {
            String matchKey = matchDate + ":" + matchId + ":" + matchTime;
            return Uri.parse("btbmobile:///match/" + Uri.encode(matchKey));
        }

        if (isPositiveInteger(totoGcNo) && isPositiveInteger(totoVersion)) {
            return Uri.parse(
                    "btbmobile:///toto/" +
                    Uri.encode(totoGcNo) +
                    "/" +
                    Uri.encode(totoVersion));
        }

        return routeUri(normalizeRoute(route));
    }

    static Uri routeUri(String route) {
        String normalized = normalizeRoute(route);
        if ("btb".equals(normalized) || "live".equals(normalized)) {
            return Uri.parse("btbmobile:///live");
        }
        if ("super".equals(normalized)) {
            return Uri.parse("btbmobile:///super");
        }
        if ("toto".equals(normalized)) {
            return Uri.parse("btbmobile:///toto");
        }
        return Uri.parse("btbmobile:///");
    }

    static String normalizeRoute(String route) {
        String normalized = cleanValue(route).toLowerCase(Locale.ROOT);
        if ("super".equals(normalized) ||
                "superlog".equals(normalized) ||
                "super-log".equals(normalized) ||
                "sclear".equals(normalized)) {
            return "super";
        }
        if ("btb".equals(normalized) ||
                "main".equals(normalized) ||
                "live".equals(normalized)) {
            return "btb";
        }
        if ("toto".equals(normalized) ||
                "sportoto".equals(normalized) ||
                "spor-toto".equals(normalized)) {
            return "toto";
        }
        return "home";
    }

    private static String getStars(int rating) {
        if (rating < 1 || rating > 5) {
            return "";
        }
        StringBuilder stars = new StringBuilder();
        for (int index = 0; index < rating; index += 1) {
            stars.append('\u2605');
        }
        return stars.toString();
    }

    private static boolean isPositiveInteger(String value) {
        try {
            return Integer.parseInt(cleanValue(value)) > 0;
        } catch (NumberFormatException ignored) {
            return false;
        }
    }

    private static boolean isDate(String value) {
        return cleanValue(value).matches("\\d{4}-\\d{2}-\\d{2}");
    }

    private static boolean isTime(String value) {
        return cleanValue(value).matches("\\d{2}:\\d{2}:\\d{2}");
    }

    private static String cleanText(String value, String fallback) {
        String cleaned = cleanValue(value);
        return cleaned.isEmpty() ? fallback : cleaned;
    }

    private static String cleanValue(String value) {
        return value == null ? "" : value.trim();
    }
}
