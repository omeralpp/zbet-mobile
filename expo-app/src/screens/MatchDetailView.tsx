import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Stack, useFocusEffect, useRouter } from "expo-router";
import {
  Alert,
  Linking,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent
} from "react-native";
import {
  matchAnalysisContextQuery,
  matchInsightQuery,
  jinxSuperNewsQuery,
  rebuildMatchQuery,
  rebuildPressureHistoryQuery,
  rebuildPoolPathQuery,
  rebuildStatisticsQuery
} from "@/src/api/queries";
import { pressureSide } from "@/src/components/MatchCard";
import { PitchMarkings } from "@/src/components/PitchMarkings";
import { RebuildDecisionModule, RebuildJinxCard, useRebuildClock } from "@/src/components/RebuildEvidencePanel";
import { BilyonerButton } from "@/src/components/BilyonerButton";
import { BetslipFillPanel } from "@/src/components/BetslipFillPanel";
import { BtbIcon, type BtbIconName } from "@/src/components/BtbIcon";
import { ResultPill, toneColor } from "@/src/components/DecisionTicket";
import { currentRebuild } from "@/src/utils/rebuild-current";
import { latestPublished, rebuildHero } from "@/src/utils/rebuild-hero";
import { matchDecisionStatus, verifiedDecisionScore } from "@/src/utils/match-decision-status";
import { possessionContext } from "@/src/utils/rebuild-possession";
import { matchPeriodLabel } from "@/src/utils/match-period";
import { formatQuote, formatUnits, unitsTone } from "@/src/utils/rebuild-display";
import { rebuildHeroFallback } from "@/src/utils/rebuild-presentation";
import { useJinxAnalyticalSurface } from "@/src/mascot/JinxPreferencesProvider";
import { ChangeEmphasis } from "@/src/components/ChangeEmphasis";
import { LiveDot } from "@/src/components/LiveDot";
import { SignalMeter } from "@/src/components/SignalMeter";
import {
  SurfaceDivider,
  SurfaceMaterial
} from "@/src/components/SurfaceMaterial";
import { TeamLogo } from "@/src/components/TeamLogo";
import { ComparisonRow } from "@/src/components/ComparisonRow";
import { visibleEvents } from "@/src/components/live-context-view";
import { latestMatchPathSignal } from "@/src/components/match-analysis-events";
import { MatchPathCard } from "@/src/components/MatchPathCard";
import { buildMatchPath } from "@/src/components/match-path-model";
import { useReducedMotion } from "@/src/theme/use-reduced-motion";
import { backFallbackTarget } from "@/src/navigation/back-fallback";
import { PressureChart } from "@/src/components/PressureChart";
import { PressureTotalsChart } from "@/src/components/PressureTotalsChart";
import { JinxNewsBrief } from "@/src/components/JinxNewsBrief";
import { JinxSuperNews } from "@/src/components/JinxSuperNews";
import { JinxAskLink, JinxMatchAnalysis } from "@/src/components/JinxInsights";
import { JinxNote } from "@/src/components/JinxNote";
import { matchActivity } from "@/src/components/match-path-activity";
import { RebuildStatisticsPanel } from "@/src/components/RebuildStatisticsPanel";
import { HistoricalScoreDistribution } from "@/src/components/HistoricalScoreDistribution";
import { TeamFormCard } from "@/src/components/TeamFormCard";
import { istanbulDay } from "@/src/utils/rebuild-log";
import { MatchCouponCard } from "@/src/components/MatchCouponCard";
import { SelectionLab } from "@/src/components/SelectionLab";
import { resolveTeamFormState } from "@/src/components/team-form-view";
import { EvidenceQuality } from "@/src/components/RatingStars";
import { LiveContextFreshness } from "@/src/components/LiveContextNotice";
import { DataQualityNotice } from "@/src/components/DataQualityNotice";
import { matchDataQuality } from "@/src/utils/data-quality";
import { StandingsModule } from "@/src/components/StandingsModule";
import { TutorialTarget } from "@/src/tutorial/TutorialTarget";
import { RatioResultsChart, ratioResultsAvailable } from "@/src/components/RatioResultsChart";
import { Screen } from "@/src/components/Screen";
import { runtimeConfig } from "@/src/config/runtime";
import { mountsIntelligenceSurfaces } from "@/src/config/mobile-intelligence";
import { ErrorState, LoadingState } from "@/src/components/StateView";
import { buildBilyonerMatchUrl } from "@/src/external/bilyoner";
import { CollapsibleModule } from "@/src/layout/CollapsibleModule";
import { isAtLeast } from "@/src/layout/breakpoints";
import { useBreakpoint } from "@/src/layout/use-breakpoint";
import { ReorderableModuleList } from "@/src/layout/ReorderableModuleList";
import { getModuleOrder, restoreModuleOrder, useModuleLayout } from "@/src/layout/module-layout-store";
import { resetModuleCollapse, restoreModuleCollapse, useModuleCollapse } from "@/src/layout/module-collapse-store";
import { liveDetailLiveModules, moduleCollapseDefaults, type LiveDetailModuleId } from "@/src/layout/module-registry";
import type { MatchMarketRate } from "@/src/api/schemas";
import {
  colors,
  fontWeights,
  iconSizes,
  interaction,
  radii,
  semantic,
  shadows,
  spacing,
  typeScale,
  textFont,
  themeMode
} from "@/src/theme/theme";
import {
  formatCurrentMarketRate,
  formatFixtureDateTime,
  formatElapsed,
  formatRate,
  formatSelection
} from "@/src/utils/format";
import { deriveLiveRateTrend } from "@/src/utils/live-card-indicators";
import { matchPressureSide } from "@/src/utils/match-pressure";
import { latestIntervalReading, observedHalfTimeScore } from "@/src/utils/rebuild-pressure";
import { gotham } from "@/src/theme/theme-style";

/**
 * Evidence shortcuts use the module order. Maçın yolu is always the first
 * shortcut because its card sits above the reorderable evidence list.
 */
type SectionId = LiveDetailModuleId | "jinx";
type EvidenceShortcut = { id: SectionId; label: string; icon: BtbIconName };

const evidenceChips: EvidenceShortcut[] = [
  { id: "pressure", label: "Baskı", icon: "pressure" },
  { id: "decision", label: "Karar", icon: gotham ? "evidence" : "star" },
  { id: "teamForm", label: "Form", icon: "form" },
  { id: "odds", label: "Piyasa", icon: "trend" },
  { id: "statistics", label: "Saha", icon: "statistics" },
  { id: "scoreDistribution", label: "Benzer maçlar", icon: "similar" },
  { id: "standings", label: "Lig", icon: "standings" }
];

/** Stable empty market list, so the memoized market chart skips clock ticks. */
const noMarketRates: MatchMarketRate[] = [];

/**
 * One Canlı detay module, as a collapsible panel.
 *
 * A thin binding of `CollapsibleModule` to this surface: each module then names
 * only its registry id and its heading, and `liveDetail` cannot be mistyped at
 * nine separate call sites.
 */
function LiveDetailPanel({
  children,
  eyebrow,
  id,
  leading,
  title
}: {
  children: ReactNode;
  eyebrow: string;
  id: LiveDetailModuleId;
  leading?: ReactNode;
  title: string;
}) {
  return (
    <CollapsibleModule
      eyebrow={eyebrow}
      moduleId={id}
      showEyebrow
      surface="liveDetail"
      title={title}
      leading={leading}
    >
      {children}
    </CollapsibleModule>
  );
}

function MatchDisclosure({ title, children }: { title: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <View style={styles.analysisStack}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} aria-expanded={open}
        onPress={() => setOpen(!open)} style={({ pressed }) => [styles.sectionsToggle, pressed && styles.chipPressed]}>
        <Text style={styles.sectionsLabel}>{title}</Text>
        <MaterialCommunityIcons aria-hidden color={semantic.intelligence} name={open ? "chevron-up" : "chevron-down"} size={iconSizes.inline} />
      </Pressable>
      {open ? children : null}
    </View>
  );
}

