import assert from "node:assert/strict";
import test from "node:test";
import fixture from "../api/fixtures/btb-toto-budget-v1.json";
import { totoCouponBudgetSchema, totoPayoutSchema, type TotoCouponBudget } from "../api/schemas";
import {
  buildBudgetPlan,
  budgetUnavailableText,
  reconcileBudgetSelection,
  scenarioPayout,
  scenarioPredictions,
  scenarioStepOf,
  stepChanges,
  type BudgetPlan,
  type TotoPick
} from "./toto-budget";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// Real btb-toto-budget.v1 responses read through the PostgreSQL BFF provider on
// 2026-12-08: 373/3 (open, run D680583…) and 371/2 (resulted, run 7D73B35…).
const open = fixture["373_3"];
const resulted = fixture["371_2"];
const budgetOf = (program: { couponBudget: unknown }) => totoCouponBudgetSchema.parse(program.couponBudget);
const ready = (plan: BudgetPlan) => {
  assert.equal(plan.kind, "READY");
  return plan as Extract<BudgetPlan, { kind: "READY" }>;
};

test("373/3: every distinct column count in the limit is one step, cost rises strictly", () => {
  const plan = ready(buildBudgetPlan(budgetOf(open)));
  assert.equal(plan.steps.length, 50);
  assert.equal(plan.steps[0]?.columns, 1);
  assert.equal(plan.steps.at(-1)?.columns, 2304);
  assert.ok(plan.steps.at(-1)!.columns <= plan.columnLimit);
  for (let index = 1; index < plan.steps.length; index++) {
    assert.ok(plan.steps[index]!.columns > plan.steps[index - 1]!.columns);
    assert.ok(plan.steps[index]!.costCents > plan.steps[index - 1]!.costCents);
  }
  for (const step of plan.steps) {
    assert.equal(step.columns, step.selection.reduce((product, picks) => product * picks.length, 1), "columns are the product of the picks");
    assert.equal(step.costCents, step.columns * 1000, "10 TRY per column from the run record");
    step.selection.forEach((picks, index) => assert.ok(picks.includes(plan.matches[index]!.mainPick), "main pick kept"));
  }
});

test("the model's step is the published coupon exactly, at its own column count", () => {
  const plan = ready(buildBudgetPlan(budgetOf(open)));
  const model = plan.steps[plan.modelIndex]!;
  assert.equal(model.isModel, true);
  assert.equal(model.columns, open.columns);
  assert.equal(model.costCents, open.cost * 100);
  assert.deepEqual(model.selection, plan.matches.map((match) => match.published));
  assert.deepEqual(stepChanges(plan, model), []);
  assert.equal(plan.steps.filter((step) => step.isModel).length, 1);
});

test("extra picks come only from the published coupon and the verified raw trace", () => {
  const budget = budgetOf(open);
  const plan = ready(buildBudgetPlan(budget));
  for (const step of plan.steps) {
    step.selection.forEach((picks, index) => {
      const match = budget.matches.find((candidate) => candidate.matchNo === plan.matches[index]!.matchNo)!;
      const allowed = new Set([match.mainPick, ...match.options.map((option) => option.pick)]);
      for (const pick of picks) assert.ok(allowed.has(pick), `match ${match.matchNo} pick ${pick}`);
    });
  }
  // Match 15's raw trace was a single: no step ever widens it.
  const last = plan.matches.findIndex((match) => match.matchNo === 15);
  assert.ok(plan.steps.every((step) => step.selection[last]!.length === 1));
});

test("a redistributing step names the picks it adds and removes", () => {
  const plan = ready(buildBudgetPlan(budgetOf(open)));
  const moved = plan.steps.map((step) => stepChanges(plan, step))
    .find((changes) => changes.some((change) => change.added.length) && changes.some((change) => change.removed.length));
  assert.ok(moved, "some step moves coverage between matches");
  for (const change of moved!) {
    assert.deepEqual(change.after.filter((pick) => !change.before.includes(pick)), change.added);
    assert.deepEqual(change.before.filter((pick) => !change.after.includes(pick)), change.removed);
  }
});

test("371/2: the model step reproduces the recorded 3,735.16 gross theoretical prize", () => {
  const budget = budgetOf(resulted);
  const plan = ready(buildBudgetPlan(budget));
  const payouts = totoPayoutSchema.array().parse(resulted.payouts);
  const model = plan.steps[plan.modelIndex]!;
  const payout = scenarioPayout(plan, model, resulted.fixtures as { matchNo: number; actualResult: "1" | "X" | "2" | null }[], payouts, budget.payoutVerified);
  assert.equal(payout.kind, "READY");
  if (payout.kind !== "READY") return;
  assert.equal(payout.prizeCents, 373516);
  assert.deepEqual(budget.recordedResult, { prize: 3735.16, net: -13544.84 });
  assert.equal(payout.netCents, Math.round(budget.recordedResult!.net * 100));
  for (const tier of payout.tiers) {
    const official = payouts.find((row) => row.correct === tier.correct)!;
    assert.equal(tier.columns, official.couponWinningColumns, `${tier.correct} bilen`);
  }
  // Moving the slider changes the scenario, never the recorded model result.
  const other = scenarioPayout(plan, plan.steps.at(-1)!, resulted.fixtures as never, payouts, true);
  assert.equal(other.kind, "READY");
  if (other.kind === "READY") assert.notEqual(other.netCents, payout.netCents);
  assert.deepEqual(budget.recordedResult, { prize: 3735.16, net: -13544.84 });
});

