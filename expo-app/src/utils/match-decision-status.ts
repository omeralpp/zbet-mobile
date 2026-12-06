import type { AnalysisContext } from "../api/schemas";
import type { RebuildRecommendation } from "../api/rebuild-schemas";
import { jinxScoreCondition } from "./jinx-score-condition";

export type DecisionScoreContext = Pick<AnalysisContext, "matchKey" | "acquiredAt" | "expiresAt" | "sources" | "sourceAvailability">;
type DecisionScoreRecord = Pick<RebuildRecommendation, "matchKey" | "market" | "publishedAt" | "homeScore" | "awayScore" | "result">;
const fixture = (key: string) => key.split(":").slice(0, 2).join(":");

export function verifiedDecisionScore(context: DecisionScoreContext | undefined, record: DecisionScoreRecord, key: string, now: number) {
  const match = context?.sources.matchDetail;
  const id = fixture(key);
  if (!context || !match?.currentMatchRecord || fixture(record.matchKey) !== id || fixture(context.matchKey) !== id || fixture(match.key) !== id) return null;
  if (!["OK", "AVAILABLE", "SYNTHETIC"].includes(context.sourceAvailability.matchDetail ?? "")) return null;
  const acquired = Date.parse(context.acquiredAt);
  const published = Date.parse(record.publishedAt);
  if (!(now >= acquired && now - acquired <= 120_000 && acquired >= published && Date.parse(context.expiresAt) >= now)) return null;
  return match;
}

/** Only an observed score condition. The official outcome continues to come from the decision record. */
export function matchDecisionStatus(context: DecisionScoreContext | undefined, record: DecisionScoreRecord, key: string, now: number) {
  if (record.result.state !== "PENDING") return null;
  const match = verifiedDecisionScore(context, record, key, now);
  if (!match || !["LIVE", "HALF_TIME", "FINISHED"].includes(match.status)) return null;
  if (match.homeScore < record.homeScore || match.awayScore < record.awayScore) {
    return { label: "Skor yeniden doğrulanıyor", text: "Güncel skor karar anındaki skordan geriye değişti.", tone: "warning" as const };
  }
  const condition = jinxScoreCondition(record.market, match.homeScore, match.awayScore);
  if (!condition || (!condition.irreversible && match.status !== "FINISHED")) return null;
  const label = condition.holds ? "Skor koşulu sağlandı" : "Skor koşulu bozuldu";
  const text = match.status === "FINISHED" ? `Maç sonu skoru ${match.homeScore}–${match.awayScore}. Kararın resmî sonucu bekleniyor.`
    : record.market === "Kgvar" || record.market === "Kgyok" ? "İki takım da gol attı." : condition.text;
  return { label, text, tone: condition.holds ? "positive" as const : "warning" as const };
}
