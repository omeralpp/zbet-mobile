import * as SecureStore from "expo-secure-store";
import { reloadAppAsync } from "expo";
import {
  parseThemeMode,
  type ThemeMode
} from "./theme-preference";
import { resolveDepth, type DepthLevel, type DepthPalette } from "./elevation";
import { resolveSurfaceGradient } from "./surface";
import { resolveSemanticColors } from "./semantic";
import { accessibleColors, statusText } from "./accessible-colors";
import { experiencePalettes } from "./experience-palette";
import { gotham, themeStyle, themeStyleStorageKey, webStorage, type ThemeStyle } from "./theme-style";
import { syncWidgetStyle, syncWidgetTheme } from "@/src/widgets/btb-widget";

export { parseThemeMode, type ThemeMode } from "./theme-preference";
export { gotham, parseThemeStyle, themeStyle, type ThemeStyle } from "./theme-style";
export {
  fontFamilies,
  fontWeights,
  minimumFontSize,
  numericFont,
  textFont,
  typeScale,
  type TypeRole,
  type TypeRoleName
} from "./typography";
export {
  durations,
  emphasis,
  gestureSpring,
  motionDuration,
  allowsAmbientMotion,
  type EmphasisName
} from "./motion";
export { semanticCollisions, type SemanticColors } from "./semantic";
export { isSingleDepthTreatment, type DepthLevel } from "./elevation";
export {
  keepsEnergyScarce,
  resolveEdgeTrace,
  traceWidthRatio
} from "./surface";

export const themeStorageKey = "btb-mobile-next-theme-v1";

const darkBase = experiencePalettes.dark;
const lightBase = experiencePalettes.light;
const darkColors = {
  background: darkBase.background,
  backgroundElevated: darkBase.surface,
  surface: darkBase.surface,
  surfaceStrong: darkBase.soft,
  border: darkBase.border,
  borderSoft: darkBase.border,
  text: darkBase.text,
  textMuted: darkBase.muted,
  ...accessibleColors.dark,
  blue: darkBase.blue,
  blueSoft: darkBase.blueSoft,
  green: statusText.dark.positive,
  greenSoft: gotham ? "#11302A" : darkBase.accentSoft,
  gold: darkBase.warning,
  goldSoft: darkBase.warningSoft,
  red: gotham ? "#FF6F73" : "#FF5C70",
  redSoft: gotham ? "#3A1B26" : "#47202A",
  // Gotham: live shares the turquoise light with the primary action (owner
  // brief 2026-12-09). A live match always also carries its pulse and minute.
  teal: gotham ? darkBase.accent : "#2EE6D6",
  tealSoft: gotham ? darkBase.accentSoft : "#0C4249",
  bronze: gotham ? "#C7A36A" : "#E0AE62",
  violet: gotham ? "#B9A5F2" : "#B394FF",
  orange: "#FF9F4A",
  white: "#FFFFFF",
  black: "#000000"
} as const;

export type ThemeColors = { [Key in keyof typeof darkColors]: string };

const lightColors: ThemeColors = {
  background: lightBase.background,
  backgroundElevated: lightBase.surface,
  surface: lightBase.surface,
  surfaceStrong: lightBase.soft,
  border: lightBase.border,
  borderSoft: lightBase.border,
  text: lightBase.text,
  textMuted: lightBase.muted,
  ...accessibleColors.light,
  blue: lightBase.blue,
  blueSoft: lightBase.blueSoft,
  green: statusText.light.positive,
  greenSoft: gotham ? "#DCEEDF" : lightBase.accentSoft,
  gold: lightBase.warning,
  goldSoft: lightBase.warningSoft,
  red: gotham ? "#B3261E" : "#BE2843",
  // Classic: #F9D9DF left red text at 4.48:1, just under the reading floor.
  redSoft: gotham ? "#F8DDDA" : "#FADEE3",
  teal: gotham ? lightBase.accent : "#036E74",
  tealSoft: gotham ? lightBase.accentSoft : "#D6EEEC",
  bronze: "#7A5B30",
  violet: gotham ? "#5B3FA0" : "#5F3DA6",
  orange: "#924A14",
  white: "#FFFFFF",
  black: "#000000"
} as const;

