import assert from "node:assert/strict";
import test from "node:test";
import { accessibleColorsByStyle, statusTextByStyle } from "./accessible-colors";
import { palettesByStyle } from "./experience-palette";
import { surfaceGradientsFor } from "./surface";

// Both styles ship (classic by default, Gotham opt-in), so both are checked.
const styles = ["classic", "gotham"] as const;

function luminance(hex: string): number {
  const [r, g, b] = hex.slice(1).match(/../g)!.map(value => parseInt(value, 16) / 255)
    .map(value => value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4);
  return .2126 * r! + .7152 * g! + .0722 * b!;
}
function contrast(first: string, second: string): number {
  const a = luminance(first), b = luminance(second);
  return (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
}
test("enabled action text clears 4.5:1 in both themes without rounding up", () => {
  for (const style of styles)
    for (const pair of Object.values(accessibleColorsByStyle[style])) assert.ok(contrast(pair.actionFill, pair.onAction) >= 4.5, style);
});
test("blue section actions and Jinx's answer icon stay readable on their tint", () => {
  for (const style of styles)
    for (const palette of Object.values(palettesByStyle[style])) assert.ok(contrast(palette.blue, palette.blueSoft) >= 4.5, style);
});
test("body, secondary and action text clear 4.5:1 on approved reading surfaces", () => {
  for (const style of styles) for (const mode of ["dark", "light"] as const) {
    const palette = palettesByStyle[style][mode];
    const accessibleColors = accessibleColorsByStyle[style];
    const surfaceGradients = surfaceGradientsFor(style);
    for (const surface of [palette.background, palette.surface, palette.soft, ...surfaceGradients[mode]]) {
      for (const text of [palette.text, palette.muted, accessibleColors[mode].textSubtle, palette.blue])
        assert.ok(contrast(text, surface) >= 4.5, `${mode} ${text} on ${surface}`);
    }
  }
});
test("unearned stars clear 3:1 on the reading surfaces in both themes", () => {
  for (const style of styles) for (const mode of ["dark", "light"] as const) {
    const palette = palettesByStyle[style][mode];
    const accessibleColors = accessibleColorsByStyle[style];
    const surfaceGradients = surfaceGradientsFor(style);
    for (const surface of [palette.background, palette.surface, palette.soft, ...surfaceGradients[mode]]) {
      const ratio = contrast(accessibleColors[mode].starOff, surface);
      assert.ok(ratio >= 3, `${mode} star-off on ${surface} reads ${ratio.toFixed(2)}:1`);
      assert.ok(ratio < contrast(palette.warning, surface), mode);
    }
  }
});
test("positive status text clears 4.5:1 on its soft fill and on cards (NXT-OBS-256)", () => {
  for (const style of styles) for (const mode of ["dark", "light"] as const) {
    const palette = palettesByStyle[style][mode];
    const statusText = statusTextByStyle[style];
    for (const surface of [palette.accentSoft, palette.surface])
      assert.ok(contrast(statusText[mode].positive, surface) >= 4.5, `${mode} positive on ${surface}`);
  }
});
