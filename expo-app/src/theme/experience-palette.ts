import { btbBrandColors, gothamBrandColors } from "./brand";
import { themeStyle, type ThemeStyle } from "./theme-style";

/** The accepted BTB look (classic style). Light-mode accents are ink shades of the shield colours. */
export const classicPalettes = {
  dark: {
    background: "#071421", surface: "#10283D", soft: "#19394F", text: btbBrandColors.ice,
    muted: "#B4CADA", border: "#335973", accent: btbBrandColors.mint, onAccent: "#092B24",
    accentSoft: "#103D35", warning: "#FFC845", warningSoft: "#3B3113", blue: btbBrandColors.sky,
    blueSoft: "#153A58", cardLight: "#18354C", cardShade: "#10283D"
  },
  light: {
    background: "#E8F1F8", surface: "#FBFDFF", soft: "#E3EFF8", text: btbBrandColors.ink,
    muted: "#3E586B", border: "#B7CDDD", accent: "#0B6B50", onAccent: "#FFFFFF",
    accentSoft: "#D7EFE5", warning: "#7A540A", warningSoft: "#F7EBCD", blue: "#185A94",
    blueSoft: "#DFEDF9", cardLight: "#FDFEFF", cardShade: "#F6FAFE"
  }
} as const;

/**
 * Gotham (2026-12-09), the opt-in style.
 *
 * The night print: a blue-black page and blue charcoal cards in the deep
 * blues of a classic animated Gotham, steel-blue rules, bone text. The day
 * print: the same file on off-white paper with warm grey and a navy ink.
 * Turquoise is the one light the city keeps on: the primary action, the
 * selected item and a match in play. Signal yellow (the 1989 emblem yellow)
 * means waiting or under review, and lights the city's searchlight.
 */
export const gothamPalettes = {
  dark: {
    background: gothamBrandColors.night, surface: gothamBrandColors.charcoal, soft: "#1C2639", text: gothamBrandColors.bone,
    muted: "#A7B1C6", border: gothamBrandColors.steel, accent: gothamBrandColors.turquoise, onAccent: "#05211E",
    accentSoft: "#0E3236", warning: gothamBrandColors.signal, warningSoft: "#3A3214", blue: gothamBrandColors.capeLight,
    blueSoft: "#1A2540", cardLight: "#18213A", cardShade: "#141C2D"
  },
  light: {
    background: gothamBrandColors.paper, surface: "#FBF9F4", soft: "#E7E1D5", text: "#121A2B",
    muted: "#4E5568", border: "#CBC2B2", accent: gothamBrandColors.turquoiseDeep, onAccent: "#FFFFFF",
    accentSoft: "#D4EBE8", warning: "#7A5C00", warningSoft: "#F8EAB0", blue: "#2F4C85",
    blueSoft: "#DEE5F2", cardLight: "#FFFEFB", cardShade: "#FAF7F1"
  }
} as const;

type PaletteShape = { readonly [Mode in "dark" | "light"]: { readonly [Key in keyof typeof classicPalettes.dark]: string } };

export const palettesByStyle: Readonly<Record<ThemeStyle, PaletteShape>> = {
  classic: classicPalettes,
  gotham: gothamPalettes
};

/** Shared by Android, web and the design lab: the palettes of the active style. */
export const experiencePalettes: PaletteShape = palettesByStyle[themeStyle];
