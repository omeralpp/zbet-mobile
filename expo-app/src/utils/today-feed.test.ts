import assert from "node:assert/strict";
import { test } from "node:test";
import type { DailyCoupons } from "@/src/api/daily-coupons-schema";
import type { RebuildCohortsReport } from "@/src/api/rebuild-schemas";
import type { TotoProgram } from "@/src/api/schemas";
import { buildTodayFeed, feedSummary, feedTime } from "./today-feed";

const decision = (decisionId: string, publishedAt: string, state: "WIN" | "LOSS" | "PENDING") => ({
  decisionId, matchKey: `2026-12-05:${decisionId}:20:00:00`, homeTeam: "Ev", awayTeam: "Dep", publishedAt, market: "Ms1", quote: "1.80",
  minute: 30, homeScore: 0, awayScore: 0, stars: 4, result: { state, revision: 1, net: state === "PENDING" ? null : state === "WIN" ? "0.8" : "-1" } });
const report = (recommendations: unknown[]) => ({ availability: "AVAILABLE", recommendations }) as unknown as RebuildCohortsReport;

test("today's decisions, newest first; yesterday's stay out", () => {
  const items = buildTodayFeed({ today: "2026-12-05", coupons: undefined, programs: undefined, report: report([
    decision("A".repeat(32), "2026-12-05T09:00:00.000Z", "WIN"),
    decision("B".repeat(32), "2026-12-05T15:30:00.000Z", "PENDING"),
    decision("C".repeat(32), "2026-12-04T19:00:00.000Z", "LOSS")
  ]) });
  assert.deepEqual(items.map((i) => i.status?.label), ["BEKLİYOR", "KAZANDI"]);
  assert.equal(items[0]?.href.pathname, "/super/[key]");
  assert.deepEqual(feedSummary(items), { decisions: 2, wins: 1, losses: 0, pending: 1, coupons: 0 });
  assert.equal(feedTime("2026-12-05T15:30:00.000Z"), "18:30");
});

test("a 21:30Z publication belongs to the next Istanbul day", () => {
  const items = buildTodayFeed({ today: "2026-12-05", coupons: undefined, programs: undefined,
    report: report([decision("D".repeat(32), "2026-12-04T21:30:00.000Z", "PENDING")]) });
  assert.equal(items.length, 1);
});

test("coupons add a publication and, once settled, a result", () => {
  const coupons = { status: "AVAILABLE", bettingDate: "2026-12-05", publication: { publishedAt: "2026-12-05T08:00:00.000Z" },
    tiers: [
      { tier: "BANKO", status: "AVAILABLE", totalOdds: 1.85, legs: [{}, {}], settlement: "WON", settlementUpdatedAt: "2026-12-05T20:00:00.000Z", settlementRevision: 2 },
      { tier: "DENGELI", status: "AVAILABLE", totalOdds: 3.08, legs: [{}, {}], settlement: "PENDING" },
      { tier: "RISKLI", status: "NO_QUALIFYING_COUPON", totalOdds: null, legs: [], settlement: null }
    ] } as unknown as DailyCoupons;
  const items = buildTodayFeed({ today: "2026-12-05", coupons, programs: undefined, report: undefined });
  assert.deepEqual(items.map((i) => [i.kind, i.title, i.status?.label ?? null]), [
    ["COUPON_RESULT", "Banko kuponu sonuçlandı", "KAZANDI"],
    ["COUPON", "Banko kuponu yayımlandı", null],
    ["COUPON", "Dengeli kuponu yayımlandı", null]
  ]);
  assert.equal(items[1]?.detail, "2 maç · toplam oran 1,85");
  // A coupon of another day never enters today's feed.
  assert.equal(buildTodayFeed({ today: "2026-12-06", coupons, programs: undefined, report: undefined }).length, 0);
});

test("a Toto program changed today shows its state and hits", () => {
  const programs = [
    { gcNo: 351, version: 2, weekText: "2026 / 49. Hafta", status: "RESULTED", mainHits: 9, coverageHits: 12, updatedAt: "2026-12-05T18:00:00.000Z" },
    { gcNo: 350, version: 1, weekText: "2026 / 48. Hafta", status: "RESULTED", mainHits: 8, coverageHits: 10, updatedAt: "2026-11-28T18:00:00.000Z" }
  ] as unknown as TotoProgram[];
  const items = buildTodayFeed({ today: "2026-12-05", coupons: undefined, report: undefined, programs });
  assert.equal(items.length, 1);
  assert.equal(items[0]?.detail, "2026 / 49. Hafta · ana tahmin 9, kapsam 12");
  assert.equal(items[0]?.status?.label, "SONUÇLANDI");
});
