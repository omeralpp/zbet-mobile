import assert from "node:assert/strict";
import test from "node:test";
import { jinxAiStatusSchema, jinxAiStatusV2Schema, jinxAskSchema, jinxFlagSchema, jinxInsightSchema } from "./jinx-insights-schema";
import { mockJinxAiStatus, mockJinxAsk, mockJinxDailyBrief, mockJinxDecisionReview, mockJinxLiveMoment, mockJinxMatchDossier,
  mockJinxWeeklyMemo } from "./mock-jinx-insights";

/* Owner 2026-12-04 (Jinx review items 3-8): the client contract for the analyst kinds, `pending`, Ask v2 and ai-status v2. */

test("the four analyst kinds parse and keep the v1 insight contract", () => {
  for (const reading of [mockJinxMatchDossier("k"), mockJinxWeeklyMemo(), mockJinxDecisionReview("k", "D"), mockJinxLiveMoment("k")]) {
    const parsed = jinxInsightSchema.parse(reading);
    assert.equal(parsed.contractVersion, "btb-jinx-insight.v1");
    for (const line of parsed.lines) for (const id of line.facts) assert.ok(parsed.facts.some((fact) => fact.id === id), `${parsed.kind} cites ${id}`);
  }
});

test("pending is only ever true, and facts are shown meanwhile", () => {
  const facts = { ...mockJinxDailyBrief(), source: "FACTS" as const, model: null, generatedAt: null, pending: true as const };
  assert.equal(jinxInsightSchema.parse(facts).pending, true);
  assert.equal(jinxInsightSchema.safeParse({ ...facts, pending: false }).success, false);
  assert.equal(jinxInsightSchema.parse(mockJinxDailyBrief()).pending, undefined);
});

test("an unknown insight kind or extra field is refused", () => {
  assert.equal(jinxInsightSchema.safeParse({ ...mockJinxWeeklyMemo(), kind: "OUTLOOK" }).success, false);
  assert.equal(jinxInsightSchema.safeParse({ ...mockJinxWeeklyMemo(), score: 1 }).success, false);
});

test("Ask v2 accepts the wider tools", () => {
  const answer = mockJinxAsk("Son formu nasıl?", { question: "Örnek Ev maçı ne zaman?", answer: "Bugün 20:30." });
  assert.deepEqual(jinxAskSchema.parse(answer).tools, ["TEAM_FORM"]);
  assert.equal(jinxAskSchema.safeParse({ ...answer, tools: ["ODDS_FEED"] }).success, false);
});

test("ai-status v2 carries the ledger, timeouts and quota zone; v1 stays separate", () => {
  const status = jinxAiStatusV2Schema.parse(mockJinxAiStatus());
  assert.equal(status.quotaTimeZone, "America/Los_Angeles");
  assert.equal(status.ledger?.timeZone, "Europe/Istanbul");
  assert.ok(status.models.every((model) => Number.isInteger(model.timeoutsToday)));
  assert.equal(jinxAiStatusSchema.safeParse(mockJinxAiStatus()).success, false);
  assert.equal(jinxAiStatusV2Schema.safeParse({ ...mockJinxAiStatus(), ledger: null }).success, true);
});

test("the flag answer is a count receipt only", () => {
  assert.deepEqual(jinxFlagSchema.parse({ contractVersion: "btb-jinx-flag.v1", recorded: true }), { contractVersion: "btb-jinx-flag.v1", recorded: true });
  assert.equal(jinxFlagSchema.safeParse({ contractVersion: "btb-jinx-flag.v1", recorded: true, text: "x" }).success, false);
});
