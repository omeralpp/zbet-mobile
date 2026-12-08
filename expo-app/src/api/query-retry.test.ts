import assert from "node:assert/strict";
import test from "node:test";
import { MobileApiError } from "./mobile-api";
import { shouldRetryQuery } from "./query-retry";

test("a missing record, a closed session or a refused access is not retried", () => {
  for (const status of [401, 403, 404]) assert.equal(shouldRetryQuery(0, new MobileApiError("x", status)), false, String(status));
  assert.equal(shouldRetryQuery(0, new MobileApiError("x", undefined, "EDGE_SESSION_EXPIRED")), false);
});

test("transient failures keep the two extra attempts", () => {
  for (const error of [new MobileApiError("x", 503), new MobileApiError("x", 408), { offline: true }, new Error("boom")]) {
    assert.equal(shouldRetryQuery(0, error), true);
    assert.equal(shouldRetryQuery(1, error), true);
    assert.equal(shouldRetryQuery(2, error), false);
  }
});
