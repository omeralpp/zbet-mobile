import assert from "node:assert/strict";
import { test } from "node:test";
import type { DailyCouponWindow } from "@/src/api/daily-coupons-schema";
import type { RebuildCohortsReport } from "@/src/api/rebuild-schemas";
import type { TotoProgram } from "@/src/api/schemas";
import { buildTodayFeed, feedSummary, feedTime, filterFeedOutcome } from "./today-feed";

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
  assert.deepEqual(feedSummary(items), { decisions: 2, wins: 1, losses: 0, pending: 1, coupons: 0, couponResults: 0 });
  assert.equal(feedTime("2026-12-05T15:30:00.000Z"), "18:30");
});

test("a 21:30Z publication belongs to the next Istanbul day", () => {
  const items = buildTodayFeed({ today: "2026-12-05", coupons: undefined, programs: undefined,
    report: report([decision("D".repeat(32), "2026-12-04T21:30:00.000Z", "PENDING")]) });
  assert.equal(items.length, 1);
});

test("a Super result from a prior publication enters at the confirmed settlement time", () => {
  const prior = { ...decision("E".repeat(32), "2026-12-04T20:00:00Z", "LOSS"), settledAt: "2026-12-04T21:10:00Z",
    match: { finalScore: { home: 1, away: 2 } } };
  const items = buildTodayFeed({ today: "2026-12-05", coupons: undefined, programs: undefined, report: report([prior]) });
  assert.equal(items[0]?.at, prior.settledAt);
  assert.match(items[0]?.detail ?? "", /MS 1–2/);
  assert.equal(filterFeedOutcome(items, "HIT").length, 0);
  assert.equal(filterFeedOutcome(items, "MISS").length, 1);
});

test("coupons add a publication and, once settled, a result", () => {
  const coupons = { status: "AVAILABLE", bettingDate: "2026-12-05", publication: { publishedAt: "2026-12-05T08:00:00.000Z" },
    tiers: [
      { tier: "BANKO", status: "AVAILABLE", totalOdds: 1.85, legs: [{}, {}], settlement: "WON", settlementUpdatedAt: "2026-12-05T20:00:00.000Z", settlementRevision: 1 },
      { tier: "DENGELI", status: "AVAILABLE", totalOdds: 3.08, legs: [{}, {}], settlement: "PENDING" },
      { tier: "RISKLI", status: "NO_QUALIFYING_COUPON", totalOdds: null, legs: [], settlement: null }
    ] } as unknown as DailyCouponWindow["entries"][number];
  const items = buildTodayFeed({ today: "2026-12-05", coupons: [coupons], programs: undefined, report: undefined });
  assert.deepEqual(items.map((i) => [i.kind, i.title, i.status?.label ?? null]), [
    ["COUPON_RESULT", "Banko kuponu sonuçlandı", "KAZANDI"],
    ["COUPON", "Banko kuponu yayımlandı", null],
    ["COUPON", "Dengeli kuponu yayımlandı", null]
  ]);
  assert.equal(items[1]?.detail, "2 maç · toplam oran 1,85");
  assert.equal(feedSummary(items).couponResults, 1);
  assert.equal(buildTodayFeed({ today: "2026-12-06", coupons: [coupons], programs: undefined, report: undefined }).length, 0);
});

test("older coupon results enter on their Istanbul update day and link to their publication date", () => {
  const coupon = (bettingDate: string, settlementUpdatedAt: string, settlementRevision: number) => ({
    bettingDate, status: "AVAILABLE", publication: { publishedAt: `${bettingDate}T09:00:00.000Z` },
    tiers: [{ tier: "BANKO", status: "AVAILABLE", totalOdds: 1.85, legs: [{}], settlement: "WON", settlementUpdatedAt, settlementRevision }]
  }) as unknown as DailyCouponWindow["entries"][number];
  const items = buildTodayFeed({ today: "2026-12-05", report: undefined, programs: undefined, coupons: [
    coupon("2026-12-04", "2026-12-04T21:30:00.000Z", 2),
    coupon("2026-12-03", "2026-12-05T00:15:00+03:00", 1),
    coupon("2026-12-02", "2026-12-04T23:59:00+03:00", 1),
    coupon("2026-12-01", "2026-12-05T21:00:00.000Z", 1)
  ] });
  assert.deepEqual(items.map(({ id, title, href }) => [id, title, href.params?.couponDate]), [
    ["cr:2026-12-04:BANKO:2", "Banko kuponunun sonucu güncellendi", "2026-12-04"],
    ["cr:2026-12-03:BANKO:1", "Banko kuponu sonuçlandı", "2026-12-03"]
  ]);
});

test("a Toto program changed today shows its state and hits", () => {
  const programs = [
    { gcNo: 351, version: 2, weekText: "2026 / 49. Hafta", status: "RESULTED", mainHits: 9, coverageHits: 12, updatedAt: "2026-12-05T18:00:00.000Z", predictions: [] },
    { gcNo: 350, version: 1, weekText: "2026 / 48. Hafta", status: "RESULTED", mainHits: 8, coverageHits: 10, updatedAt: "2026-11-28T18:00:00.000Z", predictions: [] }
  ] as unknown as TotoProgram[];
  const items = buildTodayFeed({ today: "2026-12-05", coupons: undefined, report: undefined, programs });
  assert.equal(items.length, 1);
  assert.equal(items[0]?.detail, "2026 / 49. Hafta · ana tahmin 9, kapsam 12");
  assert.equal(items[0]?.status?.label, "SONUÇLANDI");
});

test("result filters show individual Daily legs and keep Toto main hits, coverage and misses distinct", () => {
  const leg = (fixtureId: string, result: string) => ({ fixtureId, home: `Home ${fixtureId}`, away: "Away", selection: "1", result,
    finalScore: result === "PENDING" ? null : { home: 1, away: 0 } });
  const coupons = [{ bettingDate: "2026-12-05", publication: { publishedAt: "2026-12-05T08:00:00Z" }, tiers: [{
    tier: "BANKO", status: "AVAILABLE", totalOdds: 1.85, settlement: "LOST", settlementUpdatedAt: "2026-12-05T11:00:00Z",
    legs: [leg("1", "WON"), leg("2", "LOST"), leg("3", "PENDING"), leg("4", "VOID")]
  }] }] as unknown as DailyCouponWindow["entries"];
  const prediction = (matchNo: number, result: string) => ({ matchNo, result, matchName: `Match ${matchNo}`, actualResult: "1", mainPick: "X",
    coverage: "1X", homeScore: null, awayScore: null });
  const programs = [{ gcNo: 351, version: 2, weekText: "2026 / 49. Hafta", status: "WAITING_RESULT", updatedAt: "2026-12-05T12:00:00Z",
    predictions: [prediction(1, "MAIN_HIT"), prediction(2, "COVERED"), prediction(3, "MISS"), prediction(4, "OPEN"),
      { ...prediction(5, "MAIN_HIT"), live: { provisionalResult: "1" } }] }] as unknown as TotoProgram[];
  const items = buildTodayFeed({ today: "2026-12-05", coupons, programs, report: undefined });
  assert.deepEqual(filterFeedOutcome(items, "HIT").flatMap((item) => item.matches?.map((match) => match.label) ?? []),
    ["ANA İSABET", "KAPSAMDA", "TUTTU"]);
  assert.deepEqual(filterFeedOutcome(items, "MISS").flatMap((item) => item.matches?.map((match) => match.title) ?? []), ["Match 3", "Home 2 – Away"]);
  assert.equal(items.find((item) => item.kind === "COUPON")?.matches, undefined);
});