function readStoredThemeMode(): ThemeMode {
  const previewMode = process.env.EXPO_PUBLIC_THEME_MODE;
  if (previewMode === "light" || previewMode === "dark") {
    return previewMode;
  }
  // A browser can refuse storage (SecurityError); the night print still loads.
  const storage = webStorage();
  if (storage === "blocked") {
    return "dark";
  }
  if (storage) {
    try {
      return parseThemeMode(storage.getItem(themeStorageKey));
    } catch {
      return "dark";
    }
  }
  try {
    return parseThemeMode(SecureStore.getItem(themeStorageKey));
  } catch {
    return "dark";
  }
}

export const themeMode = readStoredThemeMode();
export const colors: ThemeColors =
  themeMode === "light" ? lightColors : darkColors;

/**
 * Saves a print or style choice before the reload that applies it. A browser
 * that refuses storage throws here, so the caller's alert explains why the
 * choice cannot be kept instead of reloading into the old one.
 */
function writeStoredPreference(key: string, value: string): void {
  const storage = webStorage();
  if (storage === "blocked") {
    throw new Error("Tarayıcı bu tercihi kaydetmeye izin vermiyor.");
  }
  if (storage) {
    storage.setItem(key, value);
  } else {
    SecureStore.setItem(key, value);
  }
}

export async function applyThemeMode(mode: ThemeMode): Promise<void> {
  if (mode === themeMode) {
    await syncWidgetTheme(mode);
    return;
  }
  writeStoredPreference(themeStorageKey, mode);
  await syncWidgetTheme(mode);
  await reloadAppAsync("BTB Mobile tema tercihi değişti");
}

/**
 * Switches between the accepted look and the Gotham redesign. Like the print,
 * the style is resolved at load, so the app reloads into it; the widgets
 * follow at once.
 */
export async function applyThemeStyle(style: ThemeStyle): Promise<void> {
  if (style === themeStyle) {
    await syncWidgetStyle(style);
    return;
  }
  writeStoredPreference(themeStyleStorageKey, style);
  await syncWidgetStyle(style);
  await reloadAppAsync("BTB Mobile tema stili değişti");
}

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32
} as const;

export const radii = {
  sm: 8,
  md: 12,
  lg: 18,
  xl: 24,
  round: 999
} as const;

/**
 * Visual icon sizes, separate from the larger interactive target around them.
 * Keeping these on one small scale prevents dense rows from feeling heavy and
 * stops supporting status marks from becoming too small to identify quickly.
 */
export const iconSizes = {
  micro: 14,
  small: 16,
  inline: 18,
  control: 20,
  navigation: 24,
  state: 30,
  hero: 40
} as const;

export const shadows = {
  card: {
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: themeMode === "light" ? 0.04 : 0.1,
    shadowRadius: 8,
    elevation: 1
  }
} as const;

/**
 * Meaning-level colour names, resolved against the active palette.
 *
 * A screen asks for `semantic.live` rather than `colors.red`. The layer paid for
 * itself immediately: giving live state its own signature was a one-line change
 * here plus the palette entry, instead of a survey of every surface that had
 * spelled "this match is happening" as red.
 */
export const semantic = resolveSemanticColors(colors);

const depthPalette: DepthPalette = {
  border: colors.border,
  borderSoft: colors.borderSoft,
  shadow: colors.black
};

/**
 * Resolves one rung of the depth ladder for the active theme.
 *
 * `accent` applies to `glow` only, and a glow should be given the semantic
 * colour of whatever it is reporting — a live match, a fresh decision — so the
 * edge lighting stays a signal rather than a finish.
 */
export function depth(level: DepthLevel, accent?: string) {
  return resolveDepth(level, depthPalette, themeMode, accent);
}

/** Intelligence Noir card material for the active theme, top stop first. */
export const surfaceGradient = resolveSurfaceGradient(themeMode);

export const interaction = {
  minTouchTarget: 44,
  preferredTouchTarget: 48,
  contentMaxWidth: 720
} as const;
