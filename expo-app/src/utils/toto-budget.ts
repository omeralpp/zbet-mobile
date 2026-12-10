import type { TotoCouponBudget, TotoFixture, TotoPayout, TotoPrediction } from "@/src/api/schemas";

/**
 * Coupon budget scenarios for one Toto program run (btb-toto-budget.v1).
 *
 * Every step is a distinct column count the run's own picks can build within
 * the program's column limit. A step keeps every main pick and every KURA
 * row's 1/X/2, and adds extra picks only from the published coupon and the
 * run's verified raw trace. Among the coupons with the same column count it
 * takes the highest sum of recorded extra-pick scores; ties go to the fewest
 * additions and removals against the published coupon, then to a fixed 1/X/2
 * order. The model's own column count always shows the published coupon.
 *
 * Scores are the model's recorded pick scores, never a probability or an
 * expected return. Steps use only pre-match data: results enter the payout
 * alone. The whole module is pure and makes no request.
 */

export type TotoPick = "1" | "X" | "2";
const PICK_ORDER: Record<TotoPick, number> = { "1": 0, X: 1, "2": 2 };
const sortPicks = (picks: readonly TotoPick[]) => [...picks].sort((a, b) => PICK_ORDER[a] - PICK_ORDER[b]);
const key = (picks: readonly TotoPick[]) => picks.join("");

export type BudgetMatch = {
  matchNo: number;
  mainPick: TotoPick;
  kura: boolean;
  /** Published coverage, 1/X/2 order. */
  published: TotoPick[];
};

export type BudgetStep = {
  columns: number;
  /** Cost in minor units (kuruş): columns × unit price. */
  costCents: number;
  /** Per match, in `matches` order: the scenario's coverage. */
  selection: TotoPick[][];
  /** Sum of recorded extra-pick scores, in hundredths. Never shown as a probability. */
  score: number;
  /** Picks added plus picks removed against the published coupon. */
  changes: number;
  isModel: boolean;
};

export type BudgetUnavailableReason = "ABSENT" | "RUN_MISSING" | "TRACE_INCOMPLETE" | "TRACE_ROWS_MISSING" | "TRACE_MISMATCH" |
  "SCORE_MISSING" | "PRICE_MISSING" | "PUBLISHED_MISMATCH" | "UNKNOWN";

export type BudgetPlan =
  | {
      kind: "READY";
      runId: string;
      currency: string;
      unitPriceCents: number;
      columnLimit: number;
      matches: BudgetMatch[];
      steps: BudgetStep[];
      modelIndex: number;
      /** No extra pick exists beyond the published coupon: steps can only remove picks. */
      noExtraOptions: boolean;
    }
  | { kind: "UNAVAILABLE"; runId: string | null; reason: BudgetUnavailableReason; matches: BudgetMatch[] };

const REASONS = new Set<BudgetUnavailableReason>(["RUN_MISSING", "TRACE_INCOMPLETE", "TRACE_ROWS_MISSING", "TRACE_MISMATCH",
  "SCORE_MISSING", "PRICE_MISSING", "PUBLISHED_MISMATCH"]);

/** Why the scenarios cannot be built, in the user's words. "Missing trace" and "no extra pick" stay apart. */
export function budgetUnavailableText(reason: BudgetUnavailableReason): string {
  switch (reason) {
    case "ABSENT": return "Bu sunucu kupon bütçesi verisini henüz göndermiyor.";
    case "RUN_MISSING": return "Kuponu yayımlayan tahmin çalışması okunamadı.";
    case "TRACE_INCOMPLETE": return "Bu çalışmanın seçim izi tamamlanmamış.";
    case "TRACE_ROWS_MISSING": return "Seçim izi eksik: bazı maçların ham seçim kaydı yok.";
    case "TRACE_MISMATCH": return "Seçim izi yayımlanan kuponla doğrulanamadı.";
    case "SCORE_MISSING": return "Bazı ek seçeneklerin kayıtlı puanı eksik.";
    case "PRICE_MISSING": return "Kolon bedeli, para birimi veya kolon sınırı kayıtlı değil.";
    case "PUBLISHED_MISMATCH": return "Yayımlanan kupon, tahmin çalışmasının kaydıyla uyuşmuyor.";
    default: return "Kupon bütçesi şu anda hazırlanamıyor.";
  }
}

