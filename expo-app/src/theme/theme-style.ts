/**
 * The visual style the owner picked: the accepted BTB look ("classic", the
 * default) or the Gotham redesign (2026-12-09, opt-in from Daha Fazla).
 *
 * Like the light/dark print, the style is read once when the bundle starts and
 * a change reloads the app, so every module resolves its colours at load. This
 * module must stay safe to import from Node (tests, scripts): it reaches the
 * native store only inside React Native.
 */
export type ThemeStyle = "classic" | "gotham";

export const themeStyleStorageKey = "btb-mobile-next-style-v1";

export function parseThemeStyle(value: string | null | undefined): ThemeStyle {
  return value === "gotham" ? "gotham" : "classic";
}

/**
 * The browser's localStorage; null outside a browser (native, Node); "blocked"
 * when the browser refuses access. Reading the `localStorage` global can
 * itself throw a SecurityError, even under `typeof`, so the lookup stays
 * inside the guard.
 */
export function webStorage(): Storage | "blocked" | null {
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return "blocked";
  }
}

function readStoredThemeStyle(): ThemeStyle {
  const previewStyle = process.env.EXPO_PUBLIC_THEME_STYLE;
  if (previewStyle === "classic" || previewStyle === "gotham") {
    return previewStyle;
  }
  const storage = webStorage();
  if (storage === "blocked") {
    return "classic";
  }
  if (storage) {
    try {
      return parseThemeStyle(storage.getItem(themeStyleStorageKey));
    } catch {
      return "classic";
    }
  }
  if (typeof navigator === "undefined" || navigator.product !== "ReactNative") {
    return "classic";
  }
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const store = require("expo-secure-store") as { getItem(key: string): string | null };
    return parseThemeStyle(store.getItem(themeStyleStorageKey));
  } catch {
    return "classic";
  }
}

export const themeStyle: ThemeStyle = readStoredThemeStyle();
/** True when the Gotham redesign is the active style. */
export const gotham = themeStyle === "gotham";
