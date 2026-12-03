import { z } from "zod";

export const dailyCouponDateSchema = z.iso.date();
const matchKey = z.string().regex(/^\d{4}-\d{2}-\d{2}:\d+:\d{2}:\d{2}:\d{2}$/);
const score = z.strictObject({ home: z.number().int().min(0).max(99), away: z.number().int().min(0).max(99) });

export const dailyCouponMatchStatesSchema = z.strictObject({
  contractVersion: z.literal("daily-coupon-match-states.v1"),
  matches: z.array(z.strictObject({
    matchKey,
    status: z.enum(["LIVE", "HALF_TIME", "FINISHED", "NOT_PLAYED"]),
    score: score.nullable(),
    elapsed: z.number().int().min(0).max(150).nullable()
  })).max(24)
});
export type DailyCouponMatchState = z.infer<typeof dailyCouponMatchStatesSchema>["matches"][number];

/**
 * daily-coupon-latest-odds.v1 (owner 2026-12-02): each open leg's current
 * Bilyoner price beside its published price, until the coupon's first match
 * starts. Display only.
 */
export const dailyCouponLatestOddsSchema = z.strictObject({
  contractVersion: z.literal("daily-coupon-latest-odds.v1"),
  bettingDate: z.iso.date().nullable(),
  legs: z.array(z.strictObject({
    tier: z.enum(["BANKO", "DENGELI", "RISKLI"]),
    fixtureId: z.string().trim().min(1),
    publishedOdds: z.number().finite().gt(1),
    latestOdds: z.number().finite().gt(1).nullable(),
    state: z.enum(["OPEN", "SUSPENDED", "NOT_OFFERED", "UNAVAILABLE"]),
    observedAt: z.iso.datetime({ offset: true }).nullable()
  })).max(36)
});
export type DailyCouponLatestOdds = z.infer<typeof dailyCouponLatestOddsSchema>;

/**
 * daily-coupon-evidence.v1 (owner 2026-12-03, NXT-OBS-267): the archive count
 * the publisher froze into each leg and the coupon model's estimate, per leg
 * and per coupon. Display only; a value the BFF cannot validate is null. The
 * estimate is the coupon model's own figure, never a calibrated probability.
 */
const estimate = z.number().gt(0).lt(1).nullable();
export const dailyCouponEvidenceSchema = z.strictObject({
  contractVersion: z.literal("daily-coupon-evidence.v1"),
  bettingDate: z.iso.date(),
  status: z.enum(["AVAILABLE", "UNAVAILABLE"]),
  tiers: z.array(z.strictObject({
    tier: z.enum(["BANKO", "DENGELI", "RISKLI"]),
    estimatedProbability: estimate,
    legs: z.array(z.strictObject({
      fixtureId: z.string().trim().min(1),
      archiveMatches: z.number().int().positive().nullable(),
      archiveHits: z.number().int().min(0).nullable(),
      estimatedProbability: estimate
    }).refine((leg) => (leg.archiveMatches === null) === (leg.archiveHits === null)
      && (leg.archiveMatches === null || leg.archiveHits! <= leg.archiveMatches), { message: "Archive hits belong to their match count" })).max(12)
  })).max(3)
});
export type DailyCouponEvidence = z.infer<typeof dailyCouponEvidenceSchema>;

const timestamp = z.iso.datetime({ offset: true });
const tier = z.enum(["BANKO", "DENGELI", "RISKLI"]);
const text = z.string().trim().min(1);
const odds = z.number().finite().gt(1);

const leg = z.strictObject({
  fixtureId: text,
  home: text,
  away: text,
  kickoffAt: timestamp,
  market: text,
  selection: text,
  odds,
  quotedAt: timestamp,
  quoteTimeBasis: z.enum(["PROVIDER", "CAPTURE_UPPER_BOUND"]).optional(),
  rationale: text,
  // daily-coupons.v2: the BTB match key (null for a non-BTB fixture id), the
  // leg result from SAP settlement (null when SAP cannot explain it) and the
  // frozen regulation-time score once the leg is settled.
  matchKey: matchKey.nullable(),
  result: z.enum(["PENDING", "WON", "LOST", "VOID"]).nullable(),
  finalScore: score.nullable()
}).refine((value) => value.finalScore === null || (value.result !== null && value.result !== "PENDING"), {
  message: "A final score belongs to a settled leg"
});

