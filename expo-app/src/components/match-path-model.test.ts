import assert from "node:assert/strict";
import test from "node:test";
import history from "@/src/api/fixtures/btb-pressure-history-v1.json";
import decision from "@/src/api/fixtures/btb-rebuild-v1.json";
import { rebuildPressureHistorySchema, rebuildPoolPathSchema } from "@/src/api/rebuild-statistics-schemas";
import { rebuildMatchSchema, type RebuildRecommendation } from "@/src/api/rebuild-schemas";
import type { MatchJourneyPoint } from "@/src/api/schemas";
import type { VisibleEvent } from "./live-context-view";
import { buildMatchPath, type PathInput } from "./match-path-model";
import { lastEventKey } from "./gotham-opening";
import { journeyNavigation } from "./match-path-navigation";

const observations = rebuildPressureHistorySchema.parse(history).observations;
const template = rebuildMatchSchema.parse(decision).history[0]!;
const record: RebuildRecommendation = { ...template, minute: 64, homeScore: 2, awayScore: 1, stars: 1, quote: "1.12",
  result: { state: "LOSS", revision: 2, net: "-1" } };
const finished = { homeTeam: "Bayern Münih", awayTeam: "Arsenal", status: "FINISHED", elapsed: 90, homeScore: 2, awayScore: 2 };

test("RB1 uses only the verified display pool with source gaps and honest labels",()=>{
  const point={captureId:"A",baselineCaptureId:"A",baselineAt:"2026-10-22T17:00:00Z",observedAt:"2026-10-22T17:00:00Z",observedAtExact:"20261022170000",minute:20,phase:"1H",policySha:"D".repeat(64),producerSha:"E".repeat(64),sourceSha:"F".repeat(64),homeScore:0,awayScore:0,baselineCount:10,remainingCount:10,level:1,connects:false};
  const poolPath=rebuildPoolPathSchema.parse({contractVersion:"btb-pool-path.v1",modelRegime:"BTB_RB1_20261018",matchKey:"k",asOf:"2026-10-22T17:10:00Z",availability:"AVAILABLE",reason:"AVAILABLE",source:"VERIFIED_RB1_OBSERVATION_POOLS",label:"Havuzda kalan pay",unit:"SURVIVING_REFERENCE_SHARE",winningProbability:false,historical:true,fullMatchCoverageProven:false,
    points:[point,{...point,captureId:"B",minute:21,remainingCount:6,level:0.6,connects:true},{...point,captureId:"C",minute:46,phase:"2H",connects:false}]});
  const path=buildMatchPath(input({poolPath}));
  assert.deepEqual(path.line.map(point=>point.connects),[false,true,false]);
  assert.equal(path.poolShare,true);assert.equal(path.referenceMinute,46);assert.equal(path.lineNotice,null);
  assert.match(path.headline,/Havuzda kalan pay/);assert.doesNotMatch(path.headline,/Olağan|Sürpriz|normallik/);
  assert.equal(rebuildPoolPathSchema.safeParse({...poolPath,winningProbability:true}).success,false);
});

function input(patch: Partial<PathInput>): PathInput {
  return { match: finished, isRebuild: true, events: [], observations, records: [record], journeyPoints: [],
    halfTimeScore: "1–1", latestReading: null, ...patch };
}

test("an RB1 match without recorded pools never fabricates a pool line", () => {
  const path = buildMatchPath(input({}));
  assert.deepEqual(path.chips.map((chip) => chip.label), ["0–0", "0–1", "1–1", "2–1", "2–2"]);
  assert.equal(path.chips.at(-1)?.current, true);
  assert.deepEqual(path.line, []);
  assert.match(path.lineNotice?.body ?? "", /sonradan çizgi üretilmez/);
  assert.deepEqual(path.moments.filter((moment) => moment.kind === "GOAL").map((moment) => [moment.minute, moment.side]),
    [[25, "AWAY"], [35, "HOME"], [61, "HOME"], [82, "AWAY"]]);
  assert.equal(path.defaultKey, `btb:${record.decisionId}`);
  assert.equal(path.halfTimeLabel, "İY 1–1");
  const btb = path.moments.find((moment) => moment.kind === "BTB");
  assert.match(btb?.railSub ?? "", /★ · 1,12 · Kaybetti/);
  assert.match(btb?.lines.join(" ") ?? "", /-1,00 birim/);
});

test("provider events win over observations and are never doubled", () => {
  const goal = (eventKey: string, minute: number, side: "HOME" | "AWAY", home: number | null, away: number | null): VisibleEvent =>
    ({ eventKey, kind: "GOAL", minute, side, scoreAfter: home === null || away === null ? null : { home, away }, scorer: { rawName: "Oyuncu" } } as VisibleEvent);
  const path = buildMatchPath(input({ events: [goal("a", 24, "AWAY", 0, 1), goal("b", 34, "HOME", null, null)] }));
  const goals = path.moments.filter((moment) => moment.kind === "GOAL");
  assert.deepEqual(goals.map((moment) => [moment.minute, moment.key.split(":")[0]]),
    [[24, "event"], [34, "event"], [61, "observed"], [82, "observed"]]);
  assert.match(goals[2]?.lines.join(" ") ?? "", /sağlayıcıdan gelmedi/);
  assert.equal(goals[0]?.lines[0], "Oyuncu · Arsenal");
});