function TeamHeroName({
  name,
  compact,
  participantId,
  position,
  redCards,
  pressure,
  pressureEstimated
}: {
  name: string;
  compact: boolean;
  participantId?: string | null | undefined;
  position?: number | null | undefined;
  redCards: number;
  /** Set only on the side that currently has the pressure. */
  pressure?: "HOME" | "AWAY" | undefined;
  pressureEstimated: boolean;
}) {
  const side = pressure ? pressureSide[pressure] : null;
  // The v40 board: the name on its own line, then rank, pressure mark and
  // red cards beneath it.
  return (
    <View style={[styles.teamIdentity, compact && styles.teamIdentityCompact]}>
      <TeamLogo name={name} participantId={participantId} size={compact ? "standard" : "hero"} />
      <Text style={[styles.team, compact && styles.teamCompact]}>
        {name}
      </Text>
      {position || side || redCards > 0 ? <View style={styles.teamNameRow}>
      {position ? (
        <Text accessibilityLabel={`Lig sırası ${position}`} style={styles.rank}>
          #{position}
        </Text>
      ) : null}
      {side ? (
        <MaterialCommunityIcons
          accessibilityLabel={`${pressureEstimated ? "Tahmini baskı" : "Baskı"} ${side.label}`}
          color={side.color}
          name={side.icon}
          size={iconSizes.small}
          style={pressureEstimated ? styles.estimated : undefined}
        />
      ) : null}
      {redCards > 0 ? (
        <View
          accessibilityLabel={`${name}, ${redCards} kırmızı kart`}
          style={styles.redCardBadge}
        >
          <MaterialCommunityIcons
            color={colors.red}
            name="card"
            size={iconSizes.micro}
          />
          {redCards > 1 ? (
            <Text style={styles.redCardCount}>{redCards}</Text>
          ) : null}
        </View>
      ) : null}
      </View> : null}
    </View>
  );
}

/**
 * Match detail. The `/match/[key]` route renders it full-screen; the desktop
 * Canlı split view embeds it beside the list (`embedded`), where it sets no
 * stack header, has no swipe-back and keeps a single module column.
 */
