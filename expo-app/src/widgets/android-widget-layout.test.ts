import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { palettesByStyle } from "../theme/experience-palette";

test("the notification widget shows its shortcuts at its declared default height", async () => {
  const info = await readFile(new URL("../../modules/btb-widget/android/src/main/res/xml/btb_widget_info.xml", import.meta.url), "utf8");
  const provider = await readFile(new URL("../../modules/btb-widget/android/src/main/java/expo/modules/btbwidget/BtbNotificationWidgetProvider.java", import.meta.url), "utf8");
  const minHeight = Number(/android:minHeight="(\d+)dp"/.exec(info)?.[1]);
  const fullMin = Number(/FULL_MIN_DP = (\d+)f;/.exec(provider)?.[1]);
  assert.ok(minHeight > 0 && fullMin > 0);
  assert.ok(fullMin <= minHeight, `FULL needs ${fullMin}dp but the widget is placed at ${minHeight}dp`);
});

test("Performans widgetı yalnız RemoteViews uyumlu layout bileşenleri kullanır", async () => {
  const layoutPath = new URL(
    "../../modules/btb-widget/android/src/main/res/layout/btb_performance_widget.xml",
    import.meta.url
  );
  const layout = await readFile(layoutPath, "utf8");

  assert.doesNotMatch(layout, /<View(?:\s|>)/);
  assert.match(layout, /<LinearLayout/);
  assert.match(layout, /<ImageView/);
  assert.match(layout, /<TextView/);
});

test("iki Android widgetı ortak light dark tema resolverını kullanır", async () => {
  const root = "../../modules/btb-widget/android/src/main/";
  const [theme, module, notification, performance] = await Promise.all([
    readFile(new URL(`${root}java/expo/modules/btbwidget/BtbWidgetTheme.java`, import.meta.url), "utf8"),
    readFile(new URL(`${root}java/expo/modules/btbwidget/BtbWidgetModule.kt`, import.meta.url), "utf8"),
    readFile(new URL(`${root}java/expo/modules/btbwidget/BtbNotificationWidgetProvider.java`, import.meta.url), "utf8"),
    readFile(new URL(`${root}java/expo/modules/btbwidget/BtbPerformanceWidgetProvider.java`, import.meta.url), "utf8")
  ]);

  assert.match(theme, /btb_next_widget_theme/);
  assert.match(theme, /Palette light\(\)/);
  assert.match(theme, /Palette dark\(\)/);
  assert.match(module, /AsyncFunction\("setTheme"\)/);
  assert.match(module, /AsyncFunction\("setStyle"\)/);
  assert.match(theme, /Palette gothamLight\(\)/);
  assert.match(theme, /Palette gothamDark\(\)/);
  assert.match(notification, /BtbWidgetTheme\.resolve/);
  assert.match(performance, /BtbWidgetTheme\.resolve/);
});

test("Android widget surfaces follow the current app palette", async () => {
  const root = "../../modules/btb-widget/android/src/main/res/drawable/";
  for (const [style, mode] of [["classic", "dark"], ["classic", "light"], ["gotham", "dark"], ["gotham", "light"]] as const) {
    const palette = palettesByStyle[style][mode];
    const suffix = (mode === "light" ? "_light" : "") + (style === "gotham" ? "_gotham" : "");
    const roles = { background: palette.surface, primary_button: palette.accent, secondary_button: palette.soft };
    for (const [role, hex] of Object.entries(roles)) {
      const xml = await readFile(new URL(`${root}btb_widget_${role}${suffix}.xml`, import.meta.url), "utf8");
      assert.ok(xml.includes(`android:color="#FF${hex.slice(1)}"`), `${style} ${mode} ${role} ${hex}`);
    }
  }
});

