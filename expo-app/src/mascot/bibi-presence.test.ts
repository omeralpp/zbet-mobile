import assert from "node:assert/strict";
import test from "node:test";
import { tipsForPath } from "../tutorial/tutorial-state";
import { bibiPresence, hasJinxBrandDock, jinxDockVisible } from "./bibi-presence";

test("each signed-in route keeps the normal Jinx and reserves a tab or detail dock", () => {
  for (const path of ["/", "/live", "/super", "/toto", "/more"]) {
    assert.equal(jinxDockVisible(bibiPresence(path), false, true), true, path);
    assert.equal(hasJinxBrandDock(path), true, path);
  }
  for (const path of ["/match/example", "/super/example", "/toto/373/3", "/toto/373/3/match/1", "/coupon-match/example",
    "/karne", "/today", "/ai", "/adaptations", "/jinx", "/bilyoner-fill", "/daily-coupons", "/+not-found"]) {
    assert.equal(jinxDockVisible(bibiPresence(path), false, true), true, path);
    assert.equal(hasJinxBrandDock(path), false, path);
  }
});

test("detail tutorial routes can still render their tips", () => {
  for (const path of ["/match/example", "/super/example"]) {
    assert.equal(jinxDockVisible(bibiPresence(path), false, true), true);
    assert.ok(tipsForPath(path).length > 0, path);
  }
});

test("hidden and unloaded preferences suppress Jinx, as do non-session routes", () => {
  assert.equal(jinxDockVisible(bibiPresence("/"), true, true), false);
  assert.equal(jinxDockVisible(bibiPresence("/"), false, false), false);
  for (const path of ["/auth", "/sign-in", "/design-lab"]) assert.equal(bibiPresence(path), "NONE");
});
