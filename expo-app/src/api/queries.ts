import { queryOptions } from "@tanstack/react-query";
import { mobileApi } from "./index";
import type { JinxInsight } from "./jinx-insights-schema";
import { isSeriesPreparing, type ReportWindowDays } from "./rebuild-schemas";
import type { SelectionRule } from "./selection-decisions-schema";
import { createRequestLimiter } from "./request-limiter";
import { totoInPlay } from "@/src/utils/toto-lifecycle";

export function dailyCouponsQuery(date: string, isToday: boolean) {
  return queryOptions({
    queryKey: ["dailyCoupons", "daily-coupons.v2", date],
    queryFn: ({ signal }) => mobileApi.getDailyCoupons(date, signal),
    staleTime: 30_000,
    refetchInterval: isToday ? 60_000 : false,
    retry: false
  });
}

export function dailyCouponWindowQuery(through: string, days: 1 | 7 | 30, isCurrent: boolean) {
  return queryOptions({
    queryKey: ["dailyCouponWindow", "daily-coupons-window.v2", through, days],
    queryFn: ({ signal }) => mobileApi.getDailyCouponWindow(through, days, signal),
    staleTime: 30_000,
    refetchInterval: isCurrent ? 120_000 : false,
    retry: false
  });
}

/** Current Bilyoner prices of today's open legs; polled while a coupon is still open. */
export function dailyCouponLatestOddsQuery(active: boolean) {
  return queryOptions({
    queryKey: ["dailyCouponLatestOdds", "daily-coupon-latest-odds.v1"],
    queryFn: ({ signal }) => mobileApi.getDailyCouponLatestOdds(signal),
    enabled: active,
    staleTime: 60_000,
    refetchInterval: active ? 120_000 : false,
    retry: false
  });
}

/**
 * Archive evidence and the coupon model's estimate of one published day.
 * Frozen at publication, so it is read once; an older BFF without the route
 * simply leaves the evidence card out (no retries).
 */
export function dailyCouponEvidenceQuery(date: string, enabled: boolean) {
  return queryOptions({
    queryKey: ["dailyCouponEvidence", "daily-coupon-evidence.v1", date],
    queryFn: ({ signal }) => mobileApi.getDailyCouponEvidence(date, signal),
    enabled,
    staleTime: 30 * 60_000,
    retry: false
  });
}

export function dailyCouponMatchStatesQuery(keys: readonly string[], active: boolean) {
  return queryOptions({
    queryKey: ["dailyCouponMatchStates", keys],
    queryFn: ({ signal }) => mobileApi.getDailyCouponMatchStates(keys, signal),
    enabled: active && keys.length > 0,
    staleTime: 5_000,
    refetchInterval: 10_000,
    retry: false
  });
}

export function selectionComparisonQuery(key: string) {
  return queryOptions({ queryKey: ["selectionComparison", "selection-comparison.v1", key], enabled: Boolean(key),
    queryFn: ({ signal }) => mobileApi.getMatchSelectionComparison(key, signal), staleTime: 0, retry: false });
}

export function selectionHistoryQuery(key: string) {
  return queryOptions({ queryKey: ["selectionHistory", "selection-history.v1", key], enabled: Boolean(key),
    queryFn: ({ signal }) => mobileApi.getMatchSelectionHistory(key, signal), staleTime: 15000, retry: false });
}

export function matchC2Query(key: string) {
  return queryOptions({ queryKey: ["c2Verdicts", "c2-verdicts.v1", "match", key], enabled: Boolean(key),
    queryFn: ({ signal }) => mobileApi.getMatchC2Verdicts(key, signal), staleTime: 15_000, retry: false });
}

export function c2VerdictsQuery(through: string, days: 1 | 7 | 30, isCurrent: boolean) {
  return queryOptions({ queryKey: ["c2Verdicts", "c2-verdicts.v1", through, days],
    queryFn: ({ signal }) => mobileApi.getC2Verdicts(through, days, signal),
    staleTime: 15_000, refetchInterval: isCurrent ? 60_000 : false, retry: false });
}

