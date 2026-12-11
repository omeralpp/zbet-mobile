import type { InferDataFromTag, QueryKey } from "@tanstack/react-query";
import type * as Queries from "@/src/api/queries";
import type { MatchSummary } from "@/src/api/schemas";
import type { RebuildRecommendation } from "@/src/api/rebuild-schemas";
import { formatSelection } from "@/src/utils/format";
import { resultPresentation } from "@/src/utils/rebuild-display";
import { istanbulDay } from "@/src/utils/rebuild-log";

/**
 * Jinx's one line per screen per launch (owner decision 2026-12-11,
 * NXT-OBS-295). Pure: it reads only what a screen has already cached through
 * `ScreenCache`, so a note can never start a fetch or a model call, and it can
 * be tested without React Native. No line praises, blames or advises; a
 * screen with no meaningful fact stays silent rather than saying filler.
 * Özet has no entry: its greeting is its only line.
 */

type Data<Q extends { queryKey: QueryKey }> = InferDataFromTag<unknown, Q["queryKey"]>;
type Factory<F extends (...args: never[]) => { queryKey: QueryKey }> = Data<ReturnType<F>>;

export interface ScreenCache {
  matches(all: boolean): Data<typeof Queries.matchesQuery> | Data<typeof Queries.allMatchesQuery> | undefined;
  matchDetail(key: string): Factory<typeof Queries.matchAnalysisContextQuery>["sources"]["matchDetail"] | undefined;
  cohortsReport(): Data<typeof Queries.rebuildCohortsReportQuery> | undefined;
  rebuildMatch(key: string): Factory<typeof Queries.rebuildMatchQuery> | undefined;
  dailyCoupons(day: string): Factory<typeof Queries.dailyCouponsQuery> | undefined;
  totoPrograms(): Data<typeof Queries.totoProgramsQuery> | undefined;
  totoProgram(gcNo: number, version: number): Factory<typeof Queries.totoProgramQuery> | undefined;
  series(): Data<typeof Queries.rebuildSeriesQuery> | undefined;
  adaptationBands(): Data<typeof Queries.adaptationDeviationsQuery> | undefined;
  aiStatus(): Data<typeof Queries.jinxAiStatusQuery> | undefined;
}

export type ScreenParams = Partial<Record<"day" | "tier" | "match" | "view" | "couponDate" | "fixtures", string>>;

const matchLine = (match: Pick<MatchSummary, "status" | "homeScore" | "awayScore">) => {
  const score = `${match.homeScore}–${match.awayScore}`;
  switch (match.status) {
    case "LIVE": return `Canlı skor: ${score}.`;
    case "HALF_TIME": return `Devre arası skoru: ${score}.`;
    case "FINISHED": return `Maç sonu skoru: ${score}.`;
    case "NOT_STARTED": return "Maç henüz başlamadı.";
    case "NOT_PLAYED": return "Maç oynanmadı.";
  }
};
const decisionLine = (record: RebuildRecommendation) =>
  `${record.minute}. dakika · “${formatSelection(record.market)}” · ${resultPresentation[record.result.state].label.toLocaleLowerCase("tr-TR")}.`;

export function screenInfoLine(cache: ScreenCache, path: string, params: ScreenParams, now = Date.now()): string | null {
  const [route, key, version, subroute, matchNo] = path.split("/").slice(1);
  if (route === "live") {
    const rows = cache.matches(params.fixtures === "all");
    if (!rows) return null;
    const playing = rows.filter(match => match.status === "LIVE").length;
    const halfTime = rows.filter(match => match.status === "HALF_TIME").length;
    if (!playing && !halfTime) return "Şu an canlı maç yok.";
    if (!playing) return `${halfTime} maç devre arasında.`;
    return halfTime ? `${playing + halfTime} maç canlı, devre arasında ${halfTime} maç var.` : `${playing} maç canlı.`;
  }
  if (route === "match" && key) {
    const match = cache.matchDetail(key);
    return match ? matchLine(match) : null;
  }
  if (route === "super" && key) {
    const match = params.match ? cache.rebuildMatch(params.match) : undefined;
    const record = match?.history.find(item => item.decisionId === key)
      ?? cache.cohortsReport()?.recommendations.find(item => item.decisionId === key);
    return record ? decisionLine(record) : null;
  }
  if (route === "super" && ["LAB", "C1", "C2", "C3"].includes(params.view ?? "")) return null;
  if ((route === "super" && params.view === "COUPONS") || route === "daily-coupons" || route === "coupon-match") {
    const day = (route === "coupon-match" ? params.day : params.couponDate) || istanbulDay(now);
    const publication = cache.dailyCoupons(day);
    if (publication?.status !== "AVAILABLE") return null;
    if (route === "coupon-match") {
      const leg = publication.tiers.find(tier => tier.tier === params.tier)?.legs.find(item => item.fixtureId === key);
      if (!leg) return null;
      if (leg.finalScore) return `Maç sonu skoru: ${leg.finalScore.home}–${leg.finalScore.away}.`;
      return leg.result === "PENDING" ? "Bu kupon maçının sonucu bekleniyor." : null;
    }
    const count = publication.tiers.filter(tier => tier.status === "AVAILABLE").length;
    return `Bu bültende ${count} kupon yayımlandı.`;
  }
  if (route === "super" || route === "today") {
    const report = cache.cohortsReport();
    if (report?.availability !== "AVAILABLE") return null;
    if (route === "super") {
      const count = report.recommendations.filter(row => row.result.state === "PENDING").length;
      return `Karar günlüğünde ${count} karar sonuç bekliyor.`;
    }
    const today = istanbulDay(now);
    const period = report.periods.find(item => item.from === today && item.through === today);
    if (period) return `Bugün ${period.settled} karar sonuçlandı, ${period.pending} karar bekliyor.`;
    const rows = report.recommendations.filter(row => istanbulDay(Date.parse(row.publishedAt)) === today);
    return rows.length ? `Bugünün kararlarından ${rows.filter(row => row.result.state === "PENDING").length} tanesi sonuç bekliyor.` : null;
  }
  if (route === "toto") {
    if (!key) {
      const programs = cache.totoPrograms();
      const open = programs?.find(item => item.status === "ACTIVE");
      return open ? `${open.gcNo} numaralı program açık.` : programs ? "Şu an açık Toto programı yok." : null;
    }
    const program = cache.totoProgram(Number(key), Number(version));
    if (!program?.fixtures.length) return null;
    if (subroute === "match") {
      const fixture = program.fixtures.find(item => item.matchNo === Number(matchNo));
      if (!fixture) return null;
      return fixture.actualResult ? `Bu maçın resmi sonucu: ${fixture.actualResult}.` : "Bu maçın resmi sonucu bekleniyor.";
    }
    return `${program.gcNo} numaralı programda ${program.fixtures.filter(item => item.actualResult).length}/${program.fixtures.length} resmi sonuç geldi.`;
  }
  if (route === "karne") {
    const series = cache.series();
    return series?.availability === "AVAILABLE"
      ? `Bu dönemde ${series.overall.settled} karar sonuçlandı, ${series.overall.pending} karar bekliyor.` : null;
  }
  if (route === "adaptations") {
    const bands = cache.adaptationBands();
    return bands ? `${bands.bands.filter(band => band.active).length} uyarlama bandı etkin.` : null;
  }
  if (route === "ai") {
    const remaining = cache.aiStatus()?.remainingToday;
    return remaining == null ? null : `Bugünkü ortak model kotasında ${remaining} hak kaldı.`;
  }
  return null;
}
