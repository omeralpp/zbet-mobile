/**
 * Data-quality notices (NXT-OBS-270, split from NXT-OBS-268 h).
 *
 * Deterministic and client-side: every line comes from a field the DTOs
 * already carry, and no model is asked. The notice tells the owner which part
 * of the screen may be incomplete or out of date; it never says what to play.
 * Frozen intake (NXT-OBS-032) is not detectable today and is not guessed at.
 */

export type DataQualityKind = "STATISTICS" | "ODDS" | "SETTLEMENT" | "LIVE_CONTEXT";
export type DataQualityIssue = { kind: DataQualityKind; text: string };

const inPlay = (status: string | null | undefined) => status === "LIVE" || status === "HALF_TIME";

/** Match detail: RB1 statistics, the published selection's market, its result and the live event feed. */
export function matchDataQuality(input: {
  status: string;
  isRebuild: boolean;
  statistics?: { availability: "AVAILABLE" | "PARTIAL" | "NOT_STARTED" | "UNAVAILABLE" } | undefined;
  statisticsFailed?: boolean;
  statisticsLoading?: boolean;
  /** The hero's published selection, when one is on screen. */
  selection?: { result: string; closed: boolean; decided: boolean; currentQuote: boolean } | null;
  liveContext?: { availability: "OK" | "DEGRADED" | "UNAVAILABLE" | "FAILED"; stale?: boolean | undefined; refreshFailed?: boolean | undefined } | undefined;
  liveContextFailed?: boolean;
}): DataQualityIssue[] {
  const issues: DataQualityIssue[] = [];
  const live = inPlay(input.status);
  const played = live || input.status === "FINISHED";

  if (input.isRebuild && played && !input.statisticsLoading) {
    const availability = input.statistics?.availability;
    if (input.statisticsFailed || availability === "UNAVAILABLE") {
      issues.push({ kind: "STATISTICS", text: "Saha istatistikleri şu anda alınamıyor." });
    } else if (availability === "PARTIAL") {
      issues.push({ kind: "STATISTICS", text: "Saha istatistiklerinin bir bölümü eksik." });
    } else if (live && (availability === "NOT_STARTED" || !input.statistics)) {
      issues.push({ kind: "STATISTICS", text: "Saha istatistikleri henüz gelmedi." });
    }
  }

  const selection = input.selection;
  if (live && selection && selection.result === "PENDING" && !selection.decided) {
    if (selection.closed) {
      issues.push({ kind: "ODDS", text: "Seçilen piyasa son kontrolde kapalıydı; gösterilen oran güncel değil." });
    } else if (!selection.currentQuote) {
      issues.push({ kind: "ODDS", text: "Seçimin güncel oranı doğrulanamadı; seçim anındaki oran gösteriliyor." });
    }
  }

  if (input.status === "FINISHED" && selection && (selection.result === "PENDING" || selection.result === "UNRESOLVED")) {
    issues.push({ kind: "SETTLEMENT", text: "Maç bitti; kararın sonucu henüz işlenmedi." });
  }

  if (live) {
    const context = input.liveContext;
    if (input.liveContextFailed || context?.availability === "FAILED") {
      issues.push({ kind: "LIVE_CONTEXT", text: "Gol ve kart akışı alınamadı." });
    } else if (context?.availability === "DEGRADED") {
      issues.push({ kind: "LIVE_CONTEXT", text: "Gol ve kart akışının bir bölümü eksik." });
    } else if (context && context.availability !== "UNAVAILABLE" && (context.refreshFailed || context.stale)) {
      issues.push({ kind: "LIVE_CONTEXT", text: "Gol ve kart akışı güncel olmayabilir." });
    }
  }
  return issues;
}

/** Coupon match detail: the leg's latest Bilyoner price, its live score and its result. */
export function couponLegDataQuality(input: {
  /** Latest prices are shown only while the coupon is open. */
  open: boolean;
  latestOdds?: { state: "OPEN" | "SUSPENDED" | "NOT_OFFERED" | "UNAVAILABLE" } | undefined;
  latestOddsFailed?: boolean;
  latestOddsLoading?: boolean;
  /** The leg is waiting for a live score (today, no final score yet, kickoff passed). */
  awaitingLiveScore: boolean;
  liveStatus?: string | undefined;
  liveFailed?: boolean;
  result: "PENDING" | "WON" | "LOST" | "VOID" | null;
  finalScore: boolean;
}): DataQualityIssue[] {
  const issues: DataQualityIssue[] = [];

  if (input.open && !input.latestOddsLoading) {
    const state = input.latestOdds?.state;
    if (input.latestOddsFailed || state === "UNAVAILABLE" || (!input.latestOdds && !input.latestOddsFailed)) {
      issues.push({ kind: "ODDS", text: "Güncel Bilyoner oranı alınamadı; yayınlanan oran gösteriliyor." });
    } else if (state === "SUSPENDED") {
      issues.push({ kind: "ODDS", text: "Bu piyasa Bilyoner'de şu anda kapalı." });
    } else if (state === "NOT_OFFERED") {
      issues.push({ kind: "ODDS", text: "Bu piyasa Bilyoner'de şu anda sunulmuyor." });
    }
  }

  if (input.awaitingLiveScore && input.liveFailed) {
    issues.push({ kind: "LIVE_CONTEXT", text: "Canlı skor alınamadı." });
  }

  const ended = input.finalScore || input.liveStatus === "FINISHED" || input.liveStatus === "NOT_PLAYED";
  if (ended && (input.result === null || input.result === "PENDING")) {
    issues.push({ kind: "SETTLEMENT", text: input.liveStatus === "NOT_PLAYED"
      ? "Maç oynanmadı; ayağın sonucu henüz işlenmedi." : "Maç bitti; ayağın sonucu henüz işlenmedi." });
  }
  return issues;
}
