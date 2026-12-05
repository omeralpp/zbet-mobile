import { adaptationDeviationsSchema, type AdaptationDeviations } from "./adaptations-schema";
import { mockDailyCouponWindow, mockDailyCoupons } from "./mock-daily-coupons";
import { mockBetslipLegs, mockCreateBetslipFill, mockGetBetslipFill } from "./mock-betslip-fill";
import { mockJinxDailyLines, mockJinxNewsBrief, mockJinxNotes } from "./mock-jinx-news";
import { mockJinxAiStatus, mockJinxAsk, mockJinxCouponReading, mockJinxDailyBrief, mockJinxDecisionReview, mockJinxLiveMoment, mockJinxMatchDossier, mockJinxMatchStory,
  mockJinxSearch, mockJinxTotoReading, mockJinxWeeklyMemo } from "./mock-jinx-insights";
import { istanbulDay } from "@/src/utils/rebuild-log";
import {
  analysisContextSchema,
  liveContextSchema,
  dashboardSchema,
  matchDetailSchema,
  matchInsightListSchema,
  matchInsightSchema,
  matchLeagueContextSchema,
  matchListSchema,
  matchPathContextSchema,
  periodScoreContextSchema,
  superLogDetailSchema,
  superLogListSchema,
  superKpisSchema,
  teamFormContextSchema,
  totoProgramListSchema,
  totoProgramSchema
} from "./schemas";
import { emptySelectionComparison } from "./selection-comparison-schema";
import { emptySelectionHistory } from "./selection-history-schema";
import { emptySelectionShadow } from "./selection-shadow-schema";
import { unpublishedSelectionDecisions, type SelectionDecisionRecord } from "./selection-decisions-schema";
import {
  mockDashboard,
  mockRetainedJourney,
  mockMatchInsights,
  mockMatchSummaries,
  mockMatches,
  mockSuperKpis,
  mockSuperLogs,
  mockTotoPrograms,
  mockLiveContext,
  mockLiveContextState,
  mockIntelligenceState,
  mockMatchPath,
  mockTeamForm
} from "./mock-data";
import { MobileApiError, type MobileApi } from "./mobile-api";
import { rebuildCohortsReportSchema, rebuildMatchSchema, rebuildReportSchema } from "./rebuild-schemas";
import { mockRebuildSeries } from "./mock-karne";
import { rebuildPressureHistorySchema, rebuildStatisticsSchema, rebuildPoolPathSchema } from "./rebuild-statistics-schemas";
import { decisionContextSchema, type MatchJourney } from "./schemas";


/** Preview-only interval pressure, so mock builds can show the Baskı grafiği. */
function withPreviewPressure(journey: MatchJourney): MatchJourney {
  return { ...journey, points: journey.points.map((point) => {
    if (point.plotMinute === null || point.capturedAt === null) return point;
    const home = Math.round((0.18 + 0.14 * (1 + Math.sin(point.plotMinute / 7))) * 1000) / 1000;
    const away = Math.round((0.12 + 0.12 * (1 + Math.cos(point.plotMinute / 9))) * 1000) / 1000;
    return { ...point, decisionContext: decisionContextSchema.parse({ contractVersion: "decision-context.v2",
      recentPressure: { availability: "AVAILABLE", reason: null, units: "EST_SAMPLED_ACTIVITY_PER_MIN",
        policyId: "OBSERVED_PILOT_V1", estimated: true, observedEpoch: "PREVIEW", home, away, total: home + away,
        difference: home - away, intervalSeconds: 180, observedAt: point.capturedAt, sourceTimingKnown: false,
        xgCovered: false, stateRevision: null },
      decisionCoherence: { availability: "UNAVAILABLE", reason: "PREVIEW", stateRevision: null, quoteRevision: null } }) };
  }) };
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

async function mockDelay(signal?: AbortSignal): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    const timeout = setTimeout(resolve, 120);
    signal?.addEventListener(
      "abort",
      () => {
        clearTimeout(timeout);
        reject(new DOMException("Request aborted", "AbortError"));
      },
      { once: true }
    );
  });
}

