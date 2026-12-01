import type { RebuildPressureHistory } from "@/src/api/rebuild-statistics-schemas";

export interface ObservedPressureTotal {
  home: number;
  away: number;
  seconds: number;
}

/** Integrate delivered rates over disjoint source windows. No estimate fills a gap. */
export function observedPressureTotals(history: RebuildPressureHistory | undefined, elapsed?: number) {
  if (history?.totals) {
    const { first, second } = history.totals;
    return { first, second, total: { home: first.home + second.home, away: first.away + second.away, seconds: first.seconds + second.seconds } };
  }
  const halves = { "1H": { home: 0, away: 0, seconds: 0 }, "2H": { home: 0, away: 0, seconds: 0 } };
  const points = history && (history.availability === "AVAILABLE" || history.availability === "PARTIAL")
    && history.activity?.availability === "AVAILABLE" ? history.activity.points : [];
  const windows = points.flatMap((point) => {
    if (point.reason !== "AVAILABLE" || point.home === null || point.away === null || !point.startsAt || !point.endsAt
      || (elapsed !== undefined && point.minute > elapsed)) return [];
    const start = Date.parse(point.startsAt), end = Date.parse(point.endsAt);
    if (!Number.isFinite(start) || !Number.isFinite(end) || start >= end) return [];
    return [{ phase: point.phase, home: point.home, away: point.away, start, end }];
  }).sort((a, b) => a.end - b.end || a.start - b.start);
  let coveredUntil = -Infinity;
  for (const window of windows) {
    if (window.start < coveredUntil) continue;
    const total = halves[window.phase];
    const seconds = (window.end - window.start) / 1000;
    total.home += window.home * seconds / 60;
    total.away += window.away * seconds / 60;
    total.seconds += seconds;
    coveredUntil = window.end;
  }
  const first = halves["1H"], second = halves["2H"];
  const total = { home: first.home + second.home, away: first.away + second.away, seconds: first.seconds + second.seconds };
  return { first, second, total };
}
