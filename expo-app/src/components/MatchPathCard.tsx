import { useReducedMotion } from "@/src/theme/use-reduced-motion";
import { memo, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import { useSharedValue } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import Svg, { Circle, Defs, G, Line, LinearGradient, Path, Rect, Stop, Text as SvgText } from "react-native-svg";
import type { MatchDetail } from "@/src/api/schemas";
import { colors, fontFamilies, iconSizes, numericFont, radii, semantic, spacing, textFont, typeScale } from "@/src/theme/theme";
import { formatSelection } from "@/src/utils/format";
import { useLatestCallback } from "@/src/utils/use-latest-callback";
import { formatQuote, formatUnits, resultPresentation, unitsTone } from "@/src/utils/rebuild-display";
import { ResultPill, toneColor } from "./DecisionTicket";
import { JourneyEventGlyph, journeySvgAccessibility } from "./JourneyEventIcon";
import { journeyDragIntent } from "./journey-interaction";
import { countBadgeEdge } from "./match-path-labels";
import { journeyNavigation } from "./match-path-navigation";
import type { PathModel, PathMoment } from "./match-path-model";
import type { PressureInterval } from "@/src/utils/rebuild-pressure";
import { activityAt, activityHeadline, activityMoment } from "./match-path-activity";
import { MatchActivityBars, MatchActivitySummary } from "./MatchActivityTrack";
import { SurfaceMaterial } from "./SurfaceMaterial";
import { TeamLogo } from "./TeamLogo";
import { gotham } from "@/src/theme/theme-style";
import { lastEventKey } from "./gotham-opening";

/**
 * Maçın yolu as its own full-width card under the Jinx card (v45 boards
 * W-MacYolu / M-MacYolu, owner approval 2026-10-22). The chart draws the score
 * ribbon, the home lane above and the away lane below, the pool-alignment
 * line (or, without one, a thin band and a caption that says so), and BTB's
 * decisions as tickets. Every mark
 * is a 44 pt target; the selected moment opens beside the chart on desktop and
 * above it on a phone, directly after the event navigator. The rail lists
 * every moment in order, including individually selectable grouped marks.
 */
const RIB = 16, HOME = 60, PT = 88, LANE_GAP = 30, BTB_GAP = 44, AXIS_GAP = 30;
const bands = [{ label: "Olağan", from: 0.7, to: 1 }, { label: "Sıra dışı", from: 0.3, to: 0.7 }, { label: "Sürpriz", from: 0, to: 0.3 }];

type Geometry = { width: number; height: number; gutter: number; plotWidth: number; plotHeight: number; poolTop: number; pressureMid: number; away: number; btb: number; axis: number; x: (minute: number) => number; y: (level: number) => number };

function geometry(width: number, wide: boolean, model: PathModel, integrated: boolean): Geometry {
  const gutter = wide ? 118 : 40, right = wide ? 20 : 12;
  const plotWidth = Math.max(120, width - gutter - right);
  // Without a pool line the band shrinks to a thin divider; the caption says why (NXT-OBS-241).
  const plotHeight = model.lineNotice ? 28 : wide ? 100 : 80;
  const poolTop = integrated ? 226 : PT;
  const away = poolTop + plotHeight + LANE_GAP, btb = away + BTB_GAP, axis = btb + AXIS_GAP;
  return {
    width, height: axis + 24, gutter, plotWidth, plotHeight, poolTop, pressureMid: 148, away, btb, axis,
    x: (minute) => gutter + Math.min(Math.max(minute, 0), model.maxMinute) / model.maxMinute * plotWidth,
    y: (level) => poolTop + (1 - level) * plotHeight
  };
}

function laneY(moment: PathMoment, g: Geometry, model: PathModel) {
  if (moment.kind === "GOAL" || moment.kind === "RED_CARD") return moment.side === "AWAY" ? g.away : HOME;
  if (moment.kind === "BTB") return g.btb;
  if (moment.kind === "POOL") return g.poolTop;
  const last = model.line.at(-1);
  return last ? g.y(last.level) : g.axis;
}

/** Marks a few pixels apart share one target with a count, like the old event lane. */
function groupMarks(moments: readonly PathMoment[], g: Geometry, model: PathModel, gap: number) {
  const groups: { lead: PathMoment; members: PathMoment[]; cx: number; cy: number }[] = [];
  for (const moment of moments) {
    const cx = g.x(moment.minute), cy = laneY(moment, g, model);
    const previous = [...groups].reverse().find((group) => group.cy === cy);
    const requiredGap = moment.kind === "BTB" ? Math.max(gap, 88) : gap;
    if (previous && cx - previous.cx < requiredGap) {
      previous.members.push(moment);
      previous.cx = (g.x(previous.lead.minute) + cx) / 2;
    }
    else groups.push({ lead: moment, members: [moment], cx, cy });
  }
  return groups;
}

/** Score chips keep their order and never overlap; each still points at its minute. */
function placeChips(model: PathModel, g: Geometry, chipWidth: number) {
  const left = g.gutter, right = g.gutter + g.plotWidth;
  const capacity = Math.max(2, Math.floor((g.plotWidth + 4) / (chipWidth + 4)));
  const visible = model.chips.length <= capacity ? model.chips : model.chips.filter((_, index) =>
    index === 0 || index === model.chips.length - 1 || index % Math.ceil((model.chips.length - 1) / (capacity - 1)) === 0);
  const placed = visible.map((chip, index) => {
    const at = g.x(chip.minute);
    return { ...chip, at, left: index === 0 ? at : at - chipWidth / 2 };
  });
  for (let index = 1; index < placed.length; index++) {
    placed[index]!.left = Math.max(placed[index]!.left, placed[index - 1]!.left + chipWidth + 4);
  }
  for (let index = placed.length - 1; index >= 0; index--) {
    const limit = index === placed.length - 1 ? right - chipWidth : placed[index + 1]!.left - chipWidth - 4;
    placed[index]!.left = Math.max(left, Math.min(placed[index]!.left, limit));
  }
  return placed;
}

const kindLabel: Record<PathMoment["kind"], string> = { GOAL: "Gol", RED_CARD: "Kırmızı kart", BTB: "BTB kararı", POOL: "Devre", LATEST: "Son kayıt", ACTIVITY: "Hareketlilik" };

function MomentGlyph({ moment, size }: { moment: PathMoment; size: number }) {
  if (moment.kind === "ACTIVITY") return <MaterialCommunityIcons name="pulse" color={colors.blue} size={size} />;
  if (moment.kind === "BTB") return <Svg width={size} height={size} viewBox="0 0 24 24" {...journeySvgAccessibility}><JourneyEventGlyph kind="SUPER" color={colors.gold} /></Svg>;
  if (moment.kind === "RED_CARD") return <View style={[styles.cardGlyph, { width: size * 0.5, height: size * 0.7 }]} />;
  if (moment.kind === "POOL") return <View style={[styles.poolGlyph, { width: size * 0.42, height: size * 0.42 }]} />;
  if (moment.kind === "LATEST") return <View style={[styles.latestGlyph, { width: size * 0.42, height: size * 0.42 }]} />;
  return <Svg width={size} height={size} viewBox="0 0 24 24" {...journeySvgAccessibility}><JourneyEventGlyph kind="GOAL" color={colors.text} /></Svg>;
}

function SelectedMoment({ moment, match, model, showBack, onBack, onDecisionPress, activityReading }: {
  moment: PathMoment | undefined; match: MatchDetail; model: PathModel; showBack: boolean; onBack: () => void; onDecisionPress: (decisionId: string) => void;
  activityReading?: PressureInterval | null | undefined;
}) {
  if (!moment) {
    return null;
  }
  const record = moment.record;
  const side = moment.side === "HOME" ? match.homeTeam : moment.side === "AWAY" ? match.awayTeam : null;
  // The latest record's subtitle is often just its score, already shown large
  // beside the minute; it is not repeated as a title (NXT-OBS-241).
  const title = moment.kind === "BTB" && record ? formatSelection(record.market) || record.market
    : moment.kind === "ACTIVITY" ? "Ölçülen hareketlilik aralığı"
    : moment.kind === "LATEST" ? (moment.railSub && moment.railSub !== moment.score ? moment.railSub : "")
      : moment.kind === "POOL" ? "İkinci yarı havuzu"
        : [moment.railTitle.split(" · ")[1], side].filter(Boolean).join(" · ");
  return (
    <View accessibilityLiveRegion="polite" style={styles.panel} testID="journey-selected-moment">
      <View style={styles.panelTop}>
        <View style={styles.momentKind}><MomentGlyph moment={moment} size={16} /><Text style={styles.eyebrow}>{kindLabel[moment.kind].toLocaleUpperCase("tr-TR")}</Text></View>
        {showBack ? <Pressable accessibilityRole="button" onPress={onBack} style={({ hovered }) => [styles.backAction, hovered && styles.hover]}>
          <Text style={styles.backText}>Son kayda dön</Text>
        </Pressable> : null}
      </View>
      <View style={styles.panelHead}>
        <View style={styles.momentHeadline}>
          <Text style={styles.panelBig}>{moment.minute}<Text style={styles.minutePrime}>′</Text></Text>
          {moment.score ? <View style={styles.scoreAtMoment}><Text style={styles.scoreAtMomentValue}>{moment.score}</Text><Text style={styles.ticketLabel}>o andaki skor</Text></View> : null}
        </View>
        {title ? <Text style={styles.panelTitle}>{title}</Text> : null}
      </View>
      {record ? <View style={styles.ticket}>
        <View style={styles.ticketRow}>
          <Text accessibilityLabel={`${record.stars} yıldız`} style={styles.ticketStars}>
            {"★".repeat(record.stars)}<Text style={styles.ticketStarsOff}>{"★".repeat(5 - record.stars)}</Text>
          </Text>
          <ResultPill state={record.result.state} subject />
        </View>
        <View style={styles.ticketRow}>
          <View><Text style={styles.ticketFigure}>{formatQuote(record.quote)}</Text><Text style={styles.ticketLabel}>seçim oranı</Text></View>
          <View style={styles.alignEnd}>
            <Text style={[styles.ticketFigure, { color: toneColor[unitsTone(record.result.net)] }]}>{formatUnits(record.result.net)}</Text>
            <Text style={styles.ticketLabel}>birim · varsayımsal</Text>
          </View>
        </View>
        <Text style={styles.ticketNote}>Oran ve yıldız karar anında sabittir. Yıldız tutarlılık ve kanıt kalitesidir; kazanma olasılığı değildir.</Text>
      </View> : null}
      {!record ? moment.lines.filter(line => line !== title).map((line) => <Text key={line} style={styles.panelLine}>{line}</Text>) : null}
      {activityReading !== undefined && moment.kind !== "ACTIVITY" && moment.kind !== "LATEST" ? <View style={styles.selectedActivity}>
        <Text style={styles.eyebrow}>BU ANDAKİ HAREKETLİLİK</Text>
        <Text style={styles.panelLine}>{activityHeadline(activityReading, match)}</Text>
        {activityReading ? <Text style={styles.panelLine}>{match.homeTeam} {activityReading.homeText} · {match.awayTeam} {activityReading.awayText}</Text> : null}
        <Text style={styles.ticketNote}>Gözlenen aralıktan dakikalık hareketlilik tahmini. Seçim ve yıldız hesabına katılmaz.</Text>
      </View> : null}
      {record ? <Pressable accessibilityHint="Super kararını açar" accessibilityRole="button" onPress={() => onDecisionPress(record.decisionId)}
        style={({ hovered, pressed }) => [styles.openDecision, hovered && styles.hover, pressed && styles.pressed]}>
        <Text style={styles.openDecisionText}>Kararın ayrıntıları</Text><MaterialCommunityIcons name="arrow-top-right" color={colors.blue} size={18} />
      </Pressable> : null}
    </View>
  );
}

export const MatchPathCard = memo(function MatchPathCard({ match, model, synthetic, analysisText, collapsed, onToggleCollapse, onDecisionPress, wide, footer, activity, initialDecisionId, focusLastEvent = false }: {
  match: MatchDetail;
  model: PathModel;
  /** The legacy line came from a synthetic sample (shows ÖRNEK VERİ). */
  synthetic: boolean;
  /** Legacy pool analysis summary; RB1 does not expose one. */
  analysisText: string | null;
  collapsed: boolean;
  onToggleCollapse: () => void;
  onDecisionPress: (decisionId: string) => void;
  wide: boolean;
  initialDecisionId?: string | null;
  /** Opened from Jinx's "Tamamlandı" stamp: start on the last goal or red card. */
  focusLastEvent?: boolean;
  footer?: ReactNode;
  activity?: { intervals: readonly PressureInterval[]; failed: boolean; loading: boolean };
}) {
  // An activity band without a verified window repeats what the rhythm summary
  // already says, so the chart draws the band only with data (NXT-OBS-241).
  const chartActivity = activity && activity.intervals.length ? activity : undefined;
  const [width, setWidth] = useState(wide ? 740 : 330);
  // Chart and panel sit side by side only where the card itself is wide enough;
  // the desktop Canlı split view embeds this card in a narrower pane.
  const [cardWidth, setCardWidth] = useState(0);
  const sideBySide = wide && cardWidth >= 820;
  const reduceMotion = useReducedMotion();
  const [picked, setPicked] = useState<string | null>(initialDecisionId ? `btb:${initialDecisionId}` : null);
  const [cursor, setCursor] = useState<number | null>(null);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [analysisOpen, setAnalysisOpen] = useState(false);
  const railRef = useRef<ScrollView>(null);
  const railPositions = useRef<Record<string, number>>({});
  // Without a last event the timeline opens on its own default, as usual.
  const preferredKey = (focusLastEvent ? lastEventKey(model.moments) : null) ?? model.defaultKey;
  const selectedKey = cursor !== null ? `activity:${cursor}` : picked && model.moments.some((moment) => moment.key === picked) ? picked : preferredKey;
  const selected = cursor !== null && chartActivity ? activityMoment(chartActivity.intervals, cursor, match) : model.moments.find((moment) => moment.key === selectedKey);
  const chartModel = useMemo(() => chartActivity ? { ...model, maxMinute: Math.max(model.maxMinute, ...chartActivity.intervals.map(point => point.endMinute)) } : model, [chartActivity, model]);
  const g = useMemo(() => geometry(width, wide && width >= 620, chartModel, Boolean(chartActivity)), [width, wide, chartModel, chartActivity]);
  const lineInk = chartActivity ? colors.teal : colors.blue;
  const chooseMoment = useCallback((key: string) => { setCursor(null); setPicked(key); }, []);
  useEffect(() => {
    if (selectedKey && railPositions.current[selectedKey] !== undefined) {
      railRef.current?.scrollTo({ x: Math.max(0, railPositions.current[selectedKey]! - 12), animated: picked === selectedKey && !reduceMotion });
    }
  }, [picked, reduceMotion, selectedKey]);
  const { index: selectedIndex, previous, next } = journeyNavigation(model.moments, selectedKey, selected?.minute);
  const decisionCount = model.moments.filter(moment => moment.kind === "BTB").length;
  const groups = useMemo(() => groupMarks(model.moments, g, model, 48), [g, model]);
  const chipWidth = wide ? 44 : 38;
  const chips = useMemo(() => placeChips(model, g, chipWidth), [model, g, chipWidth]);
  const hasLine = !model.lineNotice;
  const lineD = hasLine ? model.line.map((vertex,index) => `${index === 0 || vertex.connects === false ? "M" : "L"} ${g.x(vertex.minute).toFixed(1)} ${g.y(vertex.level).toFixed(1)}`).join(" ") : "";
  // Same pool, minutes not observed between the two points: dashed, never a measured level.
  const bridgeD = hasLine ? model.line.flatMap((vertex, index) => {
    const previous = model.line[index - 1];
    return vertex.bridge && previous ? [`M ${g.x(previous.minute).toFixed(1)} ${g.y(previous.level).toFixed(1)} L ${g.x(vertex.minute).toFixed(1)} ${g.y(vertex.level).toFixed(1)}`] : [];
  }).join(" ") : "";
  const first = model.line[0], last = model.line.at(-1);
  const areaD = hasLine && first && last ? `${lineD} L ${g.x(last.minute).toFixed(1)} ${g.poolTop + g.plotHeight} L ${g.x(first.minute).toFixed(1)} ${g.poolTop + g.plotHeight} Z` : "";
  // Without a line the live pill sits on the axis; the minutes it would cover
  // are left out, since the pill itself states the current minute.
  const pillX = !hasLine && model.nowMinute !== null ? g.x(model.nowMinute) : null;
  const ticks = (wide ? [0, 15, 30, 45, 60, 75, 90] : [0, 30, 45, 60, 90])
    .filter((minute) => minute <= model.maxMinute && (pillX === null || Math.abs(g.x(minute) - pillX) > 52)
      && (!selected || Math.abs(g.x(minute) - g.x(selected.minute)) > 34));
  // The half-time label takes the side of the divider that no home mark uses,
  // and drops under the plot only when both sides are taken.
  const halfTime = (() => {
    if (!model.halfTimeLabel || model.maxMinute < 45) return null;
    const text = hasLine && model.referenceMinute !== null ? `${model.halfTimeLabel} · yeni havuz` : model.halfTimeLabel;
    const width = text.length * 7 + 6, at = g.x(45);
    const taken = (from: number, to: number) => groups.some((group) => group.cy === HOME && group.cx + 16 > from && group.cx - 16 < to);
    if (!taken(at, at + width + 5)) return { text, width, left: at + 5, top: g.poolTop - 18, alignEnd: false };
    if (!taken(at - width - 5, at)) return { text, width, left: at - width - 5, top: g.poolTop - 18, alignEnd: true };
    return { text, width, left: at + 5, top: g.poolTop + g.plotHeight + 1, alignEnd: false };
  })();

  const nearest = useCallback((px: number, py: number | null) => {
    if (!model.moments.length) return null;
    if (py !== null) {
      const hit = groups.find((group) => Math.abs(group.cx - px) <= 22 && Math.abs(group.cy - py) <= 24);
      if (hit) return hit.lead.key;
    }
    return model.moments.reduce((best, moment) =>
      Math.abs(g.x(moment.minute) - px) < Math.abs(g.x(best.minute) - px) ? moment : best).key;
  }, [g, groups, model.moments]);
  const pickAt = useCallback((px: number, py: number | null) => {
    const hit = py === null ? null : groups.find(group => Math.abs(group.cx - px) <= 22 && Math.abs(group.cy - py) <= 24);
    if (hit) { chooseMoment(hit.lead.key); return; }
    if (chartActivity && (py === null || py >= 100 && py <= 218)) {
      setCursor(Math.round(Math.max(0, Math.min(chartModel.nowMinute ?? chartModel.maxMinute, (px - g.gutter) / g.plotWidth * chartModel.maxMinute))));
      return;
    }
    const key = nearest(px, py);
    if (key) chooseMoment(key);
  }, [nearest, chartActivity, groups, g, chartModel, chooseMoment]);

  // One gesture canvas owns physical input: a horizontal drag walks the
  // moments, a tap picks the mark under it; vertical movement scrolls the page.
  // The gesture keeps one identity while data refreshes: it calls the latest
  // pickAt through a stable callback (see use-latest-callback.ts).
  const pickLatest = useLatestCallback(pickAt);
  const startX = useSharedValue(0);
  const startY = useSharedValue(0);
  const dragging = useSharedValue(false);
  const gesture = useMemo(() => {
    const pan = Gesture.Pan().maxPointers(1)
      .onUpdate((event) => { "worklet"; scheduleOnRN(pickLatest, event.x, null); });
    if (Platform.OS === "android") {
      // A tap that stops a native scroll fling can cancel the chart handler
      // before it is attached. Native thresholds let Android cancel safely.
      pan.activeOffsetX([-12, 12]).failOffsetY([-8, 8]);
    } else {
      pan.manualActivation(true)
        .onTouchesDown((event) => { "worklet"; const touch = event.changedTouches[0]; if (touch) { startX.set(touch.x); startY.set(touch.y); dragging.set(false); } })
        .onTouchesMove((event, manager) => {
          "worklet";
          if (event.numberOfTouches !== 1) { manager.fail(); return; }
          if (dragging.get()) return;
          const touch = event.allTouches[0];
          if (!touch) { manager.fail(); return; }
          const intent = journeyDragIntent(touch.x - startX.get(), touch.y - startY.get());
          if (intent === "SCROLL") manager.fail();
          else if (intent === "SCRUB") { dragging.set(true); manager.activate(); }
        })
        .onTouchesUp((_event, manager) => { "worklet"; if (!dragging.get()) manager.fail(); })
        .onTouchesCancelled((_event, manager) => { "worklet"; manager.fail(); })
        .onFinalize(() => { "worklet"; dragging.set(false); });
    }
    const tap = Gesture.Tap().maxDistance(8).runOnJS(true).onEnd((event, success) => { if (success) pickLatest(event.x, event.y); });
    return Gesture.Exclusive(pan, tap);
  }, [dragging, pickLatest, startX, startY]);

  const chart = (
    <View style={styles.chartBox} onLayout={(event) => setWidth(Math.max(240, event.nativeEvent.layout.width))}>
      <View style={styles.chartHeading}>
        <View style={styles.chartHeadingCopy}><Text style={styles.chartTitle}>Zaman çizgisi</Text><Text style={styles.chartCaption}>{`${chartActivity ? "Olaylar, hareketlilik" : "Olaylar"}${hasLine ? " ve havuz" : ""} · tek eksen${model.lineNotice ? " · havuz kaydı yok" : ""}`}</Text></View>
        {chartActivity ? <View style={styles.teamKeys}>
          <View style={styles.teamKey}><View style={[styles.teamDot, { backgroundColor: colors.blue }]} /><Text numberOfLines={1} style={styles.teamKeyText}>{match.homeTeam}</Text></View>
          <View style={styles.teamKey}><View style={[styles.teamDot, { backgroundColor: colors.orange }]} /><Text numberOfLines={1} style={styles.teamKeyText}>{match.awayTeam}</Text></View>
        </View> : null}
      </View>
      <GestureDetector gesture={gesture} touchAction="pan-y">
        <View collapsable={false} style={{ height: g.height }} testID="match-path-canvas">
          <Svg width={g.width} height={g.height} {...journeySvgAccessibility}>
            <Defs><LinearGradient id="matchPathFill" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={colors.blue} stopOpacity={0.3} /><Stop offset="1" stopColor={colors.blue} stopOpacity={0.02} /></LinearGradient></Defs>
            {selected ? <Rect x={Math.max(g.gutter, g.x(selected.minute) - 20)} y={32} width={Math.min(40, g.gutter + g.plotWidth - Math.max(g.gutter, g.x(selected.minute) - 20))} height={g.axis - 32} fill={gotham ? semantic.actionFill : colors.blue} opacity={gotham ? 0.07 : 0.045} /> : null}
            {chartActivity ? <MatchActivityBars intervals={chartActivity.intervals} x={g.x} left={g.gutter} right={g.gutter + g.plotWidth} mid={g.pressureMid} height={96} /> : null}
            {hasLine && model.poolShare ? [0,0.5,1].map(level => <G key={level}>
              <Line x1={g.gutter} x2={g.gutter+g.plotWidth} y1={g.y(level)} y2={g.y(level)} stroke={colors.borderSoft} strokeDasharray="3 4" />
              <SvgText x={g.gutter+4} y={g.y(level)+(level===1?12:-4)} fill={colors.textMuted} fontSize={11} fontFamily={fontFamilies.text}>%{Math.round(level*100)}</SvgText>
            </G>) : hasLine ? bands.map((band, index) => <G key={band.label}>
              <Rect x={g.gutter} y={g.y(band.to)} width={g.plotWidth} height={g.y(band.from) - g.y(band.to)}
                fill={index === 0 ? colors.blue : index === 1 ? colors.gold : colors.violet} opacity={index === 1 ? 0.05 : 0.08} />
              {wide ? <SvgText x={g.gutter - 8} y={(g.y(band.from) + g.y(band.to)) / 2 + 4} textAnchor="end" fill={colors.textMuted} fontSize={12} fontFamily={fontFamilies.text}>{band.label}</SvgText>
                : <SvgText x={g.gutter + g.plotWidth - 4} y={g.y(band.to) + 13} textAnchor="end" fill={colors.textMuted} fontSize={11} fontFamily={fontFamilies.text}>{band.label}</SvgText>}
            </G>) : null}
            {hasLine ? <>
              {!model.poolShare ? <Path d={areaD} fill="url(#matchPathFill)" /> : null}
              <Path d={lineD} fill="none" stroke={lineInk} strokeOpacity={0.12} strokeWidth={9} strokeLinejoin="round" />
              <Path d={lineD} fill="none" stroke={lineInk} strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" />
              {bridgeD ? <Path d={bridgeD} fill="none" stroke={lineInk} strokeOpacity={0.7} strokeWidth={2} strokeDasharray="3 5" strokeLinecap="round" testID="match-path-unobserved-bridge" /> : null}
              {model.poolShare ? model.line.filter((point, index) => index === 0 || index === model.line.length - 1 || point.level !== model.line[index - 1]?.level || point.connects === false).map((point,index)=><Circle key={index} cx={g.x(point.minute)} cy={g.y(point.level)} r={3.5} fill={lineInk} />) : null}
            </> : null}
            <Line x1={g.gutter} x2={g.gutter + g.plotWidth} y1={RIB} y2={RIB} stroke={colors.borderSoft} strokeWidth={2} />
            <Line x1={g.gutter} x2={g.gutter + g.plotWidth} y1={HOME} y2={HOME} stroke={colors.borderSoft} />
            <Line x1={g.gutter} x2={g.gutter + g.plotWidth} y1={g.away} y2={g.away} stroke={colors.borderSoft} />
            <Line x1={g.gutter} x2={g.gutter + g.plotWidth} y1={g.btb} y2={g.btb} stroke={colors.borderSoft} strokeDasharray="1 4" />
            <Line x1={g.gutter} x2={g.gutter + g.plotWidth} y1={g.axis} y2={g.axis} stroke={colors.borderSoft} />
            {model.maxMinute >= 45 ? <Line x1={g.x(45)} x2={g.x(45)} y1={RIB + 14} y2={g.axis} stroke={colors.bronze} strokeDasharray="4 4" /> : null}
            {groups.map((group) => {
              // Guides link a mark to the plot.
              const top = chartActivity ? group.cy === HOME ? HOME + 16 : g.pressureMid : group.cy === HOME ? HOME + 16 : g.poolTop;
              const bottom = chartActivity ? group.cy === HOME ? g.pressureMid : 212 : group.cy === HOME ? g.poolTop + g.plotHeight : group.cy - 18;
              const ink = group.lead.kind === "BTB" ? colors.gold : group.lead.kind === "RED_CARD" ? colors.red : colors.text;
              return group.lead.kind === "LATEST" || group.lead.kind === "POOL" || chartActivity && group.lead.kind === "BTB" || bottom <= top ? null
                : <Line key={`guide:${group.lead.key}`} x1={group.cx} x2={group.cx} y1={top} y2={bottom} stroke={ink} strokeOpacity={0.3} />;
            })}
            {selected ? <Line x1={g.x(selected.minute)} x2={g.x(selected.minute)} y1={RIB + 14} y2={g.axis} stroke={gotham ? semantic.actionFill : colors.blue} strokeOpacity={gotham ? 0.9 : 0.8} strokeWidth={1.5} strokeDasharray="3 4" /> : null}
            {model.nowMinute !== null ? <Line x1={g.x(model.nowMinute)} x2={g.x(model.nowMinute)} y1={chartActivity ? 100 : g.poolTop} y2={g.axis} stroke={semantic.live} strokeOpacity={0.6} strokeWidth={2} /> : null}
            {chips.map((chip) => <Line key={`tick:${chip.key}`} x1={chip.at} x2={chip.at} y1={RIB - 3} y2={RIB + 3} stroke={colors.textMuted} />)}
          </Svg>

          {/* Minute labels are native Text: Android's SVG text mis-measures the
              fallback prime glyph when a label is centred or end-aligned. */}
          {ticks.map((minute) => {
            const anchor = minute === 0 ? 0 : minute >= model.maxMinute ? 1 : 0.5;
            return <Text key={`tick:${minute}`} numberOfLines={1} pointerEvents="none"
              style={[styles.tick, { left: g.x(minute) - 40 * anchor, top: g.axis + 5, textAlign: anchor === 0 ? "left" : anchor === 1 ? "right" : "center" }]}>{minute}′</Text>;
          })}
          {/* The live pill already states the latest minute on the axis. */}
          {selected && !(selected.kind === "LATEST" && !hasLine && !chartActivity) ? <View pointerEvents="none" style={[styles.cursorPill, { left: Math.max(g.gutter, Math.min(g.x(selected.minute) - 22, g.gutter + g.plotWidth - 44)), top: g.axis - 1 }]}><Text style={styles.cursorPillText}>{selected.minute}′</Text></View> : null}
          {chips.map((chip) => <View key={chip.key} pointerEvents="none" style={[styles.chip, { left: chip.left, width: chipWidth }, chip.current && styles.chipCurrent]}>
            <Text style={[styles.chipText, chip.current && styles.chipTextCurrent]}>{chip.label}</Text>
          </View>)}
          {halfTime ? <Text numberOfLines={1} pointerEvents="none" style={[styles.halfTime, { left: halfTime.left, top: halfTime.top, width: halfTime.width },
            halfTime.alignEnd && styles.alignEndText]}>{halfTime.text}</Text> : null}
          <View pointerEvents="none" style={[styles.gutter, { top: HOME - 15, width: g.gutter - 6 }]}>
            <TeamLogo name={match.homeTeam} participantId={match.homeParticipantId} size={g.gutter > 40 ? "standard" : "compact"} />
            {g.gutter > 40 ? <Text numberOfLines={1} style={styles.gutterName}>{match.homeTeam}</Text> : null}
          </View>
          <View pointerEvents="none" style={[styles.gutter, { top: g.away - 15, width: g.gutter - 6 }]}>
            <TeamLogo name={match.awayTeam} participantId={match.awayParticipantId} size={g.gutter > 40 ? "standard" : "compact"} />
            {g.gutter > 40 ? <Text numberOfLines={1} style={styles.gutterName}>{match.awayTeam}</Text> : null}
          </View>
          <View pointerEvents="none" style={[styles.gutter, { top: g.btb - 13 }]}>
            <View style={styles.btbBadge}><Svg width={14} height={14} viewBox="0 0 24 24" {...journeySvgAccessibility}><JourneyEventGlyph kind="SUPER" color={colors.gold} /></Svg></View>
            {g.gutter > 40 ? <Text style={styles.gutterName}>BTB</Text> : null}
          </View>
          {chartActivity ? <Text pointerEvents="none" style={[styles.lineLabel, { top: 82, left: g.gutter, color: colors.textMuted }]}>HAREKETLİLİK · SON 5 DK</Text> : null}
          {hasLine && (wide || chartActivity) ? <Text pointerEvents="none" style={[styles.lineLabel, { top: g.poolTop - 18, ...(chartActivity ? { left: g.gutter, color: lineInk } : {}) }]}>{model.poolShare ? "HAVUZDA KALAN PAY" : "HAVUZ UYUMU"}</Text> : null}

          {groups.map((group) => {
            const lead = group.lead;
            const active = group.members.some((member) => member.key === selectedKey);
            const count = group.members.length;
            const label = count > 1 ? `${count} an: ${group.members.map((member) => member.label).join("; ")}` : lead.label;
            const tone = count > 1 ? colors.gold : lead.record ? toneColor[resultPresentation[lead.record.result.state].tone] : colors.gold;
            const minuteLabel = count > 1 ? `${lead.minute}–${group.members.at(-1)!.minute}′` : `${lead.minute}′`;
            const atAxis = lead.kind === "LATEST" && !hasLine && !chartActivity;
            // A ticket or the live pill is wider than a glyph; its target grows with it.
            const markWidth = lead.kind === "BTB" ? (wide ? 88 : 76) : atAxis ? 76 : 44;
            return <Pressable key={lead.key} accessibilityLabel={label} accessibilityRole="button" accessibilityState={{ selected: active }}
              onPress={() => chooseMoment(lead.key)} pointerEvents="none"
              style={[styles.mark, { left: group.cx - markWidth / 2, width: markWidth, top: (atAxis ? g.axis : group.cy) - 22 }]}>
              {lead.kind === "BTB" && lead.record ? <View style={[styles.ticketMark, { borderColor: tone }, active && styles.ticketMarkActive]}>
                <Text numberOfLines={1} style={styles.ticketMarkStars}>{count > 1 ? "BTB" : <>{"★".repeat(lead.record.stars)}<Text style={styles.ticketStarsOff}>{"★".repeat(5 - lead.record.stars)}</Text></>}</Text>
                <Text numberOfLines={1} style={styles.ticketMarkText}>{minuteLabel}{wide && count === 1 ? ` · ${formatQuote(lead.record.quote)}` : ""}</Text>
              </View> : lead.kind === "LATEST" ? (atAxis
                ? <View style={[styles.nowPill, active && styles.markActive]}><Text numberOfLines={1} style={styles.nowText}>{lead.minute}′ canlı</Text></View>
                : <View style={[styles.latestDot, active && styles.markActive]} />)
              : lead.kind === "POOL" ? <View style={[styles.poolMark, active && styles.markActive]} />
              : lead.kind === "RED_CARD" ? <View style={[styles.redMark, active && styles.markActive]} />
              : <View style={[styles.goalMark, active && styles.markActive]}>
                <Svg width={wide ? 18 : 16} height={wide ? 18 : 16} viewBox="0 0 24 24" {...journeySvgAccessibility}><JourneyEventGlyph kind="GOAL" color={colors.text} /></Svg>
              </View>}
              {lead.kind === "GOAL" || lead.kind === "RED_CARD" ? <Text style={[styles.markMinute, lead.side === "AWAY" ? styles.markMinuteBelow : styles.markMinuteAbove,
                lead.kind === "RED_CARD" && { color: colors.red }]}>{minuteLabel}</Text> : null}
              {count > 1 ? <View style={[styles.countBadge, countBadgeEdge(lead.kind, lead.side) === "BOTTOM" ? styles.countBadgeBottom : styles.countBadgeTop]}><Text style={styles.countText}>{count}</Text></View> : null}
            </Pressable>;
          })}
        </View>
      </GestureDetector>
    </View>
  );

  const detailPanel = <SelectedMoment match={match} model={model} moment={selected} onBack={() => { setPicked(null); setCursor(null); }}
    activityReading={chartActivity ? activityAt(chartActivity.intervals, selected?.minute ?? 0) : undefined}
    onDecisionPress={onDecisionPress} showBack={model.nowMinute !== null && selectedKey !== "latest"} />;

  return (
    <View testID="match-path-card" onLayout={(event) => setCardWidth(event.nativeEvent.layout.width)} style={styles.card}>
      <SurfaceMaterial radius={radii.xl} />
      <View style={styles.accent} />
      <View style={styles.header}>
        <View style={styles.headerCopy}>
          {sideBySide ? <Text style={styles.sectionLabel}>MAÇIN HİKÂYESİ</Text> : null}
          <View style={styles.titleRow}>
            <Text accessibilityRole="header" aria-level={2} style={styles.title}>Maçın yolu</Text>
            {synthetic && hasLine ? <View style={styles.samplePill}><Text style={styles.sampleText}>ÖRNEK VERİ</Text></View> : null}
          </View>
          {collapsed ? null : <Text style={styles.lede}>{sideBySide ? "Maçı değiştiren anları keşfet." : model.headline}</Text>}
        </View>
        <Pressable accessibilityLabel={collapsed ? "Maçın yolu bölümünü aç" : "Maçın yolu bölümünü daralt"} accessibilityRole="button"
          accessibilityState={{ expanded: !collapsed }} onPress={onToggleCollapse}
          style={({ hovered, pressed }) => [styles.collapse, hovered && styles.hover, pressed && styles.pressed]}>
          <MaterialCommunityIcons color={colors.text} name={collapsed ? "chevron-down" : "chevron-up"} size={iconSizes.control} />
        </Pressable>
      </View>

      {collapsed ? null : <>
        <View style={[styles.overview, sideBySide && styles.overviewWide]}>
          {activity ? <View style={styles.rhythmColumn}><MatchActivitySummary intervals={activity.intervals} match={match} failed={activity.failed} loading={activity.loading} /></View> : null}
          {sideBySide && hasLine ? <View style={[styles.poolSummary, !!activity && styles.poolSummaryWide]}>
            <View style={styles.poolSummaryIcon}><MaterialCommunityIcons name="chart-line" color={hasLine ? lineInk : colors.textMuted} size={20} /></View>
            <View style={styles.summaryCopy}><Text style={styles.sectionLabel}>{model.poolShare ? "REFERANS HAVUZU" : "HAVUZ UYUMU"}</Text><Text style={styles.poolHeadline}>{model.headline}</Text><Text style={styles.chartCaption}>{model.poolShare ? "Örneklem desteği · kazanma olasılığı değil" : "Yalnızca kayıtlı havuz ölçümleri"}</Text></View>
          </View> : null}
        </View>

        <View style={styles.navigator}>
          <View style={styles.navigatorHeading}>
            <View style={styles.navigatorCopy}><Text style={styles.chartTitle}>Önemli anlar</Text><Text style={styles.chartCaption}>{model.moments.length} kayıt · {decisionCount} BTB kararı</Text></View>
            <View style={styles.navigation}>
              <Text style={styles.navigationCount}>{selectedIndex >= 0 ? `${selectedIndex + 1} / ${model.moments.length}` : selected ? `${selected.minute}′` : "—"}</Text>
              <Pressable accessibilityRole="button" accessibilityLabel="Önceki an" accessibilityState={{ disabled: !previous }} disabled={!previous} onPress={() => previous && chooseMoment(previous.key)} style={({ hovered, pressed }) => [styles.navButton, !previous && styles.disabled, hovered && styles.hover, pressed && styles.pressed]}><MaterialCommunityIcons name="chevron-left" color={colors.text} size={22} /></Pressable>
              <Pressable accessibilityRole="button" accessibilityLabel="Sonraki an" accessibilityState={{ disabled: !next }} disabled={!next} onPress={() => next && chooseMoment(next.key)} style={({ hovered, pressed }) => [styles.navButton, !next && styles.disabled, hovered && styles.hover, pressed && styles.pressed]}><MaterialCommunityIcons name="chevron-right" color={colors.text} size={22} /></Pressable>
            </View>
          </View>
          {model.moments.length ? <ScrollView ref={railRef} accessibilityLabel="Maçın anları" horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.rail}
            onContentSizeChange={() => { if (selectedKey && railPositions.current[selectedKey] !== undefined) railRef.current?.scrollTo({ x: Math.max(0, railPositions.current[selectedKey]! - 12), animated: false }); }}>
            {model.moments.map((moment) => {
              const active = moment.key === selectedKey;
              return <Pressable key={moment.key} accessibilityLabel={moment.label} accessibilityRole="button" accessibilityState={{ selected: active }}
                onLayout={(event) => { const x = event.nativeEvent.layout.x; railPositions.current[moment.key] = x; if (active) railRef.current?.scrollTo({ x: Math.max(0, x - 12), animated: false }); }} onPress={() => chooseMoment(moment.key)}
                style={({ hovered, pressed }) => [styles.railItem, wide && styles.railItemWide, active && styles.railItemActive, hovered && styles.hover, pressed && styles.pressed]}>
                <View style={[styles.railIcon, moment.kind === "BTB" && { backgroundColor: colors.goldSoft }, moment.kind === "RED_CARD" && { backgroundColor: colors.redSoft }, moment.kind === "LATEST" && { backgroundColor: semantic.liveSoft }]}><MomentGlyph moment={moment} size={18} /></View>
                <View style={styles.railCopy}><Text numberOfLines={1} style={styles.railTitle}>{moment.railTitle}</Text><Text numberOfLines={1} style={styles.railSub}>{moment.railSub}</Text></View>
                {active ? <View style={styles.railSelectedDot} /> : null}
              </Pressable>;
            })}
          </ScrollView> : <Text style={styles.lede}>{match.status === "FINISHED" || match.status === "NOT_PLAYED" ? "Bu maç için kayıtlı an yok." : "İlk kayıt geldiğinde maçın hikâyesi burada başlayacak."}</Text>}
        </View>

        {!sideBySide ? detailPanel : null}
        <View style={[styles.body, sideBySide && styles.bodyWide]}>
          <View style={sideBySide ? styles.chartColumn : undefined}>
            {chart}
            <View style={styles.chartFootnote}><MaterialCommunityIcons name="gesture-swipe-horizontal" color={colors.textMuted} size={16} /><Text style={styles.hint}>{Platform.OS === "web" ? "Bir an seç veya grafikte sürükleyerek keşfet." : "Bir ana dokun veya yatay sürükle · dikey kaydırarak devam et"}</Text></View>
          </View>
          {sideBySide && selected ? <View style={styles.panelColumn}>{detailPanel}</View> : null}
        </View>

        <View style={[styles.footer, wide && styles.footerWide]}>
          {analysisText ? <Pressable accessibilityRole="button" accessibilityState={{ expanded: analysisOpen }} onPress={() => setAnalysisOpen(!analysisOpen)}
            style={({ hovered }) => [styles.disclosure, wide && styles.disclosureWide, hovered && styles.hover]}>
            <View style={styles.disclosureCopy}><Text style={styles.disclosureTitle}>Havuz analizi</Text><Text style={styles.disclosureMeta}>{analysisOpen ? analysisText : "Son ölçüm ve örneklem"}</Text></View>
            <Text style={styles.disclosureSign}>{analysisOpen ? "−" : "+"}</Text>
          </Pressable> : null}
          <Pressable accessibilityRole="button" accessibilityState={{ expanded: rulesOpen }} onPress={() => setRulesOpen(!rulesOpen)}
            style={({ hovered }) => [styles.disclosure, wide && styles.disclosureWide, hovered && styles.hover]}>
            <MaterialCommunityIcons name="information-outline" color={colors.textMuted} size={18} /><View style={styles.disclosureCopy}><Text style={styles.disclosureTitle}>Bu hikâyeyi nasıl okumalı?</Text><Text style={styles.disclosureMeta}>Renkler, işaretler ve verinin sınırları</Text></View>
            <Text style={styles.disclosureSign}>{rulesOpen ? "−" : "+"}</Text>
          </Pressable>
        </View>
        {rulesOpen ? <View style={styles.rulesBox}><View style={styles.legend}>
          <View style={styles.legendItem}><Svg width={16} height={16} viewBox="0 0 24 24" {...journeySvgAccessibility}><JourneyEventGlyph kind="GOAL" color={colors.text} /></Svg><Text style={styles.legendText}>Gol</Text></View>
          <View style={styles.legendItem}><View style={styles.legendCard} /><Text style={styles.legendText}>Kırmızı kart</Text></View>
          <View style={styles.legendItem}><Svg width={16} height={16} viewBox="0 0 24 24" {...journeySvgAccessibility}><JourneyEventGlyph kind="SUPER" color={colors.gold} /></Svg><Text style={styles.legendText}>BTB kararı</Text></View>
          <View style={styles.legendItem}><View style={styles.legendDivider} /><Text style={styles.legendText}>Devre</Text></View>
        </View><Text style={styles.rules}>
          Üstteki şerit her golün yeni skorunu kendi dakikasında gösterir. Ev sahibinin olayları üst, deplasmanın olayları alt şeritte.
          {chartActivity ? " Mavi ve turuncu sütunlar gözlenen aralığın dakika başına tahmini hareketliliğidir. Ölçülen süreyi görmek için bir sütuna dokun veya yatay sürükle. Eksik ölçümler boş bırakılır. Bu değerler BTB seçim hesabına katılmaz. Havuz çizgisi kendi yüzde ölçeğiyle aynı zaman eksenini paylaşır." : null}
          {hasLine && model.poolShare ? ` ${chartActivity ? "Turkuaz" : "Mavi"} çizgi yarının ilk geçerli referans havuzunda güncel skorla uyumlu kalan paydır; kazanma olasılığı değildir. Devrede veya kaynak değişiminde çizgi kesilir. Aynı havuzda gözlenmeyen dakikalar kesikli çizilir; o aralıkta değer üretilmez. Yalnız kayıtlı havuzlar gösterilir.` : hasLine ? " Mavi çizgi maçın havuzla uyumudur; devrede havuz değişir ve çizgi basamak yapar." : " Havuz çizgisi yalnız kaynak sunduğunda çizilir."}
          {" "}Altın fişler BTB kararlarıdır: dakika, yıldız, donmuş seçim oranı ve sonucun rengi. Yıldız tutarlılık ve kanıt kalitesidir.
        </Text></View> : null}
        {footer}
      </>}
    </View>
  );
});

