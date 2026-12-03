import type { DailyCouponDay, DailyCouponEvidence, DailyCouponLeg } from "@/src/api/daily-coupons-schema";
import { couponEntries, filterCoupons, summarizeCoupons, type AvailableTier, type CouponSummary, type CouponTierName, type LiveLegState } from "./daily-coupon-view";

/**
 * Pure view logic of the coupon match detail (NXT-OBS-267, owner 2026-12-03).
 * Every figure here is either published by the coupon, frozen archive evidence
 * or plain arithmetic on the published odds: nothing is a new prediction.
 */

/** The share a decimal price implies before the bookmaker margin, 0..1. */
export function impliedShare(odds: number): number {
  return 1 / odds;
}

/** "%64,5": one decimal, Turkish comma, for shares between 0 and 1. */
export function formatShare(share: number): string {
  return `%${(Math.round(share * 1000) / 10).toFixed(1).replace(".", ",")}`;
}

export interface LegEvidence {
  archiveMatches: number | null;
  archiveHits: number | null;
  /** The coupon model's own estimate for this leg, never calibrated. */
  estimate: number | null;
  /** The coupon model's estimate for the whole coupon. */
  couponEstimate: number | null;
}

export function legEvidence(evidence: DailyCouponEvidence | undefined, tier: CouponTierName, fixtureId: string): LegEvidence | null {
  if (evidence?.status !== "AVAILABLE") return null;
  const row = evidence.tiers.find((item) => item.tier === tier);
  const leg = row?.legs.find((item) => item.fixtureId === fixtureId);
  if (!row || !leg) return null;
  return { archiveMatches: leg.archiveMatches, archiveHits: leg.archiveHits, estimate: leg.estimatedProbability, couponEstimate: row.estimatedProbability };
}

export interface EvidenceBar {
  key: "ARCHIVE" | "ESTIMATE" | "IMPLIED";
  label: string;
  share: number;
  detail: string;
}

/**
 * The evidence card's rows, in reading order: what the archive saw, what the
 * coupon model estimates, what the published price implies. A row whose input
 * is missing is left out rather than drawn at zero.
 */
export function evidenceBars(leg: Pick<DailyCouponLeg, "odds">, evidence: LegEvidence | null): EvidenceBar[] {
  const bars: EvidenceBar[] = [];
  if (evidence?.archiveMatches && evidence.archiveHits !== null) {
    bars.push({ key: "ARCHIVE", label: "Arşivde bu sonuç", share: evidence.archiveHits / evidence.archiveMatches,
      detail: `${evidence.archiveMatches} benzer maçın ${evidence.archiveHits} tanesi` });
  }
  if (evidence?.estimate != null) {
    bars.push({ key: "ESTIMATE", label: "Kupon modelinin tahmini", share: evidence.estimate, detail: "Modelin kendi tahmini; kalibre edilmiş olasılık değil" });
  }
  bars.push({ key: "IMPLIED", label: "Oranın karşılığı", share: impliedShare(leg.odds), detail: `1 / ${leg.odds.toFixed(2).replace(".", ",")} · marj dahil` });
  return bars;
}

export type MatchPhase =
  | { kind: "UPCOMING"; label: string }
  | { kind: "LIVE"; label: string }
  | { kind: "FINISHED"; label: string }
  | { kind: "WAITING"; label: string };

const clock = new Intl.DateTimeFormat("tr-TR", { timeZone: "Europe/Istanbul", hour: "2-digit", minute: "2-digit" });

/** "2 sa 15 dk", "45 dk", "1 dk": time until kickoff, never negative. */
export function countdown(from: number, to: number): string {
  const minutes = Math.max(1, Math.ceil((to - from) / 60_000));
  if (minutes < 60) return `${minutes} dk`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours >= 24) return `${Math.floor(hours / 24)} gün ${hours % 24} sa`;
  return rest ? `${hours} sa ${rest} dk` : `${hours} sa`;
}

export function matchPhase(leg: Pick<DailyCouponLeg, "kickoffAt" | "finalScore" | "result">, live: LiveLegState | undefined, now: number): MatchPhase {
  if (leg.finalScore || (leg.result && leg.result !== "PENDING")) return { kind: "FINISHED", label: "Maç sonucu" };
  if (live?.status === "LIVE" || live?.status === "HALF_TIME") return { kind: "LIVE", label: live.label };
  if (live?.status === "FINISHED" || live?.status === "NOT_PLAYED") return { kind: "WAITING", label: live.label };
  const kickoff = Date.parse(leg.kickoffAt);
  if (kickoff > now) return { kind: "UPCOMING", label: `${countdown(now, kickoff)} sonra · ${clock.format(new Date(kickoff))}` };
  return { kind: "WAITING", label: "Skor bekleniyor" };
}

export interface TimelineStep {
  key: "PUBLISHED" | "QUOTED" | "KICKOFF" | "LEG" | "COUPON";
  label: string;
  at: string | null;
  done: boolean;
}

/** Publication to coupon result, in order; a step not reached yet is open. */
export function couponTimeline(input: {
  publishedAt: string;
  leg: Pick<DailyCouponLeg, "kickoffAt" | "quotedAt" | "quoteTimeBasis" | "result">;
  tier: Pick<AvailableTier, "settlement" | "settlementUpdatedAt">;
  now: number;
}): TimelineStep[] {
  const { publishedAt, leg, tier, now } = input;
  const legDone = leg.result !== null && leg.result !== "PENDING";
  return [
    { key: "QUOTED", label: leg.quoteTimeBasis === "CAPTURE_UPPER_BOUND" ? "Oran kayıt sınırı" : "Oran kaydı", at: leg.quotedAt, done: true },
    { key: "PUBLISHED", label: "Bülten yayını", at: publishedAt, done: true },
    { key: "KICKOFF", label: "Başlama", at: leg.kickoffAt, done: Date.parse(leg.kickoffAt) <= now },
    { key: "LEG", label: "Maç sonucu", at: null, done: legDone },
    { key: "COUPON", label: "Kupon sonucu", at: tier.settlement !== "PENDING" ? tier.settlementUpdatedAt ?? null : null, done: tier.settlement !== "PENDING" }
  ];
}

/** The tier's record over a published window, today's open coupon included as pending. */
export function tierRecord(days: readonly DailyCouponDay[] | undefined, tier: CouponTierName): CouponSummary | null {
  if (!days) return null;
  const summary = summarizeCoupons(filterCoupons(couponEntries(days), tier, "ALL"));
  return summary.coupons ? summary : null;
}
