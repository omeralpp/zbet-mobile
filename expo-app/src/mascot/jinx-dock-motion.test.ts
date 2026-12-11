import assert from "node:assert/strict";
import test from "node:test";
import { createJinxReturnTimer, jinxFlickTarget, jinxTravelDuration, nextJinxTap } from "./jinx-motion";

test("return is exactly three seconds after release and re-drag cancels it", () => {
  const actions = new Map<number, () => void>();
  let serial = 0;
  const schedule = ((callback: () => void, ms: number) => {
    assert.equal(ms, 3000);
    actions.set(++serial, callback);
    return serial;
  }) as typeof setTimeout;
  const clear = ((key: number) => actions.delete(key)) as typeof clearTimeout;
  const timer = createJinxReturnTimer(schedule, clear);
  let launches = 0;
  timer.ready(() => { launches += 1; });
  timer.cancel();
  assert.equal(actions.size, 0);
  timer.ready(() => { launches += 1; });
  assert.equal(launches, 0);
  actions.get(serial)!();
  assert.equal(launches, 1);
});

test("a quick flick hits the first safe edge and reduced motion has no flick", () => {
  const area = { minX: 10, minY: 20, maxX: 240, maxY: 540 };
  assert.equal(jinxFlickTarget({ x: 100, y: 400 }, { x: .3, y: .2 }, area, false), null);
  assert.deepEqual(jinxFlickTarget({ x: 100, y: 400 }, { x: 1, y: 2 }, area, false), { x: 170, y: 540 });
  assert.deepEqual(jinxFlickTarget({ x: 100, y: 400 }, { x: -2, y: 0 }, area, false), { x: 10, y: 400 });
  assert.equal(jinxFlickTarget({ x: 100, y: 400 }, { x: 1, y: 2 }, area, true), null);
  for (const scene of ["arrive", "return", "loop"] as const) {
    assert.ok(jinxTravelDuration(scene, true) < jinxTravelDuration(scene, false));
  }
});

test("five quick taps trigger one loop and a long gap starts a fresh group", () => {
  let previous = null;
  for (const at of [50, 120, 170, 240, 295]) {
    previous = nextJinxTap(previous, at);
    assert.equal(previous.loop, at === 295);
  }
  assert.equal(nextJinxTap(previous, 900).count, 1);
});
