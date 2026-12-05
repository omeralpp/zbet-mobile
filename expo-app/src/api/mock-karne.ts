import { rebuildSeriesSchema, type RebuildSeries } from "./rebuild-schemas";

/**
 * Sample Karne series for mock mode: every day from the regime start to
 * today, generated from a fixed seed so screenshots stay stable. Sample
 * data only; the mock banner says so on every screen.
 */
const START = "2026-10-18";
const MARKETS = ["Ms1", "MsX2", "Ms25a", "Ms25u"];
const COHORT = "A".repeat(64);

function istanbulDay(at: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul" }).format(at);
}

function nextDay(iso: string): string {
  return new Date(Date.parse(`${iso}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
}

type Counts = { recommendations: number; settled: number; wins: number; losses: number; voids: number; pending: number; cents: number };
const empty = (): Counts => ({ recommendations: 0, settled: 0, wins: 0, losses: 0, voids: 0, pending: 0, cents: 0 });
const net = (cents: number) => (cents / 100).toFixed(2);
const out = ({ cents, ...rest }: Counts) => ({ ...rest, net: net(cents), hitRate: rest.settled ? rest.wins / rest.settled : null });

export function mockRebuildSeries(now = new Date()): RebuildSeries {
  let seed = 20261018;
  const random = () => { seed = (seed * 1_103_515_245 + 12_345) % 2_147_483_648; return seed / 2_147_483_648; };
  const today = istanbulDay(now);
  const days: (Counts & { day: string })[] = [];
  const stars = [1, 2, 3, 4, 5].map((n) => ({ ...empty(), stars: n, quotes: [] as number[] }));
  const markets = new Map(MARKETS.map((m) => [m, empty()]));
  const total = empty();
  for (let day = START; day <= today; day = nextDay(day)) {
    const row = { ...empty(), day };
    const decisions = Math.floor(random() * 7);
    for (let i = 0; i < decisions; i++) {
      const star = 1 + Math.floor(random() * 5);
      const quote = Math.round((1.35 + random() * 1.4) * 100) / 100;
      const market = MARKETS[Math.floor(random() * MARKETS.length)] as string;
      const pending = day === today && random() < 0.6;
      const win = !pending && random() < 1 / quote + (star - 3) * 0.03;
      const cents = pending ? 0 : win ? Math.round((quote - 1) * 100) : -100;
      for (const target of [row, stars[star - 1] as Counts, markets.get(market) as Counts, total]) {
        target.recommendations++;
        if (pending) target.pending++;
        else { target.settled++; if (win) target.wins++; else target.losses++; target.cents += cents; }
      }
      if (!pending) stars[star - 1]?.quotes.push(quote);
    }
    days.push(row);
  }
  return rebuildSeriesSchema.parse({
    contractVersion: "btb-rebuild-series.v1", modelRegime: "BTB_RB1_20261018", asOf: now.toISOString(), timeZone: "Europe/Istanbul",
    availability: "AVAILABLE", reason: "", accounting: "ONE_HYPOTHETICAL_UNIT_AT_FIRST_QUOTE", actualBetsAssumed: false,
    cohorts: [{ id: COHORT, label: "Güncel", current: true, firstDecisionAt: `${START}T12:00:00.000Z` }],
    from: START, through: today,
    overall: { ...out(total), matches: total.recommendations, unresolved: 0, risk: total.settled, totalRisk: total.recommendations,
      roi: total.settled ? total.cents / 100 / total.settled : null, evidenceNote: "PILOT_MATCH_CLUSTERED",
      uncertainty: total.settled ? { method: "MATCH_CLUSTER_BOOTSTRAP", lower: -0.12, upper: 0.09, samples: 1000 } : null },
    days: days.map(({ day, ...counts }) => ({ day, ...out(counts) })),
    byStar: stars.map(({ stars: n, quotes, ...counts }) => ({ stars: n, ...out(counts), quoted: quotes.length,
      avgQuote: quotes.length ? quotes.reduce((s, q) => s + q, 0) / quotes.length : null,
      avgImpliedProbability: quotes.length ? quotes.reduce((s, q) => s + 1 / q, 0) / quotes.length : null })),
    byMarket: [...markets].map(([market, counts]) => ({ market, ...out(counts) })).sort((a, b) => b.settled - a.settled)
  });
}
