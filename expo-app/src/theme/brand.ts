/**
 * The illustrated crest is retained as brand artwork. The compact shield is
 * used at launch and on small surfaces, and exported by
 * `scripts/derive-brand-exports.py`. Android can tint the monochrome launcher
 * layer. Its separate notification icon is a vector for the system status bar.
 */

/**
 * The colours of the compact shield, shared with the app palette and Jinx.
 * This is the accepted BTB look (the "classic" style) and the one the native
 * build carries: launcher icon, system splash and notification icon.
 */
export const btbBrandColors = {
  night: "#04101E",
  ink: "#0B2034",
  sky: "#62B8FF",
  mint: "#3DE3A3",
  mintLight: "#70EAC1",
  ice: "#EDF7FF"
} as const;

/**
 * The colours of the opt-in "gotham" style (2026-12-09), shared with its
 * palette, launch scene, widgets and Jinx. The night is a deep blue-black, as
 * in a classic animated Gotham; cape and capeLight are that series' blues.
 * Paper is the day print's page. Signal yellow (the 1989-film emblem yellow)
 * is the city searchlight and the lit windows, and marks waiting and review;
 * turquoise stays the one action light.
 *
 * The shield keeps the accepted geometry (owner, 2026-12-10) and only takes
 * these colours (owner choice C): a capeLight-to-cape rim around a night
 * field, a signal-yellow rising line at its centre, as the emblem yellow sits
 * on the suit's chest, and a bone ball.
 */
export const gothamBrandColors = {
  night: "#0A0F1A",
  charcoal: "#131B2B",
  steel: "#2D3A55",
  steelLight: "#8191AE",
  bone: "#EDE7DB",
  paper: "#EFEAE0",
  turquoise: "#33D1C1",
  turquoiseLight: "#9AF4EA",
  turquoiseDeep: "#00707A",
  cape: "#3A4F82",
  capeLight: "#8EA8DE",
  signal: "#F2C230",
  brass: "#C7A36A"
} as const;

/** Paths are Expo config paths: relative to the project root, not to this file. */
export const btbBrandMarkPath = "./assets/brand/btb-mark.png";
export const btbCompactMarkPath = "./assets/brand/btb-compact-mark.png";
export const btbLaunchMarkSize = 144;
/** The Gotham shield, used in the app when the Gotham style is on. */
export const gothamCompactSvgPath = "./assets/brand/gotham/btb-compact.svg";
export const gothamCompactMarkPath = "./assets/brand/gotham/btb-compact-mark.png";

/**
 * The compact shield centred with padding for Android launcher masks.
 */
export const btbAdaptiveIconForegroundPath =
  "./assets/brand/btb-adaptive-foreground.png";
export const btbAdaptiveIconMonochromePath =
  "./assets/brand/btb-adaptive-monochrome.png";

/** Visible at last: the foreground above is genuinely transparent. */
export const btbAdaptiveIconBackground = btbBrandColors.night;

/**
 * Owned by the widget module's Android resources, registered for both Firebase
 * and Expo notification metadata. A raster must never take this role back.
 */
export const btbNotificationIconResource = "@drawable/btb_notification_icon";
