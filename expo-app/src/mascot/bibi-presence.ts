export type BibiPresence = "FULL" | "NONE";

/** Owner decision 2026-12-11 (NXT-OBS-295). Every signed-in screen keeps the
 * ambient mascot and can anchor tutorial steps, including analytical details.
 * The root checks the session; these routes are outside the signed-in shell.
 */
export function bibiPresence(pathname: string | null | undefined): BibiPresence {
  return pathname === "/design-lab" || pathname === "/sign-in" || pathname === "/auth" ? "NONE" : "FULL";
}

export function allowsAmbientBibi(presence: BibiPresence): boolean {
  return presence === "FULL";
}

export function jinxDockVisible(presence: BibiPresence, hidden: boolean, ready: boolean): boolean {
  return allowsAmbientBibi(presence) && ready && !hidden;
}

export const jinxDock = { size: 68, edge: 10, lane: 80 } as const;

export function hasJinxBrandDock(pathname: string): boolean {
  return pathname === "/" || pathname === "/live" || pathname === "/super" || pathname === "/toto" || pathname === "/more";
}