const coupon = z.discriminatedUnion("status", [
  z.strictObject({
    tier,
    status: z.literal("AVAILABLE"),
    reason: text.nullable(),
    totalOdds: odds,
    legs: z.array(leg).min(1),
    settlement: z.enum(["PENDING", "WON", "LOST", "VOID"]),
    settlementUpdatedAt: timestamp.optional(),
    settlementRevision: z.number().int().positive().optional(),
    expiresAt: timestamp.nullish()
  }).refine((value) => (value.settlementUpdatedAt === undefined) === (value.settlementRevision === undefined), {
    message: "Settlement update time and revision must be provided together"
  }),
  z.strictObject({
    tier,
    status: z.literal("NO_QUALIFYING_COUPON"),
    reason: text,
    totalOdds: z.null(),
    legs: z.tuple([]),
    settlement: z.null(),
    expiresAt: z.null().optional()
  })
]);

const publication = z.strictObject({
  cutoffAt: timestamp,
  publishedAt: timestamp,
  expiresAt: timestamp.nullish(),
  sourceChannel: text,
  mode: z.enum(["PILOT", "DEMO"])
});

const envelope = {
  contractVersion: z.literal("daily-coupons.v2"),
  bettingDate: dailyCouponDateSchema,
  history: z.array(z.strictObject({
    bettingDate: dailyCouponDateSchema,
    status: z.literal("AVAILABLE")
  })).max(30)
};

export const dailyCouponsSchema = z.discriminatedUnion("status", [
  z.strictObject({ ...envelope, status: z.literal("AVAILABLE"), publication, tiers: z.array(coupon).length(3) }),
  z.strictObject({ ...envelope, status: z.literal("AWAITING_PUBLICATION"), publication: z.null(), tiers: z.tuple([]) }),
  z.strictObject({ ...envelope, status: z.literal("UNAVAILABLE"), publication: z.null(), tiers: z.tuple([]) })
]).refine((value) => {
  const dates = value.history.map((day) => day.bettingDate);
  return !dates.includes(value.bettingDate) && new Set(dates).size === dates.length;
}, { message: "History must contain unique dates other than the requested day", path: ["history"] })
  .refine((value) => value.status !== "AVAILABLE" || new Set(value.tiers.map((item) => item.tier)).size === 3,
    { message: "A published day requires one entry for each tier", path: ["tiers"] });

export type DailyCoupons = z.infer<typeof dailyCouponsSchema>;
export type DailyCouponTier = z.infer<typeof coupon>;
export type DailyCouponPublication = z.infer<typeof publication>;
export type DailyCouponLeg = z.infer<typeof leg>;
export type DailyCouponSettlement = "PENDING" | "WON" | "LOST" | "VOID";

const day = z.strictObject({
  contractVersion: z.literal("daily-coupons.v2"),
  bettingDate: dailyCouponDateSchema,
  status: z.literal("AVAILABLE"),
  publication,
  tiers: z.array(coupon).length(3)
});

/** daily-coupons-window.v2: every published day of 1, 7 or 30 Istanbul days. */
export const dailyCouponWindowSchema = z.strictObject({
  contractVersion: z.literal("daily-coupons-window.v2"),
  window: z.strictObject({ days: z.union([z.literal(1), z.literal(7), z.literal(30)]), from: dailyCouponDateSchema, through: dailyCouponDateSchema }),
  todayStatus: z.enum(["AVAILABLE", "AWAITING_PUBLICATION", "UNAVAILABLE"]).nullable(),
  unavailableDays: z.array(dailyCouponDateSchema).max(30),
  entries: z.array(day).max(30)
}).refine((value) => value.entries.every((entry) => entry.bettingDate >= value.window.from && entry.bettingDate <= value.window.through)
  && new Set(value.entries.map((entry) => entry.bettingDate)).size === value.entries.length,
{ message: "Window entries must be unique days inside the window", path: ["entries"] });
export type DailyCouponWindow = z.infer<typeof dailyCouponWindowSchema>;
export type DailyCouponDay = z.infer<typeof day>;
