import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import type { ConfigContext } from "expo/config";
import resolveAppConfig from "../../app.config";
import {
  btbAdaptiveIconBackground,
  btbAdaptiveIconForegroundPath,
  btbAdaptiveIconMonochromePath,
  btbBrandColors,
  btbBrandMarkPath,
  btbCompactMarkPath,
  btbNotificationIconResource,
  gothamBrandColors,
  gothamCompactMarkPath,
  gothamCompactSvgPath
} from "./brand";

const environmentNames = [
  "EXPO_PUBLIC_USE_MOCKS",
  "EXPO_PUBLIC_MOBILE_AUTH_MODE",
  "EXPO_PUBLIC_MOBILE_PILOT_KEY",
  "EXPO_PUBLIC_SAP_WEB_ALLOWED_HOSTS"
] as const;

function withCleanEnvironment<T>(read: () => T): T {
  const previous = Object.fromEntries(
    environmentNames.map((name) => [name, process.env[name]])
  );
  try {
    for (const name of environmentNames) {
      delete process.env[name];
    }
    return read();
  } finally {
    for (const name of environmentNames) {
      const value = previous[name];
      if (value === undefined) {
        delete process.env[name];
      } else {
        process.env[name] = value;
      }
    }
  }
}

const config = withCleanEnvironment(() =>
  resolveAppConfig({ config: {} } as ConfigContext)
);

const projectPath = (configPath: string) =>
  new URL(`../../${configPath.replace("./", "")}`, import.meta.url);

test("the palette anchors are present in the compact shield artwork", () => {
  const shield = readFileSync(projectPath("./assets/brand/btb-compact.svg"), "utf8");
  const { ink, sky, mint, mintLight, ice } = btbBrandColors;
  for (const color of [ink, sky, mint, mintLight, ice]) assert.ok(shield.includes(color), color);
});

test("the Gotham shield is the accepted shield in the Gotham colours", () => {
  // Owner, 2026-12-10: the logo itself stays; only its colours follow Gotham
  // and the bat emblem. Every shape of the accepted shield is kept verbatim.
  const shield = readFileSync(projectPath(gothamCompactSvgPath), "utf8");
  const accepted = readFileSync(projectPath("./assets/brand/btb-compact.svg"), "utf8");
  const shapes = (svg: string) => [...svg.matchAll(/\s(?:d|cx|cy|r)="([^"]+)"/g)].map(match => match[1]);
  assert.deepEqual(shapes(shield), shapes(accepted));
  const { night, bone, cape, capeLight, signal } = gothamBrandColors;
  for (const color of [night, bone, cape, capeLight, signal]) assert.ok(shield.includes(color), color);
  for (const color of Object.values(btbBrandColors)) assert.ok(!shield.includes(color), color);
  assert.ok(existsSync(projectPath(gothamCompactMarkPath)), gothamCompactMarkPath);
});

test("the app icon and favicon use the compact mark and Android has its padded foreground", () => {
  assert.equal(config.icon, btbCompactMarkPath);
  assert.equal(config.web?.favicon, btbCompactMarkPath);
  assert.notEqual(btbBrandMarkPath, btbCompactMarkPath);
  assert.notEqual(btbAdaptiveIconForegroundPath, btbCompactMarkPath);
  assert.equal(
    config.android?.adaptiveIcon?.foregroundImage,
    btbAdaptiveIconForegroundPath
  );
  assert.equal(config.android?.adaptiveIcon?.monochromeImage, btbAdaptiveIconMonochromePath);
  assert.equal(
    config.android?.adaptiveIcon?.backgroundColor,
    btbAdaptiveIconBackground
  );
});

test("every brand path the config declares is a file that exists", () => {
  for (const declared of [btbBrandMarkPath, btbCompactMarkPath, btbAdaptiveIconForegroundPath, btbAdaptiveIconMonochromePath]) {
    assert.ok(
      existsSync(projectPath(declared)),
      `${declared} yok — marka sözleşmesi var olmayan bir dosyayı bildiriyor`
    );
  }
});

test("the notification small icon stays a vector the system can mask", () => {
  // Android draws this one as an alpha mask and throws the colour away, so an
  // opaque raster arrives as a filled square. The vector is the answer, and it
  // has to stay registered for both the Firebase and the Expo metadata key.
  const manifest = readFileSync(
    new URL(
      "../../modules/btb-widget/android/src/main/AndroidManifest.xml",
      import.meta.url
    ),
    "utf8"
  );
  for (const key of [
    "com.google.firebase.messaging.default_notification_icon",
    "expo.modules.notifications.default_notification_icon"
  ]) {
    assert.ok(manifest.includes(key), `${key} bildirilmiyor`);
  }
  assert.ok(manifest.includes(btbNotificationIconResource));

  // The plugin used to be the other place a raster could claim this role.
  const notifications = config.plugins?.find(
    (plugin) => Array.isArray(plugin) && plugin[0] === "expo-notifications"
  );
  assert.ok(Array.isArray(notifications));
  assert.ok(
    !Object.hasOwn(notifications[1] as object, "icon"),
    "expo-notifications bir raster ikon bildiriyor"
  );
});

test("no second copy of the mark is shipped beside the canonical one", () => {
  // `assets/notification-icon.png` was a byte-identical copy of the mark that
  // nothing referenced, and it read as though it were the notification icon.
  assert.ok(!existsSync(projectPath("./assets/notification-icon.png")));
  assert.ok(!existsSync(projectPath("./assets/icon.png")));
});
