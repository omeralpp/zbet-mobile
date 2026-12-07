import type { JinxNewsBrief } from "./jinx-news-schema";
import type { JinxDailyLines, JinxNotes } from "./jinx-notes-schema";
import type { JinxAiStatusV2, JinxAsk, JinxAskPrevious, JinxFlag, JinxFlagFeature, JinxInsight, JinxSearch } from "./jinx-insights-schema";
import type { AdaptationDeviations, DeviationBandChange } from "./adaptations-schema";
import type { SelectionComparison } from "./selection-comparison-schema";
import type { SelectionHistory } from "./selection-history-schema";
import type { C2Verdicts } from "./c2-verdicts-schema";
import type { SelectionDecisions, SelectionRule } from "./selection-decisions-schema";
import type { DailyCouponEvidence, DailyCouponLatestOdds, DailyCouponMatchState, DailyCouponWindow, DailyCoupons } from "./daily-coupons-schema";
import type { BetslipFill, BetslipFillTarget, BetslipLegs } from "./betslip-fill-schema";
import type {
  AnalysisContext,
  Dashboard,
  LiveContext,
  MatchPathContext,
  MatchJourney,
  MatchDetail,
  MatchInsight,
  MatchLeagueContext,
  MatchSummary,
  PeriodScoreContext,
  SuperLog,
  SuperLogDetail,
  SuperKpis,
  TeamFormContext,
  TotoProgram
} from "./schemas";

