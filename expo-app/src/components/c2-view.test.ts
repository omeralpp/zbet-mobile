import assert from "node:assert/strict";
import test from "node:test";
import { c2VerdictsSchema, c2ReasonLabel, c2UnavailableLabel, unavailableC2Verdicts, type C2Verdicts } from "@/src/api/c2-verdicts-schema";
import { c2Counts, c2Explanation, c2Tone, filterC2, formatEffect, formatProbability, matchC2Records } from "./c2-view";

const stats = (over = {}) => ({ decisions: 0, settled: 0, wins: 0, losses: 0, pending: 0, unresolved: 0, hitRate: null, net: "0.00", roi: null, ...over });
const record = (over = {}) => ({ decisionId: "A".repeat(32), fixtureKey: "2026-12-06:42", homeTeam: "Ev", awayTeam: "Dep", league: "Lig",
  market: "Ms25u", quote: "1.70", minute: 55, period: "2H", homeScore: 1, awayScore: 0, decidedAt: "2026-12-06T10:15:00.123Z",
  verdict: "APPROVE", reason: null, probability: 0.7123, probabilityNeutral: 0.69, formEffect: 0.0223, implied: 0.5882,
  result: { state: "WIN", net: "0.70", finalHome: 2, finalAway: 1 }, ...over });
function body(records: ReturnType<typeof record>[], over = {}): unknown {
  return { contractVersion: "c2-verdicts.v1", asOf: "2026-12-06T12:00:00.000Z", researchOnly: true, championChanged: false,
    window: null, matchKey: "2026-12-06:42:21:45:00", availability: "AVAILABLE", reason: null,
    rule: { contract: "BTB_C2_FORM_FILTER_V1", configSha256: "9".repeat(64), delta: 0.03, horizon: 150 },
    summary: { all: stats({ decisions: records.length }), approve: stats(), veto: stats(), noData: stats(),
      horizon: { target: 150, judged: 1, reached: false } }, records, ...over };
}

test("the BFF C2 contract is accepted and inconsistent payloads are refused", () => {
  const veto = record({ decisionId: "B".repeat(32), verdict: "VETO", formEffect: -0.05, result: { state: "LOSS", net: "-1.00", finalHome: 0, finalAway: 1 } });
  const parsed = c2VerdictsSchema.parse(body([record(), veto]));
  assert.equal(parsed.records.length, 2);
  assert.equal(c2VerdictsSchema.safeParse(body([record({ championChanged: true })])).success, false);
  assert.equal(c2VerdictsSchema.safeParse(body([record()], { championChanged: true })).success, false);
  assert.equal(c2VerdictsSchema.safeParse(body([record({ verdict: "NO_DATA" })])).success, false, "NO_DATA never carries a form effect");
  assert.equal(c2VerdictsSchema.safeParse(body([record({ result: { state: "WIN", net: null, finalHome: null, finalAway: null } })])).success, false);
  assert.equal(c2VerdictsSchema.safeParse(body([record()], { availability: "UNAVAILABLE" })).success, false);
  assert.equal(c2VerdictsSchema.safeParse(unavailableC2Verdicts({ matchKey: "x" })).success, true);
});

test("match verdicts belong to the match, oldest first, and an unavailable read shows none", () => {
  const later = record({ decisionId: "C".repeat(32), decidedAt: "2026-12-06T10:40:00.000Z" });
  const other = record({ decisionId: "D".repeat(32), fixtureKey: "2026-12-06:43" });
  const data = c2VerdictsSchema.parse(body([later, record(), other])) as C2Verdicts;
  assert.deepEqual(matchC2Records(data, "2026-12-06:42:21:45:00").map((r) => r.decisionId), ["A".repeat(32), "C".repeat(32)]);
  assert.deepEqual(matchC2Records(data, "2026-12-06:44:21:45:00"), []);
  assert.deepEqual(matchC2Records(unavailableC2Verdicts({ matchKey: "2026-12-06:42:21:45:00" }), "2026-12-06:42:21:45:00"), []);
});

test("labels, filters and numbers read in Turkish", () => {
  const records = c2VerdictsSchema.parse(body([record(), record({ decisionId: "B".repeat(32), verdict: "VETO", formEffect: -0.05 }),
    record({ decisionId: "C".repeat(32), verdict: "NO_DATA", reason: "NO_TABLE", probability: null, probabilityNeutral: null, formEffect: null })])).records;
  assert.deepEqual(c2Counts(records), { ALL: 3, APPROVE: 1, VETO: 1, NO_DATA: 1 });
  assert.deepEqual(filterC2(records, "VETO").map((r) => r.verdict), ["VETO"]);
  assert.equal(formatProbability(0.7123), "%71,2");
  assert.equal(formatProbability(null), "—");
  assert.equal(formatEffect(0.0223), "+2,2 puan");
  assert.equal(formatEffect(-0.05), "−5,0 puan");
  assert.equal(c2Tone("VETO"), "negative");
  assert.match(c2Explanation(records[1]!, 0.03)!, /3,0 puandan fazla düşürüyor/);
  assert.equal(c2Explanation(records[2]!, 0.03), null);
  assert.equal(c2ReasonLabel("NO_TABLE"), "Bu maçın ligi için puan tablosu yok.");
  assert.equal(c2UnavailableLabel("C2_NOT_STARTED"), "C2 veri toplama işleri henüz başlamadı.");
});
