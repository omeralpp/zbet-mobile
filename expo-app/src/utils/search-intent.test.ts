import assert from "node:assert/strict";
import test from "node:test";
import { intentTarget } from "./search-intent";

const empty = { scope: null, team: null, minStars: null, result: null, day: null };

test("live stars are applied through the Canlı route", () => {
  const target = intentTarget({ ...empty, minStars: 3 });
  assert.equal(target?.href, "/live?scope=STAR&decision=STAR_3_PLUS");
  assert.deepEqual(target?.notApplied, []);
});

test("filters a screen cannot take from its route are named, not dropped", () => {
  const target = intentTarget({ ...empty, scope: "SUPER", result: "WON", day: "YESTERDAY", minStars: 3 });
  assert.equal(target?.href, "/super");
  assert.deepEqual(target?.understood, ["Super kararları", "3+ yıldız", "tutanlar", "dün"]);
  assert.deepEqual(target?.notApplied, ["3+ yıldız", "tutanlar", "dün"]);
});

test("each scope opens a route that exists; a bare team opens none", () => {
  assert.equal(intentTarget({ ...empty, scope: "COUPONS" })?.href, "/super?view=COUPONS");
  assert.equal(intentTarget({ ...empty, scope: "TOTO" })?.href, "/toto");
  assert.equal(intentTarget({ ...empty, scope: "LIVE" })?.href, "/live?scope=LIVE");
  assert.equal(intentTarget({ ...empty, team: "Tottenham" }), null);
  assert.equal(intentTarget(null), null);
});
