import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";

const read = (path: string) => readFile(new URL(path, import.meta.url), "utf8");

test("Maçın yolu precedes the evidence grid and optional Jinx tools", async () => {
  const source = await read("../screens/MatchDetailView.tsx");
  const jinx = source.indexOf("<RebuildJinxCard");
  const card = source.indexOf("<MatchPathCard");
  const evidence = source.indexOf(">Maçın kanıtları<");
  assert.ok(card > 0 && evidence > card && jinx > evidence);
  const nodes = source.slice(source.indexOf("const moduleNodes"), source.indexOf("const moduleItems"));
  assert.ok(!nodes.includes("matchPath: ("));
  assert.ok(!source.includes('{ id: "matchPath", label: "Yol" }'));
  assert.ok(source.includes('collapsed.includes("matchPath")'));
});

test("RB1 binds statistics and pressure history and never draws a legacy pool line", async () => {
  const source = await read("../screens/MatchDetailView.tsx");
  assert.ok(source.includes('rebuildStatisticsQuery(isRebuild ? key : "")'));
  assert.ok(source.includes('rebuildPressureHistoryQuery(isRebuild ? key : "")'));
  assert.ok(!source.includes("<RebuildPressureChart"));
  assert.ok(source.includes("activity: { intervals"));
  assert.ok(source.includes("<RebuildStatisticsPanel"));
  assert.ok(source.includes("const legacyPath = !isRebuild && matchPathEnabled;"));
  assert.ok(source.includes("journeyPoints: legacyPath && journey.data?.matchKey === key ? journey.data.points : []"));
});

test("the new card and panels keep the published type floor and renderable weights", async () => {
  const { minimumFontSize, renderableWeights } = await import("../theme/typography");
  for (const file of ["./MatchPathCard.tsx", "./MatchActivityTrack.tsx", "./RebuildStatisticsPanel.tsx", "./ComparisonRow.tsx"]) {
    const source = await read(file);
    const sizes = [...source.matchAll(/fontSize[:=]\s*\{?\s*(\d+)/g)].map((match) => Number(match[1]));
    assert.deepEqual(sizes.filter((size) => size < minimumFontSize), [], `${file} renders below ${minimumFontSize}pt`);
    const weights = [...source.matchAll(/(?:fontWeight:\s*|Font\()["'](\d+)["']/g)].map((match) => match[1]!);
    assert.deepEqual(weights.filter((weight) => !renderableWeights.includes(weight as never)), [], `${file} uses an unrenderable weight`);
  }
});

test("every mark is a 44 pt target and the chart owns physical input in one gesture", async () => {
  const source = await read("./MatchPathCard.tsx");
  assert.match(source, /mark: \{ position: "absolute", width: 44, height: 44/);
  assert.ok(source.includes("Gesture.Exclusive(pan, tap)"));
  assert.ok(source.includes('accessibilityRole="button"'));
  // Stars stay consistency and evidence quality, never a probability.
  assert.ok(source.includes("kazanma olasılığı değildir"));
});

test("the Android timeline leaves vertical drags to the scroll view without manual cancellation", async () => {
  const source = await read("./MatchPathCard.tsx");
  assert.match(source, /if \(Platform.OS === "android"\) \{[^}]+pan\.activeOffsetX\(\[-12, 12\]\)\.failOffsetY\(\[-8, 8\]\);\s*\} else \{\s*pan\.manualActivation\(true\)/);
  assert.ok(source.includes('touchAction="pan-y"'));
});

test("the section shortcuts stay pinned once the hero scrolls away (NXT-OBS-250)", async () => {
  const view = await read("../screens/MatchDetailView.tsx");
  assert.match(view, /const shortcuts:[^=]*=\s*\[\s*\{ id: "matchPath"/, "Maçın yolu leads the section shortcuts");
  assert.match(view, /fixedHeader=\{compactHeader[\s\S]*?\{sectionNavigation\}/);
  assert.ok(view.includes("{compactHeader ? null : sectionNavigation}"), "only one row of section controls is interactive");
  assert.ok(view.includes("pinnedChipTarget: { minHeight: interaction.minTouchTarget"), "a 32 pt pinned chip keeps a 44 pt target");
});
