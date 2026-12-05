import { z } from "zod";

// c2-verdicts.v1: the C2 v2 form filter (BTB_C2_FORM_FILTER_V1, owner decision
// 2026-12-05). Each champion decision is labelled APPROVE, VETO or NO_DATA from
// the teams' pre-kickoff form and league table; the result is the champion's
// own settlement. Research only: the filter never changes a champion decision.
const text = z.string().max(200).regex(/^[^\x00-\x1f]*$/);
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const timestamp = z.string().datetime();
const count = z.number().int().nonnegative();
const decimal = z.string().regex(/^-?\d+\.\d{2}$/);
const fraction = z.string().regex(/^-?\d+\.\d{4}$/);
const probability = z.number().min(0).max(1).nullable();
export const c2Verdicts = ["APPROVE", "VETO", "NO_DATA"] as const;
export type C2Verdict = (typeof c2Verdicts)[number];

const record = z.strictObject({
  decisionId: z.string().regex(/^[0-9A-Z]{32}$/),
  fixtureKey: z.string().regex(/^\d{4}-\d{2}-\d{2}:\d+$/),
  homeTeam: text, awayTeam: text, league: text, market: text,
  quote: decimal.nullable(), minute: count.max(130), period: text,
  homeScore: count, awayScore: count, decidedAt: timestamp,
  verdict: z.enum(c2Verdicts), reason: text.nullable(),
  probability, probabilityNeutral: probability, formEffect: z.number().min(-1).max(1).nullable(), implied: probability,
  result: z.strictObject({
    state: z.enum(["WIN", "LOSS", "PENDING", "UNRESOLVED"]), net: decimal.nullable(),
    finalHome: count.nullable(), finalAway: count.nullable()
  })
}).superRefine((value, ctx) => {
  const settled = value.result.state === "WIN" || value.result.state === "LOSS";
  if (settled !== (value.result.net !== null) || settled !== (value.result.finalHome !== null))
    ctx.addIssue({ code: "custom", message: "C2 verdict result is inconsistent" });
  if ((value.verdict === "NO_DATA") !== (value.formEffect === null))
    ctx.addIssue({ code: "custom", message: "C2 verdict and form effect disagree" });
});

const stats = z.strictObject({
  decisions: count, settled: count, wins: count, losses: count, pending: count, unresolved: count,
  hitRate: fraction.nullable(), net: decimal, roi: fraction.nullable()
});

export const c2VerdictsSchema = z.strictObject({
  contractVersion: z.literal("c2-verdicts.v1"), asOf: timestamp, researchOnly: z.literal(true), championChanged: z.literal(false),
  window: z.strictObject({ days: z.union([z.literal(1), z.literal(7), z.literal(30)]), from: day, through: day }).nullable(),
  matchKey: z.string().min(1).nullable(),
  availability: z.enum(["AVAILABLE", "UNAVAILABLE"]), reason: text.nullable(),
  rule: z.strictObject({ contract: z.literal("BTB_C2_FORM_FILTER_V1"), configSha256: z.string().regex(/^[0-9A-F]{64}$/),
    delta: z.number().positive().max(1), horizon: count }).nullable(),
  summary: z.strictObject({ all: stats, approve: stats, veto: stats, noData: stats,
    horizon: z.strictObject({ target: count, judged: count, reached: z.boolean() }) }).nullable(),
  records: z.array(record).max(2000)
}).superRefine((value, ctx) => {
  const available = value.availability === "AVAILABLE";
  if (available !== Boolean(value.summary && value.rule) || (!available && value.records.length))
    ctx.addIssue({ code: "custom", message: "C2 availability disagrees with its content" });
  if (value.summary && value.summary.all.decisions !== value.records.length)
    ctx.addIssue({ code: "custom", message: "C2 summary does not match its records" });
});
export type C2Verdicts = z.infer<typeof c2VerdictsSchema>;
export type C2VerdictRecord = C2Verdicts["records"][number];

export function unavailableC2Verdicts(extra: Partial<Pick<C2Verdicts, "window" | "matchKey" | "reason">> = {}): C2Verdicts {
  return { contractVersion: "c2-verdicts.v1", asOf: new Date().toISOString(), researchOnly: true, championChanged: false,
    window: null, matchKey: null, availability: "UNAVAILABLE", reason: "C2_NOT_CONFIGURED", rule: null, summary: null,
    records: [], ...extra };
}

/** Turkish labels; the filter only labels the champion's decision. */
export const c2VerdictLabels: Record<C2Verdict, string> = { APPROVE: "Onay", VETO: "Veto", NO_DATA: "Veri yok" };

const reasonLabels: Record<string, string> = {
  NO_PRE_KICKOFF_SNAPSHOT: "Maç başlamadan form ve puan tablosu alınamadı.",
  NO_TABLE: "Bu maçın ligi için puan tablosu yok.",
  TEAMS_NOT_IN_TABLE: "Takımlar puan tablosunda bulunamadı.",
  STRENGTH_INVALID: "Takım gücü hesaplanamadı.",
  RATE_INVALID: "Gol beklentisi hesaplanamadı.",
  MARKET_UNSUPPORTED: "Bu pazar için form hesabı yok.",
  RED_CARD: "Kırmızı kart sonrası form hesabı yapılmaz.",
  STATE_UNSUPPORTED: "Maç durumu form hesabına uygun değil."
};
export const c2ReasonLabel = (reason: string | null) => (reason ? reasonLabels[reason] ?? "Form verisi kullanılamadı." : null);

export const c2UnavailableLabel = (reason: string | null) =>
  reason === "C2_NOT_STARTED" ? "C2 veri toplama işleri henüz başlamadı."
    : reason === "C2_NOT_CONFIGURED" ? "C2 bu sunucuda yapılandırılmadı."
    : reason === "C2_WINDOW_TOO_LARGE" ? "Bu dönemde çok fazla karar var; daha kısa bir dönem seç."
    : "C2 verisi şu an doğrulanamadı.";
