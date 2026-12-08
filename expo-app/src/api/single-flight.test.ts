import assert from "node:assert/strict";
import test from "node:test";
import { createSingleFlight } from "./single-flight";

test("a second start while the first request runs is ignored, and the gate reopens after it settles", async () => {
  const once = createSingleFlight();
  let calls = 0;
  let finish: () => void = () => undefined;
  const run = () => { calls += 1; return new Promise<void>((resolve) => { finish = resolve; }); };
  assert.equal(once(run), true);
  assert.equal(once(run), false);
  assert.equal(calls, 1);
  finish();
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.equal(once(run), true);
  assert.equal(calls, 2);
});

test("a failed request reopens the gate for a retry", async () => {
  const once = createSingleFlight();
  assert.equal(once(() => Promise.reject(new Error("offline"))), true);
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.equal(once(() => { throw new Error("sync"); }), true);
  assert.equal(once(() => Promise.resolve()), true);
});
