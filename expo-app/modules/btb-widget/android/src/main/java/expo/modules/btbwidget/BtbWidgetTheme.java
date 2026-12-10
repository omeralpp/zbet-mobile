package expo.modules.btbwidget;

import android.app.UiModeManager;
import android.content.Context;
import android.graphics.Color;
import android.os.Build;

final class BtbWidgetTheme {
    private static final String PREFERENCES = "btb_next_widget_theme";
    private static final String KEY_MODE = "mode";
    private static final String KEY_STYLE = "style";
    private static final String LIGHT = "light";
    private static final String GOTHAM = "gotham";

    private BtbWidgetTheme() {}

    static void setTheme(Context context, String mode) {
        context.getSharedPreferences(PREFERENCES, Context.MODE_PRIVATE)
                .edit()
                .putString(KEY_MODE, LIGHT.equals(mode) ? LIGHT : "dark")
                .apply();
        applySystemSplashMode(context, mode);
        BtbNotificationWidgetProvider.updateAllWidgets(context);
        BtbPerformanceWidgetProvider.updateAllWidgets(context);
    }

    /**
     * The app's visual style: the accepted look ("classic", the default) or
     * the Gotham redesign. Both widgets redraw in it at once.
     */
    static void setStyle(Context context, String style) {
        context.getSharedPreferences(PREFERENCES, Context.MODE_PRIVATE)
                .edit()
                .putString(KEY_STYLE, GOTHAM.equals(style) ? GOTHAM : "classic")
                .apply();
        BtbNotificationWidgetProvider.updateAllWidgets(context);
        BtbPerformanceWidgetProvider.updateAllWidgets(context);
    }

    /**
     * Android 12+ draws the system splash before the app runs, from the
     * app's night mode. Persisting the app's own theme here makes the next
     * cold start open on the same ground as the launch scene and Özet.
     */
    private static void applySystemSplashMode(Context context, String mode) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S) {
            return;
        }
        UiModeManager manager = context.getSystemService(UiModeManager.class);
        if (manager == null) {
            return;
        }
        try {
            manager.setApplicationNightMode(LIGHT.equals(mode)
                    ? UiModeManager.MODE_NIGHT_NO
                    : UiModeManager.MODE_NIGHT_YES);
        } catch (RuntimeException ignored) {
            // The splash then follows the system theme, as before.
        }
    }

    static Palette resolve(Context context) {
        android.content.SharedPreferences preferences =
                context.getSharedPreferences(PREFERENCES, Context.MODE_PRIVATE);
        boolean light = LIGHT.equals(preferences.getString(KEY_MODE, "dark"));
        if (GOTHAM.equals(preferences.getString(KEY_STYLE, "classic"))) {
            return light ? Palette.gothamLight() : Palette.gothamDark();
        }
        return light ? Palette.light() : Palette.dark();
    }

    /**
     * The app palette (src/theme/experience-palette.ts) so a widget reads
     * as part of BTB in both styles and both themes: ink, muted ink, gold,
     * the soft track, the accent and loss colours, the analytical blue (the
     * turquoise light in Gotham) and the ink on accent.
     */
    static final class Palette {
        /** Gotham style: its own layout, drawables and shield. */
        final boolean gotham;
        final int shieldDrawable;
        final int backgroundDrawable;
        final int secondaryButtonDrawable;
        final int primaryButtonDrawable;
        final int text;
        final int muted;
        final int subtle;
        final int gold;
        final int track;
        final int success;
        final int error;
        final int blue;
        final int onAccent;

        private Palette(
                boolean gotham,
                int shieldDrawable,
                int backgroundDrawable,
                int secondaryButtonDrawable,
                int primaryButtonDrawable,
                int text,
                int muted,
                int subtle,
                int gold,
                int track,
                int success,
                int error,
                int blue,
                int onAccent) {
            this.gotham = gotham;
            this.shieldDrawable = shieldDrawable;
            this.backgroundDrawable = backgroundDrawable;
            this.secondaryButtonDrawable = secondaryButtonDrawable;
            this.primaryButtonDrawable = primaryButtonDrawable;
            this.text = text;
            this.muted = muted;
            this.subtle = subtle;
            this.gold = gold;
            this.track = track;
            this.success = success;
            this.error = error;
            this.blue = blue;
            this.onAccent = onAccent;
        }

        /** Classic night: the accepted board widget surface. */
        static Palette dark() {
            return new Palette(
                    false,
                    R.drawable.btb_widget_shield,
                    R.drawable.btb_widget_background,
                    R.drawable.btb_widget_secondary_button,
                    R.drawable.btb_widget_primary_button,
                    Color.rgb(237, 247, 255),
                    Color.rgb(180, 202, 218),
                    Color.rgb(180, 202, 218),
                    Color.rgb(255, 200, 69),
                    Color.rgb(25, 57, 79),
                    Color.rgb(74, 222, 128),
                    Color.rgb(255, 92, 112),
                    Color.rgb(98, 184, 255),
                    Color.rgb(9, 43, 36));
        }

        /** Classic day. */
        static Palette light() {
            return new Palette(
                    false,
                    R.drawable.btb_widget_shield,
                    R.drawable.btb_widget_background_light,
                    R.drawable.btb_widget_secondary_button_light,
                    R.drawable.btb_widget_primary_button_light,
                    Color.rgb(11, 32, 52),
                    Color.rgb(62, 88, 107),
                    Color.rgb(62, 88, 107),
                    Color.rgb(122, 84, 10),
                    Color.rgb(227, 239, 248),
                    Color.rgb(13, 119, 67),
                    Color.rgb(190, 40, 67),
                    Color.rgb(24, 90, 148),
                    Color.rgb(255, 255, 255));
        }

        /**
         * Gotham night print: blue charcoal file, bone ink, steel-blue track,
         * turquoise light, signal-yellow stars.
         */
        static Palette gothamDark() {
            return new Palette(
                    true,
                    R.drawable.btb_widget_shield_gotham,
                    R.drawable.btb_widget_background_gotham,
                    R.drawable.btb_widget_secondary_button_gotham,
                    R.drawable.btb_widget_primary_button_gotham,
                    Color.rgb(237, 231, 219),
                    Color.rgb(167, 177, 198),
                    Color.rgb(167, 177, 198),
                    Color.rgb(242, 194, 48),
                    Color.rgb(45, 58, 85),
                    Color.rgb(94, 211, 139),
                    Color.rgb(255, 111, 115),
                    Color.rgb(51, 209, 193),
                    Color.rgb(5, 33, 30));
        }

        /**
         * Gotham day print of the same file: paper, navy ink, warm grey
         * track, deep turquoise, deep signal-yellow stars.
         */
        static Palette gothamLight() {
            return new Palette(
                    true,
                    R.drawable.btb_widget_shield_gotham,
                    R.drawable.btb_widget_background_light_gotham,
                    R.drawable.btb_widget_secondary_button_light_gotham,
                    R.drawable.btb_widget_primary_button_light_gotham,
                    Color.rgb(18, 26, 43),
                    Color.rgb(78, 85, 104),
                    Color.rgb(78, 85, 104),
                    Color.rgb(122, 92, 0),
                    Color.rgb(231, 225, 213),
                    Color.rgb(30, 116, 68),
                    Color.rgb(179, 38, 30),
                    Color.rgb(0, 112, 122),
                    Color.rgb(255, 255, 255));
        }
    }
}