const styles = StyleSheet.create({
  sectionLabel: { ...textFont("700"), fontSize: 11, lineHeight: 16, letterSpacing: 1.5, color: colors.textMuted },
  overview: { gap: spacing.md },
  overviewWide: { flexDirection: "row", alignItems: "stretch" },
  rhythmColumn: { flex: 1, minWidth: 0 },
  poolSummary: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: radii.md, backgroundColor: colors.background },
  poolSummaryWide: { flex: 0.7, padding: spacing.md },
  poolSummaryIcon: { width: 40, height: 40, borderRadius: 12, backgroundColor: colors.surfaceStrong, alignItems: "center", justifyContent: "center" },
  summaryCopy: { flex: 1, minWidth: 0, gap: 3 },
  poolHeadline: { ...textFont("700"), fontSize: 14, lineHeight: 21, color: colors.text },
  navigator: { gap: spacing.sm },
  navigatorHeading: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.sm },
  navigatorCopy: { flex: 1, gap: 2 },
  navigation: { flexDirection: "row", alignItems: "center", gap: 6 },
  navigationCount: { ...numericFont("500"), fontSize: 16, color: colors.textMuted, marginRight: 6 },
  navButton: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.background, borderWidth: 1, borderColor: colors.borderSoft, alignItems: "center", justifyContent: "center" },
  disabled: { opacity: 0.3 },
  railSelectedDot: { position: "absolute", bottom: 0, left: 16, right: 16, height: 2, backgroundColor: gotham ? semantic.actionFill : colors.blue, borderRadius: gotham ? 0 : 2 },
  chartHeading: { paddingHorizontal: spacing.md, paddingTop: spacing.md, paddingBottom: spacing.sm, gap: spacing.sm, flexDirection: "row", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap" },
  chartHeadingCopy: { gap: 3 },
  chartTitle: { ...textFont("700"), fontSize: 14, lineHeight: 20, color: colors.text },
  chartCaption: { ...textFont("400"), fontSize: 12, lineHeight: 17, color: colors.textMuted },
  teamKeys: { flexDirection: "row", flexWrap: "wrap", gap: spacing.md, flexShrink: 1 },
  teamKey: { flexDirection: "row", alignItems: "center", gap: 5, maxWidth: 160 },
  teamDot: { width: 7, height: 7, borderRadius: 4 },
  teamKeyText: { ...textFont("700"), fontSize: 11, lineHeight: 16, color: colors.textMuted, flexShrink: 1 },
  chartFootnote: { flexDirection: "row", alignItems: "center", gap: spacing.sm, paddingHorizontal: 4, paddingTop: spacing.sm },
  cursorPill: { position: "absolute", width: 44, minHeight: 24, borderRadius: gotham ? 4 : 8, backgroundColor: gotham ? semantic.actionFill : colors.blue, alignItems: "center", justifyContent: "center" },
  cursorPillText: { ...numericFont("700"), fontSize: 14, color: gotham ? semantic.onAction : colors.background },
  momentKind: { flexDirection: "row", alignItems: "center", gap: spacing.sm, flexShrink: 1 },
  momentHeadline: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.md },
  minutePrime: { color: colors.blue },
  scoreAtMoment: { alignItems: "flex-end", gap: 2 },
  scoreAtMomentValue: { ...numericFont("700"), fontSize: 26, lineHeight: 30, color: colors.text },
  rulesBox: { borderRadius: radii.md, backgroundColor: colors.background, padding: spacing.md, gap: spacing.md },
  selectedActivity: { gap: 5, paddingTop: spacing.md, marginTop: spacing.sm, borderTopWidth: 1, borderTopColor: colors.borderSoft },
  card: { borderRadius: radii.xl, borderWidth: 1, borderColor: colors.borderSoft, padding: spacing.lg, gap: spacing.lg, overflow: "hidden" },
  accent: { position: "absolute", left: 20, top: -1, width: 72, height: 2, borderRadius: gotham ? 0 : 2, backgroundColor: gotham ? semantic.actionFill : colors.blue },
  header: { flexDirection: "row", alignItems: "center", gap: spacing.md, flexWrap: "wrap" },
  headerCopy: { flex: 1, minWidth: 180, gap: 5 },
  titleRow: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: spacing.sm },
  title: { ...typeScale.moduleTitle, color: colors.text },
  samplePill: { borderRadius: radii.round, backgroundColor: colors.goldSoft, paddingHorizontal: 9, paddingVertical: 3 },
  sampleText: { ...typeScale.eyebrow, color: colors.gold },
  lede: { ...typeScale.bodyCompact, color: colors.textMuted },
  legend: { flexDirection: "row", alignItems: "center", gap: spacing.md, flexWrap: "wrap" },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 6 },
  legendText: { ...typeScale.label, color: colors.textMuted },
  legendCard: { width: 9, height: 12, borderRadius: 2, backgroundColor: colors.red },
  legendDivider: { width: 0, height: 14, borderLeftWidth: 2, borderStyle: "dashed", borderColor: colors.bronze },
  collapse: { width: 44, height: 44, borderRadius: 12, borderWidth: 1, borderColor: colors.borderSoft, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center" },
  body: { gap: spacing.md },
  bodyWide: { flexDirection: "row", alignItems: "stretch", gap: spacing.lg },
  chartColumn: { flex: 1, minWidth: 0, gap: spacing.sm },
  panelColumn: { width: 300 },
  chartBox: { borderRadius: radii.lg, borderWidth: 1, borderColor: colors.borderSoft, backgroundColor: colors.background, overflow: "hidden" },
  hint: { ...typeScale.label, color: colors.textMuted, flex: 1 },
  chip: { position: "absolute", top: RIB - 12, height: 24, borderRadius: 8, borderWidth: 1, borderColor: colors.borderSoft, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center" },
  chipCurrent: { backgroundColor: colors.text, borderColor: colors.text },
  chipText: { ...numericFont("700"), fontSize: 14, color: colors.text },
  chipTextCurrent: { color: colors.background },
  // Backed by the chart ground so the live and cursor lines never cross the label.
  tick: { position: "absolute", width: 40, ...textFont("500"), fontSize: 12, lineHeight: 16, color: colors.textMuted },
  halfTime: { position: "absolute", ...textFont("700"), fontSize: 11, lineHeight: 14, color: colors.bronze, backgroundColor: colors.background, paddingHorizontal: 2 },
  gutter: { position: "absolute", left: 6, flexDirection: "row", alignItems: "center", gap: 6 },
  gutterName: { ...textFont("700"), fontSize: 12, color: colors.text, flexShrink: 1 },
  btbBadge: { width: 26, height: 26, borderRadius: 13, backgroundColor: colors.goldSoft, alignItems: "center", justifyContent: "center" },
  lineLabel: { position: "absolute", left: 6, ...typeScale.eyebrow, color: colors.blue },
  alignEndText: { textAlign: "right" },
  mark: { position: "absolute", width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  markActive: { borderColor: colors.text, borderWidth: 2 },
  goalMark: { width: 28, height: 28, borderRadius: 14, borderWidth: 1.5, borderColor: colors.text, backgroundColor: colors.surfaceStrong, alignItems: "center", justifyContent: "center" },
  redMark: { width: 15, height: 20, borderRadius: 3, backgroundColor: colors.red },
  poolMark: { width: 13, height: 13, borderRadius: 3, backgroundColor: colors.bronze, transform: [{ rotate: "45deg" }] },
  latestDot: { width: 14, height: 14, borderRadius: 7, backgroundColor: semantic.live },
  nowPill: { borderRadius: radii.round, backgroundColor: semantic.liveSoft, paddingHorizontal: 8, paddingVertical: 1 },
  nowText: { ...numericFont("800"), fontSize: 13, color: semantic.live },
  markMinute: { position: "absolute", ...numericFont("700"), fontSize: 12, color: colors.text },
  markMinuteAbove: { top: -6 },
  markMinuteBelow: { bottom: -6 },
  ticketMark: { minWidth: 46, alignItems: "center", paddingHorizontal: 7, paddingVertical: 3, borderRadius: 9, borderWidth: 1.5, backgroundColor: colors.backgroundElevated },
  ticketMarkActive: { borderWidth: 3, backgroundColor: colors.surfaceStrong },
  ticketMarkStars: { fontSize: 11, lineHeight: 13, letterSpacing: 0, color: colors.gold },
  ticketMarkText: { ...numericFont("700"), fontSize: 13, lineHeight: 15, color: colors.text },
  // Opposite the minute label, so a grouped label stays readable (NXT-OBS-253).
  countBadgeTop: { top: 2 }, countBadgeBottom: { bottom: 2 },
  countBadge: { position: "absolute", right: 2, minWidth: 16, height: 16, borderRadius: 8, backgroundColor: colors.blue, alignItems: "center", justifyContent: "center", paddingHorizontal: 3 },
  countText: { ...numericFont("800"), fontSize: 11, color: colors.background },
  panel: { flex: 1, gap: spacing.md, padding: spacing.lg, borderRadius: radii.lg, borderWidth: 1, borderColor: colors.borderSoft, backgroundColor: colors.background },
  panelTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.sm },
  eyebrow: { ...typeScale.eyebrow, color: colors.textMuted, flexShrink: 1 },
  backAction: { minHeight: 44, borderRadius: 22, backgroundColor: colors.blueSoft, paddingHorizontal: 12, justifyContent: "center" },
  backText: { ...textFont("700"), fontSize: 12, color: colors.blue },
  panelHead: { gap: spacing.sm },
  panelBig: { ...numericFont("700"), fontSize: 48, lineHeight: 52, color: colors.text },
  panelTitle: { ...textFont("700"), fontSize: 16, lineHeight: 22, color: colors.text },
  panelLine: { ...typeScale.bodyCompact, color: colors.text },
  ticket: { gap: spacing.md, padding: spacing.md, borderRadius: radii.md, backgroundColor: colors.surface },
  ticketRow: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", gap: spacing.sm },
  ticketStars: { fontSize: 15, letterSpacing: 1.5, color: colors.gold },
  ticketStarsOff: { color: colors.starOff },
  ticketFigure: { ...numericFont("700"), fontSize: 28, lineHeight: 32, color: colors.text },
  ticketLabel: { ...typeScale.label, color: colors.textMuted },
  ticketNote: { ...typeScale.label, color: colors.textMuted },
  alignEnd: { alignItems: "flex-end" },
  openDecision: { minHeight: 48, borderRadius: radii.md, backgroundColor: colors.blueSoft, flexDirection: "row", gap: spacing.sm, alignItems: "center", justifyContent: "center", marginTop: "auto" },
  openDecisionText: { ...textFont("700"), fontSize: 14, color: colors.blue },
  rail: { gap: spacing.sm, paddingVertical: 2 },
  railItem: { width: 172, minHeight: 60, flexDirection: "row", alignItems: "center", gap: spacing.sm, paddingHorizontal: 12, paddingVertical: 8,
    borderRadius: radii.md, borderWidth: 1, borderColor: colors.borderSoft, backgroundColor: colors.background },
  railItemWide: { width: 196, minHeight: 60 },
  railItemActive: { borderColor: gotham ? semantic.actionFill : colors.blue, backgroundColor: gotham ? colors.tealSoft : colors.blueSoft },
  railIcon: { width: 30, height: 30, borderRadius: 10, backgroundColor: colors.surfaceStrong, alignItems: "center", justifyContent: "center" },
  cardGlyph: { borderRadius: 2, backgroundColor: colors.red },
  poolGlyph: { borderRadius: 2, backgroundColor: colors.bronze, transform: [{ rotate: "45deg" }] },
  latestGlyph: { borderRadius: 99, backgroundColor: semantic.live },
  railCopy: { flex: 1, minWidth: 0, gap: 1 },
  railTitle: { ...textFont("700"), fontSize: 13, lineHeight: 17, color: colors.text },
  railSub: { ...textFont("400"), fontSize: 12, lineHeight: 16, color: colors.textMuted },
  footer: { gap: spacing.sm, borderTopWidth: 1, borderColor: colors.borderSoft, paddingTop: spacing.md },
  footerWide: { flexDirection: "row", flexWrap: "wrap" },
  disclosure: { minHeight: 48, flexDirection: "row", alignItems: "center", gap: spacing.md, paddingHorizontal: 4, paddingVertical: 6 },
  disclosureWide: { flex: 1, minWidth: 280 },
  disclosureCopy: { flex: 1, gap: 1 },
  disclosureTitle: { ...textFont("700"), fontSize: 13, color: colors.textMuted },
  disclosureMeta: { ...typeScale.label, color: colors.textMuted },
  disclosureSign: { ...textFont("700"), fontSize: 18, color: colors.blue },
  rules: { ...typeScale.bodyCompact, color: colors.textMuted },
  hover: { opacity: 0.86 },
  pressed: { opacity: 0.72 }
});
