import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { emptySelectionComparison, selectionComparisonSchema, type SelectionComparison } from "@/src/api/selection-comparison-schema";
import { emptySelectionShadow, selectionShadowSchema } from "@/src/api/selection-shadow-schema";
import { mockMatches } from "@/src/api/mock-data";
import type { MatchDetail } from "@/src/api/schemas";
import { currentSelectionComparison, currentShadowForecast, selectionArmStatus, selectionLabReadStatus, selectionReason } from "./selection-lab-view";

const fixture = () => selectionComparisonSchema.parse(JSON.parse(readFileSync(new URL("../../contracts/selection-comparison.test-fixture.json", import.meta.url), "utf8")));
function match(data: SelectionComparison): MatchDetail {
  const state = data.state!;
  return { ...mockMatches[0]!, ...state, key: data.matchKey, status: "LIVE",
    clock: { contractVersion: "match-clock.v1", period: state.period, label: String(state.elapsed) },
    rebuild: { contractVersion: "btb-rebuild.v1", modelRegime: "BTB_RB1_20261018", matchKey: data.matchKey,
      asOf: data.asOf!, availability: "ACTIVE", reason: "TEST_ONLY", current: { decisionId: data.proposals[0]!.selection!.publicationId,
        market: data.proposals[0]!.selection!.market, quote: String(data.proposals[0]!.selection!.quote), stars: 2, consistencyScore: "70", validUntil: data.expiresAt! } } };
}

test("the BFF contract example is accepted and unpublished states never invent selections", () => {
  assert.equal(fixture().proposals[2]!.selection?.market, "Ms1X");
  const empty = selectionComparisonSchema.parse(emptySelectionComparison("2026-11-08:999999:20:00:00"));
  assert.ok(empty.proposals.every(arm => arm.selection === null && arm.probability === null));
  const missing = emptySelectionComparison(empty.matchKey); missing.proposals[0]!.probability = 0.8;
  assert.equal(selectionComparisonSchema.safeParse(missing).success, false);
});

test("strict client refuses unvalidated probabilities, wrong payoffs, duplicates and unsupported markets", () => {
  const changes = [
    (v: SelectionComparison) => { v.proposals[2]!.probabilityValidation = null; },
    (v: SelectionComparison) => { v.proposals[2]!.expectedNet = 0.2; },
    (v: SelectionComparison) => { v.proposals[2]!.trialId = null; },
    (v: SelectionComparison) => { v.proposals[2]!.form!.homeN = 0; },
    (v: SelectionComparison) => { v.proposals[1] = v.proposals[0]!; },
    (v: SelectionComparison) => { v.expiresAt = "2026-11-08T18:02:01.000Z"; }
  ];
  for (const change of changes) { const value = fixture(); change(value); assert.equal(selectionComparisonSchema.safeParse(value).success, false); }
});

test("both surfaces withhold previous data after failure, expiry, key, score, card, period or champion change", () => {
  const data = fixture(), current = match(data), now = Date.parse(data.asOf!);
  assert.equal(currentSelectionComparison(data, current, now), data);
  assert.equal(currentSelectionComparison(data, current, now, true), null);
  assert.equal(currentSelectionComparison(data, current, now-1), null);
  assert.equal(currentSelectionComparison(data, current, now+120000), null);
  for (const changed of [{ ...current, key: "other" }, { ...current, homeScore: 1 }, { ...current, awayScore: 1 },
    { ...current, homeRedCards: 1 }, { ...current, awayRedCards: 1 }, { ...current, elapsed: 61 },
    { ...current, clock: { ...current.clock!, period: "ET" as const } }, { ...current, rebuild: { ...current.rebuild!, current: null, availability: "WAITING_DATA" as const } }])
    assert.equal(currentSelectionComparison(data, changed, now), null);
  assert.equal(currentSelectionComparison(undefined, current, now), null);
  assert.ok(selectionReason("FORM_UNAVAILABLE").includes("takım geçmişi"));
});

test("a failed read is never described as a pending publication (NXT-OBS-248)", () => {
  const pending = { failed: false, loading: false, elapsed: undefined, hasHistory: false, reason: "NOT_PUBLISHED" };
  assert.deepEqual(selectionLabReadStatus(pending), { headline: "Deney yayını yok", note: null });
  assert.deepEqual(selectionLabReadStatus({ ...pending, failed: true }), { headline: "Karşılaştırma alınamadı", note: null });
  assert.equal(selectionLabReadStatus({ ...pending, hasHistory: true }).headline, "C1 geçmişi hazır");
  assert.equal(selectionLabReadStatus({ ...pending, elapsed: 67 }).headline, "Karşılaştırma hazır · 67′");
  assert.equal(selectionLabReadStatus({ ...pending, reason: "FOOTBALL_STATE_CHANGED" }).note, selectionReason("FOOTBALL_STATE_CHANGED"));
  const arm = emptySelectionComparison("2026-11-08:999999:20:00:00").proposals[0]!;
  assert.deepEqual(selectionArmStatus(arm), { headline: "Yayın bekleniyor", note: selectionReason("NOT_PUBLISHED") });
  assert.equal(selectionArmStatus({ status: "ABSTAIN", reason: "NO_SELECTION" }).headline, "Seçim yapmadı");
  assert.equal(selectionArmStatus({ status: "STOPPED", reason: "TRIAL_STOPPED" }).headline, "Deney durduruldu");
});

test("shadow forecasts are separate research data and expire or hide when the match changes", () => {
  const official = fixture(), current = match(official), now = Date.parse(official.asOf!);
  const body = { ...emptySelectionShadow(current.key), availability: "AVAILABLE", reason: "FORECAST_RECORDED",
    modelSha256: "a".repeat(64), sourceSnapshotId: "b".repeat(64), state: official.state,
    asOf: official.asOf, recordedAt: official.asOf, expiresAt: official.expiresAt,
    c2: { home: 0.46, draw: 0.27, away: 0.27 }, c3: { status: "ABSTAIN", reason: "UNCERTAINTY_NOT_REVIEWED" } };
  const shadow = selectionShadowSchema.parse(body);
  assert.equal(currentShadowForecast(shadow, current, now), shadow);
  assert.equal(currentShadowForecast(shadow, { ...current, homeScore: current.homeScore + 1 }, now), null);
  assert.equal(currentShadowForecast(shadow, { ...current, key: "different" }, now), null);
  assert.equal(currentShadowForecast(shadow, current, now + 120000), null);
  assert.equal(selectionShadowSchema.safeParse({ ...body, c3: { status: "SELECTED" } }).success, false);
  assert.equal(selectionShadowSchema.safeParse({ ...body, result: "WIN" }).success, false);
  assert.equal(selectionShadowSchema.safeParse({ ...body, probabilityValidated: true }).success, false);
});
