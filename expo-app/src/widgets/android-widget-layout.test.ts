import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { experiencePalettes } from "../theme/experience-palette";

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
  assert.match(notification, /BtbWidgetTheme\.resolve/);
  assert.match(performance, /BtbWidgetTheme\.resolve/);
});

test("Android widget surfaces follow the current app palette", async () => {
  const root = "../../modules/btb-widget/android/src/main/res/drawable/";
  for (const mode of ["dark", "light"] as const) {
    const palette = experiencePalettes[mode];
    const suffix = mode === "light" ? "_light" : "";
    const roles = { background: palette.surface, primary_button: palette.accent, secondary_button: palette.soft };
    for (const [role, hex] of Object.entries(roles)) {
      const xml = await readFile(new URL(`${root}btb_widget_${role}${suffix}.xml`, import.meta.url), "utf8");
      assert.ok(xml.includes(`android:color="#FF${hex.slice(1)}"`), `${mode} ${role} ${hex}`);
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
