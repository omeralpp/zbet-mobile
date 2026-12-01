import { betslipFillSchema, betslipLegsSchema, type BetslipFill, type BetslipFillTier, type BetslipLegs } from "./betslip-fill-schema";
import type { DailyCoupons } from "./daily-coupons-schema";

/**
 * Preview-only Bilyoner fill: a request that the "extension" picks up after a
 * moment and fills one leg at a time, the second leg with a moved price, so
 * every state of the fill panel can be seen without a BFF or a browser.
 */
const requests = new Map<string, { createdAt: number; fill: BetslipFill }>();

function uuid(): string {
  const hex = () => Math.floor(Math.random() * 0x10000).toString(16).padStart(4, "0");
  return `${hex()}${hex()}-${hex()}-4${hex().slice(1)}-a${hex().slice(1)}-${hex()}${hex()}${hex()}`;
}

export function mockCreateBetslipFill(day: DailyCoupons, tier: BetslipFillTier, now = Date.now()): BetslipFill {
  const coupon = day.status === "AVAILABLE" ? day.tiers.find((item) => item.tier === tier) : undefined;
  if (!coupon || coupon.status !== "AVAILABLE") throw new Error("Bu seviyede bugün kupon yok.");
  for (const [id, request] of requests) {
    const current = mockGetBetslipFill(id, now);
    if (current.state === "QUEUED" || current.state === "FILLING") request.fill = { ...current, state: "SUPERSEDED" };
  }
  const fill = betslipFillSchema.parse({
    contractVersion: "betslip-fill.v1", id: uuid(), state: "QUEUED", reason: null, bettingDate: day.bettingDate, tier,
    totalOdds: coupon.totalOdds, createdAt: new Date(now).toISOString(), expiresAt: new Date(now + 120_000).toISOString(),
    agentOnline: true,
    legs: coupon.legs.map(({ fixtureId, home, away, market, selection, odds }) =>
      ({ fixtureId, home, away, market, selection, odds, status: "PENDING", observedOdds: null }))
  });
  requests.set(fill.id, { createdAt: now, fill });
  return fill;
}

/** Preview-only legs with synthetic Bilyoner odd ids for the in-app screen. */
export function mockBetslipLegs(day: DailyCoupons, tier: BetslipFillTier, now = Date.now()): BetslipLegs {
  const coupon = day.status === "AVAILABLE" ? day.tiers.find((item) => item.tier === tier) : undefined;
  if (!coupon || coupon.status !== "AVAILABLE") throw new Error("Bu seviyede bugün kupon yok.");
  return betslipLegsSchema.parse({
    contractVersion: "betslip-legs.v1", bettingDate: day.bettingDate, tier, totalOdds: coupon.totalOdds,
    expiresAt: new Date(now + 3_600_000).toISOString(),
    legs: coupon.legs.map(({ fixtureId, home, away, market, selection, odds }, index) =>
      ({ fixtureId, home, away, market, selection, odds, bilyonerOddId: `${fixtureId}:${90_000_000 + index}:1` }))
  });
}

export function mockGetBetslipFill(id: string, now = Date.now()): BetslipFill {
  const request = requests.get(id);
  if (!request) throw new Error("Doldurma isteği bulunamadı ya da süresi geçti.");
  if (request.fill.state !== "QUEUED" && request.fill.state !== "FILLING") return request.fill;
  const filled = Math.floor((now - request.createdAt - 1_200) / 900);
  if (filled < 0) return request.fill;
  const legs = request.fill.legs.map((leg, index) => {
    if (index >= filled) return leg;
    if (index === 1) {
      const moved = Math.round((leg.odds - 0.05) * 100) / 100;
      return { ...leg, status: "ODDS_CHANGED" as const, observedOdds: moved > 1 ? moved : leg.odds };
    }
    return { ...leg, status: "ADDED" as const, observedOdds: leg.odds };
  });
  const state = filled >= legs.length ? "READY" : "FILLING";
  const fill: BetslipFill = { ...request.fill, state, legs };
  if (state === "READY") request.fill = fill;
  return fill;
}