export function selectionDecisionsQuery(rule: SelectionRule, through: string, days: 1 | 7 | 30, isCurrent: boolean) {
  return queryOptions({ queryKey: ["selectionDecisions", "selection-decisions.v1", rule, through, days],
    queryFn: ({ signal }) => mobileApi.getSelectionDecisions(rule, through, days, signal),
    staleTime: 15_000, refetchInterval: isCurrent ? 60_000 : false, retry: false });
}

export const rebuildReportQuery = queryOptions({ queryKey: ["rebuildReport"], queryFn: ({ signal }) => mobileApi.getRebuildReport(signal),
  staleTime: 10_000, refetchInterval: 30_000, retry: false });
export const rebuildCohortsReportQuery = queryOptions({ queryKey: ["rebuildCohortsReport", "recent-days.v1"], queryFn: ({ signal }) => mobileApi.getRebuildCohortsReport(signal),
  staleTime: 10_000, refetchInterval: 30_000, retry: false });
// Window reads verify every proof of their days; three at a time keeps a
// 30-day view from sending thirty verifications to SAP at once.
const windowReads = createRequestLimiter(3);
/**
 * Karne: the whole regime's day series. It moves only when a decision is
 * published or settles, so it is read on each visit and every five minutes.
 */
export const rebuildSeriesQuery = queryOptions({
  queryKey: ["rebuildSeries"],
  queryFn: ({ signal }) => mobileApi.getRebuildSeries(signal),
  // The BFF builds the series from single verified days; while a cold build
  // runs it answers SERIES_PREPARING, so the screen asks again shortly.
  staleTime: 120_000, retry: 1,
  refetchInterval: (query) => isSeriesPreparing(query.state.data) ? 4_000 : 300_000
});
/**
 * Karar günlüğü beyond today and yesterday: a window read only while the log
 * shows it. The log reads single days (7/30-day views are composed from them,
 * NXT-OBS-244). A window that includes today still settles, so it refreshes
 * every minute; a past day changes only on a result correction, so it stays
 * fresh for five minutes and cached for thirty.
 */
export function rebuildReportWindowQuery(days: ReportWindowDays, through: string, includesToday: boolean) {
  return queryOptions({ queryKey: ["rebuildCohortsReport", "window", days, through],
    queryFn: ({ signal }) => windowReads(() => mobileApi.getRebuildReportWindow(days, through, signal), signal),
    staleTime: includesToday ? 30_000 : 300_000, gcTime: includesToday ? 300_000 : 1_800_000,
    refetchInterval: includesToday ? 60_000 : false, retry: false });
}
/**
 * Jinx Maç gündemi: the BFF caches each brief for hours and spaces refreshes,
 * so the client reads it once per screen visit and never polls.
 */
export function jinxNewsQuery(key: string) {
  return queryOptions({ queryKey: ["jinxNews", key], enabled: Boolean(key),
    queryFn: ({ signal }) => mobileApi.getJinxNewsBrief(key, false, signal), staleTime: 10 * 60_000, gcTime: 60 * 60_000, retry: false });
}

export function jinxSuperNewsQuery(focused: boolean) {
  return queryOptions({ queryKey: ["jinxSuperNews"], queryFn: ({ signal }) => mobileApi.getJinxSuperNews(signal),
    enabled: focused, staleTime: 30_000, refetchInterval: focused ? 30_000 : false, retry: false });
}
/**
 * Jinx notes: one read when the match note opens. NXT-OBS-276: the read serves
 * stored notes only; a missing note is written on an explicit request.
 */
export function jinxNotesQuery(key: string) {
  return queryOptions({ queryKey: ["jinxNotes", key], enabled: Boolean(key),
    queryFn: ({ signal }) => mobileApi.getJinxNotes(key, signal), staleTime: 2 * 60_000,
    refetchOnWindowFocus: false, refetchOnReconnect: false, gcTime: 60 * 60_000, retry: false });
}
/** Mascot lines change only a few times a day. */
export const jinxDailyLinesQuery = queryOptions({ queryKey: ["jinxDailyLines"], queryFn: ({ signal }) => mobileApi.getJinxDailyLines(signal),
  staleTime: 10 * 60_000, refetchInterval: 15 * 60_000, retry: false });
