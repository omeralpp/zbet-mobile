import type { MatchJourneyPoint } from "@/src/api/schemas";
import type { RebuildObservation, RebuildPoolPath } from "@/src/api/rebuild-statistics-schemas";
import type { RebuildRecommendation } from "@/src/api/rebuild-schemas";
import { formatQuote, formatUnits, resultPresentation } from "@/src/utils/rebuild-display";
import { formatSelection } from "@/src/utils/format";
import { observedChanges, type IntervalReading } from "@/src/utils/rebuild-pressure";
import type { VisibleEvent } from "./live-context-view";
import { journeyVertices } from "./journey-story";

/**
 * Maçın yolu (v45 board, owner approval 2026-10-22): one minute axis that
 * carries the score story, both teams' events, the pool-alignment line when a
 * source exposes it, and BTB's published decisions as tickets.
 *
 * RB1 does not expose the expected-score pool path yet
 * (RB1_POOL_PATH_NOT_EXPOSED), so an RB1 match never draws a line and never
 * borrows legacy pool history: it says so once. Provider events are the
 * source of goal and card minutes; RB1 observations fill a change only when
 * the provider has no event for it, and say that their minute is the first
 * observation of the new state.
 */
export type PathMomentKind = "GOAL" | "RED_CARD" | "BTB" | "POOL" | "LATEST" | "ACTIVITY";
export type PathSide = "HOME" | "AWAY";

export interface PathMoment {
  key: string;
  minute: number;
  kind: PathMomentKind;
  side: PathSide | null;
  railTitle: string;
  railSub: string;
  /** Short spoken summary for the marker and the rail button. */
  label: string;
  score: string | null;
  record: RebuildRecommendation | null;
  /** Extra lines for the selected-moment panel. */
  lines: string[];
  /** Stoppage minutes from the provider label ("90+5" → 5), when it gives them. */
  added?: number | null;
  /** Position in the provider timeline, the tie-break when minutes match. */
  sequence?: number | null;
}

const kindOrder: Record<PathMomentKind, number> = { POOL: 0, GOAL: 1, RED_CARD: 2, BTB: 3, LATEST: 4, ACTIVITY: 5 };

/**
 * The timeline's one chronology, shared by the rail, Önceki/Sonraki an and
 * Jinx's stamp. Minute first. Within a minute the accepted kind order holds
 * (pool, events, BTB, latest), and goals and red cards inside that block
 * follow the provider: stoppage time (a red card at 90+3 before a goal at
 * 90+5, both minute 90), then timeline order when both carry one.
 */
export function compareMoments(
  a: Pick<PathMoment, "minute" | "kind" | "added" | "sequence">,
  b: Pick<PathMoment, "minute" | "kind" | "added" | "sequence">
): number {
  if (a.minute !== b.minute) return a.minute - b.minute;
  const event = (kind: PathMomentKind) => kind === "GOAL" || kind === "RED_CARD";
  if (event(a.kind) && event(b.kind)) {
    const added = (a.added ?? 0) - (b.added ?? 0);
    if (added) return added;
    if (a.sequence != null && b.sequence != null && a.sequence !== b.sequence) return a.sequence - b.sequence;
  }
  return kindOrder[a.kind] - kindOrder[b.kind];
}

/** "90+5'" → 5; null when the label carries no added time. */
export function addedMinutes(label: string | null | undefined): number | null {
  const match = label ? /(\d+)\s*\+\s*(\d+)/.exec(label) : null;
  return match ? Number(match[2]) : null;
}

export interface ScoreChip { key: string; minute: number; label: string; current: boolean }

export interface PathModel {
  moments: PathMoment[];
  chips: ScoreChip[];
  /**
   * `bridge`: this point and the previous one come from the same pool, but the
   * minutes between them were not observed. The card draws that span dashed;
   * no level is invented inside it.
   */
  line: { minute: number; level: number; connects?: boolean; bridge?: boolean }[];
  poolShare: boolean;
  referenceMinute: number | null;
  /** Shown instead of the line; null when the line is drawn. */
  lineNotice: { title: string; body: string } | null;
  maxMinute: number;
  nowMinute: number | null;
  halfTimeLabel: string | null;
  defaultKey: string | null;
  headline: string;
}

export interface PathInput {
  match: { homeTeam: string; awayTeam: string; status: string; elapsed: number; homeScore: number; awayScore: number };
  isRebuild: boolean;
  events: readonly VisibleEvent[];
  observations: readonly RebuildObservation[];
  records: readonly RebuildRecommendation[];
  /** Legacy pool-alignment points; never passed for an RB1 match. */
  journeyPoints: readonly MatchJourneyPoint[];
  halfTimeScore: string | null;
  latestReading: IntervalReading | null;
  latestReadingKind?: "ACTIVITY";
  poolPath?: RebuildPoolPath | undefined;
}

