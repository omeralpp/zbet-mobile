import { btbBrandColors } from "./brand";

/** Shared by Android, web and the design lab. Light-mode accents are ink shades of the shield colours. */
export const experiencePalettes = {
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