type Choice = { picks: TotoPick[]; width: number; score: number; changes: number };
type State = { two: number; three: number; score: number; changes: number; keys: string[]; picks: TotoPick[][] };

const toHundredths = (value: number) => Math.round(value * 100);

function compareKeys(left: readonly string[], right: readonly string[]): number {
  for (let index = 0; index < left.length; index++) {
    const a = left[index] ?? "", b = right[index] ?? "";
    if (a === b) continue;
    // Fixed order: the earlier match takes the wider coverage, then 1 before X before 2.
    if (a.length !== b.length) return b.length - a.length;
    for (let c = 0; c < a.length; c++) {
      const diff = PICK_ORDER[a[c] as TotoPick] - PICK_ORDER[b[c] as TotoPick];
      if (diff) return diff;
    }
  }
  return 0;
}

/** True when `candidate` is the better path: more score, fewer changes, then the fixed 1/X/2 order. */
function better(candidate: State, incumbent: State): boolean {
  if (candidate.score !== incumbent.score) return candidate.score > incumbent.score;
  if (candidate.changes !== incumbent.changes) return candidate.changes < incumbent.changes;
  return compareKeys(candidate.keys, incumbent.keys) < 0;
}

function choicesFor(match: TotoCouponBudget["matches"][number]): Choice[] {
  if (match.kura) return [{ picks: ["1", "X", "2"], width: 3, score: 0, changes: 0 }];
  const options = match.options.filter((option) => option.pick !== match.mainPick);
  const publishedExtras = new Set(match.picks.filter((pick) => pick !== match.mainPick));
  const subsets: (typeof options)[] = [[]];
  for (const option of options) for (const subset of [...subsets]) if (subset.length < 2) subsets.push([...subset, option]);
  return subsets.map((subset) => {
    const extras = new Set(subset.map((option) => option.pick));
    let changes = 0;
    for (const pick of extras) if (!publishedExtras.has(pick)) changes++;
    for (const pick of publishedExtras) if (!extras.has(pick)) changes++;
    return {
      picks: sortPicks([match.mainPick, ...extras]),
      width: 1 + extras.size,
      score: subset.reduce((sum, option) => sum + toHundredths(option.score ?? 0), 0),
      changes
    };
  });
}

const columnsOf = (two: number, three: number) => 2 ** two * 3 ** three;

function describeMatches(budget: TotoCouponBudget): BudgetMatch[] {
  return [...budget.matches].sort((a, b) => a.matchNo - b.matchNo).map((match) => ({
    matchNo: match.matchNo,
    mainPick: match.mainPick,
    kura: match.kura,
    published: sortPicks(match.kura ? ["1", "X", "2"] : match.picks)
  }));
}