const unmeasured = "Olayın dakikası kayıtlı. Bu olaya ait havuz etkisi ölçülmedi.";
const cardEffect = "Havuzda kalan pay yalnız skora göre hesaplanır; kart bu payı değiştirmez.";
type PoolPoint = NonNullable<PathInput["poolPath"]>["points"][number];
const percent = (point: PoolPoint) => `%${Math.round(point.level * 100)}`;

/**
 * The pool effect of one goal, from recorded captures only (owner report
 * 2026-11-27). It needs two consecutive verified points of the same pool whose
 * scores differ by exactly this goal: the last one before it and the first one
 * after it. The share depends on the score alone, so that pair measures the
 * goal exactly, even across an unobserved minute. Without such a pair the
 * effect stays unmeasured; a score correction is never read as a goal.
 */
export function goalPoolEffect(points: readonly PoolPoint[], after: { home: number; away: number }, minute: number): string | null {
  let best: { before: PoolPoint; after: PoolPoint } | null = null;
  for (let index = 1; index < points.length; index++) {
    const previous = points[index - 1]!, point = points[index]!;
    if (point.homeScore !== after.home || point.awayScore !== after.away || point.baselineCaptureId !== previous.baselineCaptureId) continue;
    const home = point.homeScore - previous.homeScore, away = point.awayScore - previous.awayScore;
    if (home < 0 || away < 0 || home + away !== 1 || point.minute < minute - 1) continue;
    if (!best || Math.abs(point.minute - minute) < Math.abs(best.after.minute - minute)) best = { before: previous, after: point };
  }
  if (!best) return null;
  const { before, after: next } = best, removed = before.remainingCount - next.remainingCount;
  return `Gol öncesi ${before.minute}′ kaydı: havuzda kalan pay ${percent(before)} (${before.remainingCount}/${before.baselineCount}). `
    + `Gol sonrası ${next.minute}′ kaydı: ${percent(next)} (${next.remainingCount}/${next.baselineCount}). `
    + (removed > 0 ? `Bu gol ${removed} referansı eledi.` : "Bu gol havuzdan referans elemedi.");
}

function team(input: PathInput, side: PathSide | null) {
  return side === "HOME" ? input.match.homeTeam : side === "AWAY" ? input.match.awayTeam : "";
}

function stars(count: number) {
  return "★".repeat(count);
}

function levelHeadline(level: number) {
  return level >= 0.7 ? "Havuz beklentisiyle uyumlu" : level >= 0.3 ? "Beklentiden uzaklaşıyor" : "Havuzun sıra dışı yolu";
}

