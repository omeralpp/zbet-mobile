import { z } from "zod";

/**
 * Jinx insights (owner 2026-12-03, NXT-OBS-268 waves 1-2). Display only: the
 * BFF writes numbered facts from data the app already shows and the model only
 * rephrases them; each line names the facts it rests on. `source` FACTS means
 * the facts themselves are shown because no model line was available.
 *
 * Owner 2026-12-04 (Jinx review items 3-8): four analyst kinds, `pending`
 * (sent only because this client asks with X-BTB-Jinx-Pending: 1) while the
 * model still writes in the background, Ask v2 tools and one previous turn,
 * the persisted 7-day ledger (ai-status v2) and the "Bu cümle yanlış" flag.
 */
const isoDateTime = z.string().datetime({ offset: true });
const factId = z.string().regex(/^[A-Z0-9_]{1,40}$/);
const line = z.strictObject({ text: z.string().min(1).max(400), facts: z.array(factId).max(12) });
const factRow = z.strictObject({ id: factId, text: z.string().min(1).max(400) });

export const jinxInsightSchema = z.strictObject({
  contractVersion: z.literal("btb-jinx-insight.v1"),
  kind: z.enum(["COUPON", "DAILY", "STORY", "TOTO", "DOSSIER", "WEEKLY", "REVIEW", "MOMENT"]),
  subject: z.string().nullable(),
  status: z.enum(["AVAILABLE", "NO_FACTS"]),
  source: z.enum(["MODEL", "FACTS"]),
  model: z.string().nullable(),
  generatedAt: isoDateTime.nullable(),
  /** The model is still writing; these are the facts meanwhile. Ask again shortly. */
  pending: z.literal(true).optional(),
  lines: z.array(line).max(6),
  facts: z.array(factRow).max(24)
});
export type JinxInsight = z.infer<typeof jinxInsightSchema>;

export const jinxSearchSchema = z.strictObject({
  contractVersion: z.literal("btb-jinx-search.v1"),
  status: z.enum(["AVAILABLE", "INVALID"]),
  source: z.enum(["MODEL", "RULES"]),
  intent: z.strictObject({
    scope: z.enum(["LIVE", "ALL", "SUPER", "COUPONS", "TOTO", "REPORT"]).nullable(),
    team: z.string().min(1).max(120).nullable(),
    minStars: z.number().int().min(1).max(5).nullable(),
    result: z.enum(["WON", "LOST", "PENDING"]).nullable(),
    day: z.enum(["TODAY", "YESTERDAY", "LAST_7", "LAST_30"]).nullable()
  }).nullable()
});
export type JinxSearch = z.infer<typeof jinxSearchSchema>;
export type JinxSearchIntent = NonNullable<JinxSearch["intent"]>;

export const jinxAskSchema = z.strictObject({
  contractVersion: z.literal("btb-jinx-ask.v1"),
  question: z.string().max(280),
  status: z.enum(["ANSWERED", "REFUSED", "NO_FACTS", "INVALID"]),
  source: z.enum(["MODEL", "FACTS", "RULES"]),
  model: z.string().nullable(),
  tools: z.array(z.enum(["TODAY_REPORT", "DAILY_COUPONS", "LIVE_MATCHES", "TOTO_PROGRAM", "TEAM_MATCH", "COUPON_RECORD_30",
    "TEAM_FORM", "STANDINGS", "TEAM_DECISIONS", "REPORT_7", "REPORT_30", "TOTO_HISTORY"])).max(12),
  facts: z.array(z.strictObject({ id: factId, text: z.string().min(1).max(400), screen: z.string().max(120).nullable() })).max(24),
  lines: z.array(line).max(6)
});
export type JinxAsk = z.infer<typeof jinxAskSchema>;
/** One earlier turn sent back with a follow-up question; it only resolves "o maç" or "bu takım". */
export type JinxAskPrevious = { question: string; answer: string };

/** Features that take a "Bu cümle yanlış" flag (the BFF ledger's names). */
export type JinxFlagFeature = "NEWS" | "NOTES" | "LINES" | "COUPON" | "DAILY" | "STORY" | "TOTO" | "ASK" | "DOSSIER" | "WEEKLY" | "REVIEW" | "MOMENT";
export const jinxFlagSchema = z.strictObject({ contractVersion: z.literal("btb-jinx-flag.v1"), recorded: z.boolean() });
export type JinxFlag = z.infer<typeof jinxFlagSchema>;

export const jinxAiStatusSchema = z.strictObject({
  contractVersion: z.literal("btb-jinx-ai-status.v1"),
  remainingToday: z.number().int().min(0).nullable(),
  models: z.array(z.strictObject({
    model: z.string().min(1),
    usedToday: z.number().int().min(0),
    dailyLimit: z.number().int().min(0),
    restingUntil: isoDateTime.nullable(),
    lastOutcome: z.string().nullable()
  })).max(20),
  features: z.array(z.strictObject({
    id: z.string().min(1),
    name: z.string().min(1),
    enabled: z.boolean(),
    // Each service reports its own counters; shown as plain numbers.
    telemetry: z.record(z.string(), z.unknown()).nullable()
  })).max(20),
  guardrails: z.array(z.string().min(1)).max(12)
});
export type JinxAiStatus = z.infer<typeof jinxAiStatusSchema>;

const count = z.number().int().min(0);
const counts = z.record(z.string(), count);
// Plain objects (not strict): a later BFF may count a new event or reason; the screen shows the known ones.
const ledgerFeature = z.object({
  REQUEST: count, MODEL: count, FACTS: count, CACHED: count, PENDING: count, NO_BUDGET: count,
  PROVIDER_FAIL: count, TIMEOUT: count, ALL_REJECTED: count, REFUSED: count,
  rejected: counts, flags: counts,
  modelRate: z.number().min(0).max(1).nullable()
});
export const jinxLedgerSchema = z.object({
  contractVersion: z.literal("btb-jinx-ledger.v1"),
  days: z.number().int().min(1).max(35),
  from: z.string().nullable(),
  through: z.string().nullable(),
  timeZone: z.string(),
  features: z.record(z.string(), ledgerFeature),
  models: z.record(z.string(), counts)
});
export type JinxLedger = z.infer<typeof jinxLedgerSchema>;

/** ai-status v2: v1 plus per-model timeouts, the quota's time zone and the persisted 7-day ledger. */
export const jinxAiStatusV2Schema = jinxAiStatusSchema.extend({
  contractVersion: z.literal("btb-jinx-ai-status.v2"),
  quotaTimeZone: z.string(),
  models: z.array(z.strictObject({
    model: z.string().min(1),
    usedToday: z.number().int().min(0),
    dailyLimit: z.number().int().min(0),
    restingUntil: isoDateTime.nullable(),
    lastOutcome: z.string().nullable(),
    timeoutsToday: z.number().int().min(0)
  })).max(20),
  ledger: jinxLedgerSchema.nullable()
});
export type JinxAiStatusV2 = z.infer<typeof jinxAiStatusV2Schema>;
