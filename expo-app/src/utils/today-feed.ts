import type { DailyCouponDay } from "@/src/api/daily-coupons-schema";
import type { RebuildCohortsReport } from "@/src/api/rebuild-schemas";
import type { TotoProgram } from "@/src/api/schemas";
import { formatSelection } from "./format";
import { formatQuote, resultPresentation, type Tone } from "./rebuild-display";
import { rebuildCalendarDay } from "./rebuild-current";

/**
 * Bugün neler oldu (owner 2026-12-05, APP_LEVEL_UP_REVIEW P2): one timeline
 * of today's BTB decisions, Daily Coupon publications and results, and Toto
 * changes, newest first. Coupon results belong to the day they were recorded.
 */
export type FeedKind = "DECISION" | "COUPON" | "COUPON_RESULT" | "TOTO";
export type FeedOutcome = "HIT" | "MISS";
type MatchOutcome = { id: string; title: string; detail: string; outcome: FeedOutcome; label: string };
export type FeedItem = {
  id: string; at: string; kind: FeedKind; title: string; detail: string;
  status: { label: string; tone: Tone } | null; stars?: number; href: { pathname: string; params?: Record<string, string | number> };
  outcome?: FeedOutcome; matches?: MatchOutcome[];
};

const tierNames = { BANKO: "Banko", DENGELI: "Dengeli", RISKLI: "Riskli" } as const;
const couponStatus = {
  PENDING: { label: "BEKLİYOR", tone: "pending" }, WON: { label: "KAZANDI", tone: "positive" },
  LOST: { label: "KAYBETTİ", tone: "negative" }, VOID: { label: "İPTAL", tone: "neutral" }
} as const satisfies Record<string, { label: string; tone: Tone }>;
const totoStatus = {
  ACTIVE: { label: "OYNANIYOR", tone: "pending" }, WAITING_RESULT: { label: "SONUÇ BEKLİYOR", tone: "pending" },
  RESULTED: { label: "SONUÇLANDI", tone: "positive" }, ERROR: { label: "HATA", tone: "negative" }
} as const satisfies Record<TotoProgram["status"], { label: string; tone: Tone }>;
const odds = new Intl.NumberFormat("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function buildTodayFeed({ today, report, coupons, programs }: {
  today: string; report: RebuildCohortsReport | undefined; coupons: readonly DailyCouponDay[] | undefined;
  programs: readonly TotoProgram[] | undefined;
}): FeedItem[] {
  const items: FeedItem[] = [];
  const isToday = (iso: string) => rebuildCalendarDay(iso) === today;
  for (const r of report?.availability === "AVAILABLE" ? report.recommendations : []) {
    const outcome = r.result.state === "WIN" ? "HIT" : r.result.state === "LOSS" ? "MISS" : null;
    const settledToday = outcome && r.settledAt && isToday(r.settledAt) ? r.settledAt : null;
    if (!settledToday && !isToday(r.publishedAt)) continue;
    const score = outcome && r.match?.finalScore ? `MS ${r.match.finalScore.home}–${r.match.finalScore.away}` : `${r.minute}′ · ${r.homeScore}–${r.awayScore}`;
    items.push({ id: `d:${r.decisionId}`, at: settledToday ?? r.publishedAt, kind: "DECISION", title: `${r.homeTeam} – ${r.awayTeam}`,
      detail: `${formatSelection(r.market)} · ${formatQuote(r.quote)} · ${score}`, ...(outcome ? { outcome } : {}),
      status: { label: resultPresentation[r.result.state].pill, tone: resultPresentation[r.result.state].tone }, stars: r.stars,
      href: { pathname: "/super/[key]", params: { key: r.decisionId, match: r.matchKey } } });
  }
  for (const coupon of coupons ?? []) {
    const href = { pathname: "/super", params: { view: "COUPONS", couponDate: coupon.bettingDate } };
    for (const tier of coupon.tiers) {
      if (tier.status !== "AVAILABLE") continue;
      const name = tierNames[tier.tier];
      const total = `${tier.legs.length} maç · toplam oran ${odds.format(tier.totalOdds)}`;
      const key = `${coupon.bettingDate}:${tier.tier}`;
      const settledToday = tier.settlement !== "PENDING" && tier.settlementUpdatedAt && isToday(tier.settlementUpdatedAt);
      const matches = tier.legs.flatMap<MatchOutcome>((leg) => {
        if (leg.result !== "WON" && leg.result !== "LOST") return [];
        const detail = [leg.selection, leg.finalScore ? `MS ${leg.finalScore.home}–${leg.finalScore.away}` : null].filter(Boolean).join(" · ");
        return [{ id: leg.fixtureId, title: `${leg.home} – ${leg.away}`, detail,
          outcome: leg.result === "WON" ? "HIT" : "MISS", label: leg.result === "WON" ? "TUTTU" : "YATTI" }];
      });
      if (isToday(coupon.publication.publishedAt)) {
        items.push({ id: `c:${key}`, at: coupon.publication.publishedAt, kind: "COUPON", title: `${name} kuponu yayımlandı`, detail: total,
          status: null, href, ...(!settledToday && matches.length ? { matches } : {}) });
      }
      if (settledToday && tier.settlementUpdatedAt) {
        const revised = (tier.settlementRevision ?? 1) > 1;
        items.push({ id: `cr:${key}:${tier.settlementRevision ?? 1}`, at: tier.settlementUpdatedAt, kind: "COUPON_RESULT",
          title: revised ? `${name} kuponunun sonucu güncellendi` : `${name} kuponu sonuçlandı`,
          detail: coupon.bettingDate === today ? total : `${couponDay.format(new Date(coupon.bettingDate))} · ${total}`,
          status: couponStatus[tier.settlement], href, matches });
      }
    }
  }
  for (const p of programs ?? []) {
    if (!isToday(p.updatedAt)) continue;
    const hits = p.status === "RESULTED" && p.mainHits !== null ? ` · ana tahmin ${p.mainHits}${p.coverageHits !== null ? `, kapsam ${p.coverageHits}` : ""}` : "";
    const matches = p.predictions.flatMap<MatchOutcome>((prediction) => {
      if (!prediction.actualResult || prediction.live?.provisionalResult || prediction.result === "OPEN") return [];
      const score = prediction.homeScore !== null && prediction.awayScore !== null ? ` · MS ${prediction.homeScore}–${prediction.awayScore}` : "";
      return [{ id: String(prediction.matchNo), title: prediction.matchName,
        detail: `Ana ${prediction.mainPick} · Kupon ${prediction.coverage} · Sonuç ${prediction.actualResult}${score}`,
        outcome: prediction.result === "MISS" ? "MISS" : "HIT",
        label: prediction.result === "MAIN_HIT" ? "ANA İSABET" : prediction.result === "COVERED" ? "KAPSAMDA" : "YATTI" }];
    });
    items.push({ id: `t:${p.gcNo}:${p.version}`, at: p.updatedAt, kind: "TOTO", title: `Spor Toto · Program ${p.gcNo}`,
      detail: `${p.weekText}${hits}`, status: totoStatus[p.status], matches,
      href: { pathname: "/toto/[gcNo]/[version]", params: { gcNo: p.gcNo, version: p.version } } });
  }
  return items.sort((a, b) => Date.parse(b.at) - Date.parse(a.at) || a.id.localeCompare(b.id));
}

export function filterFeedOutcome(items: readonly FeedItem[], outcome: "ALL" | FeedOutcome): readonly FeedItem[] {
  if (outcome === "ALL") return items;
  return items.flatMap((item) => {
    if (item.outcome === outcome) return [item];
    const matches = item.matches?.filter((match) => match.outcome === outcome);
    return matches?.length ? [{ ...item, matches }] : [];
  });
}

export type FeedSummary = { decisions: number; wins: number; losses: number; pending: number; coupons: number; couponResults: number };

export function feedSummary(items: readonly FeedItem[]): FeedSummary {
  const decisions = items.filter((i) => i.kind === "DECISION");
  return {
    decisions: decisions.length,
    wins: decisions.filter((i) => i.status?.tone === "positive").length,
    losses: decisions.filter((i) => i.status?.tone === "negative").length,
    pending: decisions.filter((i) => i.status?.tone === "pending").length,
    coupons: items.filter((i) => i.kind === "COUPON").length,
    couponResults: items.filter((i) => i.kind === "COUPON_RESULT").length
  };
}

const clock = new Intl.DateTimeFormat("tr-TR", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Istanbul" });
const couponDay = new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "short", timeZone: "UTC" });
export const feedTime = (iso: string): string => clock.format(new Date(iso));
