import { classicPalettes, gothamPalettes } from "./experience-palette";
import { themeStyle, type ThemeStyle } from "./theme-style";
/**
 * Filled actions use their own foreground; analytical blue never implies success.
 *
 * `starOff` is the unearned part of a five-star rating. It used the border
 * colour, which read 1.4–1.7:1 on light cards and 2.2:1 on dark ones, so a
 * rating lost its "of five". It now clears 3:1 on the reading surfaces, the floor
 * for a graphic that carries meaning (NXT-OBS-257).
 */
type AccessiblePair = { actionFill: string; onAction: string; textSubtle: string; starOff: string };

export const accessibleColorsByStyle: Readonly<Record<ThemeStyle, Readonly<Record<"dark" | "light", AccessiblePair>>>> = {
  classic: {
    dark: { actionFill: classicPalettes.dark.accent, onAction: classicPalettes.dark.onAccent, textSubtle: classicPalettes.dark.muted, starOff: "#638FA9" },
    light: { actionFill: classicPalettes.light.accent, onAction: classicPalettes.light.onAccent, textSubtle: classicPalettes.light.muted, starOff: "#647D93" }
  },
  gotham: {
    dark: { actionFill: gothamPalettes.dark.accent, onAction: gothamPalettes.dark.onAccent, textSubtle: gothamPalettes.dark.muted, starOff: "#6D7A93" },
    light: { actionFill: gothamPalettes.light.accent, onAction: gothamPalettes.light.onAccent, textSubtle: gothamPalettes.light.muted, starOff: "#7B7468" }
  }
};

export const accessibleColors = accessibleColorsByStyle[themeStyle];

/**
 * Status text that sits on its own soft fill: result pills and the
 * current-selection chip. The light green is one step darker than the earlier
 * #0E7C47, which read 4.33:1 on the soft green, under the reading floor
 * (NXT-OBS-256).
 */
export const statusTextByStyle: Readonly<Record<ThemeStyle, Readonly<Record<"dark" | "light", { positive: string }>>>> = {
  classic: { dark: { positive: "#4ADE80" }, light: { positive: "#0D7743" } },
  gotham: { dark: { positive: "#5ED38B" }, light: { positive: "#1E7444" } }
};

export const statusText = statusTextByStyle[themeStyle];
