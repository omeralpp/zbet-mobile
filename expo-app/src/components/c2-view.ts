import type { C2Verdict, C2VerdictRecord, C2Verdicts } from "@/src/api/c2-verdicts-schema";

export type C2Filter = "ALL" | C2Verdict;
export const c2Filters: readonly { id: C2Filter; label: string }[] = [
  { id: "ALL", label: "Tümü" },
  { id: "APPROVE", label: "Onay" },
  { id: "VETO", label: "Veto" },
  { id: "NO_DATA", label: "Veri yok" }
];

export const c2Tone = (verdict: C2Verdict) => (verdict === "APPROVE" ? "positive" : verdict === "VETO" ? "negative" : "neutral") as
  "positive" | "negative" | "neutral";

const decimal1 = (value: number) => value.toFixed(1).replace(".", ",");
/** 0.7123 -> "%71,2"; null -> "—". */
export const formatProbability = (value: number | null) => (value === null ? "—" : `%${decimal1(100 * value)}`);
/** Form effect in percentage points: 0.022 -> "+2,2 puan", -0.05 -> "−5,0 puan". */
export function formatEffect(value: number | null) {
  if (value === null) return "—";
  const points = 100 * value;
  return `${points > 0 ? "+" : points < 0 ? "−" : ""}${decimal1(Math.abs(points))} puan`;
}

export function c2Counts(records: readonly C2VerdictRecord[]): Record<C2Filter, number> {
  return { ALL: records.length, APPROVE: records.filter((r) => r.verdict === "APPROVE").length,
    VETO: records.filter((r) => r.verdict === "VETO").length, NO_DATA: records.filter((r) => r.verdict === "NO_DATA").length };
}

export const filterC2 = (records: readonly C2VerdictRecord[], filter: C2Filter) =>
  filter === "ALL" ? [...records] : records.filter((record) => record.verdict === filter);

/** The match's own verdicts, oldest decision first; nothing for another match or an unavailable read. */
export function matchC2Records(data: C2Verdicts | undefined, matchKey: string): C2VerdictRecord[] {
  if (!data || data.availability !== "AVAILABLE" || data.matchKey !== matchKey) return [];
  const fixture = matchKey.split(":").slice(0, 2).join(":");
  return data.records.filter((record) => record.fixtureKey === fixture)
    .sort((a, b) => a.decidedAt.localeCompare(b.decidedAt) || a.decisionId.localeCompare(b.decisionId));
}

/** One line on the verdict, in the owner's terms: what form and table did to the pick's chance. */
export function c2Explanation(record: C2VerdictRecord, delta: number) {
  if (record.verdict === "NO_DATA") return null;
  const threshold = decimal1(100 * delta);
  return record.verdict === "VETO"
    ? `Form ve puan tablosu seçimin şansını ortalama iki takıma göre ${threshold} puandan fazla düşürüyor.`
    : `Form ve puan tablosu seçimin şansını ${threshold} puandan fazla düşürmüyor.`;
}
