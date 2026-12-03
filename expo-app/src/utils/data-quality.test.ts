import assert from "node:assert/strict";
import test from "node:test";
import { couponLegDataQuality, matchDataQuality } from "./data-quality";

const kinds = (issues: { kind: string }[]) => issues.map((issue) => issue.kind);
const openSelection = { result: "PENDING", closed: false, decided: false, currentQuote: true };

test("a live match with every source in order shows no notice", () => {
  assert.deepEqual(matchDataQuality({ status: "LIVE", isRebuild: true, statistics: { availability: "AVAILABLE" },
    selection: openSelection, liveContext: { availability: "OK" } }), []);
});

test("a match that has not started never warns", () => {
  assert.deepEqual(matchDataQuality({ status: "NOT_STARTED", isRebuild: true, statistics: undefined,
    selection: { ...openSelection, currentQuote: false }, liveContext: { availability: "FAILED" }, liveContextFailed: true }), []);
});

test("statistics: failed, partial and not yet arrived read differently; loading says nothing", () => {
  assert.match(matchDataQuality({ status: "LIVE", isRebuild: true, statisticsFailed: true })[0]!.text, /alınamıyor/);
  assert.match(matchDataQuality({ status: "FINISHED", isRebuild: true, statistics: { availability: "PARTIAL" } })[0]!.text, /eksik/);
  assert.match(matchDataQuality({ status: "HALF_TIME", isRebuild: true, statistics: { availability: "NOT_STARTED" } })[0]!.text, /henüz/);
  assert.deepEqual(matchDataQuality({ status: "LIVE", isRebuild: true, statisticsLoading: true }), []);
  // Outside RB1 there are no verified statistics to miss.
  assert.deepEqual(matchDataQuality({ status: "LIVE", isRebuild: false }), []);
});

test("odds: a closed market and an unconfirmed quote are separate; a decided market is not stale", () => {
  const base = { status: "LIVE", isRebuild: false };
  assert.match(matchDataQuality({ ...base, selection: { ...openSelection, closed: true, currentQuote: false } })[0]!.text, /kapalı/);
  assert.match(matchDataQuality({ ...base, selection: { ...openSelection, currentQuote: false } })[0]!.text, /doğrulanamadı/);
  assert.deepEqual(matchDataQuality({ ...base, selection: { ...openSelection, decided: true, currentQuote: false } }), []);
  assert.deepEqual(matchDataQuality({ ...base, selection: { ...openSelection, result: "WIN", currentQuote: false } }), []);
});

test("a finished match with an unsettled decision says the result is not processed yet", () => {
  for (const result of ["PENDING", "UNRESOLVED"]) {
    assert.deepEqual(kinds(matchDataQuality({ status: "FINISHED", isRebuild: false, selection: { ...openSelection, result } })), ["SETTLEMENT"]);
  }
  assert.deepEqual(matchDataQuality({ status: "FINISHED", isRebuild: false, selection: { ...openSelection, result: "LOSS" } }), []);
});

test("live context: failed, degraded and stale are reported once, in that order of severity", () => {
  const live = { status: "LIVE", isRebuild: false };
  assert.match(matchDataQuality({ ...live, liveContextFailed: true })[0]!.text, /alınamadı/);
  assert.match(matchDataQuality({ ...live, liveContext: { availability: "DEGRADED", stale: true } })[0]!.text, /eksik/);
  assert.match(matchDataQuality({ ...live, liveContext: { availability: "OK", refreshFailed: true } })[0]!.text, /güncel olmayabilir/);
  // UNAVAILABLE means no feed for this match, which the timeline already says.
  assert.deepEqual(matchDataQuality({ ...live, liveContext: { availability: "UNAVAILABLE", stale: true, refreshFailed: true } }), []);
});

const leg = { open: false, awaitingLiveScore: false, result: null, finalScore: false } as const;

test("coupon leg: latest price states while the coupon is open", () => {
  assert.deepEqual(couponLegDataQuality({ ...leg, open: true, latestOdds: { state: "OPEN" } }), []);
  assert.match(couponLegDataQuality({ ...leg, open: true, latestOdds: { state: "SUSPENDED" } })[0]!.text, /kapalı/);
  assert.match(couponLegDataQuality({ ...leg, open: true, latestOdds: { state: "NOT_OFFERED" } })[0]!.text, /sunulmuyor/);
  assert.match(couponLegDataQuality({ ...leg, open: true, latestOddsFailed: true })[0]!.text, /yayınlanan oran/);
  assert.deepEqual(couponLegDataQuality({ ...leg, open: true, latestOddsLoading: true }), []);
  // After the first kickoff no latest price is shown, so none is missing.
  assert.deepEqual(couponLegDataQuality({ ...leg, latestOddsFailed: true }), []);
});

test("coupon leg: live score failure and unsettled results", () => {
  assert.deepEqual(kinds(couponLegDataQuality({ ...leg, awaitingLiveScore: true, liveFailed: true })), ["LIVE_CONTEXT"]);
  assert.match(couponLegDataQuality({ ...leg, liveStatus: "FINISHED", result: "PENDING" })[0]!.text, /bitti/);
  assert.match(couponLegDataQuality({ ...leg, liveStatus: "NOT_PLAYED", result: null })[0]!.text, /oynanmadı/);
  assert.deepEqual(couponLegDataQuality({ ...leg, finalScore: true, result: "WON" }), []);
});
