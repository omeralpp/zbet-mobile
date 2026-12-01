import { z } from "zod";

const hash = z.string().regex(/^[a-f0-9]{64}$/);
const stamp = z.string().datetime();
const count = z.int().nonnegative();
const probability = z.number().min(0).max(1);
const state = z.strictObject({ homeScore: count, awayScore: count, elapsed: count.min(45).max(89),
  period: z.literal("2H"), homeRedCards: z.literal(0), awayRedCards: z.literal(0), revision: z.string().min(1) });
const identity = { contractVersion: z.literal("selection-shadow.v1"), matchKey: z.string().min(1),
  researchOnly: z.literal(true), probabilityValidated: z.literal(false) };

export const selectionShadowSchema = z.discriminatedUnion("availability", [
  z.strictObject({ ...identity, availability: z.literal("UNAVAILABLE"), reason: z.enum([
    "SHADOW_NOT_CONFIGURED", "NO_SHADOW_CAPTURE", "SHADOW_SOURCE_UNAVAILABLE", "NO_CURRENT_SHADOW_FORECAST",
    "SHADOW_RECEIPT_INVALID", "SHADOW_STATE_CHANGED", "SHADOW_EXPIRED"
  ]), sourceSnapshotId: z.null(), modelSha256: z.null(), asOf: z.null(), recordedAt: z.null(), expiresAt: z.null(),
  state: z.null(), c2: z.null(), c3: z.null() }),
  z.strictObject({ ...identity, availability: z.literal("AVAILABLE"), reason: z.literal("FORECAST_RECORDED"),
    sourceSnapshotId: hash, modelSha256: hash, asOf: stamp, recordedAt: stamp, expiresAt: stamp, state,
    c2: z.strictObject({ home: probability, draw: probability, away: probability }),
    c3: z.strictObject({ status: z.literal("ABSTAIN"), reason: z.literal("UNCERTAINTY_NOT_REVIEWED") }) })
]).refine(value => {
  if (value.availability === "UNAVAILABLE") return true;
  const asOf = Date.parse(value.asOf), recorded = Date.parse(value.recordedAt), expiry = Date.parse(value.expiresAt);
  return asOf <= recorded && recorded < expiry && expiry - asOf <= 120000 &&
    Math.abs(value.c2.home + value.c2.draw + value.c2.away - 1) < 1e-8;
}, "Invalid shadow forecast window or distribution");

export type SelectionShadow = z.infer<typeof selectionShadowSchema>;

export function emptySelectionShadow(matchKey: string): SelectionShadow {
  return { contractVersion: "selection-shadow.v1", matchKey, researchOnly: true, probabilityValidated: false,
    availability: "UNAVAILABLE", reason: "SHADOW_NOT_CONFIGURED", sourceSnapshotId: null, modelSha256: null,
    asOf: null, recordedAt: null, expiresAt: null, state: null, c2: null, c3: null };
}