export function MatchDetailView({
  matchKey,
  origin = "",
  decisionId = null,
  focusMoment = null,
  embedded = false,
  expanded = false
}: {
  matchKey: string;
  origin?: string;
  decisionId?: string | null;
  /** "last-event": open Maçın yolu at the last goal or red card (Jinx's stamp). */
  focusMoment?: "last-event" | null;
  embedded?: boolean;
  expanded?: boolean;
}) {
  useJinxAnalyticalSurface();
  const reduceMotion = useReducedMotion();
  const key = matchKey;
  const now = useRebuildClock();
  const router = useRouter();
  const handleEdgeSwipeBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace(backFallbackTarget("match/[key]", origin));
    }
  };
  const [compactHeader, setCompactHeader] = useState(false);
  const { fontScale, width } = useWindowDimensions();
  const breakpoint = useBreakpoint();
  const wideWeb = Platform.OS === "web" && isAtLeast(breakpoint, "wide");
  const desktop = Platform.OS === "web" && isAtLeast(breakpoint, "medium");
  const { collapsed, toggle: toggleModule } = useModuleCollapse("liveDetail");
  const moduleRefs = useRef(new Map<SectionId, View | null>());
  const contentTopRef = useRef<View | null>(null);
  const heroHeight = useRef(0);
  const [reordering, setReordering] = useState(false);
  const scrollRef = useRef<ScrollView | null>(null);
  const focusJumped = useRef(false);
  const scrollOffset = useRef(0);
  const handleScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      scrollOffset.current = event.nativeEvent.contentOffset.y;
      const next = heroHeight.current > 0 && event.nativeEvent.contentOffset.y >= heroHeight.current + spacing.md;
      setCompactHeader((current) => (current === next ? current : next));
    },
    []
  );
  const [isFocused, setIsFocused] = useState(false);
  const matchPathEnabled = mountsIntelligenceSurfaces(runtimeConfig.matchPathIntelligence);
  useFocusEffect(useCallback(() => {
    setIsFocused(true);
    return () => setIsFocused(false);
  }, []));
  const context = useQuery({ ...matchAnalysisContextQuery(key), refetchInterval: (state) =>
    isFocused && ["LIVE", "HALF_TIME"].includes(state.state.data?.sources.matchDetail.status ?? "") ? 30_000 : false });
  const sourceView = <T,>(data: T | null | undefined) => ({ data: data ?? undefined,
    isLoading: context.isLoading, isError: context.isError || (context.isSuccess && data === null),
    error: context.error, refetch: context.refetch, isRefetching: context.isRefetching });
  const query = sourceView(context.data?.sources.matchDetail);
  const insightQuery = sourceView(context.data?.sources.insight);
  const leagueContextQuery = sourceView(context.data?.sources.leagueContext);
  const periodScoreQuery = sourceView(context.data?.sources.periodScore);
  const liveContext = sourceView(context.data?.sources.liveContext);
  // RB1 records are the match's published decisions (the A3 Super log marks
  // are retired, owner decision 2026-10-21); a match outside RB1 has none.
  const isRebuild = Boolean(context.data?.sources.matchDetail?.rebuild);
  const rebuildMatch = useQuery(rebuildMatchQuery(isRebuild ? key : ""));
  // RB1 statistics and pressure history (TASK-0177). Current statistics expire
  // after 120 seconds at the backend, so a focused live screen asks every 30.
  const liveNow = ["LIVE", "HALF_TIME"].includes(context.data?.sources.matchDetail.status ?? "");
  const showSuperNews = liveNow && (isRebuild || runtimeConfig.useMocks);
  const superNews = useQuery(jinxSuperNewsQuery(isFocused && showSuperNews));
  const superBrief = showSuperNews ? superNews.data?.find((brief) => brief.matchKey === key) : undefined;
  const pollGoalRates = Boolean(key) && isFocused && liveNow;
  const liveMarketInsight = useQuery({ ...matchInsightQuery(key), enabled: pollGoalRates,
    staleTime: 10_000, refetchInterval: pollGoalRates ? 10_000 : false, retry: false });
  const rebuildStatistics = useQuery({ ...rebuildStatisticsQuery(isRebuild ? key : ""), refetchInterval: isFocused && liveNow ? 30_000 : false });
  const pressureHistory = useQuery({ ...rebuildPressureHistoryQuery(isRebuild ? key : ""), refetchInterval: isFocused && liveNow ? 60_000 : false });
  const poolPath = useQuery({...rebuildPoolPathQuery(isRebuild ? key : ""),refetchInterval:isFocused && liveNow ? 60_000 : false});
  const refreshRebuild = () => {
    if (!isRebuild) return;
    void rebuildMatch.refetch();
    void rebuildStatistics.refetch();
    void pressureHistory.refetch();
    void poolPath.refetch();
  };
  const teamFormEnabled = mountsIntelligenceSurfaces(runtimeConfig.teamFormIntelligence);
  const teamForm = sourceView(context.data?.sources.teamForm);
  const journey = sourceView(context.data?.sources.matchJourney);
  const matchPath = sourceView(context.data?.sources.matchPath);

  // A live match opens with the live evidence first unless the user has saved
  // an order of their own (owner decision, NXT-OBS-241).
  const { order, reorderVisible, reset, customized: layoutCustomized } = useModuleLayout("liveDetail", liveNow ? liveDetailLiveModules : undefined);
  // "Düzeni sıfırla" can be undone for a few seconds instead of asking first.
  const [layoutUndo, setLayoutUndo] = useState<{ order: string[]; customized: boolean; collapsed: string[] } | null>(null);
  useEffect(() => {
    if (!layoutUndo) return;
    const timer = setTimeout(() => setLayoutUndo(null), 8_000);
    return () => clearTimeout(timer);
  }, [layoutUndo]);
  // A narrow hero stacks the selection above its quotes, so the market name
  // is never broken inside a word (NXT-OBS-241, 320 px).
  const [verdictWidth, setVerdictWidth] = useState(0);

  // A chip opens its module if it is closed, then brings it under the header.
  // Window positions keep this independent of how the list lays modules out.
  const jumpToModule = (id: SectionId) => {
    if (id !== "jinx" && collapsed.includes(id)) toggleModule(id);
    setTimeout(() => {
      const target = moduleRefs.current.get(id);
      const top = contentTopRef.current;
      if (!target || !top) return;
      top.measureInWindow((_topX, topY) => {
        target.measureInWindow((_x, y) => {
          scrollRef.current?.scrollTo({ y: Math.max(0, y - topY + spacing.lg - spacing.sm), animated: !reduceMotion });
          if (Platform.OS === "web") (target as unknown as HTMLElement).focus({ preventScroll: true });
        });
      });
    }, 60);
  };

  // The once-a-second clock re-renders this screen; everything below that does
  // not depend on it keeps its identity, so the match path and the memoized
  // evidence modules skip those ticks (measured idle cost, NXT-OBS-241).
  const detail = context.data?.sources.matchDetail ?? undefined;
  const recordCurrent = Boolean(detail?.rebuild && currentRebuild(detail.rebuild, now));
  const match = useMemo(() => !detail ? undefined : detail.rebuild && !recordCurrent
    ? { ...detail, selectedOdd: "", rating: 0, liveRate: null, currentRate: null } : detail, [detail, recordCurrent]);
  // Maçın yolu: provider events, RB1 observations and published records on one
  // axis. RB1 exposes no pool path, so only a non-RB1 journey can draw a line.
  const history = pressureHistory.data?.matchKey === key ? pressureHistory.data : undefined;
  const intervals = useMemo(() => match ? matchActivity(history, match) : [], [history, match]);
  const liveTimeline = liveContext.data?.matchKey && liveContext.data.matchKey !== key ? undefined : liveContext.data;
  const legacyPath = !isRebuild && matchPathEnabled;
  const halfTime = periodScoreQuery.data?.halfTimeScore;
  const pathPool = poolPath.data?.matchKey === key && !poolPath.isError ? poolPath.data : undefined;
  const pathModel = useMemo(() => match ? buildMatchPath({
    match,
    isRebuild,
    poolPath:pathPool,
    events: visibleEvents(liveTimeline?.timeline),
    observations: history?.observations ?? [],
    records: isRebuild ? rebuildMatch.data?.history ?? [] : [],
    journeyPoints: legacyPath && journey.data?.matchKey === key ? journey.data.points : [],
    halfTimeScore: halfTime ? `${halfTime.homeScore}–${halfTime.awayScore}` : observedHalfTimeScore(history?.observations ?? []),
    latestReading: latestIntervalReading(intervals, match),
    latestReadingKind: "ACTIVITY"
  }) : null, [match, isRebuild, pathPool, liveTimeline, history, rebuildMatch.data, legacyPath, journey.data, key, halfTime, intervals]);
  const pathActivity = useMemo(() => isRebuild
    ? { activity: { intervals, failed: pressureHistory.isError, loading: pressureHistory.isLoading } } : {},
  [isRebuild, intervals, pressureHistory.isError, pressureHistory.isLoading]);
  const freshness = liveTimeline?.freshness;
  const pathFooter = useMemo(() => <LiveContextFreshness
    ageSeconds={freshness?.ageSeconds}
    refreshFailed={freshness?.refreshFailed}
    stale={freshness?.stale}
  />, [freshness?.ageSeconds, freshness?.refreshFailed, freshness?.stale]);
  const openDecision = useCallback((decisionKey: string) =>
    router.push({
      pathname: "/super/[key]",
      params: { key: decisionKey, match: key }
    } as never), [key, router]);
  const toggleMatchPath = useCallback(() => toggleModule("matchPath"), [toggleModule]);
  const refetchStatistics = rebuildStatistics.refetch;
  const retryStatistics = useCallback(() => { void refetchStatistics(); }, [refetchStatistics]);

  if (query.isLoading) {
    return (
      <Screen edgeSwipeBack={!embedded} onEdgeSwipeBack={handleEdgeSwipeBack} showPreviewNotice={!embedded}>
        <LoadingState label="Maç detayı hazırlanıyor" />
      </Screen>
    );
  }

  if (query.isError || !query.data || !match || !pathModel) {
    return (
      <Screen edgeSwipeBack={!embedded} onEdgeSwipeBack={handleEdgeSwipeBack} showPreviewNotice={!embedded}>
        <ErrorState
          error={query.error}
          message={
            query.error instanceof Error
              ? query.error.message
              : "Maç detayı alınamadı."
          }
          onRetry={() => query.refetch()}
        />
      </Screen>
    );
  }

  const hero = isRebuild ? rebuildHero({ data: rebuildMatch.data, matchKey: key, status: match.status, now, error: rebuildMatch.isError, decisionId }) : null;
  const linkedEarlier = Boolean(decisionId && hero && latestPublished(rebuildMatch.data?.history ?? [], key)?.decisionId !== hero.record.decisionId);
  const scoreContext = context.isError ? undefined : context.data;
  const scoreStatus = hero ? matchDecisionStatus(scoreContext, hero.record, key, now) : null;
  const currentScore = hero ? verifiedDecisionScore(scoreContext, hero.record, key, now) : null;
  const allowFill = Boolean(hero?.playable && !linkedEarlier && !scoreStatus && currentScore);
  const stateLabel = scoreStatus?.label ?? (linkedEarlier ? "Geçmiş karar" : hero?.playable && !currentScore ? "Saha verisi doğrulanıyor" : hero?.stateLabel);
  // Without a record on screen the hero never claims a current selection
  // (NXT-OBS-241): loading and failed reads say so instead.
  const fallback = !hero && match.rebuild ? rebuildHeroFallback({ status: match.status, summary: rebuildMatch.data ?? match.rebuild, now,
    loading: rebuildMatch.isLoading, error: rebuildMatch.isError && !rebuildMatch.data,
    redUnknown: rebuildMatch.data?.candidates.some(candidate => candidate.reason === "RED_CARD_UNKNOWN") }) : null;
  const heroMarket = isRebuild ? hero?.record.market ?? "" : match.selectedOdd;
  const heroStars = isRebuild ? hero?.record.stars ?? 0 : match.rating;
  const heroFirstRate = isRebuild ? Number(hero?.record.quote ?? NaN) : match.liveRate;
  const displayQuote = !linkedEarlier && !scoreStatus ? hero?.currentQuote : null;
  const heroCurrentRate = isRebuild ? displayQuote ? Number(displayQuote) : null : match.currentRate;
  // A settled record shows its hypothetical units where the live quote stood.
  const resolvedNet = hero && hero.record.result.state !== "PENDING" ? hero.record.result.net : null;
  const narrowVerdict = (verdictWidth || width - 4 * spacing.lg) / Math.max(1, fontScale) < 300;
  const unplayed = match.status === "NOT_STARTED" || match.status === "NOT_PLAYED";
  const pressure = matchPressureSide(match);
  const live = match.status === "LIVE" || match.status === "HALF_TIME";
  const insight = insightQuery.data;
  const marketRates = ((pollGoalRates ? liveMarketInsight.data?.marketRates : undefined) ?? insight?.marketRates ?? noMarketRates).filter(rate => {
    if (!rate.quoteReadAt) return !/^(?:Ms45|(?:Ev|Dp)[0-2]5)[au]$/.test(rate.betType);
    if (!liveNow) return false;
    const age = now - Date.parse(rate.quoteReadAt);
    return age >= 0 && age < 15_000;
  });
  const leagueContext = leagueContextQuery.data;
  // The provider's league table (Bilyoner Puan Durumu, Genel) for both teams;
  // the latest Super decision record stays the fallback.
  const standingsSource = context.data?.sources.standings;
  const liveStandings = standingsSource?.availability === "OK" && standingsSource.matchKey === key &&
    standingsSource.home && standingsSource.away ? standingsSource : null;
  const currentMarket = isRebuild ? { value: formatQuote(displayQuote), label: scoreStatus ? "Güncel oran gösterilmiyor" : linkedEarlier ? "Karar anı kaydı" : hero?.quoteLabel ?? "Güncel oran bekleniyor" } : formatCurrentMarketRate(
    heroCurrentRate,
    heroMarket,
    "güncel oran"
  );
  // Reuses the list card's trend derivation, so Match Detail and the Live list
  // can never disagree about which way an odd moved.
  const trend = deriveLiveRateTrend(Number.isFinite(heroFirstRate) ? heroFirstRate : null, heroCurrentRate);
  const movement = {
    UP: {
      icon: "trending-up" as const,
      color: semantic.intelligence,
      label: "seçimden yükseldi"
    },
    DOWN: {
      icon: "trending-down" as const,
      color: semantic.intelligence,
      label: "seçimden düştü"
    },
    STABLE: {
      icon: "minus" as const,
      color: colors.textMuted,
      label: "seçimden değişmedi"
    },
    UNAVAILABLE: {
      icon: "minus" as const,
      color: colors.textSubtle,
      label: "güncel oran bekleniyor"
    }
  }[trend];
  const hasLeagueContext = Boolean(liveStandings) || Boolean(
    leagueContext &&
      (leagueContext.homeStandingPosition !== null ||
        leagueContext.awayStandingPosition !== null ||
        leagueContext.homeStandingPoints !== null ||
        leagueContext.awayStandingPoints !== null)
  );

  const statistics = !rebuildStatistics.isError && rebuildStatistics.data?.matchKey === key ? rebuildStatistics.data : undefined;
  const possession = possessionContext(statistics, match, now);
  const observedPhase = statistics?.phase ?? history?.observations.at(-1)?.phase;
  // Minute 46 can still be first-half added time. Prefer recorded phase;
  // without it, the ambiguous interval around half-time gets no inferred label.
  const phase = matchPeriodLabel(match,observedPhase);
  const analysisSignal = legacyPath ? latestMatchPathSignal(matchPath.data?.matchKey === key ? matchPath.data : undefined) : undefined;
  const analysisText = analysisSignal?.stateNormality != null
    ? `Son ölçüm · normallik %${Math.round(analysisSignal.stateNormality * 100)} · ${analysisSignal.cohortSize} benzer maç` : null;
  const dataIssues = matchDataQuality({ status: match.status, isRebuild, statistics,
    statisticsFailed: rebuildStatistics.isError, statisticsLoading: rebuildStatistics.isLoading,
    liveContext: liveTimeline ? { availability: liveTimeline.availability, stale: liveTimeline.freshness?.stale,
      refreshFailed: liveTimeline.freshness?.refreshFailed } : undefined,
    liveContextFailed: context.isSuccess && liveContext.isError });
  const openBilyoner = () =>
    Linking.openURL(buildBilyonerMatchUrl(match.id)).catch(() =>
      Alert.alert(
        "Bilyoner açılamadı",
        "Bu maçın Bilyoner sayfası şu anda açılamıyor."
      )
    );

  // Modules whose verified data is empty: they stay in place as one line but
  // get no section shortcut (NXT-OBS-241).
  const teamFormState = resolveTeamFormState(teamForm.data, teamForm.isLoading);
  const scorePool = pathPool?.availability === "AVAILABLE" ? pathPool.scoreDistribution : null;
  const emptyModules = new Set<LiveDetailModuleId>([
    ...(isRebuild && rebuildMatch.data && !rebuildMatch.data.history.length ? ["decision" as const] : []),
    ...(teamFormState === "EMPTY" || teamFormState === "UNAVAILABLE" ? ["teamForm" as const] : []),
    ...(!ratioResultsAvailable(match.ratioPhase, match.ratioResults, marketRates) ? ["odds" as const] : []),
    ...(isRebuild && (statistics ? statistics.availability === "UNAVAILABLE" || statistics.availability === "NOT_STARTED" : !rebuildStatistics.isLoading) ? ["statistics" as const] : []),
    ...((isRebuild ? !scorePool : !match.scoreDistribution.length) ? ["scoreDistribution" as const] : [])
  ]);

  // Only modules that currently have data are rendered; the persisted order
  // still holds a slot for the rest so they return where the user left them.
  const moduleNodes: Partial<Record<LiveDetailModuleId, ReactNode>> = {
    // NXT-OBS-175: the two sides' pressure over the match, as its own chart.
    pressure: (
      <LiveDetailPanel eyebrow="SAHA" id="pressure" title="Toplam baskı">
        <PressureTotalsChart history={history} homeTeam={match.homeTeam} awayTeam={match.awayTeam}
          elapsed={liveNow ? match.elapsed : undefined} loading={isRebuild && pressureHistory.isLoading}
          failed={pressureHistory.isError} notStarted={match.status === "NOT_STARTED"} />
        {!isRebuild ? <PressureChart journey={journey.data} match={match} /> : null}
      </LiveDetailPanel>
    ),
    odds: (
      <LiveDetailPanel eyebrow="PİYASA" id="odds" title="Oran sonuçları">
        <RatioResultsChart
          marketRates={marketRates}
          phase={match.ratioPhase}
          pinnedMarket={heroMarket || undefined}
          rows={match.ratioResults}
        />
      </LiveDetailPanel>
    ),
    statistics: (
      <LiveDetailPanel eyebrow="SAHA" id="statistics" title="Canlı saha dengesi">
        {isRebuild ? <RebuildStatisticsPanel key={key} finished={match.status === "FINISHED"} homeTeam={match.homeTeam} awayTeam={match.awayTeam} isError={rebuildStatistics.isError} isLoading={rebuildStatistics.isLoading} statistics={statistics} onRetry={retryStatistics} isRefreshing={rebuildStatistics.isFetching} /> : <View style={styles.statsCard}>
          <SurfaceMaterial radius={radii.lg} />
          <ComparisonRow
            away={match.awayBallPossession}
            home={match.homeBallPossession}
            label="Topla oynama"
            suffix="%"
          />
          <ComparisonRow
            away={match.awayTotalShots}
            home={match.homeTotalShots}
            label="Toplam şut"
          />
          <ComparisonRow
            away={match.awayShotsOnTarget}
            home={match.homeShotsOnTarget}
            label="İsabetli şut"
          />
          <ComparisonRow
            away={match.homeXg === 0 && match.awayXg === 0 ? null : match.awayXg}
            formatter={formatRate}
            home={match.homeXg === 0 && match.awayXg === 0 ? null : match.homeXg}
            label="xG"
          />
          <ComparisonRow
            away={match.awayCorners}
            home={match.homeCorners}
            label="Korner"
          />
          <ComparisonRow
            away={match.awayYellowCards}
            home={match.homeYellowCards}
            label="Sarı kart"
          />
          <ComparisonRow
            away={match.awayRedCards}
            home={match.homeRedCards}
            label="Kırmızı kart"
          />
        </View>}
      </LiveDetailPanel>
    ),
    scoreDistribution: (
      <LiveDetailPanel
        eyebrow="BENZER MAÇLAR"
        id="scoreDistribution"
        title="Tarihsel skor dağılımı"
      >
        <HistoricalScoreDistribution key={key} allowLegacy={!isRebuild} match={{ ...match, phase: observedPhase }} now={now} pool={isRebuild && !poolPath.isError && poolPath.data?.matchKey === key ? poolPath.data : undefined} />
      </LiveDetailPanel>
    )
  };

  // Each engine mounts only when its own build setting enables it.
  if (teamFormEnabled) {
    moduleNodes.teamForm = (
      <LiveDetailPanel eyebrow="FORM" id="teamForm" title="Takım formu">
        <TeamFormCard
          awayTeam={match.awayTeam}
          context={teamForm.data}
          homeTeam={match.homeTeam}
          isLoading={teamForm.isLoading}
        />
      </LiveDetailPanel>
    );
  }

  // Karar özeti is the RB1 record and its frozen evidence (owner decision
  // 2026-10-21); the A3 model summary it used to show is retired.
  if (match.rebuild) {
    moduleNodes.decision = (
      <LiveDetailPanel eyebrow="KARAR" id="decision" title="Karar özeti">
        <RebuildDecisionModule key={`${key}:${decisionId ?? ""}`} matchKey={key} decisionId={decisionId} />
      </LiveDetailPanel>
    );
  }

  if (liveStandings?.home && liveStandings.away) {
    const { home: homeRow, away: awayRow } = liveStandings;
    moduleNodes.standings = (
      <TutorialTarget id="match-standings" radius={radii.lg}>
        <LiveDetailPanel eyebrow="LİG" id="standings" title="Lig sıralaması">
          <StandingsModule
            away={{ team: match.awayTeam, participantId: match.awayParticipantId,
              position: awayRow.position, points: awayRow.points, side: "AWAY", record: awayRow }}
            caption={`Bilyoner puan durumu · genel${liveStandings.competition ? ` · ${liveStandings.competition}` : ""}`}
            home={{ team: match.homeTeam, participantId: match.homeParticipantId,
              position: homeRow.position, points: homeRow.points, side: "HOME", record: homeRow }}
          />
        </LiveDetailPanel>
      </TutorialTarget>
    );
  } else if (hasLeagueContext && leagueContext) {
    moduleNodes.standings = (
      <TutorialTarget id="match-standings" radius={radii.lg}>
        <LiveDetailPanel
          eyebrow="LİG"
          id="standings"
          title="Lig sıralaması"
        >
          <StandingsModule
            away={{
              team: leagueContext.awayTeam,
              participantId: match.awayParticipantId,
              position: leagueContext.awayStandingPosition,
              points: leagueContext.awayStandingPoints,
              side: "AWAY"
            }}
            caption={
              leagueContext.source === "LATEST_SUPER_DECISION"
                ? "Son Super kararı kaydından"
                : "Lig bilgisi bekleniyor"
            }
            home={{
              team: leagueContext.homeTeam,
              participantId: match.homeParticipantId,
              position: leagueContext.homeStandingPosition,
              points: leagueContext.homeStandingPoints,
              side: "HOME"
            }}
          />
        </LiveDetailPanel>
      </TutorialTarget>
    );
  }

  // Every module with data shows on RB1 matches too (owner decision
  // 2026-10-21: Maçın yolu, Baskı grafiği and Karar özeti return). Each node
  // carries a ref so an evidence chip can bring it into view.
  const moduleItems = order
    .filter((id): id is LiveDetailModuleId => Boolean(moduleNodes[id as LiveDetailModuleId]))
    .map((id) => ({
      id,
      fullWidth: id === "decision",
      node: (
        <View collapsable={false} tabIndex={Platform.OS === "web" ? -1 : undefined}
          ref={(node) => { moduleRefs.current.set(id, node); }}>
          {moduleNodes[id]}
        </View>
      )
    }));
  // Shortcuts follow the order on screen, including the user's own (NXT-OBS-241).
  const visibleChips = moduleItems.flatMap((item) => {
    const chip = evidenceChips.find((candidate) => candidate.id === item.id);
    return chip && !emptyModules.has(item.id) ? [chip] : [];
  });
  const shortcuts: EvidenceShortcut[] = [
    { id: "matchPath", label: "Maçın yolu", icon: "timeline" }, ...visibleChips,
    { id: "jinx", label: "Jinx", icon: gotham ? "jinx" : "sections" }
  ];
  const chipContent = (chip: EvidenceShortcut) => (
    <>
      <BtbIcon color={semantic.intelligence} name={chip.icon} size={iconSizes.inline} />
      <Text style={styles.chipText}>{chip.label}</Text>
    </>
  );
  // NXT-OBS-279: on desktop the links wrap, so no section is cut off at the pane edge;
  // touch screens keep the swipeable row, and the pinned header always scrolls.
  const sectionNavigation = (
    <View role={Platform.OS === "web" ? "navigation" : undefined} aria-label="Maç bölümleri">
      <ScrollView horizontal={!(desktop && !compactHeader)} keyboardShouldPersistTaps="handled" showsHorizontalScrollIndicator={false}
        contentContainerStyle={desktop && !compactHeader ? styles.sectionChipWrap : styles.pinnedChipRow}
        style={desktop && !compactHeader ? undefined : styles.pinnedChipScroll}>
        {shortcuts.map(chip => (
          <Pressable accessibilityLabel={`${chip.label} bölümüne git`} accessibilityRole="button" key={chip.id}
            onPress={() => jumpToModule(chip.id)} style={styles.pinnedChipTarget}>
            {({ pressed, hovered }) => <View style={[styles.chip, hovered && styles.chipHover, pressed && styles.chipPressed]}>{chipContent(chip)}</View>}
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
  const sameSet = (left: readonly string[], right: readonly string[]) =>
    left.length === right.length && left.every((id) => right.includes(id));
  const layoutChanged = layoutCustomized || !sameSet(collapsed, moduleCollapseDefaults.liveDetail);
  const resetLayout = () => {
    setLayoutUndo({ order: [...getModuleOrder("liveDetail")], customized: layoutCustomized, collapsed: [...collapsed] });
    void reset();
    void resetModuleCollapse("liveDetail");
  };
  const undoLayoutReset = () => {
    if (!layoutUndo) return;
    void restoreModuleOrder("liveDetail", layoutUndo.order, layoutUndo.customized);
    void restoreModuleCollapse("liveDetail", layoutUndo.collapsed);
    setLayoutUndo(null);
  };
  const phaseAnalysis = live ? "live" : match.status === "NOT_STARTED" ? "before" : isRebuild && match.status === "FINISHED" ? "after" : null;
  const decisionMissing = Boolean(isRebuild && decisionId && !hero && !rebuildMatch.isLoading);

  return (
    <>
      {embedded ? null : (
        <Stack.Screen
          options={{
            title: "Maç detayı",
            // Desktop already carries the shell's Yenile button.
            ...(desktop ? {} : {
              headerRight: () => (
                <Pressable
                  accessibilityLabel="Ekrandaki verileri yenile"
                  accessibilityRole="button"
                  hitSlop={8}
                  onPress={() => {
                    void context.refetch();
                    refreshRebuild();
                  }}
                  style={styles.headerAction}
                >
                  <MaterialCommunityIcons color={semantic.intelligence} name="refresh" size={iconSizes.control} />
                </Pressable>
              )
            })
          }}
        />
      )}
      <Screen
      edgeSwipeBack={!embedded}
      onEdgeSwipeBack={handleEdgeSwipeBack}
      wide={!embedded || expanded}
      // Canlı's own header already refreshes every visible query, the embedded detail included.
      desktopRefresh={!embedded}
      showPreviewNotice={!embedded}
      contentStyle={styles.screen}
      scrollRef={scrollRef}
      fixedHeader={compactHeader ? <View style={styles.fixedHeader} testID="match-detail-pinned">
        <Text style={styles.fixedTitle} numberOfLines={2}>{match.homeTeam} – {match.awayTeam}</Text>
        <Text style={styles.fixedValue} numberOfLines={2}>{unplayed ? "" : `${match.homeScore}–${match.awayScore} · `}{formatElapsed(match.status, match.elapsed, match.clock)}{heroMarket ? ` · ${formatSelection(heroMarket)} · ${stateLabel ?? currentMarket.label}` : ""}</Text>
        {sectionNavigation}
      </View> : null}
      scrollProps={{
        alwaysBounceVertical: true,
        onScroll: handleScroll,
        scrollEnabled: !reordering,
        scrollEventThrottle: 16,
        refreshControl: (
          <RefreshControl
            colors={[semantic.live]}
              onRefresh={() => {
                void context.refetch();
                refreshRebuild();
              }}
              refreshing={context.isRefetching}
            tintColor={semantic.live}
          />
        )
      }}
    >
      <View collapsable={false} ref={contentTopRef} onLayout={event => { heroHeight.current = event.nativeEvent.layout.height; }}>
      <TutorialTarget id="match-summary" radius={radii.xl}>
        <View style={[styles.scoreHero, wideWeb && styles.scoreHeroWide]}>
        <SurfaceMaterial
          {...(live ? { accent: semantic.live } : {})}
          radius={radii.xl}
        />
        {/* Faint pitch markings behind the score. Decoration only, so they
            stay below every reading contrast and out of the accessibility tree. */}
        <PitchMarkings />
        <View style={[styles.leagueRow, wideWeb && styles.verdictRowWide]}>
          <View style={styles.leagueCopy}>
            <Text style={styles.league}>
              {match.league}
            </Text>
            <Text style={styles.fixtureTime}>
              {formatFixtureDateTime(match.matchDate, match.matchTime)}
            </Text>
          </View>
          <View style={[styles.elapsedPill, live && styles.elapsedPillLive]}>
            {live ? <LiveDot /> : null}
            <Text style={[styles.elapsed, live && styles.elapsedLive]}>
              {formatElapsed(match.status, match.elapsed, match.clock)}{phase ? ` · ${phase}` : ""}
            </Text>
          </View>
        </View>
        <View style={[styles.scoreRow, wideWeb && styles.scoreRowWide]}>
          <View style={styles.teamBlock}>
            <TeamHeroName
              compact={narrowVerdict}
              name={match.homeTeam}
              participantId={match.homeParticipantId}
              position={insight?.homeStandingPosition}
              pressure={pressure.direction === "HOME" ? "HOME" : undefined}
              pressureEstimated={pressure.estimated}
              redCards={insight?.homeRedCards ?? match.homeRedCards}
            />
          </View>
          <View style={styles.scoreBlock}>
            <ChangeEmphasis
              kind="alert"
              token={`${match.homeScore}:${match.awayScore}`}
            >
              {/* Before kickoff there is no score: the card list draws a dash, so does the detail. */}
              {/* Gotham: the scoreboard plate, ink in both prints, bone digits,
                  and the shield's turquoise slit between the two numbers. */}
              {gotham ? (
                <View accessibilityLabel={unplayed ? "Skor yok" : `Skor ${match.homeScore}–${match.awayScore}`} accessible
                  style={[styles.scorePlate, narrowVerdict && styles.scorePlateCompact]}>
                  {unplayed ? <Text style={[styles.score, styles.scoreUnplayed, narrowVerdict && styles.scoreCompact]}>–</Text> : <>
                    <Text style={[styles.score, narrowVerdict && styles.scoreCompact]}>{match.homeScore}</Text>
                    <View style={[styles.scoreSlit, narrowVerdict && styles.scoreSlitCompact]} />
                    <Text style={[styles.score, narrowVerdict && styles.scoreCompact]}>{match.awayScore}</Text>
                  </>}
                </View>
              ) : (
                <Text accessibilityLabel={unplayed ? "Skor yok" : undefined} style={[styles.scoreClassic, narrowVerdict && styles.scoreClassicCompact]}>
                  {unplayed ? "–" : match.homeScore}
                  {unplayed ? null : <Text style={styles.scoreSeparator}>–</Text>}
                  {unplayed ? null : match.awayScore}
                </Text>
              )}
            </ChangeEmphasis>
            {periodScoreQuery.data?.halfTimeScore ? (
              <Text style={styles.halfTimeScore}>
                İY {periodScoreQuery.data.halfTimeScore.homeScore}–
                {periodScoreQuery.data.halfTimeScore.awayScore}
              </Text>
            ) : null}
          </View>
          <View style={styles.teamBlock}>
            <TeamHeroName
              compact={narrowVerdict}
              name={match.awayTeam}
              participantId={match.awayParticipantId}
              position={insight?.awayStandingPosition}
              pressure={pressure.direction === "AWAY" ? "AWAY" : undefined}
              pressureEstimated={pressure.estimated}
              redCards={insight?.awayRedCards ?? match.awayRedCards}
            />
          </View>
        </View>
        {/* The verdict band. The score above is what happened; this is what
            BTB makes of it. Giving the verdict its own lit band instead of a
            third row of loose metrics is what stops the hero reading as a
            scoreboard with statistics attached. */}
        <SurfaceDivider
          {...(live ? { accent: semantic.live } : {})}
          style={styles.heroDivider}
        />
        <Text style={[styles.verdictEyebrow, wideWeb && styles.verdictRowWide]}>
          {hero ? `${decisionId ? "BAĞLANTIDAKİ BTB KARARI" : "SON BTB KARARI"} · ${hero.record.minute}′ · ${hero.record.homeScore}–${hero.record.awayScore}`
            : decisionMissing ? "BAĞLANTIDAKİ BTB KARARI"
            : fallback ? fallback.label : `BTB SEÇİMİ${match.decisionMinute !== null && heroMarket ? ` · ${match.decisionMinute}′` : ""}`}
        </Text>
        <View
          onLayout={(event) => setVerdictWidth(event.nativeEvent.layout.width)}
          style={[styles.verdictRow, narrowVerdict && styles.verdictRowNarrow, wideWeb && styles.verdictRowWide]}
        >
          <View style={[styles.verdictCell, styles.verdictCellWide, narrowVerdict && styles.verdictCellFull]}>
            <Text style={styles.selection}>
              {formatSelection(heroMarket) || (decisionMissing ? "Karar kaydı doğrulanamadı" : fallback?.selection ?? "Şu anda seçim yok")}
            </Text>
            {/* RB1 stars measure consistency and evidence quality, drawn as
                the same stars as every ticket and row on this page. */}
            {heroMarket ? match.rebuild ? <EvidenceQuality stars={heroStars} /> : <SignalMeter rating={heroStars} label={`BTB puanı · ${heroStars}/5`} /> : null}
          </View>
          {heroMarket ? <View style={[styles.verdictCell, styles.verdictCellEnd, narrowVerdict && styles.verdictCellNarrow]}>
            <Text style={styles.verdictValue}>
              {isRebuild ? formatQuote(hero?.record.quote) : formatRate(match.liveRate)}
            </Text>
            <Text style={[styles.verdictLabel, narrowVerdict && styles.verdictLabelNarrow]}>Karar anındaki oran</Text>
          </View> : null}
          {heroMarket ? resolvedNet !== null ? <View style={[styles.verdictCell, styles.verdictCellEnd, narrowVerdict && styles.verdictCellNarrow]}>
            <Text
              accessibilityLabel={`${formatUnits(resolvedNet)} birim, varsayımsal sonuç`}
              style={[styles.verdictValue, { color: toneColor[unitsTone(resolvedNet)] }]}
            >
              {formatUnits(resolvedNet)}
            </Text>
            <Text style={[styles.verdictLabel, narrowVerdict && styles.verdictLabelNarrow]}>birim · varsayımsal</Text>
          </View> : <View style={[styles.verdictCell, styles.verdictCellEnd, narrowVerdict && styles.verdictCellNarrow]}>
            {currentMarket.value !== "—" ? <View style={styles.movementRow}>
              <MaterialCommunityIcons
                color={movement.color}
                name={movement.icon}
                size={iconSizes.small}
              />
              <ChangeEmphasis token={currentMarket.value}>
                <Text
                  accessibilityLabel={`${currentMarket.value} · ${currentMarket.label}${heroCurrentRate !== null ? ` · ${movement.label}` : ""}`}
                  style={[styles.verdictValue, { color: movement.color }]}
                >
                  {currentMarket.value}
                </Text>
              </ChangeEmphasis>
            </View> : null}
            <Text style={[styles.verdictLabel, narrowVerdict && styles.verdictLabelNarrow]}>{currentMarket.label}</Text>
          </View> : null}
        </View>
        {hero ? <View style={[styles.decisionStatus, wideWeb && styles.verdictRowWide]} testID="match-decision-status">
          <Text style={[styles.decisionState, scoreStatus?.tone === "warning" && styles.decisionStateWarning]}>{stateLabel}</Text>
          <View style={styles.resultReadout}>
            <Text style={styles.decisionStatusDetail}>Karar sonucu</Text>
            <ResultPill state={hero.record.result.state} />
          </View>
          {scoreStatus ? <Text style={[styles.decisionStatusDetail, styles.decisionExplanation]}>{scoreStatus.text}</Text> : null}
        </View> : null}
        <View style={[styles.heroActions, wideWeb && styles.verdictRowWide]}>
          {hero ? <Pressable accessibilityRole="button" accessibilityLabel="Karar kaydını aç"
            onPress={() => openDecision(hero.record.decisionId)} style={styles.heroRecordAction}>
            <Text style={styles.resetText}>{narrowVerdict ? "Karar kaydı" : "Karar kaydını aç"}</Text>
            <MaterialCommunityIcons aria-hidden color={semantic.intelligence} name="chevron-right" size={iconSizes.inline} />
          </Pressable> : null}
          <BilyonerButton hint="Maçın Bilyoner sayfasını açar" onPress={() => { void openBilyoner(); }} variant="secondary"
            style={narrowVerdict && styles.heroExternalCompact} />
        </View>
        {allowFill ? <View style={[styles.heroBilyoner, wideWeb && styles.verdictRowWide]}><BetslipFillPanel target={{ matchKey: key }} /></View> : null}
        </View>
      </TutorialTarget>
      </View>

      {superBrief ? <View style={styles.superNews}><JinxSuperNews brief={superBrief} limit={2} /></View> : null}
      <View style={styles.sectionShortcuts}>{compactHeader ? null : sectionNavigation}</View>
      <DataQualityNotice compact issues={dataIssues} style={styles.dataQuality} />

      <View collapsable={false} tabIndex={Platform.OS === "web" ? -1 : undefined}
        onLayout={() => {
          // Jinx's stamp: bring Maçın yolu under the header once, when it first lays out.
          if (!focusMoment || focusJumped.current) return;
          focusJumped.current = true;
          jumpToModule("matchPath");
        }}
        ref={(node) => { moduleRefs.current.set("matchPath", node); }}>
        <MatchPathCard
          {...pathActivity}
          analysisText={analysisText}
          collapsed={collapsed.includes("matchPath")}
          footer={pathFooter}
          focusLastEvent={focusMoment === "last-event"}
          initialDecisionId={decisionId}
          key={`${key}:${decisionId ?? ""}`}
          match={match}
          model={pathModel}
          onDecisionPress={openDecision}
          onToggleCollapse={toggleMatchPath}
          synthetic={legacyPath && journey.data?.origin === "SYNTHETIC"}
          wide={wideWeb}
        />
      </View>

      <View style={styles.rowTools}>
        <Text accessibilityRole="header" aria-level={2} style={styles.evidenceTitle}>Maçın kanıtları</Text>
      </View>
      <ReorderableModuleList
        items={moduleItems}
        masonry
        maxColumns={embedded && !expanded ? 1 : 2}
        onDragStateChange={setReordering}
        onReorder={(from, to) =>
          reorderVisible(
            moduleItems.map((item) => item.id),
            from,
            to
          )
        }
        scrollOffsetRef={scrollOffset}
        scrollRef={scrollRef}
      />

      {query.data?.rebuild || runtimeConfig.useMocks ? <SelectionLab key={`${key}:${isFocused}`} match={match} focused={isFocused} wide={wideWeb} /> : null}
      {embedded ? null : <MatchCouponCard matchKey={key} today={istanbulDay(now)} />}
      <View collapsable={false} tabIndex={Platform.OS === "web" ? -1 : undefined} key={`jinx:${key}:${decisionId ?? ""}`}
        ref={node => { moduleRefs.current.set("jinx", node); }} style={styles.analysisStack}>
        <Text accessibilityRole="header" aria-level={2} style={styles.evidenceTitle}>Jinx ve maç gündemi</Text>
        {isRebuild ? <MatchDisclosure title="BTB değerlendirmesi">
          <RebuildJinxCard matchKey={key} matchStatus={match.status} decisionId={decisionId} possession={possession}
            matchContext={context.data} refreshContext={() => context.refetch()} contextRefreshing={context.isFetching}
            onOpenEvidence={() => jumpToModule("decision")} />
        </MatchDisclosure> : null}
        <MatchDisclosure title="Maç gündemi"><JinxNewsBrief matchKey={key} finished={match.status === "FINISHED"} standalone /></MatchDisclosure>
        {isRebuild ? <MatchDisclosure title="Jinx notu"><JinxNote matchKey={key} decisionId={hero?.record.decisionId} /></MatchDisclosure> : null}
        {phaseAnalysis ? <JinxMatchAnalysis key={`${key}:${phaseAnalysis}`} matchKey={key} phase={phaseAnalysis} /> : null}
        <JinxAskLink label="Bu maçı Jinx'e sor" match={{ home: match.homeTeam, away: match.awayTeam }} />
      </View>

      {/* A rarely used, reversible control: after the list it belongs to,
          shown only when something differs from the default, with an undo. */}
      {layoutUndo ? (
        <View style={styles.layoutTools}>
          <Text accessibilityLiveRegion="polite" style={styles.evidenceHelp}>Bölüm düzeni varsayılana döndü.</Text>
          <Pressable accessibilityRole="button" onPress={undoLayoutReset} style={styles.resetAction}>
            <Text style={styles.resetText}>Geri al</Text>
          </Pressable>
        </View>
      ) : layoutChanged ? (
        <View style={styles.layoutTools}>
          <Pressable
            accessibilityHint="Bölüm sırasını ve açık/kapalı durumlarını varsayılana döndürür; birkaç saniye geri alınabilir."
            accessibilityRole="button"
            onPress={resetLayout}
            style={styles.resetAction}
          >
            <Text style={styles.resetText}>Düzeni sıfırla</Text>
          </Pressable>
        </View>
      ) : null}

      </Screen>
    </>
  );
}

const styles = StyleSheet.create({
  fixedHeader: { backgroundColor: colors.background, borderBottomWidth: 1, borderColor: colors.border,
    paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, gap: 2 },
  fixedTitle: { ...textFont("700"), color: colors.text, fontSize: 14 },
  fixedValue: { ...textFont("400"), color: colors.textMuted, fontSize: 13 },
  screen: {
    paddingTop: spacing.lg
  },
  scoreHero: {
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    padding: spacing.md,
    ...shadows.card
  },
  scoreHeroWide: { paddingHorizontal: spacing.xl, paddingVertical: spacing.md },
  scoreRowWide: { width: "100%", maxWidth: 760, alignSelf: "center", marginVertical: spacing.xs },
  verdictRowWide: { width: "100%", maxWidth: 880, alignSelf: "center" },
  leagueRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.md
  },
  league: {
    color: colors.textMuted,
    ...typeScale.eyebrow
  },
  leagueCopy: {
    flex: 1
  },
  fixtureTime: {
    ...textFont("500"),
    color: colors.textMuted,
    fontSize: 12,
    lineHeight: 16,
    marginTop: 2
  },
  // The minute pill was loss red for every status, so a finished match wore the
  // same signal as one in progress and neither of them meant anything. It now
  // carries the live signature only while the match is actually live.
  elapsedPill: {
    backgroundColor: colors.surfaceStrong,
    borderRadius: radii.round,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: 5
  },
  elapsedPillLive: {
    backgroundColor: semantic.liveSoft
  },
  elapsed: {
    color: colors.textMuted,
    ...typeScale.eyebrow
  },
  elapsedLive: {
    color: semantic.live
  },
  // Top-aligned, so both crests stay level at any name length or text scale.
  scoreRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginVertical: spacing.sm
  },
  teamBlock: {
    flex: 1,
    minWidth: 0
  },
  teamIdentity: {
    alignItems: "center",
    gap: spacing.sm
  },
  teamIdentityCompact: { gap: spacing.xs },
  team: {
    ...textFont("700"),
    // Spans its column: a shrink-to-fit name was measured on one line on
    // Android and clipped ("AL Faisaly" showed "AL") beside the plate.
    alignSelf: "stretch",
    color: colors.text,
    fontSize: 15,
    lineHeight: 20,
    textAlign: "center"
  },
  teamCompact: { fontSize: 14, lineHeight: 18 },
  teamNameRow: {
    alignItems: "center",
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.xs,
    justifyContent: "center"
  },
  rank: {
    ...textFont("700"),
    color: colors.textMuted,
    fontSize: 12
  },
  redCardBadge: {
    alignItems: "center",
    flexDirection: "row",
    gap: 2
  },
  redCardCount: {
    ...textFont("800"),
    color: colors.red,
    fontSize: 11
  },
  scorePlate: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: themeMode === "light" ? "#121A2B" : colors.border,
    backgroundColor: themeMode === "light" ? "#121A2B" : colors.background
  },
  scorePlateCompact: { marginHorizontal: spacing.xs, paddingHorizontal: spacing.sm },
  score: {
    color: "#EDE7DB",
    ...typeScale.display,
    paddingHorizontal: spacing.sm,
    textAlign: "center"
  },
  scoreCompact: { fontSize: 44, lineHeight: 48, paddingHorizontal: spacing.xs },
  scoreClassic: {
    color: colors.text,
    ...typeScale.display,
    paddingHorizontal: spacing.md,
    textAlign: "center"
  },
  scoreClassicCompact: { fontSize: 44, lineHeight: 48, paddingHorizontal: spacing.sm },
  scoreUnplayed: { color: "#A7B1C6" },
  scoreSlit: {
    width: 3,
    height: 36,
    backgroundColor: themeMode === "light" ? "#33D1C1" : semantic.actionFill
  },
  scoreSlitCompact: { height: 30 },
  // The separator recedes so the two numbers read as one value rather than as
  // three glyphs of equal weight.
  scoreSeparator: {
    color: colors.textSubtle,
    fontWeight: fontWeights.medium
  },
  estimated: {
    opacity: 0.6
  },
  headerAction: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 22
  },
  scoreBlock: {
    alignItems: "center"
  },
  halfTimeScore: {
    color: colors.textSubtle,
    ...typeScale.label,
    marginTop: spacing.xs,
    textAlign: "center"
  },
  heroDivider: {
    marginTop: spacing.sm,
    marginBottom: spacing.sm
  },
  verdictEyebrow: {
    color: colors.bronze,
    ...typeScale.eyebrow,
    marginBottom: spacing.sm
  },
  decisionStatus: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: spacing.sm, marginTop: spacing.md, padding: spacing.sm,
    borderRadius: radii.md, backgroundColor: colors.backgroundElevated },
  decisionState: { flexGrow: 1, flexShrink: 1, flexBasis: 115, ...typeScale.identity, color: colors.text, fontWeight: "700" },
  decisionStateWarning: { color: semantic.warning },
  decisionStatusDetail: { ...typeScale.bodyCompact, color: colors.textMuted },
  decisionExplanation: { flexBasis: "100%" },
  resultReadout: { flexShrink: 0, alignItems: "flex-end", gap: 2 },
  heroRecordAction: { flexDirection: "row", alignItems: "center", minHeight: 44, gap: spacing.xs },
  heroBilyoner: { marginTop: spacing.md },
  heroExternalCompact: { paddingHorizontal: spacing.sm },
  heroActions: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: spacing.sm, marginTop: spacing.sm },
  layoutTools: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "flex-end", gap: spacing.md, marginTop: spacing.sm },
  rowTools: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, alignItems: "center", justifyContent: "space-between", marginTop: spacing.sm },
  evidenceHelp: { ...typeScale.label, color: colors.textMuted },
  resetAction: { minHeight: 48, justifyContent: "center" },
  evidenceTitle: { color: colors.text, ...typeScale.identity, fontWeight: "700", fontSize: 17, lineHeight: 22 },
  resetText: { color: semantic.intelligence, ...typeScale.bodyCompact, fontWeight: "700" },
  sectionShortcuts: { minHeight: interaction.minTouchTarget },
  dataQuality: { marginBottom: spacing.xs },
  analysisStack: { gap: spacing.sm, marginTop: spacing.md },
  sectionsToggle: { minHeight: interaction.minTouchTarget, flexDirection: "row", alignItems: "center", gap: spacing.sm,
    paddingHorizontal: spacing.md, borderWidth: 1, borderColor: colors.border, borderRadius: radii.md, backgroundColor: colors.surface },
  sectionsLabel: { ...typeScale.bodyCompact, color: colors.text, fontWeight: "700", flex: 1, minWidth: 0 },
  chip: {
    minHeight: 32,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    justifyContent: "center",
    paddingHorizontal: 12,
    borderRadius: radii.round,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface
  },
  pinnedChipTarget: { minHeight: interaction.minTouchTarget, justifyContent: "center" },
  pinnedChipScroll: { marginHorizontal: -spacing.lg },
  pinnedChipRow: { gap: spacing.sm, paddingHorizontal: spacing.lg },
  superNews: { marginTop: spacing.md },
  sectionChipWrap: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  chipHover: { backgroundColor: colors.surfaceStrong },
  chipPressed: { opacity: 0.72 },
  chipText: { color: colors.text, ...typeScale.bodyCompact, fontWeight: "700" },
  verdictRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: spacing.lg
  },
  verdictCell: {
    gap: spacing.xs
  },
  verdictCellWide: {
    flex: 1,
    minWidth: 0
  },
  verdictRowNarrow: {
    flexWrap: "wrap",
    rowGap: spacing.md
  },
  verdictCellFull: {
    flexGrow: 0,
    flexShrink: 0,
    flexBasis: "100%",
    width: "100%"
  },
  verdictCellNarrow: {
    alignItems: "flex-start",
    maxWidth: "50%"
  },
  verdictLabelNarrow: {
    textAlign: "left"
  },
  verdictCellEnd: {
    alignItems: "flex-end",
    maxWidth: "30%"
  },
  movementRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs
  },
  verdictValue: {
    color: colors.text,
    ...typeScale.metric
  },
  verdictLabel: {
    color: colors.textSubtle,
    ...typeScale.label,
    textAlign: "right"
  },
  selection: {
    color: colors.text,
    ...typeScale.decision
  },
  statsCard: {
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    padding: spacing.lg,
    gap: spacing.lg
  }
});
