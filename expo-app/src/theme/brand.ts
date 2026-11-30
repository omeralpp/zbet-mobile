/**
 * The illustrated crest is retained as brand artwork. The compact shield is
 * used at launch and on small surfaces, and exported by
 * `scripts/derive-brand-exports.py`. Android can tint the monochrome launcher
 * layer. Its separate notification icon is a vector for the system status bar.
 */

/** The colours of the compact shield, shared with the app palette and Jinx. */
export const btbBrandColors = {
  night: "#04101E",
  ink: "#0B2034",
  sky: "#62B8FF",
  mint: "#3DE3A3",
  mintLight: "#70EAC1",
  ice: "#EDF7FF"
} as const;

/** Paths are Expo config paths: relative to the project root, not to this file. */
export const btbBrandMarkPath = "./assets/brand/btb-mark.png";
export const btbCompactMarkPath = "./assets/brand/btb-compact-mark.png";
export const btbLaunchMarkSize = 144;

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