/** Builds every step of one run once; the screen keeps the result for that run. */
export function buildBudgetPlan(budget: TotoCouponBudget | null | undefined): BudgetPlan {
  if (!budget) return { kind: "UNAVAILABLE", runId: null, reason: "ABSENT", matches: [] };
  const matches = describeMatches(budget);
  const unavailable = (reason: BudgetUnavailableReason): BudgetPlan => ({ kind: "UNAVAILABLE", runId: budget.runId, reason, matches });
  if (budget.status !== "READY") return unavailable(budget.reason && REASONS.has(budget.reason as BudgetUnavailableReason)
    ? budget.reason as BudgetUnavailableReason : "UNKNOWN");
  if (!budget.runId || !budget.columnLimit || !budget.unitPrice || !budget.currency) return unavailable("PRICE_MISSING");
  if (!budget.matches.length) return unavailable("PUBLISHED_MISMATCH");

  const sorted = [...budget.matches].sort((a, b) => a.matchNo - b.matchNo);
  const limit = budget.columnLimit;
  const kuraCount = sorted.filter((match) => match.kura).length;
  const kuraColumns = 3 ** kuraCount;
  // States by (doubles, triples) outside KURA rows: 2^a·3^b names one column count.
  let states = new Map<string, State>([["0,0", { two: 0, three: 0, score: 0, changes: 0, keys: [], picks: [] }]]);
  for (const match of sorted) {
    const next = new Map<string, State>();
    for (const state of states.values()) {
      for (const choice of choicesFor(match)) {
        const two = state.two + (match.kura ? 0 : choice.width === 2 ? 1 : 0);
        const three = state.three + (match.kura ? 0 : choice.width === 3 ? 1 : 0);
        if (columnsOf(two, three) * kuraColumns > limit) continue;
        const candidate: State = { two, three, score: state.score + choice.score, changes: state.changes + choice.changes,
          keys: [...state.keys, key(choice.picks)], picks: [...state.picks, choice.picks] };
        const id = `${two},${three}`;
        const incumbent = next.get(id);
        if (!incumbent || better(candidate, incumbent)) next.set(id, candidate);
      }
    }
    states = next;
  }

  const unitPriceCents = Math.round(budget.unitPrice * 100);
  const published = matches.map((match) => match.published);
  const publishedColumns = published.reduce((product, picks) => product * picks.length, 1);
  if (publishedColumns !== budget.modelColumns || publishedColumns > limit) return unavailable("PUBLISHED_MISMATCH");
  const steps: BudgetStep[] = [...states.values()]
    .map((state) => ({ columns: columnsOf(state.two, state.three) * kuraColumns, selection: state.picks, score: state.score,
      changes: state.changes, isModel: false, costCents: 0 }))
    .sort((a, b) => a.columns - b.columns);
  const modelIndex = steps.findIndex((step) => step.columns === publishedColumns);
  if (modelIndex < 0) return unavailable("PUBLISHED_MISMATCH");
  const publishedScore = sorted.reduce((sum, match, index) => sum + (match.kura ? 0 : (published[index] ?? [])
    .filter((pick) => pick !== match.mainPick)
    .reduce((total, pick) => total + toHundredths(match.options.find((option) => option.pick === pick)?.score ?? 0), 0)), 0);
  // The model's step is the published coupon itself, whatever another arrangement scores.
  steps[modelIndex] = { columns: publishedColumns, selection: published, score: publishedScore, changes: 0, isModel: true, costCents: 0 };
  for (const step of steps) step.costCents = step.columns * unitPriceCents;
  const noExtraOptions = sorted.every((match) => match.options.every((option) => option.published));
  return { kind: "READY", runId: budget.runId, currency: budget.currency, unitPriceCents, columnLimit: limit, matches, steps, modelIndex,
    noExtraOptions };
}

export type MatchChange = { matchNo: number; before: TotoPick[]; after: TotoPick[]; added: TotoPick[]; removed: TotoPick[] };

/** Matches whose coverage differs from the published coupon, with both sides and what moved. */
export function stepChanges(plan: Extract<BudgetPlan, { kind: "READY" }>, step: BudgetStep): MatchChange[] {
  return plan.matches.flatMap((match, index) => {
    const after = step.selection[index] ?? match.published;
    const added = after.filter((pick) => !match.published.includes(pick));
    const removed = match.published.filter((pick) => !after.includes(pick));
    return added.length || removed.length ? [{ matchNo: match.matchNo, before: match.published, after, added, removed }] : [];
  });
}

export type BudgetSelection = { runId: string | null; index: number; updated: boolean };

/**
 * Keeps the user's step while the run stays the same. A new run of the same
 * program version moves the slider to its model coupon and says so once.
 */
export function reconcileBudgetSelection(previous: BudgetSelection | null, plan: BudgetPlan): BudgetSelection {
  if (plan.kind !== "READY") return { runId: plan.runId, index: 0, updated: false };
  if (!previous || previous.runId === null) return { runId: plan.runId, index: plan.modelIndex, updated: false };
  if (previous.runId !== plan.runId) return { runId: plan.runId, index: plan.modelIndex, updated: true };
  return { ...previous, index: Math.min(Math.max(previous.index, 0), plan.steps.length - 1) };
}

