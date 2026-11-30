import assert from "node:assert/strict";
import test from "node:test";
import { buildClientErrorReport, createClientErrorReporter, redactClientText } from "./client-error-report";

test("redaction drops tokens, query strings and line breaks", () => {
  const text = redactClientText("GET /v1/x?key=abc failed\nX-BTB-Pilot-Key abcdefghijklmnopqrstuvwxyz0123456789", 300);
  assert.equal(text.includes("key=abc"), false);
  assert.equal(text.includes("abcdefghijklmnopqrstuvwxyz0123456789"), false);
  assert.equal(text.includes("\n"), false);
});

test("a report names the surface, kind and route path, never the query", () => {
  const report = buildClientErrorReport({ surface: "web", kind: "render", error: new TypeError("x is undefined"), route: "/match/42?tab=jinx", now: Date.parse("2026-11-29T20:00:00Z") });
  assert.deepEqual(report, { surface: "web", kind: "render", name: "TypeError", message: "x is undefined", route: "/match/42", at: "2026-11-29T20:00:00.000Z" });
});

test("non-Error values are described, and an empty message sends nothing", () => {
  assert.equal(buildClientErrorReport({ surface: "android", kind: "promise", error: { code: 7 } })?.message, '{"code":7}');
  assert.equal(buildClientErrorReport({ surface: "android", kind: "promise", error: "" }), null);
});

test("the reporter deduplicates, rate-limits and never throws", async () => {
  let clock = 0;
  const sent: string[] = [];
  const report = createClientErrorReporter({ send: async (r) => { sent.push(r.message); }, now: () => clock, maxPerMinute: 2, dedupeMs: 60_000 });
  const make = (message: string) => buildClientErrorReport({ surface: "android", kind: "unhandled", error: new Error(message), now: clock });
  assert.equal(report(make("a")), true);
  assert.equal(report(make("a")), false);
  assert.equal(report(make("b")), true);
  assert.equal(report(make("c")), false);
  clock += 61_000;
  assert.equal(report(make("c")), true);
  assert.equal(report(make("a")), true);
  const failing = createClientErrorReporter({ send: async () => { throw new Error("offline"); } });
  assert.equal(failing(make("d")), true);
  const throwing = createClientErrorReporter({ send: () => { throw new Error("sync"); } });
  assert.doesNotThrow(() => throwing(make("e")));
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.deepEqual(sent, ["a", "b", "c", "a"]);
});
