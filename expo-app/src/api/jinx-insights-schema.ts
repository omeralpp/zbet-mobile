import { z } from "zod";

/**
 * Jinx insights (owner 2026-12-03, NXT-OBS-268 waves 1-2). Display only: the
 * BFF writes numbered facts from data the app already shows and the model only
 * rephrases them; each line names the facts it rests on. `source` FACTS means
 * the facts themselves are shown because no model line was available.
 */
const isoDateTime = z.string().datetime({ offset: true });
const factId = z.string().regex(/^[A-Z0-9_]{1,40}$/);
const line = z.strictObject({ text: z.string().min(1).max(400), facts: z.array(factId).max(12) });
const factRow = z.strictObject({ id: factId, text: z.string().min(1).max(400) });

export const jinxInsightSchema = z.strictObject({
  contractVersion: z.literal("btb-jinx-insight.v1"),
  kind: z.enum(["COUPON", "DAILY", "STORY", "TOTO"]),
  subject: z.string().nullable(),
  status: z.enum(["AVAILABLE", "NO_FACTS"]),
  source: z.enum(["MODEL", "FACTS"]),
  model: z.string().nullable(),
  generatedAt: isoDateTime.nullable(),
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
  tools: z.array(z.enum(["TODAY_REPORT", "DAILY_COUPONS", "LIVE_MATCHES", "TOTO_PROGRAM", "TEAM_MATCH", "COUPON_RECORD_30"])).max(6),
  facts: z.array(z.strictObject({ id: factId, text: z.string().min(1).max(400), screen: z.string().max(120).nullable() })).max(24),
  lines: z.array(line).max(6)
});
export type JinxAsk = z.infer<typeof jinxAskSchema>;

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
