import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";

// NXT-OBS-243: one Bilyoner action, one size and one spelling across the app.
const read = (path: string) => readFile(new URL(path, import.meta.url), "utf8");
const screens = [
  "../screens/MatchDetailView.tsx",
  "../../app/toto/[gcNo]/[version].tsx",
  "../../app/toto/[gcNo]/[version]/match/[matchNo].tsx"
];

test("every Bilyoner button is the shared component", async () => {
  for (const path of screens) {
    const source = await read(path);
    assert.match(source, /<BilyonerButton\b/, path);
    assert.doesNotMatch(source, /styles\.bilyoner(Action|Primary|Secondary)\b/, path);
  }
});

test("Bilyoner takes the front-vowel suffix everywhere", async () => {
  for (const path of [...screens, "./BilyonerButton.tsx", "../web/TotoCouponGrid.tsx"]) {
    const source = await read(path);
    assert.doesNotMatch(source, /Bilyoner(&apos;|')da\b/, path);
  }
});

test("the shared button is the theme turquoise, spans its column like Maç detayına git and announces a link", async () => {
  const source = await read("./BilyonerButton.tsx");
  assert.match(source, /backgroundColor: colors\.teal/);
  assert.match(source, /color: colors\.background/);
  assert.match(source, /minHeight: 56/);
  assert.match(source, /borderRadius: 18/);
  assert.match(source, /alignSelf: "stretch"/);
  assert.match(source, /justifyContent: "center"/);
  assert.match(source, /variant = "primary"/);
  // A link by default; only the betslip fill, which stays in the app, is a button.
  assert.match(source, /role = "link"/);
  assert.match(source, /accessibilityRole=\{role\}/);
  assert.match(source, /label = "Bilyoner'de aç"/);
});

test("match detail offers its Bilyoner page with or without a selection, the fill only for a playable one", async () => {
  // NXT-OBS-266 (owner 2026-12-03): "seçim yoksa bile bilyoner'e git butonu gelsin".
  const source = await read("../screens/MatchDetailView.tsx");
  assert.match(source, /\n\s*<BilyonerButton hint="Maçın Bilyoner sayfasını açar"/);
  assert.doesNotMatch(source, /hero\?\.playable \? <BilyonerButton/);
  assert.match(source, /allowFill = Boolean\(hero\?\.playable && !linkedEarlier && !scoreStatus && currentScore\)/);
  assert.match(source, /allowFill \? [^\n]*<BetslipFillPanel/);
});

test("no screen asks for a separate outlined or primary Bilyoner form", async () => {
  for (const path of screens) assert.doesNotMatch(await read(path), /primary=\{/, path);
});
