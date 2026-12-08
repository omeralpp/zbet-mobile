import { adaptationDeviationsSchema } from "./adaptations-schema";
import { jinxNewsBriefSchema } from "./jinx-news-schema";
import { jinxDailyLinesSchema, jinxNotesSchema } from "./jinx-notes-schema";
import { jinxAiStatusV2Schema, jinxAskSchema, jinxFlagSchema, jinxInsightSchema, jinxSearchSchema } from "./jinx-insights-schema";
import { selectionComparisonSchema } from "./selection-comparison-schema";
import { selectionHistorySchema } from "./selection-history-schema";
import { c2VerdictsSchema } from "./c2-verdicts-schema";
import { selectionDecisionsSchema } from "./selection-decisions-schema";
import { dailyCouponDateSchema, dailyCouponEvidenceSchema, dailyCouponLatestOddsSchema, dailyCouponMatchStatesSchema, dailyCouponWindowSchema, dailyCouponsSchema } from "./daily-coupons-schema";
import { betslipFillSchema, betslipFillTierSchema, betslipLegsSchema } from "./betslip-fill-schema";
import { z, type ZodType } from "zod";
import {
  browserReloadHost,
  isEdgeSessionLost,
  recoverEdgeSession,
  requestEdgeRecovery
} from "@/src/auth/edge-session";
import { clearSession } from "@/src/auth/session-store";
import { getValidAccessToken } from "@/src/auth/token-manager";
import { runtimeConfig } from "@/src/config/runtime";
import { getApiAuthHeaders } from "./api-auth-headers";
import { buildDeviceRegistrationPayload } from "./device-registration";
import { assertDecisionContextResponse } from "./decision-context-http";
import {
  dashboardSchema,
  analysisContextSchema,
  matchDetailSchema,
  matchInsightListSchema,
  matchInsightSchema,
  matchLeagueContextSchema,
  matchListSchema,
  liveContextSchema,
  matchPathContextSchema,
  matchJourneySchema,
  periodScoreContextSchema,
  superLogDetailSchema,
  superLogListSchema,
  superKpisSchema,
  teamFormContextSchema,
  totoProgramListSchema,
  totoProgramSchema
} from "./schemas";
import { MobileApiError, type MobileApi } from "./mobile-api";
import { rebuildCohortsReportSchema, rebuildMatchSchema, rebuildReportSchema, rebuildSeriesSchema } from "./rebuild-schemas";
import { rebuildObservedPressureHistorySchema, rebuildStatisticsSchema, rebuildPoolPathSchema } from "./rebuild-statistics-schemas";
import { settleTotoFromLive } from "@/src/utils/toto-live-settle";

const requestTimeoutMs = 15_000;
// Opts Toto reads into SAP coupon close, cost unit, best column and prize tiers.
const totoDisplayHeaders = { "X-BTB-Toto-Display": "btb-toto-display.v1" };
// This client reads `pending` (owner 2026-12-04): a reading still being written answers at once with its facts.
const jinxPending = { headers: { "X-BTB-Jinx-Pending": "1" } };
/** NXT-OBS-276: a GET reads facts or saved text; only an explicit POST may start a generation. */
const jinxRead = (generate?: boolean) => (generate ? { ...jinxPending, method: "POST" } : jinxPending);
const decisionContextHeaders = { "X-BTB-Decision-Context": "decision-context.v3", "X-BTB-Rebuild": "btb-rebuild.v1", "X-BTB-Selection-Display": "btb-selection-display.v2", "X-BTB-Match-Clock":"match-clock.v1" };

