import assert from "node:assert/strict";
import { test } from "node:test";
import { isSeriesPreparing, rebuildSeriesSchema } from "./rebuild-schemas";

// The live BFF's answer while it verifies the regime day by day (2026-12-05).
const head = { contractVersion: "btb-rebuild-report.v2", modelRegime: "BTB_RB1_20261018", asOf: "2026-12-05T18:00:00.000Z",
  timeZone: "Europe/Istanbul", accounting: "ONE_HYPOTHETICAL_UNIT_AT_FIRST_QUOTE", actualBetsAssumed: false };

test("a preparing series parses and is told apart from a failed one", () => {
  const preparing = rebuildSeriesSchema.parse({ ...head, availability: "UNAVAILABLE", reason: "SERIES_PREPARING" });
  assert.equal(isSeriesPreparing(preparing), true);
  const failed = rebuildSeriesSchema.parse({ ...head, availability: "UNAVAILABLE", reason: "READ_BYTE_LIMIT" });
  assert.equal(isSeriesPreparing(failed), false);
  assert.equal(isSeriesPreparing(undefined), false);
});
