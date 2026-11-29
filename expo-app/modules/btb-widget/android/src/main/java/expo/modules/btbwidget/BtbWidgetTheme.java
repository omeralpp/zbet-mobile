package expo.modules.btbwidget;

import android.content.Context;
import android.graphics.Color;

final class BtbWidgetTheme {
    private static final String PREFERENCES = "btb_next_widget_theme";
    private static final String KEY_MODE = "mode";
    private static final String LIGHT = "light";

    private BtbWidgetTheme() {}

    static void setTheme(Context context, String mode) {
        context.getSharedPreferences(PREFERENCES, Context.MODE_PRIVATE)
                .edit()
                .putString(KEY_MODE, LIGHT.equals(mode) ? LIGHT : "dark")
                .apply();
        BtbNotificationWidgetProvider.updateAllWidgets(context);
        BtbPerformanceWidgetProvider.updateAllWidgets(context);
    }

    static Palette resolve(Context context) {
        String mode = context
                .getSharedPreferences(PREFERENCES, Context.MODE_PRIVATE)
                .getString(KEY_MODE, "dark");
        return LIGHT.equals(mode) ? Palette.light() : Palette.dark();
    }

    /**
     * The app palette (src/theme/experience-palette.ts) so a widget reads
     * as part of BTB in both themes: ink, muted ink, gold, the soft track,
     * the accent and loss colours, the analytical blue and the ink on accent.
     */
    static final class Palette {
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

        static Palette dark() {
            return new Palette(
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

        static Palette light() {
            return new Palette(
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
    }
}