test("both widget previews and live views use the transparent brand shield", async () => {
  const root = "../../modules/btb-widget/android/src/main/";
  const [mark, vector] = await Promise.all([
    readFile(new URL("../../assets/brand/btb-compact.svg", import.meta.url), "utf8"),
    readFile(new URL(`${root}res/drawable/btb_widget_shield.xml`, import.meta.url), "utf8")
  ]);

  for (const path of mark.matchAll(/\bd="([^"]+)"/g)) {
    assert.ok(vector.includes(`android:pathData="${path[1]}"`), path[1]);
  }
  assert.doesNotMatch(vector, /<path[^>]+pathData="M0\b/);
  // The Gotham widget shield is the same shield in the Gotham colours (owner,
  // 2026-12-10: the logo stays), and its own layout shows it.
  const [gothamVector, gothamLayout] = await Promise.all([
    readFile(new URL(`${root}res/drawable/btb_widget_shield_gotham.xml`, import.meta.url), "utf8"),
    readFile(new URL(`${root}res/layout/btb_notification_widget_gotham.xml`, import.meta.url), "utf8")
  ]);
  const pathData = (xml: string) => [...xml.matchAll(/android:pathData="([^"]+)"/g)].map(match => match[1]);
  assert.deepEqual(pathData(gothamVector), pathData(vector));
  for (const color of ["#8EA8DE", "#3A4F82", "#0A0F1A", "#F2C230", "#EDE7DB"]) assert.match(gothamVector, new RegExp(color));
  assert.match(gothamLayout, /android:src="@drawable\/btb_widget_shield_gotham"/);
  for (const [layoutName, providerName] of [
    ["notification", "Notification"],
    ["performance", "Performance"]
  ]) {
    const [layout, provider] = await Promise.all([
      readFile(new URL(`${root}res/layout/btb_${layoutName}_widget.xml`, import.meta.url), "utf8"),
      readFile(new URL(`${root}java/expo/modules/btbwidget/Btb${providerName}WidgetProvider.java`, import.meta.url), "utf8")
    ]);
    assert.match(layout, /android:src="@drawable\/btb_widget_shield"/);
    assert.doesNotMatch(provider, /getApplicationInfo\(\)\.icon/);
  }
});

test("the notification widget offers a layout that fits every declared size", async () => {
  const root = "../../modules/btb-widget/android/src/main/";
  const [info, layout, classicLayout, provider] = await Promise.all([
    readFile(new URL(`${root}res/xml/btb_widget_info.xml`, import.meta.url), "utf8"),
    readFile(new URL(`${root}res/layout/btb_notification_widget_gotham.xml`, import.meta.url), "utf8"),
    readFile(new URL(`${root}res/layout/btb_notification_widget.xml`, import.meta.url), "utf8"),
    readFile(new URL(`${root}java/expo/modules/btbwidget/BtbNotificationWidgetProvider.java`, import.meta.url), "utf8")
  ]);
  const minResize = Number(/android:minResizeHeight="(\d+)dp"/.exec(info)?.[1]);
  // SLIM: 6dp padding each side, then one 22dp line (Codex review 2026-12-09).
  assert.ok(6 * 2 + 22 <= minResize, `slim needs ${6 * 2 + 22}dp, minResizeHeight is ${minResize}dp`);
  assert.match(provider, /int vertical = Math\.round\(6 \* density\)/);
  // Android 12+ chooses per real size and orientation; older versions per orientation.
  assert.match(provider, /new RemoteViews\(sizes\)/);
  assert.match(provider, /new SizeF\(120f, 40f\)/);
  assert.match(provider, /OPTION_APPWIDGET_MIN_HEIGHT/);
  // The file tab carries its own gap, so hiding it frees the space too.
  assert.match(layout, /android:id="@\+id\/btb_widget_header"[\s\S]{0,160}android:layout_marginBottom="6dp"/);
  assert.match(provider, /setViewVisibility\(R\.id\.btb_widget_header, slim \? View\.GONE/);
  assert.match(provider, /setViewVisibility\(R\.id\.btb_widget_actions, tier >= FULL/);
  // Gotham FULL at its 156dp floor keeps the decision to one line; two lines
  // need the FULL_TALL tier. Space under the title at the tier floor:
  // height − 2×12 padding − (20 + 6) file tab − (48 + 8) shortcuts − (22 + 3) title.
  const under = (height: number) => height - 24 - 26 - 56 - 25;
  const tall = Number(/FULL_TALL_MIN_DP = (\d+)f;/.exec(provider)?.[1]);
  const oneLine = 13 * 1.172, twoLines = 2 * 13 * 1.172; // Roboto line height at 13sp
  assert.ok(under(156) >= oneLine * 1.3, "one line fits at 156dp up to 1.3x font");
  assert.ok(under(156) < twoLines, "two lines would clip at 156dp");
  assert.ok(under(tall) >= twoLines * 1.3, `two lines fit from ${tall}dp up to 1.3x font`);
  assert.match(provider, /"setMaxLines", tier == FULL_TALL \? 2 : 1\)/);
  assert.match(provider, /new SizeF\(120f, FULL_TALL_MIN_DP\)/);
  // The classic widget fits the same sizes: its shortcuts and icon can go.
  assert.match(classicLayout, /android:id="@\+id\/btb_widget_actions"/);
  assert.match(provider, /createClassicViews/);
  assert.match(provider, /setViewVisibility\(R\.id\.btb_widget_icon, slim \? View\.GONE/);
  assert.equal((provider.match(/int vertical = Math\.round\(6 \* density\)/g) ?? []).length, 2);
});
