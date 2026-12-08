import assert from "node:assert/strict";
import test from "node:test";
import { isHorizontalDrag, sliderFraction, sliderIndexAt, sliderKeyIndex } from "./step-slider";

test("slider snaps to the nearest evenly spaced step and clamps outside the track", () => {
  assert.equal(sliderIndexAt(0, 490, 50), 0);
  assert.equal(sliderIndexAt(490, 490, 50), 49);
  assert.equal(sliderIndexAt(-20, 490, 50), 0);
  assert.equal(sliderIndexAt(900, 490, 50), 49);
  assert.equal(sliderIndexAt(104, 490, 50), 10);
  assert.equal(sliderIndexAt(50, 0, 50), 0);
  assert.equal(sliderIndexAt(50, 100, 1), 0);
  assert.equal(sliderFraction(49, 50), 1);
  assert.equal(sliderFraction(0, 1), 0);
});

test("keys move one step, a page, or to either end", () => {
  assert.equal(sliderKeyIndex("ArrowRight", 3, 50), 4);
  assert.equal(sliderKeyIndex("ArrowUp", 49, 50), 49);
  assert.equal(sliderKeyIndex("ArrowLeft", 0, 50), 0);
  assert.equal(sliderKeyIndex("PageUp", 3, 50), 8);
  assert.equal(sliderKeyIndex("PageDown", 3, 50), 0);
  assert.equal(sliderKeyIndex("Home", 30, 50), 0);
  assert.equal(sliderKeyIndex("End", 3, 50), 49);
  assert.equal(sliderKeyIndex("Enter", 3, 50), null);
});

test("only a clearly horizontal drag belongs to the slider", () => {
  assert.equal(isHorizontalDrag(10, 2), true);
  assert.equal(isHorizontalDrag(4, 0), false);
  assert.equal(isHorizontalDrag(10, 12), false);
});
