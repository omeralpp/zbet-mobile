import assert from "node:assert/strict";
import { test } from "node:test";
import { fitTeamNameSize, widestWordEm, wordEm } from "./team-name-fit";

const sizes = { maxSize: 15, minSize: 11 };

test("glyph widths add up to the measured Manrope 800 words", () => {
  // Whole-word canvas measurements at 100 px, 2026-12-05.
  for (const [word, measured] of [["Grenoble", 4.517], ["Guingamp", 5.056], ["Midtjylland", 5.522]] as const) {
    assert.ok(Math.abs(wordEm(word) - measured) / measured < 0.015, `${word}: ${wordEm(word)} vs ${measured}`);
  }
});

test("the widest word decides, not the whole name", () => {
  assert.equal(widestWordEm("Real Madrid"), wordEm("Madrid"));
  assert.equal(widestWordEm("  Fenerbahçe  "), wordEm("Fenerbahçe"));
  assert.equal(widestWordEm(""), 0);
});

test("a name whose words fit keeps the full size", () => {
  assert.equal(fitTeamNameSize("Lyon", 64, sizes), 15);
  assert.equal(fitTeamNameSize("Brondby", 79, sizes), 15);
});

test("the 2026-12-05 emulator names shrink until the word fits a 64 dp column", () => {
  // Grenoble/Guingamp broke mid-word at 15 in the coupon match hero.
  for (const name of ["Grenoble", "Guingamp"]) {
    const size = fitTeamNameSize(name, 64, sizes);
    assert.ok(size < 15 && size >= 11, `${name}: ${size}`);
    assert.ok(wordEm(name) * size <= 64, `${name} at ${size} overflows`);
  }
});

test("a narrow-letter name shrinks less than a wide one", () => {
  // Midtjylland fits a 79 px web column at 14; a flat per-letter estimate gave 11.
  assert.equal(fitTeamNameSize("Midtjylland", 79, sizes), 13);
});

test("the size never drops below the readable minimum", () => {
  assert.equal(fitTeamNameSize("Borussiamönchengladbach", 64, sizes), 11);
});

test("an unmeasured column keeps the full size", () => {
  assert.equal(fitTeamNameSize("Grenoble", 0, sizes), 15);
  assert.equal(fitTeamNameSize("Grenoble", Number.NaN, sizes), 15);
});