test("a verified table that pays no scenario column is 0, an unverified one is awaited", () => {
  const budget = budgetOf(resulted);
  const plan = ready(buildBudgetPlan(budget));
  const payouts = totoPayoutSchema.array().parse(resulted.payouts);
  const smallest = plan.steps[0]!;
  const zero = scenarioPayout(plan, smallest, resulted.fixtures as never, payouts.map((tier) => ({ ...tier, correct: 15 })), true);
  assert.equal(zero.kind, "READY");
  if (zero.kind === "READY") {
    assert.equal(zero.prizeCents, 0);
    assert.equal(zero.netCents, -smallest.costCents);
  }
  assert.deepEqual(scenarioPayout(plan, smallest, resulted.fixtures as never, payouts, false), { kind: "WAITING" });
  assert.deepEqual(scenarioPayout(plan, smallest, resulted.fixtures as never, null, true), { kind: "WAITING" });
  const missing = resulted.fixtures.map((row, index) => (index === 3 ? { ...row, actualResult: null } : row));
  assert.deepEqual(scenarioPayout(plan, smallest, missing as never, payouts, true), { kind: "WAITING" });
});

function kuraBudget(): TotoCouponBudget {
  const option = (pick: "1" | "X" | "2", score: number, published = false) => ({ pick, score, published });
  return {
    runId: "run-kura", status: "READY", reason: null, columnLimit: 100, unitPrice: 2.5, currency: "TRY", modelColumns: 6,
    payoutVerified: false, recordedResult: null,
    matches: [
      { matchNo: 1, mainPick: "1", picks: ["1", "X", "2"], kura: true, options: [] },
      { matchNo: 2, mainPick: "2", picks: ["X", "2"], kura: false, options: [option("X", 30, true), option("1", 10)] },
      { matchNo: 3, mainPick: "1", picks: ["1"], kura: false, options: [option("X", 25)] }
    ]
  };
}

test("KURA rows keep 1/X/2 in every step; ties prefer the published coupon", () => {
  const plan = ready(buildBudgetPlan(kuraBudget()));
  assert.deepEqual(plan.steps.map((step) => step.columns), [3, 6, 9, 12, 18]);
  for (const step of plan.steps) assert.deepEqual(step.selection[0], ["1", "X", "2"]);
  assert.equal(plan.steps[plan.modelIndex]!.columns, 6);
  assert.deepEqual(plan.steps[plan.modelIndex]!.selection, [["1", "X", "2"], ["X", "2"], ["1"]]);
  // At 6 columns match 2's X (30) outscores match 3's X (25): no change needed.
  assert.equal(plan.steps[plan.modelIndex]!.changes, 0);
  assert.equal(plan.steps[0]!.costCents, 3 * 250);
  assert.equal(plan.noExtraOptions, false);
});

test("equal scores break on fewer changes, then on a fixed 1/X/2 order", () => {
  const budget = kuraBudget();
  budget.matches[2]!.options = [{ pick: "X", score: 30, published: false }];
  const plan = ready(buildBudgetPlan(budget));
  // 6 columns: match 2's published X (30) ties match 3's X (30); the published coupon wins.
  assert.deepEqual(plan.steps.find((step) => step.columns === 6)!.selection[1], ["X", "2"]);
  budget.matches[1]!.picks = ["2"];
  budget.matches[1]!.options = [{ pick: "X", score: 30, published: false }];
  budget.modelColumns = 3;
  const tied = ready(buildBudgetPlan(budget));
  // Neither is published now; the earlier match in 1/X/2 order is widened first.
  const six = tied.steps.find((step) => step.columns === 6)!;
  assert.deepEqual([six.selection[1], six.selection[2]], [["X", "2"], ["1"]]);
});

test("a trace that cannot be verified keeps the published coupon and says why", () => {
  for (const reason of ["TRACE_ROWS_MISSING", "TRACE_MISMATCH", "TRACE_INCOMPLETE", "RUN_MISSING"] as const) {
    const plan = buildBudgetPlan({ ...kuraBudget(), status: "UNAVAILABLE", reason });
    assert.equal(plan.kind, "UNAVAILABLE");
    if (plan.kind !== "UNAVAILABLE") continue;
    assert.equal(plan.reason, reason);
    assert.deepEqual(plan.matches.map((match) => match.published), [["1", "X", "2"], ["X", "2"], ["1"]]);
    assert.ok(budgetUnavailableText(reason).length > 10);
  }
  assert.notEqual(budgetUnavailableText("TRACE_ROWS_MISSING"), budgetUnavailableText("TRACE_MISMATCH"));
  assert.equal(buildBudgetPlan(undefined).kind, "UNAVAILABLE");
});