import type { RebuildCohortsReport, RebuildMatch, RebuildReport, RebuildSeries, ReportWindowDays } from "./rebuild-schemas";
import type { RebuildPressureHistory, RebuildStatistics, RebuildPoolPath } from "./rebuild-statistics-schemas";
export interface MobileApi {
  getDailyCoupons(date: string, signal?: AbortSignal): Promise<DailyCoupons>;
  /** Published Daily Coupons days for 1, 7 or 30 Istanbul days ending on `through`. */
  getDailyCouponWindow(through: string, days: 1 | 7 | 30, signal?: AbortSignal): Promise<DailyCouponWindow>;
  getDailyCouponMatchStates(keys: readonly string[], signal?: AbortSignal): Promise<DailyCouponMatchState[]>;
  /** Today's open legs with their current Bilyoner price (display only). */
  getDailyCouponLatestOdds(signal?: AbortSignal): Promise<DailyCouponLatestOdds>;
  /** Archive evidence and the coupon model's estimate of one published day (display only). */
  getDailyCouponEvidence(date: string, signal?: AbortSignal): Promise<DailyCouponEvidence>;
  /** Queues today's open coupon of one tier for the owner's Bilyoner betslip (fill only, never play). */
  createBetslipFill(target: BetslipFillTarget): Promise<BetslipFill>;
  getBetslipFill(id: string, signal?: AbortSignal): Promise<BetslipFill>;
  /** The same open coupon with its Bilyoner odd ids, for the Android in-app fill. */
  getBetslipLegs(target: BetslipFillTarget, signal?: AbortSignal): Promise<BetslipLegs>;
  getMatchSelectionComparison(key: string, signal?: AbortSignal): Promise<SelectionComparison>;
  getMatchSelectionHistory(key: string, signal?: AbortSignal): Promise<SelectionHistory>;
  getMatchC2Verdicts(key: string, signal?: AbortSignal): Promise<C2Verdicts>;
  getC2Verdicts(through: string, days: 1 | 7 | 30, signal?: AbortSignal): Promise<C2Verdicts>;
  /** Selection Lab rule decisions for 1, 7 or 30 Istanbul days ending on `through` (YYYY-MM-DD). */
  getSelectionDecisions(rule: SelectionRule, through: string, days: 1 | 7 | 30, signal?: AbortSignal): Promise<SelectionDecisions>;
  getRebuildMatch(key: string, signal?: AbortSignal): Promise<RebuildMatch>;
  getRebuildReport(signal?: AbortSignal): Promise<RebuildReport>;
  getRebuildCohortsReport(signal?: AbortSignal): Promise<RebuildCohortsReport>;
  /** One display window of 1, 7 or 30 Istanbul days ending on `through` (YYYY-MM-DD). */
  getRebuildReportWindow(days: ReportWindowDays, through: string, signal?: AbortSignal): Promise<RebuildCohortsReport>;
  /** Karne: the RB1 regime's day series, star scale and markets. */
  getRebuildSeries(signal?: AbortSignal): Promise<RebuildSeries>;
  getRebuildStatistics(key: string, signal?: AbortSignal): Promise<RebuildStatistics>;
  getRebuildPressureHistory(key: string, signal?: AbortSignal): Promise<RebuildPressureHistory>;
  getRebuildPoolPath(key: string, signal?: AbortSignal): Promise<RebuildPoolPath>;
  getMatchAnalysisContext(key: string, signal?: AbortSignal): Promise<AnalysisContext>;
  /** Jinx Maç gündemi: grounded, display-only news brief; `refresh` asks for a new one. */
  getJinxNewsBrief(key: string, refresh?: boolean, signal?: AbortSignal): Promise<JinxNewsBrief>;
  getJinxSuperNews(signal?: AbortSignal): Promise<JinxNewsBrief[]>;
  /** Jinx notes: stored one-sentence notes for a match moment (display only). */
  getJinxNotes(key: string, signal?: AbortSignal, generate?: boolean): Promise<JinxNotes>;
  /** Mascot line pool: neutral lines about today, for the mascot bubble. */
  getJinxDailyLines(signal?: AbortSignal): Promise<JinxDailyLines>;
  /** Jinx insights (NXT-OBS-268): fact-cited readings, display only. NXT-OBS-276:
      a read serves facts or saved text; only `generate` (an explicit request) may call the model. */
  getJinxCouponReading(date: string, tier: "BANKO" | "DENGELI" | "RISKLI", fixtureId: string, signal?: AbortSignal, generate?: boolean): Promise<JinxInsight>;
  getJinxDailyBrief(signal?: AbortSignal, generate?: boolean): Promise<JinxInsight>;
  getJinxMatchStory(key: string, signal?: AbortSignal, generate?: boolean): Promise<JinxInsight>;
  getJinxTotoReading(gcNo: number, version: number, signal?: AbortSignal, generate?: boolean): Promise<JinxInsight>;
  /* Owner 2026-12-04 (Jinx review items 4-8): analyst readings. Each may come
     back `pending` with its facts while the model writes in the background. */
  getJinxMatchDossier(key: string, signal?: AbortSignal, generate?: boolean): Promise<JinxInsight>;
  getJinxWeeklyMemo(signal?: AbortSignal, generate?: boolean): Promise<JinxInsight>;
  getJinxDecisionReview(key: string, decisionId: string, signal?: AbortSignal, generate?: boolean): Promise<JinxInsight>;
  getJinxLiveMoment(key: string, signal?: AbortSignal, generate?: boolean): Promise<JinxInsight>;
  /** Typing reads with the BFF rules; `explicit` (a submitted question) may use the model. */
  getJinxSearch(query: string, signal?: AbortSignal, explicit?: boolean): Promise<JinxSearch>;
  /** Jinx'e sor v2: wider tools; `previous` (one earlier turn) only resolves references. */
  askJinx(question: string, previous?: JinxAskPrevious | null): Promise<JinxAsk>;
  /** ai-status v2: models, features and the persisted 7-day ledger. */
  getJinxAiStatus(signal?: AbortSignal): Promise<JinxAiStatusV2>;
  /** "Bu cümle yanlış": counts one flag for a feature; no text leaves the device. */
  flagJinxLine(feature: JinxFlagFeature, reason: "WRONG" | "UNCLEAR"): Promise<JinxFlag>;
  getDashboard(signal?: AbortSignal): Promise<Dashboard>;
  getMatches(signal?: AbortSignal): Promise<MatchSummary[]>;
  /** Every loaded fixture, finished ones included, each with `predicted`. */
  getAllMatches(signal?: AbortSignal): Promise<MatchSummary[]>;
  /** Uyarlamalar: the deviation bands, read-only unless the BFF says editable. */
  getAdaptationDeviations(signal?: AbortSignal): Promise<AdaptationDeviations>;
  updateAdaptationDeviation(deviation: string, change: DeviationBandChange): Promise<AdaptationDeviations>;
  getMatchInsights(signal?: AbortSignal): Promise<MatchInsight[]>;
  getMatchInsight(key: string, signal?: AbortSignal): Promise<MatchInsight>;
  getMatchLeagueContext(
    key: string,
    signal?: AbortSignal
  ): Promise<MatchLeagueContext>;
  getMatch(key: string, signal?: AbortSignal): Promise<MatchDetail>;
  getMatchPeriodScore(
    key: string,
    signal?: AbortSignal
  ): Promise<PeriodScoreContext>;
  /**
   * Provider-neutral live match context. Mobile never calls a provider
   * directly; this is the only route that carries timeline and lineup data.
   */
  getMatchLiveContext(key: string, signal?: AbortSignal): Promise<LiveContext>;
  /**
   * Provider-neutral derived team form (M15 / TASK-0040).
   *
   * Read-only and already summarised: the raw provider payload is terminated at
   * the BFF and never reaches this app.
   */
  getMatchTeamForm(key: string, signal?: AbortSignal): Promise<TeamFormContext>;
  /**
   * Similar-match cohort trajectory (M15 / TASK-0045).
   *
   * The v1 payload is synthetic and says so through `origin`. The real engine
   * is TASK-0044 under M9; this route exists so the client can be built and
   * verified against the shape that engine will eventually serve.
   */
  getMatchPath(key: string, signal?: AbortSignal): Promise<MatchPathContext>;
  getMatchJourney(key: string, signal?: AbortSignal): Promise<MatchJourney>;
  getMatchSuperLogs(key: string, signal?: AbortSignal): Promise<SuperLog[]>;
  getSuperLogs(signal?: AbortSignal): Promise<SuperLog[]>;
  getSuperKpis(signal?: AbortSignal): Promise<SuperKpis>;
  getSuperLog(key: string, signal?: AbortSignal): Promise<SuperLogDetail>;
  getSuperLogPeriodScore(
    key: string,
    signal?: AbortSignal
  ): Promise<PeriodScoreContext>;
  getTotoPrograms(signal?: AbortSignal): Promise<TotoProgram[]>;
  getTotoProgram(
    gcNo: number,
    version: number,
    signal?: AbortSignal
  ): Promise<TotoProgram>;
  registerDevice(
    token: string,
    platform: "android" | "ios",
    installationId?: string,
    signal?: AbortSignal
  ): Promise<void>;
  unregisterDevice(
    installationId: string,
    signal?: AbortSignal
  ): Promise<void>;
}

export class MobileApiError extends Error {
  constructor(
    message: string,
    readonly status?: number,
    readonly code?: string
  ) {
    super(message);
    this.name = "MobileApiError";
  }
}