test("a live match selects its latest record at the current minute", () => {
  const path = buildMatchPath(input({ match: { ...finished, status: "LIVE", elapsed: 67, homeScore: 2, awayScore: 1 }, observations: observations.slice(0, 8),
    latestReading: { range: "62–64′", leader: "HOME", headline: "Bayern Münih baskın", homeText: "0,25", awayText: "0" } }));
  assert.equal(path.defaultKey, "latest");
  assert.equal(path.nowMinute, 67);
  const latest = path.moments.find((moment) => moment.key === "latest");
  assert.match(latest?.lines.join(" ") ?? "", /62–64′ · Bayern Münih baskın/);
  assert.equal(path.chips.at(-1)?.label, "2–1");
});

test("a legacy synthetic journey keeps its line and half-time pool step", () => {
  const point = (key: string, minute: number, level: number, referenceChange = false) =>
    ({ key, plotMinute: minute, level, referenceChange, kind: "SAMPLE", home: 0, away: 0 } as unknown as MatchJourneyPoint);
  const path = buildMatchPath(input({ isRebuild: false, observations: [], records: [], halfTimeScore: "0–0",
    journeyPoints: [point("p1", 0, 0.84), point("p2", 44, 0.62), point("p3", 45, 0.8, true), point("p4", 70, 0.55)] }));
  assert.equal(path.lineNotice, null);
  assert.ok(path.line.length >= 4);
  assert.equal(path.referenceMinute, 45);
  assert.ok(path.moments.some((moment) => moment.kind === "POOL"));
  assert.equal(path.headline, "Beklentiden uzaklaşıyor");
});

test("a match that has not started has nothing to select", () => {
  const path = buildMatchPath(input({ match: { ...finished, status: "NOT_STARTED", elapsed: 0, homeScore: 0, awayScore: 0 }, observations: [], records: [] }));
  assert.equal(path.defaultKey, null);
  assert.deepEqual(path.chips.map((chip) => chip.label), ["0–0"]);
  assert.equal(path.chips[0]?.current, false);
});

test("the latest RB1 moment leaves a missing activity window to the rhythm summary (NXT-OBS-241)", () => {
  const path = buildMatchPath(input({ match: { ...finished, status: "LIVE", elapsed: 65 }, latestReading: null, latestReadingKind: "ACTIVITY" }));
  const latest = path.moments.find((moment) => moment.kind === "LATEST");
  assert.ok(latest);
  assert.ok(!latest.lines.some((line) => /hareketlilik penceresi yok/.test(line)));
  assert.doesNotMatch(path.lineNotice?.body ?? "", /eski maçlar/);
});

// Owner report 2026-11-27: a goal with recorded captures on both sides shows its pool effect,
// and same-pool minutes that were not observed are marked as a bridge, never as measured.
function poolPathOf(points: { minute: number; home: number; away: number; remaining: number; baseline?: string; connects: boolean; phase?: "1H" | "2H" }[]) {
  return rebuildPoolPathSchema.parse({contractVersion:"btb-pool-path.v1",modelRegime:"BTB_RB1_20261018",matchKey:"k",asOf:"2026-10-22T19:10:00Z",availability:"AVAILABLE",reason:"AVAILABLE",
    source:"VERIFIED_RB1_OBSERVATION_POOLS",label:"Havuzda kalan pay",unit:"SURVIVING_REFERENCE_SHARE",winningProbability:false,historical:true,fullMatchCoverageProven:false,
    points: points.map((p, index) => ({ captureId:`C${index}`, baselineCaptureId:p.baseline ?? "A", baselineAt:"2026-10-22T18:00:00Z", observedAt:"2026-10-22T18:00:00Z",
      observedAtExact:"20261022180000", minute:p.minute, phase:p.phase ?? "1H", policySha:"D".repeat(64), producerSha:"E".repeat(64), sourceSha:"F".repeat(64),
      homeScore:p.home, awayScore:p.away, baselineCount:441, remainingCount:p.remaining, level:p.remaining/441, connects:p.connects }))});
}
const goalEvent = (eventKey: string, minute: number, side: "HOME" | "AWAY", home: number, away: number): VisibleEvent =>
  ({ eventKey, kind: "GOAL", minute, side, scoreAfter: { home, away }, scorer: { rawName: "Oyuncu" } } as VisibleEvent);

test("a goal between two recorded captures of the same pool shows its measured pool effect", () => {
  const poolPath = poolPathOf([{ minute: 41, home: 0, away: 1, remaining: 172, connects: false }, { minute: 42, home: 0, away: 1, remaining: 172, connects: true },
    { minute: 43, home: 1, away: 1, remaining: 79, connects: true }]);
  const path = buildMatchPath(input({ poolPath, observations: [], events: [goalEvent("g", 43, "HOME", 1, 1)] }));
  const text = path.moments.find(moment => moment.key === "event:g")?.lines.join(" ") ?? "";
  assert.match(text, /Gol öncesi 42′ kaydı: havuzda kalan pay %39 \(172\/441\)/);
  assert.match(text, /Gol sonrası 43′ kaydı: %18 \(79\/441\)/);
  assert.match(text, /93 referansı eledi/);
  assert.doesNotMatch(text, /ölçülmedi/);
});

