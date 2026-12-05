import assert from "node:assert/strict";
import { test } from "node:test";
import { featureCounters, modelOutcome } from "./jinx-ai-status";

test("feature counters read in Turkish and skip zeros", () => {
  assert.equal(featureCounters({ model: 3, facts: 1, rejected: 0, refused: 0, pending: 1 }), "model 3 · olgu 1 · yazılıyor 1");
  assert.equal(featureCounters({ requests: 1200, generations: 8, cacheHits: 40 }), "istek 1.200 · üretim 8 · kayıttan 40");
});

test("unknown names and non-numbers never show as code names", () => {
  assert.equal(featureCounters({ generated: 8, agentSeenAt: "2026-12-04", notesGenerated: 5 }), "not 5");
  assert.equal(featureCounters({ model: 0 }), "");
  assert.equal(featureCounters(null), "");
});

test("model outcomes read in Turkish", () => {
  assert.equal(modelOutcome("OK"), "yazdı");
  assert.equal(modelOutcome("TIMEOUT"), "zaman aşımı");
  assert.equal(modelOutcome("SOMETHING_NEW"), "");
  assert.equal(modelOutcome(null), "");
});
