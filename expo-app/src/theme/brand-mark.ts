/**
 * The bundled BTB shield for the launch and small UI surfaces.
 *
 * Kept apart from `brand.ts` because this module resolves a bundled image and
 * `app.config.ts` is evaluated by Node, where that resolution does not exist.
 * `brand.ts` states the contract; this states the asset.
 */
export const btbCompactMark = require("../../assets/brand/btb-compact-mark.png");