// Preview data for Uyarlamalar: editable, as the web client sees it after the PostgreSQL switch.
const mockAdaptations: AdaptationDeviations = {
  contractVersion: "btb-adaptations.v1", editable: true, readOnlyReason: null,
  bands: [{ deviation: "0.05", counter: 30, active: true }, { deviation: "0.10", counter: 120, active: true },
    { deviation: "0.15", counter: 180, active: true }, { deviation: "0.20", counter: 200, active: true }, { deviation: "0.30", counter: 300, active: false }],
  changes: []
};

export const mockMobileApi: MobileApi = {
  async getDailyCoupons(date, signal) {
    await mockDelay(signal);
    return mockDailyCoupons(date, istanbulDay(Date.now()));
  },
  async getDailyCouponWindow(through, days, signal) {
    await mockDelay(signal);
    return mockDailyCouponWindow(through, days, istanbulDay(Date.now()));
  },
  async getDailyCouponMatchStates(keys, signal) {
    await mockDelay(signal);
    return mockMatchSummaries.flatMap(({ key, status, homeScore, awayScore, elapsed }) =>
      !keys.includes(key) || status === "NOT_STARTED" ? [] : [{ matchKey: key, status,
        score: status === "NOT_PLAYED" ? null : { home: homeScore, away: awayScore }, elapsed: status === "LIVE" ? elapsed : null }]);
  },
  async getDailyCouponLatestOdds(signal) {
    await mockDelay(signal);
    // Preview: each open leg's price drifts a little, one up and one down.
    const day = mockDailyCoupons(istanbulDay(Date.now()), istanbulDay(Date.now()));
    const legs = day.status !== "AVAILABLE" ? [] : day.tiers.flatMap((tier) => tier.status !== "AVAILABLE" ? [] : tier.legs.map((leg, index) => ({
      tier: tier.tier, fixtureId: leg.fixtureId, publishedOdds: leg.odds,
      latestOdds: Math.max(1.01, Math.round((leg.odds + (index % 3 === 0 ? 0.04 : index % 3 === 1 ? -0.03 : 0)) * 100) / 100),
      state: "OPEN" as const, observedAt: new Date().toISOString()
    })));
    return { contractVersion: "daily-coupon-latest-odds.v1", bettingDate: day.bettingDate, legs };
  },
  async getDailyCouponEvidence(date, signal) {
    await mockDelay(signal);
    // Preview only: plausible archive counts per leg, an estimate a little
    // under the archive share, so every row of the evidence card renders.
    const day = mockDailyCoupons(date, istanbulDay(Date.now()));
    if (day.status !== "AVAILABLE") return { contractVersion: "daily-coupon-evidence.v1", bettingDate: date, status: "UNAVAILABLE", tiers: [] };
    const tiers = day.tiers.flatMap((tier) => tier.status !== "AVAILABLE" ? [] : [{
      tier: tier.tier,
      estimatedProbability: Math.round(0.92 / tier.totalOdds * 10_000) / 10_000,
      legs: tier.legs.map((leg, index) => {
        const archiveMatches = 120 + index * 37;
        const archiveHits = Math.round(archiveMatches * Math.min(0.9, 0.97 / leg.odds));
        return { fixtureId: leg.fixtureId, archiveMatches, archiveHits,
          estimatedProbability: Math.round(archiveHits / archiveMatches * 0.97 * 10_000) / 10_000 };
      })
    }]);
    return { contractVersion: "daily-coupon-evidence.v1", bettingDate: date, status: "AVAILABLE", tiers };
  },
  async createBetslipFill(target) {
    await mockDelay();
    if (!("tier" in target)) throw new Error("Önizlemede Super seçimi doldurulamaz.");
    return mockCreateBetslipFill(mockDailyCoupons(istanbulDay(Date.now()), istanbulDay(Date.now())), target.tier);
  },
  async getBetslipFill(id, signal) {
    await mockDelay(signal);
    return mockGetBetslipFill(id);
  },
  async getBetslipLegs(target, signal) {
    await mockDelay(signal);
    if (!("tier" in target)) throw new Error("Önizlemede Super seçimi doldurulamaz.");
    return mockBetslipLegs(mockDailyCoupons(istanbulDay(Date.now()), istanbulDay(Date.now())), target.tier);
  },
  async getMatchSelectionHistory(key, signal) {
    signal?.throwIfAborted();
    return emptySelectionHistory(key);
  },
  async getMatchSelectionShadow(key, signal) {
    signal?.throwIfAborted();
    return emptySelectionShadow(key);
  },
  async getSelectionDecisions(rule, through, days, signal) {
    await mockDelay(signal);
    const empty = unpublishedSelectionDecisions(rule, through, days);
    if (rule !== "C1") return empty;
    // Mock mode only: clearly labelled sample decisions so the populated
    // layout can be reviewed. Never a live experimental selection.
    const records = mockSelectionDecisions(through);
    const settled = records.filter((record) => record.result.net !== null);
    return { ...empty, ruleLabel: "C1 · kendi durumu (örnek)", availability: "AVAILABLE", reason: null,
      coverage: { fixtures: 14, tracking: 2, decided: 3, notEnrolled: 9, stopped: 0 },
      summary: { decisions: 3, live: 2, settled: settled.length, wins: 1, losses: 1, pending: 1, unresolved: 0,
        hitRate: "0.5000", averageQuote: "1.18", net: "-0.70", roi: "-0.3500" },
      records };
  },
  async getMatchSelectionComparison(key, signal) {
    await mockDelay(signal);
    return emptySelectionComparison(key);
  },
  async getRebuildMatch(key, signal) {
    await mockDelay(signal);
    return rebuildMatchSchema.parse({ contractVersion: "btb-rebuild.v1", modelRegime: "BTB_RB1_20261018", matchKey: key, asOf: new Date().toISOString(),
      availability: "UNAVAILABLE", reason: "DUMMY_NOT_PUBLISHED", current: null, history: [], candidates: [],
      jinx: { source: "BACKEND", decisionId: null, reason: "DUMMY_NOT_PUBLISHED", summary: "Örnek veri gerçek öneri değildir." } });
  },
  async getRebuildReport(signal) {
    await mockDelay(signal);
    return rebuildReportSchema.parse({ contractVersion: "btb-rebuild-report.v1", modelRegime: "BTB_RB1_20261018", asOf: new Date().toISOString(), timeZone: "Europe/Istanbul",
      availability: "UNAVAILABLE", reason: "DUMMY_NOT_PUBLISHED", accounting: "ONE_HYPOTHETICAL_UNIT_AT_FIRST_QUOTE", actualBetsAssumed: false, periods: [], recommendations: [], learning: null });
  },
  async getRebuildCohortsReport(signal) {
    await mockDelay(signal);
    return rebuildCohortsReportSchema.parse({ contractVersion: "btb-rebuild-report.v2", modelRegime: "BTB_RB1_20261018", asOf: new Date().toISOString(), timeZone: "Europe/Istanbul",
      availability: "UNAVAILABLE", reason: "DUMMY_NOT_PUBLISHED", accounting: "ONE_HYPOTHETICAL_UNIT_AT_FIRST_QUOTE", actualBetsAssumed: false, periods: [], learning: null, cohorts: [], recommendations: [] });
  },
  async getRebuildReportWindow(_days, _through, signal) {
    return mockMobileApi.getRebuildCohortsReport(signal);
  },
  async getRebuildSeries(signal) {
    await mockDelay(signal);
    return mockRebuildSeries();
  },
  // Sample data publishes no RB1 facts, so both RB1 match reads are honestly
  // unavailable here, like the decision and report above.
  async getRebuildStatistics(key, signal) {
    await mockDelay(signal);
    const statistics = Object.fromEntries(["TotalShots", "ShotsOnTarget", "Corners", "Xg", "BallPossession", "YellowCards",
      "RedCards", "BoxTouches", "BlockedShots", "GoalkeeperSaves"].flatMap((name) => [[`home${name}`, null], [`away${name}`, null]]));
    return rebuildStatisticsSchema.parse({ contractVersion: "btb-match-statistics.v1", modelRegime: "BTB_RB1_20261018", matchKey: key,
      asOf: new Date().toISOString(), availability: "UNAVAILABLE", reason: "DUMMY_NOT_PUBLISHED", observedAt: null,
      source: "VERIFIED_RB1_OBSERVATION", captureId: null, pressurePolicy: null, phase: null, elapsed: null, homeScore: null,
      awayScore: null, xgScopeVerified: false, statistics, coverage: [], pressure: null });
  },
  async getRebuildPressureHistory(key, signal) {
    await mockDelay(signal);
    return rebuildPressureHistorySchema.parse({ contractVersion: "btb-pressure-history.v1", modelRegime: "BTB_RB1_20261018", matchKey: key,
      asOf: new Date().toISOString(), availability: "UNAVAILABLE", reason: "DUMMY_NOT_PUBLISHED", source: "VERIFIED_RB1_HISTORY",
      historical: true, coverage: "PERSISTED_VERIFIED_INTERVALS_ONLY", fullMatchCoverageProven: false, samples: [], observations: [],
      poolPath: { availability: "UNAVAILABLE", reason: "RB1_POOL_PATH_NOT_EXPOSED" } });
  },
  async getRebuildPoolPath(key, signal) {
    await mockDelay(signal);
    return rebuildPoolPathSchema.parse({contractVersion:"btb-pool-path.v1",modelRegime:"BTB_RB1_20261018",matchKey:key,
      asOf:new Date().toISOString(),availability:"UNAVAILABLE",reason:"DUMMY_NOT_PUBLISHED",source:"VERIFIED_RB1_OBSERVATION_POOLS",
      label:"Havuzda kalan pay",unit:"SURVIVING_REFERENCE_SHARE",winningProbability:false,historical:true,fullMatchCoverageProven:false,points:[]});
  },
  async getMatchAnalysisContext(key, signal) {
    const [matchDetail, insight, periodScore, leagueContext, superLogs, liveContext,
      teamForm, matchPath, matchJourney] = await Promise.all([
      mockMobileApi.getMatch(key, signal), mockMobileApi.getMatchInsight(key, signal),
      mockMobileApi.getMatchPeriodScore(key, signal), mockMobileApi.getMatchLeagueContext(key, signal),
      mockMobileApi.getMatchSuperLogs(key, signal), mockMobileApi.getMatchLiveContext(key, signal),
      mockMobileApi.getMatchTeamForm(key, signal), mockMobileApi.getMatchPath(key, signal),
      mockMobileApi.getMatchJourney(key, signal)
    ]);
    const acquiredAt = new Date().toISOString();
    // Synthetic table rows shaped like the provider's general standings.
    const standingRow = (position: number, won: number, draw: number, lost: number, goalsFor: number,
      goalsAgainst: number, zone: string | null) => ({ position, played: won + draw + lost, won, draw, lost,
      goalsFor, goalsAgainst, goalDifference: goalsFor - goalsAgainst, points: won * 3 + draw, zone });
    const standings = { contractVersion: "btb-match-standings.v1" as const, matchKey: key,
      availability: "OK" as const, source: "SYNTHETIC", capturedAt: acquiredAt, competition: matchDetail.league,
      home: standingRow(leagueContext.homeStandingPosition ?? 4, 8, 3, 2, 24, 13, "Avrupa kupaları"),
      away: standingRow(leagueContext.awayStandingPosition ?? 11, 4, 4, 5, 15, 17, null) };
    const sources = { matchDetail: { ...matchDetail, currentMatchRecord: true }, insight,
      periodScore, leagueContext, superLogs, liveContext, teamForm, matchPath, matchJourney, standings };
    const packet = analysisContextSchema.parse({ contractVersion: "btb-analysis-context.v1", matchKey: key,
      snapshotId: `synthetic-${key}-${Date.now()}`, evidenceRevision: JSON.stringify(sources),
      selectionKey: matchDetail.selectedOdd && matchDetail.rating > 0 ? JSON.stringify([key,
        matchDetail.selectedOdd, matchDetail.rating, matchDetail.decisionMinute, matchDetail.decisionReason]) : "",
      acquiredAt, expiresAt: new Date(Date.now() + 120000).toISOString(), sources,
      sourceAvailability: Object.fromEntries(Object.keys(sources).map((name) => [name, "SYNTHETIC"])),
      valueEvidence: null });
    return packet;
  },
  async getJinxNewsBrief(key, _refresh, signal) {
    await mockDelay(signal);
    return mockJinxNewsBrief(key);
  },
  async getJinxNotes(key, signal) {
    await mockDelay(signal);
    return mockJinxNotes(key);
  },
  async getJinxDailyLines(signal) {
    await mockDelay(signal);
    return mockJinxDailyLines();
  },
  async getJinxCouponReading(date, tier, fixtureId, signal) {
    await mockDelay(signal);
    return mockJinxCouponReading(date, tier, fixtureId);
  },
  async getJinxDailyBrief(signal) {
    await mockDelay(signal);
    return mockJinxDailyBrief();
  },
  async getJinxMatchStory(key, signal) {
    await mockDelay(signal);
    return mockJinxMatchStory(key);
  },
  async getJinxTotoReading(gcNo, version, signal) {
    await mockDelay(signal);
    return mockJinxTotoReading(gcNo, version);
  },
  async getJinxMatchDossier(key, signal) {
    await mockDelay(signal);
    return mockJinxMatchDossier(key);
  },
  async getJinxWeeklyMemo(signal) {
    await mockDelay(signal);
    return mockJinxWeeklyMemo();
  },
  async getJinxDecisionReview(key, decisionId, signal) {
    await mockDelay(signal);
    return mockJinxDecisionReview(key, decisionId);
  },
  async getJinxLiveMoment(key, signal) {
    await mockDelay(signal);
    return mockJinxLiveMoment(key);
  },
  async getJinxSearch(query, signal) {
    await mockDelay(signal);
    return mockJinxSearch(query);
  },
  async askJinx(question, previous) {
    await mockDelay();
    return mockJinxAsk(question, previous ?? null);
  },
  async flagJinxLine() {
    await mockDelay();
    return { contractVersion: "btb-jinx-flag.v1", recorded: true };
  },
  async getJinxAiStatus(signal) {
    await mockDelay(signal);
    return mockJinxAiStatus();
  },
  async getDashboard(signal) {
    await mockDelay(signal);
    return dashboardSchema.parse(clone(mockDashboard));
  },

  async getMatches(signal) {
    await mockDelay(signal);
    return matchListSchema.parse(clone(mockMatchSummaries));
  },

  async getAdaptationDeviations(signal) {
    await mockDelay(signal);
    return adaptationDeviationsSchema.parse(clone(mockAdaptations));
  },

  async updateAdaptationDeviation(deviation, change) {
    await mockDelay();
    const band = mockAdaptations.bands.find((item) => item.deviation === deviation);
    if (!band) throw new Error("Bu bant tanımlı değil.");
    if (change.active === false && mockAdaptations.bands.filter((item) => item.active && item !== band).length === 0) {
      throw new Error("En az bir bant aktif kalmalı.");
    }
    mockAdaptations.changes.unshift({ changedAt: new Date().toISOString(), actor: "web:önizleme", deviation,
      counter: { from: band.counter, to: change.counter ?? band.counter }, active: { from: band.active, to: change.active ?? band.active } });
    Object.assign(band, change);
    return adaptationDeviationsSchema.parse(clone(mockAdaptations));
  },

  async getAllMatches(signal) {
    await mockDelay(signal);
    return matchListSchema.parse(clone(mockMatchSummaries).map((match, index, all) => ({ ...match, predicted: index !== all.length - 1 })));
  },

  async getMatchInsights(signal) {
    await mockDelay(signal);
    return matchInsightListSchema.parse(clone(mockMatchInsights));
  },

  async getMatchInsight(key, signal) {
    await mockDelay(signal);
    const insight = mockMatchInsights.find((candidate) => candidate.key === key);
    if (!insight) {
      throw new MobileApiError(
        "Maç göstergesi bulunamadı.",
        404,
        "MATCH_INSIGHT_NOT_FOUND"
      );
    }
    return matchInsightSchema.parse(clone(insight));
  },

  async getMatchLeagueContext(key, signal) {
    await mockDelay(signal);
    const match = mockMatches.find((candidate) => candidate.key === key);
    const insight = mockMatchInsights.find((candidate) => candidate.key === key);
    if (!match || !insight) {
      throw new MobileApiError(
        "Maç lig bağlamı bulunamadı.",
        404,
        "MATCH_LEAGUE_CONTEXT_NOT_FOUND"
      );
    }
    return matchLeagueContextSchema.parse({
      key,
      league: match.league,
      homeTeam: match.homeTeam,
      awayTeam: match.awayTeam,
      source: "LATEST_SUPER_DECISION",
      capturedAt: "2026-07-29T09:12:00.000Z",
      homeStandingPosition: insight.homeStandingPosition,
      awayStandingPosition: insight.awayStandingPosition,
      homeStandingPoints: insight.homeStandingPosition ? 41 : null,
      awayStandingPoints: insight.awayStandingPosition ? 28 : null
    });
  },

  async getMatch(key, signal) {
    await mockDelay(signal);
    const match = mockMatches.find((candidate) => candidate.key === key);
    if (!match) {
      throw new MobileApiError("Maç bulunamadı.", 404, "MATCH_NOT_FOUND");
    }
    return matchDetailSchema.parse(clone(match));
  },

  // Preview mode exercises every live-context state so all four can be seen
  // without touching pilot or production configuration. The state is chosen by
  // match id purely so one preview session covers the whole matrix.
  async getMatchLiveContext(key, signal) {
    await mockDelay(signal);
    const state = mockLiveContextState(key);
    return liveContextSchema.parse(mockLiveContext(key, state));
  },
  async getMatchPeriodScore(key, signal) {
    await mockDelay(signal);
    const match = mockMatches.find((candidate) => candidate.key === key);
    if (!match) {
      throw new MobileApiError("Maç devre skoru bulunamadı.", 404, "MATCH_PERIOD_SCORE_NOT_FOUND");
    }
    return periodScoreContextSchema.parse({
      key,
      halfTimeScore:
        match.elapsed >= 45 ? { homeScore: 1, awayScore: 0 } : null
    });
  },

  // The M15 intelligence fixtures are synthetic and declare it in the payload.
  // As with live context, the state is chosen by match id so one preview
  // session covers populated, low-sample, partial, empty and unavailable.
  async getMatchTeamForm(key, signal) {
    await mockDelay(signal);
    return teamFormContextSchema.parse(
      mockTeamForm(key, mockIntelligenceState(key))
    );
  },

  async getMatchJourney(key) {
    return withPreviewPressure(mockRetainedJourney(key));
  },
  async getMatchPath(key, signal) {
    await mockDelay(signal);
    return matchPathContextSchema.parse(
      mockMatchPath(key, mockIntelligenceState(key))
    );
  },

  async getMatchSuperLogs(key, signal) {
    await mockDelay(signal);
    return superLogListSchema.parse(
      clone(mockSuperLogs.filter((candidate) => candidate.matchKey === key))
    );
  },

  async getSuperLogs(signal) {
    await mockDelay(signal);
    return superLogListSchema.parse(clone(mockSuperLogs));
  },

  async getSuperKpis(signal) {
    await mockDelay(signal);
    return superKpisSchema.parse(clone(mockSuperKpis));
  },

  async getSuperLog(key, signal) {
    await mockDelay(signal);
    const log = mockSuperLogs.find((candidate) => candidate.key === key);
    if (!log) {
      throw new MobileApiError(
        "Super kararı bulunamadı.",
        404,
        "SUPER_LOG_NOT_FOUND"
      );
    }
    return superLogDetailSchema.parse(
      clone({
        ...log,
        matchDate: "2026-07-29",
        matchTime: "20:45",
        matchId: 472910,
        homeTeam: log.matchName.split(" - ")[0] || "Ev",
        awayTeam: log.matchName.split(" - ")[1] || "Deplasman",
        league: "Demo lig",
        marketGroup: "MATCH_RESULT",
        decisionHomeScore: 1,
        decisionAwayScore: 0,
        baseProbability: 0.72,
        superProbability: 0.79,
        modelScore: 3.75,
        edgeScore: 1.2,
        compatibilityScore: 0.8,
        alignmentScore: 0.65,
        totalPressure: 68.2,
        pressureDiff: 16.4,
        homePressure: 42.3,
        awayPressure: 25.9,
        deviation: 0.15,
        initialPool: 61,
        halfTimePool: 18,
        postScorePool: 14,
        selectedOddPool: 9,
        homeStandingPosition: 2,
        awayStandingPosition: 7,
        homeStandingPoints: 41,
        awayStandingPoints: 28,
        standingPpgDiff: 0.42,
        homeVenuePpg: 2.1,
        awayVenuePpg: 1.3,
        venuePpgDiff: 0.8,
        aiComment: "Ev sahibi baskısı seçimi destekliyor."
      })
    );
  },

  async getSuperLogPeriodScore(key, signal) {
    await mockDelay(signal);
    const log = mockSuperLogs.find((candidate) => candidate.key === key);
    if (!log) {
      throw new MobileApiError("Super karar devre skoru bulunamadı.", 404, "SUPER_LOG_PERIOD_SCORE_NOT_FOUND");
    }
    return periodScoreContextSchema.parse({
      key,
      halfTimeScore:
        log.elapsed >= 45 ? { homeScore: 1, awayScore: 0 } : null
    });
  },

  async getTotoPrograms(signal) {
    await mockDelay(signal);
    return totoProgramListSchema.parse(clone(mockTotoPrograms));
  },

  async getTotoProgram(gcNo, version, signal) {
    await mockDelay(signal);
    const program = mockTotoPrograms.find(
      (candidate) =>
        candidate.gcNo === gcNo && candidate.version === version
    );
    if (!program) {
      throw new MobileApiError(
        "Toto programı bulunamadı.",
        404,
        "TOTO_PROGRAM_NOT_FOUND"
      );
    }
    return totoProgramSchema.parse(clone(program));
  },

  async registerDevice(_token, _platform, _installationId, signal) {
    await mockDelay(signal);
  },

  async unregisterDevice(_installationId, signal) {
    await mockDelay(signal);
  }
};

