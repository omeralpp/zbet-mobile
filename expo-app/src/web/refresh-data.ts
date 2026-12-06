// RB1 replaced the A3 Super log and KPI roots on 2026-10-21.
const roots = new Set(["dashboard", "matches", "matchInsights", "rebuildReport", "rebuildCohortsReport", "rebuildMatch", "rebuildStatistics", "rebuildPressureHistory", "rebuildPoolPath", "totoPrograms", "dailyCoupons", "dailyCouponWindow", "selectionDecisions", "analysisContext", "c2Verdicts"]);

/** A general data refresh must never trigger a previously asked analyst query. */
export function canRefreshScreenQuery(key: readonly unknown[]) {
  if (key.length === 1 && key[0] === "jinxSuperNews") return true;
  return roots.has(String(key[0])) && !key.some(part => typeof part === "string" && /jinx/i.test(part));
}