test("a goal stays unmeasured across a new pool, two goals or a score correction", () => {
  const halves = poolPathOf([{ minute: 44, home: 0, away: 1, remaining: 172, connects: true }, { minute: 48, home: 1, away: 1, remaining: 43, baseline: "B", phase: "2H", connects: false }]);
  const atBreak = buildMatchPath(input({ poolPath: halves, observations: [], events: [goalEvent("g", 45, "HOME", 1, 1)] }));
  assert.match(atBreak.moments.find(moment => moment.key === "event:g")?.lines.join(" ") ?? "", /havuz etkisi ölçülmedi/);
  const twice = poolPathOf([{ minute: 10, home: 0, away: 0, remaining: 441, connects: false }, { minute: 14, home: 1, away: 1, remaining: 79, connects: false }]);
  assert.match(buildMatchPath(input({ poolPath: twice, observations: [], events: [goalEvent("g", 12, "HOME", 1, 1)] }))
    .moments.find(moment => moment.key === "event:g")?.lines.join(" ") ?? "", /ölçülmedi/);
  // VAR: 1-1 → 2-1 (annulled) → 1-1 → 2-1 at 65′. The 65′ goal uses its own pair, never the annulled one.
  const corrected = poolPathOf([{ minute: 52, home: 1, away: 1, remaining: 19, connects: false }, { minute: 54, home: 2, away: 1, remaining: 10, connects: true },
    { minute: 55, home: 1, away: 1, remaining: 19, connects: true }, { minute: 64, home: 1, away: 1, remaining: 19, connects: true }, { minute: 65, home: 2, away: 1, remaining: 10, connects: true }]);
  const late = buildMatchPath(input({ poolPath: corrected, observations: [], events: [goalEvent("g", 65, "HOME", 2, 1)] }));
  assert.match(late.moments.find(moment => moment.key === "event:g")?.lines.join(" ") ?? "", /Gol öncesi 64′ kaydı/);
});

test("same-pool points that do not connect become a dashed bridge, a new pool does not", () => {
  const poolPath = poolPathOf([{ minute: 20, home: 0, away: 0, remaining: 441, connects: false }, { minute: 22, home: 0, away: 0, remaining: 441, connects: false },
    { minute: 23, home: 0, away: 0, remaining: 441, connects: true }, { minute: 48, home: 1, away: 1, remaining: 43, baseline: "B", phase: "2H", connects: false }]);
  const path = buildMatchPath(input({ poolPath, observations: [] }));
  assert.deepEqual(path.line.map(point => point.bridge), [false, true, false, false]);
});

test("stoppage-time events keep their real order for the case-closed stamp", () => {
  // Codex regression (checkpoint B review): a red card at 90+3 and a goal at
  // 90+5 both carry the numeric minute 90.
  const red = { eventKey: "red-903", kind: "RED_CARD", minute: 90, minuteLabel: "90+3'", side: "HOME",
    redCardType: "DIRECT_RED", player: { rawName: "Oyuncu" } } as VisibleEvent;
  const goal = { eventKey: "goal-905", kind: "GOAL", minute: 90, minuteLabel: "90+5'", side: "AWAY",
    scoreAfter: { home: 2, away: 2 }, scorer: { rawName: "Oyuncu" } } as VisibleEvent;
  for (const events of [[red, goal], [goal, red]]) {
    const path = buildMatchPath(input({ observations: [], events }));
    const byKey = new Map(path.moments.map((moment) => [moment.key, moment]));
    assert.equal(byKey.get("event:red-903")?.added, 3);
    assert.equal(byKey.get("event:goal-905")?.added, 5);
    assert.equal(lastEventKey(path.moments), "event:goal-905");
    // The rail and Önceki/Sonraki an follow the same chronology as the stamp:
    // the 90+3 red card comes before the 90+5 goal, so from the stamp's goal
    // "Sonraki an" never steps back to the red card.
    const keys = path.moments.map((moment) => moment.key);
    assert.ok(keys.indexOf("event:red-903") < keys.indexOf("event:goal-905"), keys.join(" "));
    const atGoal = journeyNavigation(path.moments, "event:goal-905", 90);
    assert.equal(atGoal.previous?.key, "event:red-903");
    assert.notEqual(atGoal.next?.key, "event:red-903");
    const atRed = journeyNavigation(path.moments, "event:red-903", 90);
    assert.equal(atRed.next?.key, "event:goal-905");
  }
  // No goal or red card: the stamp leaves the timeline on its normal default.
  const quiet = buildMatchPath(input({ observations: [], events: [] }));
  assert.equal(lastEventKey(quiet.moments), null);
  assert.equal(quiet.defaultKey, `btb:${record.decisionId}`);
});
