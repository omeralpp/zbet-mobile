import assert from "node:assert/strict";
import test from "node:test";
import { betslipFillSchema, type BetslipFill } from "@/src/api/betslip-fill-schema";
import { dailyCouponsSchema } from "@/src/api/daily-coupons-schema";
import { mockBetslipLegs, mockCreateBetslipFill, mockGetBetslipFill } from "@/src/api/mock-betslip-fill";
import { mockDailyCoupons } from "@/src/api/mock-daily-coupons";
import { canFillOnBilyoner, fillSummary, filledCount, inAppFill, isFillActive, legFillLabel, observedTotalOdds, parseInAppFillMessage } from "./betslip-fill-view";

const today = "2026-12-01";
const addedLeg = { fixtureId: "1", home: "A", away: "B", market: "Maç Sonucu", selection: "1", odds: 1.85, status: "ADDED" as const, observedOdds: 1.85 };
const changedLeg = { fixtureId: "2", home: "C", away: "D", market: "Alt/Üst 2,5", selection: "Üst", odds: 1.54, status: "ODDS_CHANGED" as const, observedOdds: 1.5 };

function fill(overrides: Partial<BetslipFill> = {}): BetslipFill {
  return betslipFillSchema.parse({
    contractVersion: "betslip-fill.v1", id: "0b6f5e7a-1c2d-4e3f-a456-7890abcdef12", state: "READY", reason: null,
    bettingDate: today, tier: "DENGELI", totalOdds: 2.85, createdAt: `${today}T12:00:00+03:00`, expiresAt: `${today}T12:02:00+03:00`,
    agentOnline: true,
    legs: [addedLeg, changedLeg],
    ...overrides
  });
}

test("only today's open coupon before its first kickoff can be filled", () => {
  const day = dailyCouponsSchema.parse(mockDailyCoupons(today, today));
  assert.equal(day.status, "AVAILABLE");
  if (day.status !== "AVAILABLE") return;
  const open = day.tiers.find((tier) => tier.status === "AVAILABLE" && tier.settlement === "PENDING");
  assert.ok(open && open.status === "AVAILABLE");
  if (!open || open.status !== "AVAILABLE") return;
  const firstKickoff = Math.min(...open.legs.map((leg) => Date.parse(leg.kickoffAt)));
  const closes = open.expiresAt ? Math.min(firstKickoff, Date.parse(open.expiresAt)) : firstKickoff;
  assert.equal(canFillOnBilyoner(open, today, today, closes - 60_000), true);
  assert.equal(canFillOnBilyoner(open, today, today, closes), false);
  assert.equal(canFillOnBilyoner({ ...open, expiresAt: null }, today, today, firstKickoff), false);
  assert.equal(canFillOnBilyoner(open, "2026-11-30", today, closes - 60_000), false);
  assert.equal(canFillOnBilyoner({ ...open, settlement: "LOST" }, today, today, closes - 60_000), false);
});

test("a ready fill tells the owner to play on Bilyoner and flags moved prices", () => {
  const summary = fillSummary(fill());
  assert.equal(summary.title, "Kupon hazır · 2/2");
  assert.equal(summary.tone, "warning");
  assert.match(summary.message, /oranlar değişti/);
  assert.match(summary.message, /oynamayı sen onayla/);
  assert.equal(observedTotalOdds(fill()), 2.78);
  assert.equal(filledCount(fill()), 2);
  assert.equal(isFillActive(fill()), false);
});

test("offline, partial and failed fills explain what to do next", () => {
  assert.equal(fillSummary(fill({ state: "EXPIRED", agentOnline: false })).title, "Bilgisayar çevrimdışı");
  assert.equal(fillSummary(fill({ state: "QUEUED", agentOnline: false })).tone, "warning");
  const partial = fill({ state: "PARTIAL", legs: [addedLeg, { ...changedLeg, status: "NOT_FOUND", observedOdds: null }] });
  assert.equal(fillSummary(partial).title, "Kısmen dolduruldu · 1/2");
  assert.equal(observedTotalOdds(partial), null);
  assert.equal(fillSummary(fill({ state: "FAILED", reason: "BETSLIP_NOT_CLEARED", legs: fill().legs.map((leg) => ({ ...leg, status: "PENDING", observedOdds: null })) })).message,
    "Bilyoner kuponundaki eski maçlar silinemedi; hiçbir maç eklenmedi.");
  assert.match(fillSummary(fill({ reason: "NOT_SIGNED_IN" })).message, /giriş yap/);
  assert.deepEqual(legFillLabel({ ...addedLeg, status: "SUSPENDED" }), { label: "Bahis kapalı", tone: "negative" });
});

test("in-app fill messages update only the coupon's own legs", () => {
  const day = dailyCouponsSchema.parse(mockDailyCoupons(today, today));
  if (day.status !== "AVAILABLE") throw new Error("mock day unavailable");
  const tier = day.tiers.find((item) => item.status === "AVAILABLE");
  if (!tier) throw new Error("mock tier unavailable");
  const legs = mockBetslipLegs(day, tier.tier, Date.parse(`${today}T12:00:00+03:00`));
  const first = legs.legs[0];
  if (!first) throw new Error("mock legs empty");
  const progress = parseInAppFillMessage(JSON.stringify({ type: "progress", reason: "NOT_SIGNED_IN",
    legs: [{ bilyonerOddId: first.bilyonerOddId, status: "ODDS_CHANGED", observedOdds: "9.99" }] }), legs);
  assert.ok(progress);
  assert.equal(progress.state, "FILLING");
  const view = inAppFill(legs, progress.state, progress.reason, progress.results, 0);
  assert.equal(betslipFillSchema.parse(view).legs[0]?.status, "ODDS_CHANGED");
  assert.equal(view.legs[0]?.observedOdds, 9.99);
  assert.equal(view.legs[1]?.status ?? "PENDING", "PENDING");
  assert.equal(fillSummary(view).title, `Dolduruluyor · 1/${legs.legs.length}`);
  assert.equal(parseInAppFillMessage("not json", legs), null);
  assert.equal(parseInAppFillMessage(JSON.stringify({ type: "done", state: "PLACED", legs: [] }), legs), null);
  assert.equal(parseInAppFillMessage(JSON.stringify({ type: "done", state: "READY", legs: [{ bilyonerOddId: "1:2:3", status: "ADDED" }] }), legs), null);
  assert.equal(parseInAppFillMessage(JSON.stringify({ type: "done", state: "READY", reason: "WHATEVER", legs: [] }), legs), null);
});

test("the preview fill walks from queued to ready one leg at a time", () => {
  const day = dailyCouponsSchema.parse(mockDailyCoupons(today, today));
  if (day.status !== "AVAILABLE") throw new Error("mock day unavailable");
  const tier = day.tiers.find((item) => item.status === "AVAILABLE");
  if (!tier) throw new Error("mock tier unavailable");
  const start = Date.parse(`${today}T12:00:00+03:00`);
  const created = mockCreateBetslipFill(day, tier.tier, start);
  assert.equal(created.state, "QUEUED");
  assert.equal(mockGetBetslipFill(created.id, start + 500).state, "QUEUED");
  const done = mockGetBetslipFill(created.id, start + 60_000);
  assert.equal(betslipFillSchema.parse(done).state, "READY");
  assert.equal(filledCount(done), done.legs.length);
  const second = mockCreateBetslipFill(day, tier.tier, start + 61_000);
  assert.equal(mockGetBetslipFill(created.id, start + 62_000).state, "READY", "a finished fill stays finished");
  assert.equal(mockGetBetslipFill(second.id, start + 61_100).state, "QUEUED");
});