/* Jinx insights (NXT-OBS-268). Each is stored server-side; reads are cheap and never retried.
   NXT-OBS-276: these GETs never call the model. They show facts or a text written
   earlier; an explicit request (POST, see JinxInsights) writes one. A `pending`
   reading (owner 2026-12-04) is read again while the model writes in the
   background, for at most PENDING_POLLS reads. */
const PENDING_POLL_MS = 8_000, PENDING_POLLS = 12;
function pendingPoll(otherwise: number | false) {
  return (query: { state: { data?: JinxInsight | undefined; dataUpdateCount: number } }) =>
    query.state.data?.pending && query.state.dataUpdateCount < PENDING_POLLS ? PENDING_POLL_MS : otherwise;
}
export function jinxCouponReadingQuery(date: string, tier: "BANKO" | "DENGELI" | "RISKLI", fixtureId: string) {
  return queryOptions({ queryKey: ["jinxCouponReading", date, tier, fixtureId], enabled: Boolean(date && fixtureId),
    queryFn: ({ signal }) => mobileApi.getJinxCouponReading(date, tier, fixtureId, signal), staleTime: 10 * 60_000, refetchInterval: pendingPoll(false), retry: false });
}
export const jinxDailyBriefQuery = queryOptions({ queryKey: ["jinxDailyBrief"], queryFn: ({ signal }) => mobileApi.getJinxDailyBrief(signal),
  staleTime: 10 * 60_000, refetchInterval: 20 * 60_000, retry: false });
export function jinxMatchStoryQuery(key: string) {
  return queryOptions({ queryKey: ["jinxMatchStory", key], enabled: Boolean(key),
    queryFn: ({ signal }) => mobileApi.getJinxMatchStory(key, signal), staleTime: 30 * 60_000, refetchInterval: pendingPoll(false), retry: false });
}
export function jinxTotoReadingQuery(gcNo: number, version: number) {
  return queryOptions({ queryKey: ["jinxTotoReading", gcNo, version], enabled: gcNo > 0 && version > 0,
    queryFn: ({ signal }) => mobileApi.getJinxTotoReading(gcNo, version, signal), staleTime: 15 * 60_000, refetchInterval: pendingPoll(false), retry: false });
}
/** Maç dosyası: written before kickoff and stored; afterwards the stored text stays. */
export function jinxMatchDossierQuery(key: string) {
  return queryOptions({ queryKey: ["jinxMatchDossier", key], enabled: Boolean(key),
    queryFn: ({ signal }) => mobileApi.getJinxMatchDossier(key, signal), staleTime: 30 * 60_000, refetchInterval: pendingPoll(false), retry: false });
}
/** Haftanın analizi: the last full week; it changes only when a new week closes. */
export const jinxWeeklyMemoQuery = queryOptions({ queryKey: ["jinxWeeklyMemo"], queryFn: ({ signal }) => mobileApi.getJinxWeeklyMemo(signal),
  staleTime: 60 * 60_000, retry: false });
/** Karar incelemesi: one settled decision; settled history does not change. */
export function jinxDecisionReviewQuery(key: string, decisionId: string) {
  return queryOptions({ queryKey: ["jinxDecisionReview", key, decisionId], enabled: Boolean(key && decisionId),
    queryFn: ({ signal }) => mobileApi.getJinxDecisionReview(key, decisionId, signal), staleTime: 60 * 60_000, refetchInterval: pendingPoll(false), retry: false });
}
/** Canlı an: poll only while an explicitly requested reading is pending. */
export function jinxLiveMomentQuery(key: string) {
  return queryOptions({ queryKey: ["jinxLiveMoment", key], enabled: Boolean(key),
    queryFn: ({ signal }) => mobileApi.getJinxLiveMoment(key, signal), staleTime: 30_000, refetchInterval: pendingPoll(false), retry: false });
}
/** `explicit` (a submitted question) may use the model; typing (Ctrl+K) reads with the rules alone. */
export function jinxSearchQuery(query: string, explicit = false) {
  return queryOptions({ queryKey: ["jinxSearch", query, explicit], enabled: query.trim().length >= 3,
    queryFn: ({ signal }) => mobileApi.getJinxSearch(query.trim(), signal, explicit), staleTime: 60 * 60_000, retry: false });
}
export const jinxAiStatusQuery = queryOptions({ queryKey: ["jinxAiStatus"], queryFn: ({ signal }) => mobileApi.getJinxAiStatus(signal),
  staleTime: 30_000, refetchInterval: 60_000, retry: false });

