import type { MatchSummary } from "../api/schemas";
import type { RebuildRecommendation } from "../api/rebuild-schemas";
import { activeMatch } from "./rebuild-cards";
import { kickoffAt } from "./overview-story";
import { currentIntervalPressure } from "./recent-pressure";

const isLive = (match: MatchSummary) => match.status === "LIVE" || match.status === "HALF_TIME";

function uniqueFixtures(matches: readonly MatchSummary[]) {
  const seen = new Set<string>();
  return matches.filter(match => {
    const fixture = match.key.split(":").slice(0, 2).join(":");
    if (seen.has(fixture)) return false;
    seen.add(fixture);
    return true;
  });
}

/** Rank existing live selections by frozen stars, independent of the Live view's filter. */
export function overviewLiveSelections(matches: readonly MatchSummary[], records: readonly RebuildRecommendation[],
  now: number, unavailable = false) {
  if (unavailable) return [];
  const ranked = matches.filter(isLive).map(match => ({ match, selection: activeMatch(match, now, records) }))
    .filter(({ selection }) => selection.selectedOdd && selection.rating > 0 && (selection.currentRate ?? 0) > 1)
    .sort((a, b) => b.selection.rating - a.selection.rating || a.match.key.localeCompare(b.match.key));
  return uniqueFixtures(ranked.map(({ match }) => match));
}

/** Count available fields for display. Their values do not influence the order. */
function coverage(match: MatchSummary, now: number) {
  const clock = match.status === "HALF_TIME" || Boolean(match.clock?.label) ||
    match.clock?.period === "PENALTIES" || (!match.clock && match.elapsed > 0);
  const pressure = currentIntervalPressure(match.decisionContext, now);
  const packet = match.rebuildQuotes;
  const priced = packet?.matchKey === match.key && packet.candidates.some(quote => {
    const at = Date.parse(quote.quoteAt ?? "");
    return quote.marketOpen === true && Number(quote.quote) > 1 && at <= Date.parse(packet.asOf) && now - at >= 0 && now - at <= 15_000;
  });
  return Number(clock) + Number(pressure.measured) +
    Number(pressure.measured && match.decisionContext?.recentPressure.xgCovered === true) + Number(priced);
}

export function overviewFallbackMatches(matches: readonly MatchSummary[], now: number) {
  const live = matches.filter(isLive).map(match => ({ match, coverage: coverage(match, now) }))
    .sort((a, b) => b.coverage - a.coverage || a.match.key.localeCompare(b.match.key));
  if (live.length) return { mode: "PRESSURE_LIVE" as const, matches: uniqueFixtures(live.map(item => item.match)) };

  const upcoming = matches.flatMap(match => {
    const at = match.status === "NOT_STARTED" ? kickoffAt(match) : null;
    return at !== null && at > now ? [{ match, at }] : [];
  }).sort((a, b) => a.at - b.at || a.match.key.localeCompare(b.match.key));
  return { mode: "UPCOMING" as const, matches: uniqueFixtures(upcoming.map(item => item.match)) };
}
