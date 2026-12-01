import { z } from "zod";

/**
 * betslip-fill.v1 (owner 2026-12-01): a request to put today's Daily Coupon
 * tier on the owner's Bilyoner betslip. The owner's Chrome extension on the
 * BFF computer fills it; the app only queues it and shows the progress. No
 * route here plays a coupon.
 */
const timestamp = z.iso.datetime({ offset: true });
const text = z.string().trim().min(1);

export const betslipFillTierSchema = z.enum(["BANKO", "DENGELI", "RISKLI"]);
export type BetslipFillTier = z.infer<typeof betslipFillTierSchema>;

export const betslipFillLegStatusSchema = z.enum([
  "PENDING", "ADDED", "ALREADY_ADDED", "ODDS_CHANGED", "SUSPENDED", "NOT_FOUND", "FAILED"
]);

export const betslipFillSchema = z.strictObject({
  contractVersion: z.literal("betslip-fill.v1"),
  id: z.string().regex(/^[0-9a-f-]{36}$/),
  state: z.enum(["QUEUED", "FILLING", "READY", "PARTIAL", "FAILED", "EXPIRED", "SUPERSEDED"]),
  reason: z.enum(["NOT_SIGNED_IN", "PAGE_NOT_READY", "BETSLIP_NOT_CLEARED", "TAB_CLOSED", "AGENT_ERROR"]).nullable(),
  bettingDate: z.iso.date(),
  tier: betslipFillTierSchema,
  totalOdds: z.number().finite().gt(1),
  createdAt: timestamp,
  expiresAt: timestamp,
  agentOnline: z.boolean(),
  legs: z.array(z.strictObject({
    fixtureId: text,
    home: text,
    away: text,
    market: text,
    selection: text,
    odds: z.number().finite().gt(1),
    status: betslipFillLegStatusSchema,
    observedOdds: z.number().finite().gt(1).nullable()
  })).min(1).max(12)
});

export type BetslipFill = z.infer<typeof betslipFillSchema>;
export type BetslipFillLeg = BetslipFill["legs"][number];