test("no extra option is not a missing trace: the steps can still remove picks", () => {
  const budget = kuraBudget();
  budget.matches[1]!.options = [{ pick: "X", score: 30, published: true }];
  budget.matches[2]!.options = [];
  const plan = ready(buildBudgetPlan(budget));
  assert.equal(plan.noExtraOptions, true);
  assert.deepEqual(plan.steps.map((step) => step.columns), [3, 6]);
});

test("a new run of the same version moves the slider to its model coupon once", () => {
  const first = ready(buildBudgetPlan(kuraBudget()));
  let selection = reconcileBudgetSelection(null, first);
  assert.deepEqual(selection, { runId: "run-kura", index: first.modelIndex, updated: false });
  selection = { ...selection, index: 0 };
  assert.deepEqual(reconcileBudgetSelection(selection, first), selection, "same run keeps the user's step");
  const next = ready(buildBudgetPlan({ ...budgetOf(open) }));
  const moved = reconcileBudgetSelection(selection, next);
  assert.deepEqual(moved, { runId: next.runId, index: next.modelIndex, updated: true });
});

test("the hit and coverage chart reads settled results against the selected scenario", () => {
  const plan = ready(buildBudgetPlan(budgetOf(open)));
  const other = (picks: readonly TotoPick[]) => (["1", "X", "2"] as const).find((pick) => !picks.includes(pick)) ?? null;
  // Every match settled on a pick the published coupon covers beyond its main
  // pick when it has one, otherwise on its main pick; the last one is open.
  type Row = { matchNo: number; mainPick: TotoPick; actualResult: TotoPick | null; result: "OPEN" | "MAIN_HIT" | "COVERED" | "MISS" };
  const predictions: Row[] = plan.matches.map((match, index) => {
    const extra = match.published.find((pick) => pick !== match.mainPick);
    const actualResult: TotoPick | null = index === plan.matches.length - 1 ? null : extra ?? match.mainPick;
    const result = actualResult === null ? "OPEN" : actualResult === match.mainPick ? "MAIN_HIT" : "COVERED";
    return { matchNo: match.matchNo, mainPick: match.mainPick, actualResult, result };
  });
  assert.equal(scenarioStepOf(plan, { runId: plan.runId, index: plan.modelIndex, updated: false }), null, "the model coupon is no scenario");
  const minimum = scenarioStepOf(plan, { runId: plan.runId, index: 0, updated: false })!;
  assert.equal(minimum.columns, 1);
  const read = scenarioPredictions(plan, minimum, predictions);
  read.forEach((row, index) => {
    const before = predictions[index]!;
    if (before.result === "OPEN" || before.result === "MAIN_HIT") assert.equal(row, before, "open rows and main hits stay as recorded");
    else assert.equal(row.result, "MISS", "one column covers only the main pick");
  });
  assert.ok(read.some((row) => row.result === "MISS"), "the fixture has extra coverage to lose");
  // A pick the scenario adds turns a recorded miss into coverage.
  const maximum = plan.steps.at(-1)!;
  const misses: Row[] = plan.matches.map((match, index) => {
    const added = (maximum.selection[index] ?? []).find((pick) => !match.published.includes(pick));
    const actualResult = added ?? other(match.published);
    return { matchNo: match.matchNo, mainPick: match.mainPick, actualResult, result: actualResult ? "MISS" as const : "OPEN" as const };
  });
  const widened = scenarioPredictions(plan, maximum, misses);
  widened.forEach((row, index) => {
    const picks = maximum.selection[index]!;
    if (misses[index]!.result === "MISS") assert.equal(row.result, picks.includes(row.actualResult!) ? "COVERED" : "MISS");
  });
});

test("the program screen draws its coverage chart and counts from the slider's scenario", () => {
  const screen = readFileSync(join(process.cwd(), "app/toto/[gcNo]/[version].tsx"), "utf8");
  assert.match(screen, /useCouponBudget\(/);
  assert.match(screen, /<TotoCouponBudget program=\{program\} state=\{budget\} \/>/);
  assert.equal(screen.match(/<TotoProgressBar progress=\{coverageProgress\} scopeLabel=\{scenarioScope\}/g)?.length, 2,
    "both charts name the selected scenario, seen and spoken");
  assert.match(screen, /Seçili senaryo · \$\{/);
  assert.match(screen, /Filtreler ve maç satırları yayımlanan model kuponunun sonuçlarını gösterir\./);
  assert.doesNotMatch(screen, /<TotoProgressBar progress=\{progress\}/);
  assert.match(screen, /Toplam kapsama · senaryo/);
  assert.match(screen, /Model kuponunda toplam kapsama/);
});
