import type { RebuildSeriesAvailable } from "@/src/api/rebuild-schemas";
import type { TotoProgram } from "@/src/api/schemas";

/**
 * Karne (owner 2026-12-05): the figures behind the performance screen. Pure
 * functions, so every number on the screen is tested here. Display only:
 * nothing here feeds a threshold, weight or promotion.
 */

/** Below this many settled decisions a row is shown, but called thin. */
export const KARNE_MIN_SAMPLE = 20;

export type KarnePoint = { day: string; net: number; cumulative: number; settled: number };

/** Every day with its net and the running total since the first day. */
export function cumulativeSeries(days: RebuildSeriesAvailable["days"]): KarnePoint[] {
  let cumulative = 0;
  return days.map((d) => {
    const net = Number(d.net);
    cumulative = Math.round((cumulative + net) * 100) / 100;
    return { day: d.day, net, cumulative, settled: d.settled };
  });
}

export type CurveSummary = { last: number; high: number; low: number; bestDay: KarnePoint | null; worstDay: KarnePoint | null };

export function curveSummary(points: readonly KarnePoint[]): CurveSummary {
  let high = 0, low = 0, bestDay: KarnePoint | null = null, worstDay: KarnePoint | null = null;
  for (const p of points) {
    high = Math.max(high, p.cumulative); low = Math.min(low, p.cumulative);
    if (p.settled && (!bestDay || p.net > bestDay.net)) bestDay = p;
    if (p.settled && (!worstDay || p.net < worstDay.net)) worstDay = p;
  }
  return { last: points.at(-1)?.cumulative ?? 0, high, low, bestDay, worstDay };
}

export type StarVerdict = "THIN" | "ABOVE" | "NEAR" | "BELOW" | "NONE";
export type StarRow = { stars: number; settled: number; hitRate: number | null; implied: number | null; verdict: StarVerdict; net: string };

/**
 * "Yıldız sözünü tutuyor mu?": each star level's hit rate beside the mean
 * probability its odds implied. Within 3 points reads as NEAR; a thin sample
 * gets no verdict at all.
 */
export function starRows(byStar: RebuildSeriesAvailable["byStar"]): StarRow[] {
  return [...byStar].sort((a, b) => b.stars - a.stars).map((s) => {
    const implied = s.avgImpliedProbability;
    const verdict: StarVerdict = !s.settled || s.hitRate === null || implied === null ? "NONE"
      : s.settled < KARNE_MIN_SAMPLE ? "THIN"
        : s.hitRate - implied > 0.03 ? "ABOVE" : implied - s.hitRate > 0.03 ? "BELOW" : "NEAR";
    return { stars: s.stars, settled: s.settled, hitRate: s.hitRate, implied, verdict, net: s.net };
  });
}

export const starVerdictText: Record<StarVerdict, string> = {
  ABOVE: "Oranların beklediğinden iyi",
  NEAR: "Oranların beklediği kadar",
  BELOW: "Oranların beklediğinden zayıf",
  THIN: "Henüz az veri",
  NONE: "Sonuçlanan karar yok"
};

export type TotoRow = { gcNo: number; label: string; matches: number; mainHits: number; coverageHits: number | null };

/** Resulted Toto programs, oldest first, with their hits out of the program's matches. */
export function totoRows(programs: readonly TotoProgram[]): TotoRow[] {
  return programs
    .filter((p) => p.status === "RESULTED" && p.mainHits !== null)
    .sort((a, b) => a.gcNo - b.gcNo)
    // A program lists every match it predicted; hits can never exceed that count.
    .map((p) => ({ gcNo: p.gcNo, label: `Program ${p.gcNo}`, matches: Math.max(p.predictions.length, p.mainHits ?? 0, p.coverageHits ?? 0),
      mainHits: p.mainHits ?? 0, coverageHits: p.coverageHits }));
}

const percentFormat = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 0 });
export const percent = (value: number | null): string => (value === null ? "—" : `%${percentFormat.format(value * 100)}`);

/** "18.10" from "2026-10-18". */
export const shortDay = (iso: string): string => `${iso.slice(8, 10)}.${iso.slice(5, 7)}`;

const unitFormat = new Intl.NumberFormat("tr-TR", { minimumFractionDigits: 1, maximumFractionDigits: 1, signDisplay: "exceptZero" });
/** "+3,4" / "−1,0" / "0,0" units. */
export const signedUnits = (value: number): string => unitFormat.format(value).replace("-", "−");