export function rebuildMatchQuery(key: string) {
  return queryOptions({ queryKey: ["rebuildMatch", key], enabled: Boolean(key), queryFn: ({ signal }) => mobileApi.getRebuildMatch(key, signal),
    staleTime: 0, refetchInterval: 10_000, retry: false });
}

// The statistics panel reads the latest verified observation; the backend
// withholds it after 120 seconds, so a live screen asks again every 30.
export function rebuildStatisticsQuery(key: string) {
  return queryOptions({ queryKey: ["rebuildStatistics", key], enabled: Boolean(key),
    queryFn: ({ signal }) => mobileApi.getRebuildStatistics(key, signal), staleTime: 0, retry: false });
}

/** Persisted verified intervals and observations; it only grows while live. */
export function rebuildPressureHistoryQuery(key: string) {
  return queryOptions({ queryKey: ["rebuildPressureHistory", "observed-window.v2", key], enabled: Boolean(key),
    queryFn: ({ signal }) => mobileApi.getRebuildPressureHistory(key, signal), staleTime: 15_000, retry: false });
}
export function rebuildPoolPathQuery(key: string) {
  return queryOptions({queryKey:["rebuildPoolPath",key],enabled:Boolean(key),
    queryFn:({signal})=>mobileApi.getRebuildPoolPath(key,signal),staleTime:15_000,retry:false});
}

export function matchAnalysisContextQuery(key: string) {
  return queryOptions({ queryKey: ["analysisContext", key], enabled: Boolean(key),
    queryFn: ({ signal }) => mobileApi.getMatchAnalysisContext(key, signal),
    staleTime: 15_000, retry: 1 });
}

export const queryKeys = {
  dashboard: ["dashboard"] as const,
  matches: ["matches"] as const,
  allMatches: ["matches", "scope:all"] as const,
  adaptationDeviations: ["adaptations", "deviations"] as const,
  matchInsights: ["matchInsights"] as const,
  matchInsight: (key: string) => ["matchInsights", key] as const,
  matchLeagueContext: (key: string) =>
    ["matches", key, "leagueContext"] as const,
  match: (key: string) => ["matches", key] as const,
  matchPeriodScore: (key: string) => ["matches", key, "periodScore"] as const,
  matchLiveContext: (key: string) => ["matches", key, "liveContext"] as const,
  matchTeamForm: (key: string) => ["matches", key, "teamForm"] as const,
  matchPath: (key: string) => ["matches", key, "matchPath"] as const,
  matchJourney: (key: string) => ["matches", key, "matchJourney"] as const,
  totoPrograms: ["totoPrograms"] as const,
  totoProgram: (gcNo: number, version: number) =>
    ["totoPrograms", gcNo, version] as const
};

export const dashboardQuery = queryOptions({
  queryKey: queryKeys.dashboard,
  queryFn: ({ signal }) => mobileApi.getDashboard(signal),
  staleTime: 30_000
});

export const matchesQuery = queryOptions({
  queryKey: queryKeys.matches,
  queryFn: ({ signal }) => mobileApi.getMatches(signal),
  staleTime: 5_000,
  refetchInterval: 10_000
});

/** Uyarlamalar: deviation bands (owner 2026-11-24). */
export const adaptationDeviationsQuery = queryOptions({
  queryKey: queryKeys.adaptationDeviations,
  queryFn: ({ signal }) => mobileApi.getAdaptationDeviations(signal),
  staleTime: 15_000
});

/** The all-fixtures list (owner 2026-11-24): parked and finished fixtures too. */
export const allMatchesQuery = queryOptions({
  queryKey: queryKeys.allMatches,
  queryFn: ({ signal }) => mobileApi.getAllMatches(signal),
  staleTime: 5_000,
  refetchInterval: 10_000
});

