import assert from "node:assert/strict";
import { test } from "node:test";
import { mockRebuildSeries } from "@/src/api/mock-karne";
import { cumulativeSeries, curveSummary, percent, shortDay, signedUnits, starRows, starVerdictText } from "./karne";

const day = (d: string, net: string, settled = 1) => ({ day: d, recommendations: settled, settled, wins: 0, losses: 0, voids: 0, pending: 0, net, hitRate: null });

test("the curve adds each day to a running total, rounded to cents", () => {
  const points = cumulativeSeries([day("2026-10-18", "0.8"), day("2026-10-19", "-1"), day("2026-10-20", "0", 0), day("2026-10-21", "0.45")]);
  assert.deepEqual(points.map((p) => p.cumulative), [0.8, -0.2, -0.2, 0.25]);
  const summary = curveSummary(points);
  assert.equal(summary.last, 0.25); assert.equal(summary.high, 0.8); assert.equal(summary.low, -0.2);
  assert.equal(summary.bestDay?.day, "2026-10-18"); assert.equal(summary.worstDay?.day, "2026-10-19");
});

test("a day with no settled decision is never the best or worst day", () => {
  const summary = curveSummary(cumulativeSeries([day("2026-10-18", "0", 0)]));
  assert.equal(summary.bestDay, null); assert.equal(summary.worstDay, null); assert.equal(summary.last, 0);
});

const star = (stars: number, settled: number, hitRate: number | null, implied: number | null) =>
  ({ stars, recommendations: settled, settled, wins: 0, losses: 0, voids: 0, pending: 0, net: "0", hitRate, quoted: settled,
    avgQuote: implied ? 1 / implied : null, avgImpliedProbability: implied });

test("the stars are judged against their odds only with enough decisions", () => {
  const rows = starRows([star(1, 0, null, null), star(2, 12, 0.7, 0.5), star(3, 40, 0.5, 0.52), star(4, 40, 0.6, 0.52), star(5, 40, 0.4, 0.52)]);
  assert.deepEqual(rows.map((r) => [r.stars, r.verdict]), [[5, "BELOW"], [4, "ABOVE"], [3, "NEAR"], [2, "THIN"], [1, "NONE"]]);
  assert.equal(starVerdictText.THIN, "Henüz az veri");
});

test("formats read in Turkish", () => {
  assert.equal(percent(0.584), "%58"); assert.equal(percent(null), "—");
  assert.equal(shortDay("2026-10-18"), "18.10");
  assert.equal(signedUnits(3.44), "+3,4"); assert.equal(signedUnits(-1), "−1,0"); assert.equal(signedUnits(0), "0,0");
});

test("the mock series is stable and starts at the regime start", () => {
  const now = new Date("2026-12-05T12:00:00Z");
  const a = mockRebuildSeries(now), b = mockRebuildSeries(now);
  assert.deepEqual(a, b);
  assert.equal(a.availability, "AVAILABLE");
  if (a.availability === "AVAILABLE") {
    assert.equal(a.from, "2026-10-18"); assert.equal(a.days.length, 49);
    assert.equal(a.days.reduce((n, d) => n + d.recommendations, 0), a.overall.recommendations);
  }
});