export function buildMatchPath(input: PathInput): PathModel {
  const live = input.match.status === "LIVE" || input.match.status === "HALF_TIME";
  const moments: PathMoment[] = [];
  const eventScores = new Set<string>();
  const eventGoals = { HOME: 0, AWAY: 0 };
  const eventReds = { HOME: 0, AWAY: 0 };

  const poolPoints = input.poolPath?.availability === "AVAILABLE" ? input.poolPath.points : [];
  const goalEffect = (score: { home: number; away: number } | null | undefined, minute: number) =>
    input.isRebuild && score ? goalPoolEffect(poolPoints, score, minute) ?? unmeasured : unmeasured;
  const otherEffect = input.isRebuild && poolPoints.length ? cardEffect : unmeasured;

  for (const [sequence, event] of input.events.entries()) {
    if (event.minute == null || event.minute < 0 || !event.side) continue;
    const added = addedMinutes(event.minuteLabel);
    const side = event.side;
    if (event.kind === "GOAL") {
      const score = event.scoreAfter ? `${event.scoreAfter.home}–${event.scoreAfter.away}` : null;
      if (score) eventScores.add(score);
      eventGoals[side] += 1;
      const kind = event.goalKind === "PENALTY" ? "Penaltı golü" : event.goalKind === "OWN_GOAL" ? "Kendi kalesine gol" : "Gol";
      const player = event.scorer?.rawName ?? null;
      moments.push({
        key: `event:${event.eventKey}`, minute: event.minute, kind: "GOAL", side,
        railTitle: `${event.minuteLabel || `${event.minute}′`} · ${kind}`,
        railSub: [team(input, side), score].filter(Boolean).join(" · "),
        label: `${event.minute}. dakika ${kind.toLocaleLowerCase("tr-TR")}, ${team(input, side)}${score ? `, skor ${score}` : ""}`,
        score, record: null, lines: [...(player ? [`${player} · ${team(input, side)}`] : []), goalEffect(event.scoreAfter, event.minute)],
        added, sequence
      });
    } else {
      eventReds[side] += 1;
      const title = event.redCardType === "SECOND_YELLOW_RED" ? "İkinci sarıdan kırmızı" : "Kırmızı kart";
      const player = event.player?.rawName ?? null;
      moments.push({
        key: `event:${event.eventKey}`, minute: event.minute, kind: "RED_CARD", side,
        railTitle: `${event.minuteLabel || `${event.minute}′`} · ${title}`, railSub: team(input, side),
        label: `${event.minute}. dakika ${title.toLocaleLowerCase("tr-TR")}, ${team(input, side)}`,
        score: null, record: null, lines: [...(player ? [`${player} · ${team(input, side)}`] : []), otherEffect],
        added, sequence
      });
    }
  }

  // RB1 observations only add what the provider timeline is missing.
  const observedGoals = { HOME: 0, AWAY: 0 };
  const observedReds = { HOME: 0, AWAY: 0 };
  for (const change of observedChanges(input.observations)) {
    if (change.kind === "GOAL") {
      observedGoals[change.side] += 1;
      if (eventScores.has(change.score) || observedGoals[change.side] <= eventGoals[change.side]) continue;
    }
    if (change.kind === "RED_CARD") {
      observedReds[change.side] += 1;
      if (observedReds[change.side] <= eventReds[change.side]) continue;
    }
    const observed = `${change.minute}′ kaydında görüldü; olay dakikası sağlayıcıdan gelmedi.`;
    if (change.kind === "GOAL") {
      moments.push({ key: `observed:${change.key}`, minute: change.minute, kind: "GOAL", side: change.side,
        railTitle: `${change.minute}′ · Skor kaydı`, railSub: `${team(input, change.side)} · ${change.score}`,
        label: `${change.minute}. dakika skor kaydı, ${team(input, change.side)}, skor ${change.score}`,
        score: change.score, record: null, lines: [`Yeni skor ${change.score} ilk kez ${observed}`,
          ...(input.isRebuild ? [goalPoolEffect(poolPoints, { home: Number(change.score.split("–")[0]), away: Number(change.score.split("–")[1]) }, change.minute) ?? unmeasured] : [])] });
    } else if (change.kind === "RED_CARD") {
      moments.push({ key: `observed:${change.key}`, minute: change.minute, kind: "RED_CARD", side: change.side,
        railTitle: `${change.minute}′ · Kart kaydı`, railSub: team(input, change.side),
        label: `${change.minute}. dakika kırmızı kart kaydı, ${team(input, change.side)}`,
        score: null, record: null, lines: [`Kırmızı kart ilk kez ${observed}`] });
    }
  }

  for (const record of input.records) {
    const result = resultPresentation[record.result.state];
    const at = `${record.homeScore}–${record.awayScore}`;
    moments.push({
      key: `btb:${record.decisionId}`, minute: record.minute, kind: "BTB", side: null,
      railTitle: `${record.minute}′ · BTB kararı`,
      railSub: `${stars(record.stars)} · ${formatQuote(record.quote)} · ${result.label}`,
      label: `${record.minute}. dakika BTB kararı, ${formatSelection(record.market) || record.market}, ${record.stars} yıldız, seçim oranı ${formatQuote(record.quote)}, ${result.label}`,
      score: at, record,
      lines: [
        `Karar anındaki skor ${at}; oran ve yıldız o anda dondu.`,
        record.result.state === "PENDING" ? "Sonuç maç bitince hesaplanır."
          : `Sonuç ${result.label.toLocaleLowerCase("tr-TR")} · ${formatUnits(record.result.net)} birim (varsayımsal).`
      ]
    });
  }

  const poolShare = input.isRebuild;
  const line = input.isRebuild ? poolPoints.map((point, index) => ({ minute: point.minute, level: point.level, connects: point.connects,
    bridge: index > 0 && !point.connects && poolPoints[index - 1]!.baselineCaptureId === point.baselineCaptureId })) : journeyVertices([...input.journeyPoints]);
  const reference = input.isRebuild ? undefined : input.journeyPoints.find((point) => point.referenceChange && point.plotMinute !== null);
  if (reference && reference.plotMinute !== null) {
    moments.push({ key: `pool:${reference.key}`, minute: reference.plotMinute, kind: "POOL", side: null,
      railTitle: `${reference.plotMinute}′ · Yeni havuz`, railSub: input.halfTimeScore ? `İY ${input.halfTimeScore}` : "Devre",
      label: "Devre arası, yeni havuz", score: input.halfTimeScore, record: null,
      lines: ["Devre skoruna göre maç sonu havuzu seçildi; çizgi bu yüzden basamak yapar."] });
  }

  const latestLevel = line.at(-1)?.level;
  const latestPool = poolPoints.at(-1);
  const poolHeadline = latestPool ? `Havuzda kalan pay %${Math.round(latestPool.level*100)} · ${latestPool.remainingCount}/${latestPool.baselineCount} referans` : null;
  const describeLevel = (value:number) => poolShare ? poolHeadline ?? `Havuzda kalan pay %${Math.round(value*100)}` : levelHeadline(value);
  const lastObserved = input.observations.at(-1);
  const nowMinute = live ? Math.max(0, input.match.elapsed) : null;
  if (live && nowMinute !== null) {
    const score = `${input.match.homeScore}–${input.match.awayScore}`;
    const reading = input.latestReading;
    moments.push({
      key: "latest", minute: nowMinute, kind: "LATEST", side: null,
      railTitle: `${nowMinute}′ · Son kayıt`,
      railSub: latestLevel !== undefined ? describeLevel(latestLevel) : reading ? reading.headline : score,
      label: `Son kayıt, ${nowMinute}. dakika, skor ${score}`, score, record: null,
      lines: [
        latestLevel !== undefined ? describeLevel(latestLevel) : null,
        reading ? `${input.latestReadingKind === "ACTIVITY" ? "Son hareketlilik penceresi" : "Son baskı aralığı"} ${reading.range} · ${input.latestReadingKind === "ACTIVITY" ? reading.headline.replace("baskın", "daha hareketli") : reading.headline} (ev ${reading.homeText} · deplasman ${reading.awayText})`
          // A missing activity window is stated once, in the card's rhythm summary (NXT-OBS-241).
          : input.isRebuild && input.latestReadingKind !== "ACTIVITY" ? "Bu maç için kayıtlı baskı aralığı yok." : null,
        lastObserved ? `Son doğrulanmış gözlem ${lastObserved.minute}′.` : null
      ].filter((text): text is string => Boolean(text))
    });
  }

  moments.sort(compareMoments);

  const finalScore = `${input.match.homeScore}–${input.match.awayScore}`;
  const chips: ScoreChip[] = [{ key: "start", minute: 0, label: "0–0", current: false }];
  for (const moment of moments) {
    if (moment.kind === "GOAL" && moment.score && moment.score !== chips.at(-1)?.label) {
      chips.push({ key: moment.key, minute: moment.minute, label: moment.score, current: false });
    }
  }
  if (input.match.status !== "NOT_STARTED" && chips.at(-1)?.label !== finalScore) {
    // The scoreboard knows a score no event explains; show it where it is known.
    chips.push({ key: "scoreboard", minute: nowMinute ?? Math.max(90, ...moments.map((moment) => moment.minute)), label: finalScore, current: false });
  }
  const lastChip = chips.at(-1);
  if (lastChip && input.match.status !== "NOT_STARTED") lastChip.current = true;

  const maxMinute = Math.max(90, nowMinute ?? 0, ...moments.map((moment) => moment.minute), ...line.map((vertex) => vertex.minute));
  const latestBtb = [...moments].reverse().find((moment) => moment.kind === "BTB");
  const lastGoal = [...moments].reverse().find((moment) => moment.kind === "GOAL");
  const defaultKey = live ? "latest" : latestBtb?.key ?? lastGoal?.key ?? moments.at(-1)?.key ?? null;

  const lineNotice = (poolShare ? line.length > 0 : line.length > 1) ? null : input.isRebuild
    ? { title: "Havuzda kalan pay kaydı yok", body: "Bu maç için doğrulanmış havuz ölçümü yok; sonradan çizgi üretilmez. Skor, olaylar ve BTB kararları gösteriliyor." }
    : { title: "Havuz uyumu kaydı yok", body: "Bu maç için havuz kaydı yok; geçmişe çizgi üretilmez." };
  const headline = input.match.status === "NOT_STARTED" ? "Başlama düdüğünden sonra ilk kayıtla başlar."
    : line.length > 0 && latestLevel !== undefined ? describeLevel(latestLevel)
      : "Skor, iki takımın olayları ve BTB kararları tek zaman çizgisinde.";

  return {
    moments, chips, line, poolShare, referenceMinute: poolShare ? poolPoints.find(point=>point.phase==="2H")?.minute ?? null : reference?.plotMinute ?? null, lineNotice, maxMinute, nowMinute,
    halfTimeLabel: input.halfTimeScore ? `İY ${input.halfTimeScore}` : null,
    defaultKey, headline
  };
}