export const matchInsightsQuery = queryOptions({
  queryKey: queryKeys.matchInsights,
  queryFn: ({ signal }) => mobileApi.getMatchInsights(signal),
  staleTime: 20_000,
  refetchInterval: 60_000
});

export function matchInsightQuery(key: string) {
  return queryOptions({
    queryKey: queryKeys.matchInsight(key),
    queryFn: ({ signal }) => mobileApi.getMatchInsight(key, signal),
    staleTime: 15_000,
    enabled: Boolean(key),
    retry: 1
  });
}

export function matchLeagueContextQuery(key: string) {
  return queryOptions({
    queryKey: queryKeys.matchLeagueContext(key),
    queryFn: ({ signal }) => mobileApi.getMatchLeagueContext(key, signal),
    staleTime: 60_000,
    enabled: Boolean(key),
    retry: 1
  });
}

export function matchQuery(key: string) {
  return queryOptions({
    queryKey: queryKeys.match(key),
    queryFn: ({ signal }) => mobileApi.getMatch(key, signal),
    staleTime: 15_000,
    enabled: Boolean(key)
  });
}

export function matchPeriodScoreQuery(key: string) {
  return queryOptions({
    queryKey: queryKeys.matchPeriodScore(key),
    queryFn: ({ signal }) => mobileApi.getMatchPeriodScore(key, signal),
    staleTime: 15_000,
    enabled: Boolean(key),
    retry: 1
  });
}

/**
 * Live context is supplementary to Match Detail, so it never blocks the screen.
 * A 503 (provider runtime not configured) is a settled answer rather than a
 * transient fault, so it is not retried.
 */
export function matchLiveContextQuery(key: string) {
  return queryOptions({
    queryKey: queryKeys.matchLiveContext(key),
    queryFn: ({ signal }) => mobileApi.getMatchLiveContext(key, signal),
    staleTime: 30_000,
    enabled: Boolean(key),
    retry: false
  });
}

/**
 * Team form and match path are supplementary, exactly as live context is: a
 * failure in either must leave Match Detail standing. Form changes between
 * matches rather than within one, so it is cached far longer than the path.
 */
export function matchTeamFormQuery(key: string) {
  return queryOptions({
    queryKey: queryKeys.matchTeamForm(key),
    queryFn: ({ signal }) => mobileApi.getMatchTeamForm(key, signal),
    staleTime: 300_000,
    enabled: Boolean(key),
    retry: 1
  });
}

export function matchPathQuery(key: string) {
  return queryOptions({
    queryKey: queryKeys.matchPath(key),
    queryFn: ({ signal }) => mobileApi.getMatchPath(key, signal),
    staleTime: 30_000,
    enabled: Boolean(key),
    retry: 1
  });
}

export function matchJourneyQuery(key: string) {
  return queryOptions({
    queryKey: queryKeys.matchJourney(key),
    queryFn: ({ signal }) => mobileApi.getMatchJourney(key, signal),
    staleTime: 15_000, enabled: Boolean(key), retry: 1
  });
}

export const totoProgramsQuery = queryOptions({
  queryKey: queryKeys.totoPrograms,
  queryFn: ({ signal }) => mobileApi.getTotoPrograms(signal),
  staleTime: 60_000,
  // The program cards follow a match in play as the detail screen does.
  refetchInterval: (query) => query.state.data?.some((program) => totoInPlay(program)) ? 60_000 : false
});

export function totoProgramQuery(gcNo: number, version: number) {
  return queryOptions({
    queryKey: queryKeys.totoProgram(gcNo, version),
    queryFn: ({ signal }) =>
      mobileApi.getTotoProgram(gcNo, version, signal),
    staleTime: 60_000,
    // btb-toto-live.v1: refresh every minute while the BFF reports a match in
    // play (the backend reads Bilyoner every five minutes); otherwise as before.
    refetchInterval: (query) => totoInPlay(query.state.data) ? 60_000 : false,
    enabled: gcNo > 0 && version > 0
  });
}
