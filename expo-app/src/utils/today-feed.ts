import type { DailyCoupons } from "@/src/api/daily-coupons-schema";
import type { RebuildCohortsReport } from "@/src/api/rebuild-schemas";
import type { TotoProgram } from "@/src/api/schemas";
import { formatSelection } from "./format";
import { formatQuote, resultPresentation, type Tone } from "./rebuild-display";
import { rebuildCalendarDay } from "./rebuild-current";

/**
 * Bugün neler oldu (owner 2026-12-05, APP_LEVEL_UP_REVIEW P2): one timeline
 * of today's BTB decisions, Daily Coupon publications and results, and Toto
 * changes, newest first. Built from reads the app already makes; on the web,
 * which has no push, it stands in for notifications. Display only.
 */
export type FeedKind = "DECISION" | "COUPON" | "COUPON_RESULT" | "TOTO";
export type FeedItem = {
  id: string; at: string; kind: FeedKind; title: string; detail: string;
  status: { label: string; tone: Tone } | null; stars?: number; href: { pathname: string; params?: Record<string, string | number> };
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
  today: string; report: RebuildCohortsReport | undefined; coupons: DailyCoupons | undefined; programs: readonly TotoProgram[] | undefined;
}): FeedItem[] {
  const items: FeedItem[] = [];
  const isToday = (iso: string) => rebuildCalendarDay(iso) === today;
  for (const r of report?.availability === "AVAILABLE" ? report.recommendations : []) {
    if (!isToday(r.publishedAt)) continue;
    items.push({ id: `d:${r.decisionId}`, at: r.publishedAt, kind: "DECISION", title: `${r.homeTeam} – ${r.awayTeam}`,
      detail: `${formatSelection(r.market)} · ${formatQuote(r.quote)} · ${r.minute}′ · ${r.homeScore}–${r.awayScore}`,
      status: { label: resultPresentation[r.result.state].pill, tone: resultPresentation[r.result.state].tone }, stars: r.stars,
      href: { pathname: "/super/[key]", params: { key: r.decisionId, match: r.matchKey } } });
  }
  if (coupons?.status === "AVAILABLE" && coupons.bettingDate === today) {
    for (const tier of coupons.tiers) {
      if (tier.status !== "AVAILABLE") continue;
      const name = tierNames[tier.tier];
      const total = `${tier.legs.length} maç · toplam oran ${odds.format(tier.totalOdds)}`;
      items.push({ id: `c:${tier.tier}`, at: coupons.publication.publishedAt, kind: "COUPON", title: `${name} kuponu yayımlandı`, detail: total,
        status: null, href: { pathname: "/super", params: { view: "COUPONS" } } });
      if (tier.settlement !== "PENDING" && tier.settlementUpdatedAt) {
        items.push({ id: `cr:${tier.tier}:${tier.settlementRevision ?? 1}`, at: tier.settlementUpdatedAt, kind: "COUPON_RESULT",
          title: `${name} kuponu sonuçlandı`, detail: total, status: couponStatus[tier.settlement],
          href: { pathname: "/super", params: { view: "COUPONS" } } });
      }
    }
  }
  for (const p of programs ?? []) {
    if (!isToday(p.updatedAt)) continue;
    const hits = p.status === "RESULTED" && p.mainHits !== null ? ` · ana tahmin ${p.mainHits}${p.coverageHits !== null ? `, kapsam ${p.coverageHits}` : ""}` : "";
    items.push({ id: `t:${p.gcNo}:${p.version}`, at: p.updatedAt, kind: "TOTO", title: `Spor Toto · Program ${p.gcNo}`,
      detail: `${p.weekText}${hits}`, status: totoStatus[p.status],
      href: { pathname: "/toto/[gcNo]/[version]", params: { gcNo: p.gcNo, version: p.version } } });
  }
  return items.sort((a, b) => b.at.localeCompare(a.at) || a.id.localeCompare(b.id));
}

export type FeedSummary = { decisions: number; wins: number; losses: number; pending: number; coupons: number };

export function feedSummary(items: readonly FeedItem[]): FeedSummary {
  const decisions = items.filter((i) => i.kind === "DECISION");
  return {
    decisions: decisions.length,
    wins: decisions.filter((i) => i.status?.tone === "positive").length,
    losses: decisions.filter((i) => i.status?.tone === "negative").length,
    pending: decisions.filter((i) => i.status?.tone === "pending").length,
    coupons: items.filter((i) => i.kind === "COUPON").length
  };
}

const clock = new Intl.DateTimeFormat("tr-TR", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Istanbul" });
export const feedTime = (iso: string): string => clock.format(new Date(iso));
