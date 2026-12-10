/**
 * The bundled BTB shield for the launch and small UI surfaces.
 *
 * Kept apart from `brand.ts` because this module resolves a bundled image and
 * `app.config.ts` is evaluated by Node, where that resolution does not exist.
 * `brand.ts` states the contract; this states the asset.
 */
import { gotham } from "./theme-style";

/** The shield of the active style: the accepted mark, or the Gotham shield. */
export const btbCompactMark = gotham
  ? require("../../assets/brand/gotham/btb-compact-mark.png")
  : require("../../assets/brand/btb-compact-mark.png");