export function createHttpMobileApi(baseUrl: string): MobileApi {
  async function request<T>(
    path: string,
    schema: ZodType<T>,
    init: RequestInit = {},
    outerSignal?: AbortSignal,
    timeoutMs = requestTimeoutMs
  ): Promise<T> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);
    const abort = () => controller.abort();
    outerSignal?.addEventListener("abort", abort, { once: true });

    try {
      const token =
        runtimeConfig.authMode === "oauth"
          ? await getValidAccessToken()
          : undefined;
      if (runtimeConfig.authMode === "oauth" && !token) {
        throw new MobileApiError(
          "Güvenli oturum gerekli.",
          401,
          "UNAUTHENTICATED"
        );
      }
      const edge = runtimeConfig.authMode === "edge";
      const response = await fetch(`${baseUrl}${path}`, {
        ...init,
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          ...getApiAuthHeaders(runtimeConfig.pilotAccessKey, token),
          ...Object.fromEntries(new Headers(init.headers).entries())
        },
        // An expired Access session answers with a redirect to its login page;
        // keep it visible instead of following it into a cross-origin failure.
        ...(edge ? { redirect: "manual" as const } : {}),
        signal: controller.signal
      });

      if (edge && isEdgeSessionLost(response)) {
        const host = browserReloadHost();
        if (!host || !recoverEdgeSession(host)) {
          requestEdgeRecovery();
        }
        throw new MobileApiError(
          "Oturum süresi doldu; giriş sayfası yeniden açılıyor.",
          401,
          "EDGE_SESSION_EXPIRED"
        );
      }

      if (!response.ok) {
        let message = `Mobil servis hatası (${response.status}).`;
        let code: string | undefined;
        try {
          const errorBody = (await response.json()) as {
            message?: string;
            code?: string;
          };
          message = errorBody.message || message;
          code = errorBody.code;
        } catch {
          // A non-JSON error body must not hide the HTTP status.
        }
        if (response.status === 400 && code === "INVALID_DECISION_CONTEXT_VERSION" &&
            new Headers(init.headers).get("X-BTB-Decision-Context") === "decision-context.v3") {
          const headers = new Headers(init.headers);
          headers.set("X-BTB-Decision-Context", "decision-context.v2");
          return await request(path, schema, { ...init, headers }, controller.signal);
        }
        if (response.status === 401 && runtimeConfig.authMode === "oauth") {
          await clearSession("reauth");
        }
        throw new MobileApiError(message, response.status, code);
      }

      const data: unknown =
        response.status === 204 ? undefined : await response.json();
      const requestedContext = new Headers(init.headers).get("X-BTB-Decision-Context");
      assertDecisionContextResponse(path, data, requestedContext, response.headers.get("X-BTB-Decision-Context"));
      if (new Headers(init.headers).has("X-BTB-Rebuild") && response.headers.get("X-BTB-Rebuild") !== "btb-rebuild.v1")
        throw new MobileApiError("Yeni algoritma sözleşmesi henüz kullanılamıyor.", 503, "REBUILD_VERSION_UNSUPPORTED");
      return schema.parse(data);
    } catch (error) {
      if (error instanceof MobileApiError) {
        throw error;
      }
      if (controller.signal.aborted) {
        throw new MobileApiError(
          "Mobil servis zaman aşımına uğradı.",
          408,
          "REQUEST_TIMEOUT"
        );
      }
      throw new MobileApiError(
        error instanceof Error ? error.message : "Mobil servise ulaşılamadı."
      );
    } finally {
      clearTimeout(timeout);
      outerSignal?.removeEventListener("abort", abort);
    }
  }

  // Summary-only breakdown and the frozen display facts (league, kickoff,
  // settled score) for both Karar günlüğü reads.
  const reportHeaders = { "X-BTB-Rebuild": "btb-rebuild.v1", "X-BTB-Report-Breakdown": "summary.v1", "X-BTB-Report-Facts": "match-facts.v1" };
  return {
    async getDailyCoupons(date, signal) {
      const path = `/v1/btb/daily-coupons/v2?date=${encodeURIComponent(dailyCouponDateSchema.parse(date))}`;
      const day = await request(path, dailyCouponsSchema, {}, signal);
      if (day.bettingDate !== date) {
        throw new MobileApiError("İstenen güne ait kuponlar doğrulanamadı.", 502, "DAILY_COUPON_DATE_MISMATCH");
      }
      return day;
    },
    async getDailyCouponWindow(through, days, signal) {
      const window = await request(`/v1/btb/daily-coupons/v2/window/${encodeURIComponent(dailyCouponDateSchema.parse(through))}/${days}`,
        dailyCouponWindowSchema, {}, signal);
      if (window.window.through !== through || window.window.days !== days) {
        throw new MobileApiError("İstenen döneme ait kuponlar doğrulanamadı.", 502, "DAILY_COUPON_WINDOW_MISMATCH");
      }
      return window;
    },
    async getDailyCouponMatchStates(keys, signal) {
      const response = await request(`/v1/btb/daily-coupons/v2/match-states?keys=${encodeURIComponent(keys.join(","))}`,
        dailyCouponMatchStatesSchema, {}, signal);
      if (response.matches.some(({ matchKey }) => !keys.includes(matchKey)) ||
          new Set(response.matches.map(({ matchKey }) => matchKey)).size !== response.matches.length) {
        throw new MobileApiError("İstenen maç skorları doğrulanamadı.", 502, "DAILY_COUPON_MATCH_STATE_MISMATCH");
      }
      return response.matches;
    },
    getDailyCouponLatestOdds: (signal) =>
      request("/v1/btb/daily-coupons/v2/latest-odds", dailyCouponLatestOddsSchema, {}, signal, 30_000),
    async getDailyCouponEvidence(date, signal) {
      const evidence = await request(`/v1/btb/daily-coupons/v2/evidence?date=${encodeURIComponent(dailyCouponDateSchema.parse(date))}`,
        dailyCouponEvidenceSchema, {}, signal);
      if (evidence.bettingDate !== date) {
        throw new MobileApiError("İstenen güne ait kupon kanıtı doğrulanamadı.", 502, "DAILY_COUPON_EVIDENCE_DATE_MISMATCH");
      }
      return evidence;
    },
    async createBetslipFill(target) {
      const body = "tier" in target ? { tier: betslipFillTierSchema.parse(target.tier) } : { matchKey: target.matchKey };
      const fill = await request("/v1/btb/betslip-fills", betslipFillSchema, { method: "POST", body: JSON.stringify(body) });
      if (fill.tier !== ("tier" in target ? target.tier : "SUPER")) throw new MobileApiError("Doldurma isteği doğrulanamadı.", 502, "BETSLIP_FILL_MISMATCH");
      return fill;
    },
    async getBetslipFill(id, signal) {
      const fill = await request(`/v1/btb/betslip-fills/${encodeURIComponent(id)}`, betslipFillSchema, {}, signal);
      if (fill.id !== id) throw new MobileApiError("Doldurma isteği doğrulanamadı.", 502, "BETSLIP_FILL_MISMATCH");
      return fill;
    },
    async getBetslipLegs(target, signal) {
      const path = "tier" in target ? `/v1/btb/betslip-legs/${encodeURIComponent(betslipFillTierSchema.parse(target.tier))}`
        : `/v1/btb/betslip-legs/super/${encodeURIComponent(target.matchKey)}`;
      const legs = await request(path, betslipLegsSchema, {}, signal);
      if (legs.tier !== ("tier" in target ? target.tier : "SUPER")) throw new MobileApiError("Kupon seçimleri doğrulanamadı.", 502, "BETSLIP_LEGS_MISMATCH");
      return legs;
    },
    getMatchSelectionComparison: (key, signal) => request(`/v1/btb/matches/${encodeURIComponent(key)}/selection-comparison`, selectionComparisonSchema, {}, signal),
    getMatchSelectionHistory: (key, signal) => request(`/v1/btb/matches/${encodeURIComponent(key)}/selection-history`, selectionHistorySchema, {}, signal),
    getMatchC2Verdicts: (key, signal) => request(`/v1/btb/matches/${encodeURIComponent(key)}/c2`, c2VerdictsSchema, {}, signal),
    getC2Verdicts: (through, days, signal) => request(`/v1/btb/c2/v1/window/${encodeURIComponent(through)}/${days}`, c2VerdictsSchema, {}, signal),
    getSelectionDecisions: (rule, through, days, signal) => request(`/v1/btb/selection/v1/rules/${encodeURIComponent(rule)}/window/${encodeURIComponent(through)}/${days}`,
      selectionDecisionsSchema, {}, signal),
    getRebuildMatch: (key, signal) => request(`/v1/btb/rebuild/v1/matches/${encodeURIComponent(key)}`, rebuildMatchSchema,
      { headers: { "X-BTB-Rebuild": "btb-rebuild.v1", "X-BTB-Selection-Display": "btb-selection-display.v2" } }, signal),
    getRebuildReport: signal => request("/v1/btb/rebuild/v1/report", rebuildReportSchema,
      { headers: { "X-BTB-Rebuild": "btb-rebuild.v1" } }, signal),
    getRebuildCohortsReport: signal => request("/v1/btb/rebuild/v2/report", rebuildCohortsReportSchema,
      { headers: { ...reportHeaders, "X-BTB-Report-Periods": "recent-days.v1", "X-BTB-Report-Settlements": "settlement-time.v1" } }, signal),
    getRebuildReportWindow: (days, through, signal) => request(`/v1/btb/rebuild/v2/report/window/${encodeURIComponent(through)}/${days}`,
      rebuildCohortsReportSchema, { headers: reportHeaders }, signal),
    getRebuildSeries: (signal) => request("/v1/btb/rebuild/v2/report/series", rebuildSeriesSchema, {}, signal),
    getRebuildStatistics: (key, signal) => request(`/v1/btb/rebuild/v1/matches/${encodeURIComponent(key)}/statistics`, rebuildStatisticsSchema,
      { headers: { "X-BTB-Rebuild": "btb-rebuild.v1", "X-BTB-Statistics-Fallback": "recorded-provider.v1" } }, signal),
    getRebuildPressureHistory: (key, signal) => request(`/v1/btb/rebuild/v1/matches/${encodeURIComponent(key)}/pressure-history`, rebuildObservedPressureHistorySchema,
      { headers: { "X-BTB-Rebuild": "btb-rebuild.v1", "X-BTB-Pressure-Activity": "observed-window.v2", "X-BTB-Pressure-Totals": "observed-pressure-totals.v1" } }, signal),
    getRebuildPoolPath: (key, signal) => request(`/v1/btb/rebuild/v1/matches/${encodeURIComponent(key)}/pool-path`, rebuildPoolPathSchema,
      { headers: { "X-BTB-Rebuild": "btb-rebuild.v1", "X-BTB-Pool-Distribution": "score-distribution.v1" } }, signal),
    getDashboard: (signal) =>
      request("/v1/dashboard", dashboardSchema, { headers: decisionContextHeaders }, signal),
    getMatches: (signal) =>
      request("/v1/btb/matches", matchListSchema, { headers: decisionContextHeaders }, signal),
    getAdaptationDeviations: (signal) =>
      request("/v1/btb/adaptations/deviations", adaptationDeviationsSchema, {}, signal),
    updateAdaptationDeviation: (deviation, change) =>
      request(`/v1/btb/adaptations/deviations/${encodeURIComponent(deviation)}`, adaptationDeviationsSchema,
        { method: "PUT", body: JSON.stringify(change) }),
    getAllMatches: (signal) =>
      request("/v1/btb/matches", matchListSchema, { headers: { ...decisionContextHeaders, "X-BTB-Fixture-Scope": "btb-fixture-scope.all" } }, signal),
    getMatchInsights: (signal) =>
      request(
        "/v1/btb/match-insights",
        matchInsightListSchema,
        {},
        signal
      ),
    getMatchInsight: (key, signal) =>
      request(
        `/v1/btb/match-insights/${encodeURIComponent(key)}`,
        matchInsightSchema,
        { headers: { "X-BTB-Goal-Markets": "1" } },
        signal
      ),
    getMatchLeagueContext: (key, signal) =>
      request(
        `/v1/btb/matches/${encodeURIComponent(key)}/league-context`,
        matchLeagueContextSchema,
        {},
        signal
      ),
    getMatch: (key, signal) =>
      request(
        `/v1/btb/matches/${encodeURIComponent(key)}`,
        matchDetailSchema,
        { headers: { ...decisionContextHeaders, "X-BTB-Journey-Display": "2", "X-BTB-Goal-Markets": "1" } },
        signal
      ),
    getMatchPeriodScore: (key, signal) =>
      request(
        `/v1/btb/matches/${encodeURIComponent(key)}/period-score`,
        periodScoreContextSchema,
        {},
        signal
      ),
    getMatchLiveContext: (key, signal) =>
      request(
        `/v1/btb/matches/${encodeURIComponent(key)}/live-context`,
        liveContextSchema,
        {},
        signal
      ),
    getMatchTeamForm: (key, signal) =>
      request(
        `/v1/btb/matches/${encodeURIComponent(key)}/team-form`,
        teamFormContextSchema,
        {},
        signal
      ),
    getMatchPath: (key, signal) =>
      request(
        `/v1/btb/matches/${encodeURIComponent(key)}/match-path`,
        matchPathContextSchema,
        {},
        signal
      ),
    getMatchJourney: (key, signal) =>
      request(`/v1/btb/matches/${encodeURIComponent(key)}/match-journey`, matchJourneySchema,
        { headers: { ...decisionContextHeaders, "X-BTB-Match-Journey-Version": "match-journey.v4" } }, signal),
    getMatchAnalysisContext: (key, signal) => request(
      `/v1/btb/matches/${encodeURIComponent(key)}/analysis-context`, analysisContextSchema,
      { headers: { ...decisionContextHeaders, "X-BTB-Goal-Markets": "1", "X-BTB-Analysis-Features": [
        ...(runtimeConfig.matchPathIntelligence === "LIVE" ? ["journey"] : []),
        ...(runtimeConfig.teamFormIntelligence === "LIVE" ? ["form"] : []),
        "standings"
      ].join(",") } }, signal),
    getJinxNewsBrief: (key, refresh, signal) =>
      request("/v1/btb/matches/" + encodeURIComponent(key) + "/news-brief", jinxNewsBriefSchema,
        { headers: { "X-BTB-Jinx-News": "btb-jinx-news.v1", ...(refresh ? { "X-BTB-Jinx-News-Refresh": "1" } : {}) } }, signal, 70_000),
    getJinxSuperNews: (signal) => request("/v1/btb/jinx/v1/super-news", z.array(jinxNewsBriefSchema), {}, signal),
    getJinxNotes: (key, signal, generate) =>
      request("/v1/btb/matches/" + encodeURIComponent(key) + "/jinx-notes", jinxNotesSchema,
        { headers: { "X-BTB-Jinx-Notes": "btb-jinx-notes.v1" }, ...(generate ? { method: "POST" } : {}) }, signal, generate ? 45_000 : undefined),
    getJinxDailyLines: (signal) =>
      request("/v1/btb/jinx/daily-lines", jinxDailyLinesSchema, { headers: { "X-BTB-Jinx-Lines": "btb-jinx-lines.v1" } }, signal),
    getJinxCouponReading: (date, tier, fixtureId, signal, generate) =>
      request(`/v1/btb/jinx/v1/coupon-reading?date=${encodeURIComponent(date)}&tier=${tier}&fixture=${encodeURIComponent(fixtureId)}`, jinxInsightSchema, jinxRead(generate), signal, 30_000),
    getJinxDailyBrief: (signal, generate) => request("/v1/btb/jinx/v1/daily-brief", jinxInsightSchema,
      generate ? { method: "POST" } : {}, signal, generate ? 65_000 : 30_000),
    getJinxMatchStory: (key, signal, generate) =>
      request(`/v1/btb/jinx/v1/matches/${encodeURIComponent(key)}/story`, jinxInsightSchema, jinxRead(generate), signal, 30_000),
    getJinxTotoReading: (gcNo, version, signal, generate) =>
      request(`/v1/btb/jinx/v1/toto/${gcNo}/${version}`, jinxInsightSchema, jinxRead(generate), signal, 30_000),
    getJinxMatchDossier: (key, signal, generate) =>
      request(`/v1/btb/jinx/v1/matches/${encodeURIComponent(key)}/dossier`, jinxInsightSchema, jinxRead(generate), signal, 30_000),
    getJinxWeeklyMemo: (signal, generate) => request("/v1/btb/jinx/v1/weekly", jinxInsightSchema,
      generate ? { method: "POST" } : {}, signal, generate ? 65_000 : 30_000),
    getJinxDecisionReview: (key, decisionId, signal, generate) =>
      request(`/v1/btb/jinx/v1/matches/${encodeURIComponent(key)}/decisions/${encodeURIComponent(decisionId)}/review`, jinxInsightSchema, jinxRead(generate), signal, 30_000),
    getJinxLiveMoment: (key, signal, generate) =>
      request(`/v1/btb/jinx/v1/matches/${encodeURIComponent(key)}/moment`, jinxInsightSchema, jinxRead(generate), signal, 30_000),
    getJinxSearch: (query, signal, explicit) =>
      request(`/v1/btb/jinx/v1/search?q=${encodeURIComponent(query)}`, jinxSearchSchema, explicit ? { method: "POST" } : {}, signal, 20_000),
    askJinx: (question, previous) =>
      request("/v1/btb/jinx/v1/ask", jinxAskSchema, { method: "POST", headers: { "X-BTB-Jinx-Ask": "v2" },
        body: JSON.stringify(previous ? { question, previous } : { question }) }, undefined, 45_000),
    getJinxAiStatus: (signal) => request("/v1/btb/jinx/v2/ai-status", jinxAiStatusV2Schema, {}, signal),
    flagJinxLine: (feature, reason) =>
      request("/v1/btb/jinx/v1/flags", jinxFlagSchema, { method: "POST", body: JSON.stringify({ feature, reason }) }, undefined, 10_000),

    getMatchSuperLogs: (key, signal) =>
      request(
        `/v1/btb/matches/${encodeURIComponent(key)}/super-logs`,
        superLogListSchema,
        {},
        signal
      ),
    getSuperLogs: (signal) =>
      request("/v1/super/logs", superLogListSchema, {}, signal),
    getSuperKpis: (signal) =>
      request("/v1/super/kpis", superKpisSchema, {}, signal),
    getSuperLog: (key, signal) =>
      request(
        `/v1/super/logs/${encodeURIComponent(key)}`,
        superLogDetailSchema,
        { headers: decisionContextHeaders },
        signal
      ),
    getSuperLogPeriodScore: (key, signal) =>
      request(
        `/v1/super/logs/${encodeURIComponent(key)}/period-score`,
        periodScoreContextSchema,
        {},
        signal
      ),
    // Both ask for btb-toto-live.v1 (an older BFF ignores it and sends no `live`), and a
    // match that finished on the live feed is settled at once (owner 2026-11-26).
    getTotoPrograms: (signal) =>
      request("/v1/toto/programs", totoProgramListSchema,
        { headers: { ...totoDisplayHeaders, "X-BTB-Toto-Live": "btb-toto-live.v1" } }, signal)
        .then((programs) => programs.map(settleTotoFromLive)),
    getTotoProgram: (gcNo, version, signal) =>
      request(
        `/v1/toto/programs/${gcNo}/${version}`,
        totoProgramSchema,
        { headers: { ...totoDisplayHeaders, "X-BTB-Toto-Live": "btb-toto-live.v1", "X-BTB-Toto-Evidence": "btb-toto-evidence.v1",
          "X-BTB-Toto-Budget": "btb-toto-budget.v1" } },
        signal
      ).then(settleTotoFromLive),
    registerDevice: async (token, platform, installationId, signal) => {
      await request(
        "/v1/devices",
        // The endpoint deliberately returns a stable empty acknowledgement.
        z.strictObject({}),
        {
          method: "POST",
          body: JSON.stringify(
            buildDeviceRegistrationPayload(token, platform, installationId)
          )
        },
        signal
      );
    },
    unregisterDevice: async (installationId, signal) => {
      await request(
        `/v1/devices/${encodeURIComponent(installationId)}`,
        z.undefined(),
        { method: "DELETE" },
        signal
      );
    }
  };
}