/** The slider's step when it differs from the published model coupon; null on the model coupon or without a plan. */
export function scenarioStepOf(plan: BudgetPlan, selection: BudgetSelection): BudgetStep | null {
  if (plan.kind !== "READY") return null;
  const step = plan.steps[Math.min(Math.max(selection.index, 0), plan.steps.length - 1)];
  return step && !step.isModel ? step : null;
}

/**
 * The program's settled results read against a scenario's picks, for the hit
 * and coverage chart. The main pick never changes across steps, so a main hit
 * stays one; only a match whose picks differ from the published coupon is
 * reclassified as other coverage or a miss. Open rows and unchanged matches
 * keep the recorded result. Display only: Karne and learning count the
 * published coupon.
 */
export function scenarioPredictions<T extends Pick<TotoPrediction, "matchNo" | "mainPick" | "actualResult" | "result">>(
  plan: Extract<BudgetPlan, { kind: "READY" }>,
  step: BudgetStep,
  predictions: readonly T[]
): T[] {
  const picksOf = new Map(plan.matches.map((match, index) => [match.matchNo, { published: match.published, after: step.selection[index] ?? match.published }]));
  return predictions.map((prediction) => {
    const picks = picksOf.get(prediction.matchNo);
    if (!picks || prediction.result === "OPEN" || !prediction.actualResult) return prediction;
    const same = picks.after.length === picks.published.length && picks.after.every((pick) => picks.published.includes(pick));
    if (same) return prediction;
    const result = prediction.actualResult === prediction.mainPick ? "MAIN_HIT" : picks.after.includes(prediction.actualResult) ? "COVERED" : "MISS";
    return result === prediction.result ? prediction : { ...prediction, result };
  });
}

export type PayoutTier = { correct: number; columns: number; amountCents: number; totalCents: number };
export type ScenarioPayout =
  | { kind: "WAITING" }
  | { kind: "READY"; prizeCents: number; netCents: number; tiers: PayoutTier[]; hitDistribution: number[] };

/**
 * The CALC_THEO_PAYOUT rule on one scenario: how many of its columns reach
 * each hit count, times the official prize per column. Results enter only
 * here. Without all fifteen official results and a verified prize table the
 * payout is still awaited; a verified table that pays nothing is 0.
 */
export function scenarioPayout(
  plan: Extract<BudgetPlan, { kind: "READY" }>,
  step: BudgetStep,
  fixtures: readonly Pick<TotoFixture, "matchNo" | "actualResult">[],
  payouts: readonly TotoPayout[] | null,
  payoutVerified: boolean
): ScenarioPayout {
  if (!payoutVerified || !payouts?.length) return { kind: "WAITING" };
  const results = new Map(fixtures.map((fixture) => [fixture.matchNo, fixture.actualResult]));
  let distribution: number[] = Array.from({ length: 16 }, (_, hits) => (hits === 0 ? 1 : 0));
  for (const [index, match] of plan.matches.entries()) {
    const result = results.get(match.matchNo);
    if (!result) return { kind: "WAITING" };
    const picks = step.selection[index] ?? match.published;
    const hit = picks.includes(result);
    const next = Array.from({ length: 16 }, () => 0);
    for (let hits = 0; hits < 16; hits++) {
      const count = distribution[hits] ?? 0;
      if (!count) continue;
      if (hit) {
        if (hits < 15) next[hits + 1] = (next[hits + 1] ?? 0) + count;
        if (picks.length > 1) next[hits] = (next[hits] ?? 0) + count * (picks.length - 1);
      } else next[hits] = (next[hits] ?? 0) + count * picks.length;
    }
    distribution = next;
  }
  const tiers = [...payouts].filter((tier) => tier.correct >= 0 && tier.correct <= 15).sort((a, b) => b.correct - a.correct)
    .map((tier) => {
      const columns = distribution[tier.correct] ?? 0;
      const amountCents = Math.round(tier.amountPerColumn * 100);
      return { correct: tier.correct, columns, amountCents, totalCents: columns * amountCents };
    });
  const prizeCents = tiers.reduce((sum, tier) => sum + tier.totalCents, 0);
  return { kind: "READY", prizeCents, netCents: prizeCents - step.costCents, tiers, hitDistribution: distribution };
}