/** Mock mode only: three labelled sample C1 decisions on the requested day. */
function mockSelectionDecisions(through: string): SelectionDecisionRecord[] {
  const at = (time: string) => `${through}T${time}Z`;
  const base = { league: "Örnek Lig", period: "2H" as const, stars: 2 };
  return [
    { ...base, decisionId: "A".repeat(32), fixtureKey: `${through}:900001`, homeTeam: "Örnek Ev", awayTeam: "Örnek Deplasman",
      market: "Ms05u", quote: "1.30", minute: 61, homeScore: 0, awayScore: 0, live: true, decidedAt: at("19:51:02.000"),
      evaluatedAt: at("19:50:17.000"), result: { state: "WIN", net: "0.30", finalHome: 1, finalAway: 0 } },
    { ...base, decisionId: "B".repeat(32), fixtureKey: `${through}:900002`, homeTeam: "Örnek Kuzey", awayTeam: "Örnek Güney",
      market: "Ms1X", quote: "1.06", minute: 56, homeScore: 0, awayScore: 0, live: false, decidedAt: at("21:19:16.000"),
      evaluatedAt: at("16:41:19.000"), result: { state: "LOSS", net: "-1.00", finalHome: 0, finalAway: 1 } },
    { ...base, decisionId: "C".repeat(32), fixtureKey: `${through}:900003`, homeTeam: "Örnek Doğu", awayTeam: "Örnek Batı",
      market: "Ms1", quote: "1.18", stars: 3, minute: 58, homeScore: 1, awayScore: 0, live: true, decidedAt: at("21:23:30.000"),
      evaluatedAt: at("21:23:17.000"), result: { state: "PENDING", net: null, finalHome: null, finalAway: null } }
  ];
}
