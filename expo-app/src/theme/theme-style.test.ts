import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { parseThemeStyle, themeStyle, themeStyleStorageKey } from "./theme-style";

test("the accepted look stays the default; only an explicit choice opens Gotham", () => {
  assert.equal(parseThemeStyle(null), "classic");
  assert.equal(parseThemeStyle(undefined), "classic");
  assert.equal(parseThemeStyle("dark"), "classic");
  assert.equal(parseThemeStyle("gotham"), "gotham");
  assert.equal(themeStyle, "classic");
  assert.equal(themeStyleStorageKey, "btb-mobile-next-style-v1");
});

test("Görünüm offers the Gotham style as a switch on both surfaces", () => {
  const more = readFileSync(new URL("../../app/(tabs)/more.tsx", import.meta.url), "utf8");
  assert.match(more, /title="Gotham teması"/);
  assert.match(more, /applyThemeStyle\(on \? "gotham" : "classic"\)/);
  const ground = readFileSync(new URL("../../public/theme-ground.js", import.meta.url), "utf8");
  assert.match(ground, /btb-mobile-next-style-v1/);
  // Copy stays free of third-party character names.
  assert.doesNotMatch(more, /Batman/);
});

test("Jinx wears the full cowl only in the Gotham style", () => {
  const gothamJinx = readFileSync(new URL("../mascot/JinxAvatar.tsx", import.meta.url), "utf8");
  const classicJinx = readFileSync(new URL("../mascot/JinxAvatarClassic.tsx", import.meta.url), "utf8");
  const gothamBody = gothamJinx.slice(gothamJinx.indexOf("function JinxAvatarGotham"));
  assert.match(gothamBody, /<Cowl fill=/);
  // The cowl sits under the eyes and the mouth, so every blink frame and the smirk stay his.
  assert.ok(gothamBody.indexOf("<Cowl") < gothamBody.indexOf("<Eye"));
  assert.ok(gothamBody.indexOf("<Cowl") < gothamBody.indexOf("M41 68c6 3 13 2 19-2"));
  assert.doesNotMatch(classicJinx, /Cowl|cowl/);
  // Its outline rises to two pointed ears, covers the crown, and drops to a
  // point over the bridge of the nose; two angular openings leave the eyes.
  const cowl = /export const cowlPath =\s*([\s\S]*?);/.exec(gothamJinx)?.[1] ?? "";
  assert.match(cowl, /L27\.5 \.8 /, "left ear tip at the top edge");
  assert.match(cowl, /L72\.5 \.8 /, "right ear tip at the top edge");
  assert.match(cowl, /62 63\.5 50 66\.5 38 63\.5/, "nose bridge point");
  assert.equal((cowl.match(/M/g) ?? []).length, 3, "outline plus two eye openings");
  // BTB's rising line on the cowl, no bat emblem.
  assert.match(gothamBody + gothamJinx, /stroke=\{brand\.signal\}/);
});

test("a browser that refuses storage still loads the default print and style", () => {
  const theme = readFileSync(join(process.cwd(), "src/theme/theme.ts"), "utf8");
  // The `localStorage` global itself can throw, even under `typeof`: only webStorage() touches it.
  const style = readFileSync(join(process.cwd(), "src/theme/theme-style.ts"), "utf8");
  for (const source of [theme, style]) {
    assert.doesNotMatch(source, /typeof localStorage !== "undefined"/);
    assert.doesNotMatch(source.replace(/export function webStorage[\s\S]*?\r?\n\}\r?\n/, ""), /[^.\w]localStorage\./);
  }
  assert.match(style, /export function webStorage\(\)[\s\S]*?try \{\s*return typeof localStorage === "undefined" \? null : localStorage;\s*\} catch \{\s*return "blocked";/);
  const reader = theme.slice(theme.indexOf("function readStoredThemeMode"), theme.indexOf("function readStoredThemeMode") + 700);
  assert.match(reader, /storage === "blocked"\) \{\s*return "dark";/);
  assert.match(readFileSync(join(process.cwd(), "public/theme-ground.js"), "utf8"), /^try \{[\s\S]*\} catch/m);
  // expo-web-browser reads localStorage when the auth module loads.
  assert.match(readFileSync(join(process.cwd(), "src/auth/AuthProvider.tsx"), "utf8"), /try \{\s*WebBrowser\.maybeCompleteAuthSession\(\);\s*\} catch/);
});
