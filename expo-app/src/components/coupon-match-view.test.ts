import assert from "node:assert/strict";
import test from "node:test";
import { countdown, couponTimeline, evidenceBars, formatShare, impliedShare, legEvidence, matchPhase } from "./coupon-match-view";
import type { DailyCouponEvidence } from "@/src/api/daily-coupons-schema";

const evidence: DailyCouponEvidence = { contractVersion: "daily-coupon-evidence.v1", bettingDate: "2026-12-03", status: "AVAILABLE",
  tiers: [{ tier: "BANKO", estimatedProbability: 0.5891, legs: [{ fixtureId: "3348412", archiveMatches: 197, archiveHits: 115, estimatedProbability: 0.5891 }] }] };

test("the owner's Tottenham–Fulham Banko reads 115/197, the model estimate and 1/1.55", () => {
  const leg = legEvidence(evidence, "BANKO", "3348412");
  const bars = evidenceBars({ odds: 1.55 }, leg);
  assert.deepEqual(bars.map((bar) => [bar.key, formatShare(bar.share)]), [["ARCHIVE", "%58,4"], ["ESTIMATE", "%58,9"], ["IMPLIED", "%64,5"]]);
  assert.equal(bars[0]!.detail, "197 benzer maçın 115 tanesi");
  assert.match(bars[1]!.detail, /kalibre edilmiş olasılık değil/);
  assert.equal(leg!.couponEstimate, 0.5891);
});

test("missing evidence leaves only the price row, never a zero bar", () => {
  assert.deepEqual(evidenceBars({ odds: 2 }, null).map((bar) => bar.key), ["IMPLIED"]);
  assert.equal(legEvidence(evidence, "DENGELI", "3348412"), null);
  assert.equal(legEvidence({ ...evidence, status: "UNAVAILABLE", tiers: [] }, "BANKO", "3348412"), null);
  const partial = legEvidence({ ...evidence, tiers: [{ ...evidence.tiers[0]!, legs: [{ fixtureId: "3348412", archiveMatches: null, archiveHits: null, estimatedProbability: null }] }] }, "BANKO", "3348412");
  assert.deepEqual(evidenceBars({ odds: 2 }, partial).map((bar) => bar.key), ["IMPLIED"]);
  assert.equal(formatShare(impliedShare(2)), "%50,0");
});

test("the phase counts down before kickoff, follows live play and settles on the final score", () => {
  const kickoffAt = "2026-12-03T20:00:00Z";
  const before = Date.parse("2026-12-03T17:45:00Z");
  assert.equal(countdown(before, Date.parse(kickoffAt)), "2 sa 15 dk");
  assert.equal(countdown(Date.parse(kickoffAt) - 30_000, Date.parse(kickoffAt)), "1 dk");
  assert.equal(matchPhase({ kickoffAt, finalScore: null, result: null }, undefined, before).kind, "UPCOMING");
  assert.match(matchPhase({ kickoffAt, finalScore: null, result: null }, undefined, before).label, /^2 sa 15 dk sonra · 23:00$/);
  assert.deepEqual(matchPhase({ kickoffAt, finalScore: null, result: "PENDING" }, { status: "LIVE", score: "1–0", label: "Canlı · 38′" }, before),
    { kind: "LIVE", label: "Canlı · 38′" });
  assert.equal(matchPhase({ kickoffAt, finalScore: { home: 2, away: 1 }, result: "WON" }, undefined, before).kind, "FINISHED");
  assert.equal(matchPhase({ kickoffAt, finalScore: null, result: null }, undefined, Date.parse("2026-12-03T21:00:00Z")).kind, "WAITING");
});

test("the timeline closes each step only when it has happened", () => {
  const steps = couponTimeline({ publishedAt: "2026-12-03T09:24:00Z",
    leg: { kickoffAt: "2026-12-03T20:00:00Z", quotedAt: "2026-12-03T09:24:00Z", quoteTimeBasis: "CAPTURE_UPPER_BOUND", result: "PENDING" },
    tier: { settlement: "PENDING" }, now: Date.parse("2026-12-03T12:00:00Z") });
  assert.deepEqual(steps.map((step) => [step.key, step.done]), [["QUOTED", true], ["PUBLISHED", true], ["KICKOFF", false], ["LEG", false], ["COUPON", false]]);
  assert.equal(steps[0]!.label, "Oran kayıt sınırı");
  const settled = couponTimeline({ publishedAt: "2026-12-03T09:24:00Z",
    leg: { kickoffAt: "2026-12-03T20:00:00Z", quotedAt: "2026-12-03T09:24:00Z", result: "WON" },
    tier: { settlement: "WON", settlementUpdatedAt: "2026-12-03T22:10:00Z" }, now: Date.parse("2026-12-03T23:00:00Z") });
  assert.ok(settled.every((step) => step.done));
  assert.equal(settled.at(-1)!.at, "2026-12-03T22:10:00Z");
});
