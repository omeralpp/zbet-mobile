import { useCallback, useMemo, useRef, useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useIsFocused, useRouter } from "expo-router";
import {
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent
} from "react-native";
import { DailyCouponsOverview } from "@/src/components/DailyCouponsOverview";
import { JinxDailyBrief } from "@/src/components/JinxInsights";
import { JinxSuperNews } from "@/src/components/JinxSuperNews";
import { MatchCard } from "@/src/components/MatchCard";
import { MetricStrip, MetricTile } from "@/src/components/MetricCard";
import { RefreshToast } from "@/src/components/RefreshToast";
import { Screen } from "@/src/components/Screen";
import { SectionHeader } from "@/src/components/SectionHeader";
import { ErrorState, LoadingState } from "@/src/components/StateView";
import { SurfaceMaterial } from "@/src/components/SurfaceMaterial";
import { TodayResultCard } from "@/src/components/TodayResultCard";
import { TotoProgramCard } from "@/src/components/TotoProgramCard";
import { allMatchesQuery, dashboardQuery, jinxSuperNewsQuery, matchInsightsQuery, matchesQuery } from "@/src/api/queries";
import { usePublishedSelections } from "@/src/api/use-published-selections";
import { resolveLiveMatchCount } from "@/src/api/live-match-count";
import { RecentRecommendations, useRebuildClock } from "@/src/components/RebuildEvidencePanel";
import { overviewFallbackMatches, overviewLiveSelections } from "@/src/utils/overview-live-selections";
import { nextKickoff, overviewStoryLine } from "@/src/utils/overview-story";
import { isAtLeast } from "@/src/layout/breakpoints";
import { ReorderableModuleList } from "@/src/layout/ReorderableModuleList";
import { useModuleLayout } from "@/src/layout/module-layout-store";
import type { OverviewModuleId } from "@/src/layout/module-registry";
import { useBreakpoint } from "@/src/layout/use-breakpoint";
import { colors, iconSizes, interaction, radii, semantic, spacing, typeScale } from "@/src/theme/theme";
import { canRefreshScreenQuery } from "@/src/web/refresh-data";
import { TutorialTarget } from "@/src/tutorial/TutorialTarget";
import { formatTodayEyebrow } from "@/src/utils/format";
import { gotham } from "@/src/theme/theme-style";

export default function DashboardScreen() {
  const clock = useRebuildClock();
  const focused = useIsFocused();
  const router = useRouter();
  const queryClient = useQueryClient();
  const query = useQuery(dashboardQuery);
  // Share the Live screen's complete snapshot cache; featured matches alone
  // are capped and cannot supply a truthful star count.
  const dashboard = query.data;
  const snapshots = useQuery({ ...matchesQuery, enabled: Boolean(dashboard), ...(!focused ? { refetchInterval: false as const } : {}) });
  const now = Math.max(clock, snapshots.dataUpdatedAt);
  const publications = usePublishedSelections(snapshots.data);
  const selectionUnavailable = publications.unavailable || snapshots.isError;
  const selectionsLoading = snapshots.isPending || publications.pending;
  const selectedMatches = overviewLiveSelections(snapshots.data ?? [], publications.records, now, selectionUnavailable);
  // The full fixture list is needed only for the fallback. Parked fixtures can
  // have a live score even when the prediction list has no live matches.
  const fallbackEnabled = Boolean(dashboard) && !selectionsLoading && selectedMatches.length === 0;
  const fixtures = useQuery({ ...allMatchesQuery, enabled: fallbackEnabled, refetchInterval: focused ? 30_000 : false });
  const insights = useQuery(matchInsightsQuery);
  const breakpoint = useBreakpoint();
  const desktop = Platform.OS === "web" && isAtLeast(breakpoint, "medium");
  const wideWeb = Platform.OS === "web" && isAtLeast(breakpoint, "wide");
  const [reordering, setReordering] = useState(false);
  const [editingLayout, setEditingLayout] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshFailed, setRefreshFailed] = useState(false);
  const [refreshedAt, setRefreshedAt] = useState<number | null>(null);
  const refreshRunning = useRef(false);
  const refresh = useCallback(async () => {
    if (refreshRunning.current) return;
    refreshRunning.current = true;
    setRefreshing(true);
    setRefreshFailed(false);
    try {
      // General refresh only reads visible data, including already prepared Super news.
      await queryClient.refetchQueries({ type: "active", predicate: item => canRefreshScreenQuery(item.queryKey) }, { throwOnError: true });
      // The gesture ends in an answer: a short confirmation and a light tap.
      setRefreshedAt(Date.now());
      if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
    } catch {
      setRefreshFailed(true);
      if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => undefined);
    } finally {
      refreshRunning.current = false;
      setRefreshing(false);
    }
  }, [queryClient]);
  const scrollRef = useRef<ScrollView | null>(null);
  const scrollOffset = useRef(0);
  const { order, reorderVisible, reset, customized } = useModuleLayout("overview");
  const handleScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      scrollOffset.current = event.nativeEvent.contentOffset.y;
    },
    []
  );
  const insightMap = useMemo(
    () => new Map((insights.data ?? []).map((insight) => [insight.key, insight])),
    [insights.data]
  );

  const liveCount = resolveLiveMatchCount(snapshots, query);
  const superNews = useQuery(jinxSuperNewsQuery(focused && (liveCount ?? 0) > 0));
  const newsByMatch = new Map(superNews.data?.map((brief) => [brief.matchKey, brief]));
  const liveMatches = new Map((snapshots.isError ? [] : [...selectedMatches, ...(snapshots.data ?? [])])
    .filter((match) => match.status === "LIVE" || match.status === "HALF_TIME").map((match) => [match.key, match]));
  const headlines = [...liveMatches.values()].flatMap((match) => {
    const brief = newsByMatch.get(match.key);
    return brief?.status === "AVAILABLE" ? [{ match, brief }] : [];
  }).slice(0, 3);
  const showSelections = selectedMatches.length > 0;
  const fullFixtures = fallbackEnabled && fixtures.isSuccess;
  const fixtureSource = fullFixtures ? fixtures.data : !snapshots.isError ? snapshots.data ?? [] : [];
  const fixtureClock = fullFixtures ? Math.max(now, fixtures.dataUpdatedAt) : now;
  const fallback = overviewFallbackMatches(fixtureSource, fixtureClock);
  const waitingForFixtures = fallbackEnabled && fixtures.isPending;
  const featuredMatches = (showSelections ? selectedMatches :
    fallback.mode === "PRESSURE_LIVE" || !waitingForFixtures ? fallback.matches : []).slice(0, 3);
  const featuredMode = showSelections ? "SELECTED_LIVE" : featuredMatches.length ? fallback.mode : "EMPTY";
  const next = nextKickoff(fixtureSource, fixtureClock);
  const story = overviewStoryLine({ liveCount, next, now: fixtureClock });
  const featuredSection = ({
    SELECTED_LIVE: { title: "Canlı BTB seçimleri", icon: "live", caption: "Yıldızı en yüksek aktif seçimler", action: "Seçimleri gör", scope: "STAR" },
    PRESSURE_LIVE: { title: "Takipteki canlı maçlar", icon: "live", caption: selectionUnavailable || selectionsLoading
      ? "Seçim durumu doğrulanıyor · maç verisine göre sıralı" : "Aktif seçim yok · maç verisine göre sıralı", action: "Canlı maçları gör", scope: "LIVE" },
    UPCOMING: { title: "Sıradaki maçlar", icon: "clock", caption: "Başlama saatine göre sıralı", action: "Fikstürü gör", scope: "FIXTURE" },
    EMPTY: { title: "Maç görünümü", icon: "sections", caption: undefined, action: "Fikstürü gör", scope: "FIXTURE" }
  } as const)[featuredMode];
  const featuredLoading = selectionsLoading || waitingForFixtures;
  const fixturesUnavailable = fixtures.isError || snapshots.isError;
  const openSelections = () => router.push({ pathname: "/live", params: { scope: "STAR", allStars: "1" } } as never);
  const openFeatured = () => {
    if (showSelections) return openSelections();
    router.push({ pathname: "/live", params: { scope: featuredSection.scope, ...(fullFixtures ? { fixtures: "all" } : {}) } } as never);
  };
  const liveCountStatus = liveCount === null
    ? snapshots.isPending && !snapshots.isError ? "Yükleniyor" : "Veri alınamadı"
    : undefined;
  const starCount = selectionsLoading || selectionUnavailable ? null : selectedMatches.length;
  const starCountStatus = starCount === null
    ? selectionsLoading ? "Yükleniyor" : "Veri alınamadı"
    : undefined;

  const tiles = dashboard ? [
    <MetricTile
      // The live-match counter used loss red. It counts matches in
      // progress and says nothing about how they are going.
      accent={semantic.live}
      accessibilityHint="Devam eden tüm maçları açar"
      accessibilityLabel={`Canlı maç: ${liveCount ?? liveCountStatus}`}
      detail={liveCountStatus ?? "Canlı maçları gör"}
      icon="access-point"
      key="live"
      label="Canlı maç"
      live={Boolean(liveCount)}
      onPress={() =>
        router.push({
          pathname: "/live",
          params: { scope: "LIVE" }
        } as never)
      }
      value={liveCount === null ? "—" : String(liveCount)}
    />,
    <MetricTile
      accent={colors.gold}
      accessibilityHint="Tüm yıldızlardaki aktif BTB seçimlerini açar"
      accessibilityLabel={`Aktif seçim: ${starCount ?? starCountStatus}`}
      detail={starCountStatus ?? "Tüm yıldız seviyeleri"}
      icon="star"
      key="stars"
      label="Aktif BTB seçimi"
      onPress={openSelections}
      value={starCount === null ? "—" : String(starCount)}
    />
  ] : [];

  const moduleNodes: Partial<Record<OverviewModuleId, ReactNode>> = {
    metrics: dashboard ? (
      <TutorialTarget id="home-hero" radius={18}>
        {/* Gotham: one focus, today's Super result leads the file and the
            live and active-selection counts follow as its index. Classic:
            the accepted strip, counts first. */}
        {gotham ? (
          <MetricStrip lead stackLast={!desktop}>
            <TutorialTarget id="home-super-metric" radius={18} style={styles.todayMetric}>
              <TodayResultCard lead now={clock} />
            </TutorialTarget>
            {tiles}
          </MetricStrip>
        ) : (
          <MetricStrip stackLast={!desktop}>
            {tiles}
            <TutorialTarget id="home-super-metric" radius={18} style={styles.todayMetric}>
              <TodayResultCard now={clock} />
            </TutorialTarget>
          </MetricStrip>
        )}
      </TutorialTarget>
    ) : null,
    // Always present (v40 board), with its own state while nothing is published.
    // Today's coupons with live and final scores; history is in Karar günlüğü.
    dailyCoupons: <DailyCouponsOverview active={focused} now={clock} />,
    recentSuper: (
      <>
        <SectionHeader
          actionLabel="Tüm kararlar"
          icon="star"
          onAction={() => router.push("/super" as never)}
          title="Son Super kararları"
        />
        <RecentRecommendations />
      </>
    )
  };

  if (dashboard) {
    moduleNodes.featured = (
      <>
        <SectionHeader
          {...(featuredMatches.length ? {
            actionLabel: featuredSection.action,
            ...(featuredSection.caption ? { caption: featuredSection.caption } : {}),
            onAction: openFeatured
          } : {})}
          icon={featuredSection.icon}
          title={featuredSection.title}
        />
        {!featuredMatches.length ? (
          <View accessibilityLiveRegion="polite" style={[styles.selectionState, wideWeb && styles.selectionStateRow]}>
            <SurfaceMaterial radius={18} />
            <MaterialCommunityIcons color={fixturesUnavailable && !featuredLoading ? semantic.warning : semantic.intelligence}
              name={featuredLoading ? "progress-clock" : fixturesUnavailable ? "cloud-alert-outline" : "soccer-field"} size={iconSizes.control} />
            <View style={[styles.stateCopy, wideWeb && styles.stateCopyRow]}>
              <Text accessibilityRole="header" aria-level={3} style={styles.stateTitle}>
                {featuredLoading ? "Maçlar yükleniyor" : fixturesUnavailable ? "Maç verisi doğrulanamıyor"
                  : "Canlı veya başlayacak maç yok"}
              </Text>
              {!featuredLoading && fixturesUnavailable ? <Text style={styles.stateMessage}>Fikstürü yeniden kontrol edebilirsin.</Text> : null}
            </View>
            {featuredLoading ? null : (
              <Pressable accessibilityRole="button" accessibilityLabel="Fikstürü gör" onPress={openFeatured}
                style={({ pressed, hovered }) => [styles.stateAction, wideWeb && styles.stateActionRow, hovered && styles.stateActionHover, pressed && { opacity: 0.78 }]}>
                <Text style={styles.stateActionText}>Fikstürü gör</Text>
                <MaterialCommunityIcons aria-hidden color={colors.blue} name="arrow-right" size={iconSizes.inline} />
              </Pressable>
            )}
          </View>
        ) : null}
        {featuredMatches.length ? (
          <View style={[styles.featuredCards, wideWeb && styles.featuredGrid]}>
            {featuredMatches.map((match, index) => {
              const card = <MatchCard clock={showSelections ? now : fixtureClock} compact fixtureOnly={!showSelections} insight={insightMap.get(match.key)} match={match} />;
              return (
                <View key={match.key} style={wideWeb ? styles.featuredCell : undefined}>
                  {index === 0 ? <TutorialTarget id="home-featured">{card}</TutorialTarget> : card}
                </View>
              );
            })}
          </View>
        ) : null}
        {headlines.length ? <>
          <SectionHeader title="Jinx · Super gündemi" icon="sections" />
          <View style={[styles.featuredCards, wideWeb && styles.featuredGrid]}>
            {headlines.map(({ match, brief }) => <View key={match.key} style={wideWeb ? styles.featuredCell : undefined}>
              <JinxSuperNews brief={brief} matchName={`${match.homeTeam} – ${match.awayTeam}`} />
            </View>)}
          </View>
        </> : null}
      </>
    );
  }

  if (dashboard?.latestTotoProgram) {
    moduleNodes.toto = (
      <>
        <SectionHeader
          actionLabel="Programlar"
          icon="calendar"
          onAction={() => router.push("/toto" as never)}
          title="Spor Toto"
        />
        {/* The coverage/cost source note lives on the program page, as on the Toto tab. */}
        <TotoProgramCard overview program={dashboard.latestTotoProgram} showContextNote={false} />
      </>
    );
  }

  const moduleItems = order
    .filter((id): id is OverviewModuleId =>
      Boolean(moduleNodes[id as OverviewModuleId])
    )
    .map((id) => ({
      id,
      node: moduleNodes[id],
      fullWidth: id === "metrics" || id === "dailyCoupons" || id === "featured"
    }));

  return (
    <Screen
      brand
      brandMascotDock={false}
      cover
      eyebrow={formatTodayEyebrow()}
      title="Özet"
      action={Platform.OS === "web" ? (
        <View style={styles.headerActions}>
          <Pressable accessibilityRole="button" accessibilityLabel={editingLayout ? "Düzenlemeyi bitir" : "Özet düzenini düzenle"}
            aria-pressed={editingLayout} onPress={() => setEditingLayout(!editingLayout)}
            style={({ hovered }) => [styles.layoutButton, (editingLayout || hovered) && styles.layoutButtonActive]}>
            <MaterialCommunityIcons aria-hidden name={editingLayout ? "check" : "view-dashboard-edit-outline"} color={semantic.intelligence} size={iconSizes.control} />
          </Pressable>
        </View>
      ) : null}
      {...(story ? { subtitle: story } : {})}
      // The header trace lights only while matches are really in play.
      {...(liveCount ? { accent: semantic.live } : {})}
      contentStyle={styles.content}
      scrollRef={scrollRef}
      wide
      scrollProps={{
        onScroll: handleScroll,
        scrollEnabled: !reordering,
        scrollEventThrottle: 16,
        refreshControl: (
          <RefreshControl
            colors={[gotham ? colors.actionFill : colors.green]}
            onRefresh={() => void refresh()}
            refreshing={refreshing}
            tintColor={gotham ? colors.actionFill : colors.green}
          />
        )
      }}
    >
      <RefreshToast token={refreshedAt} />
      {!dashboard ? query.isLoading ? <LoadingState label="Maç ve program özeti hazırlanıyor" /> : <ErrorState error={query.error} onRetry={() => { void refresh(); }} /> : query.isError || refreshFailed ? <Text accessibilityRole="alert" style={styles.scopeNote}>Bazı özet verileri yenilenemedi. İlgili bölümde son durum gösteriliyor.</Text> : null}
      <ReorderableModuleList
        inlineWebEditing={editingLayout}
        items={moduleItems}
        maxColumns={2}
        sectionGap={spacing.lg}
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
      {dashboard ? <JinxDailyBrief /> : null}
      {/* The phone's reorder hint (v40 board); desktop has a layout editor.
          It teaches the gesture until the user has an order of their own, then
          offers the way back instead. */}
      {Platform.OS !== "web" && dashboard ? (
        <View style={styles.reorderHint}>
          <MaterialCommunityIcons color={colors.textMuted} name={customized ? "playlist-check" : "gesture-tap-hold"} size={iconSizes.small} />
          <Text style={styles.reorderText}>{customized ? "Özet senin sıranla gösteriliyor." : "Bölümleri basılı tutup sürükleyerek sırala."}</Text>
          {customized ? (
            <Pressable accessibilityRole="button" hitSlop={8} onPress={() => { void reset(); }} style={({ pressed }) => [styles.reorderAction, pressed && styles.reorderActionPressed]}>
              <Text style={styles.reorderActionText}>Düzeni sıfırla</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  headerActions: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  layoutButton: { width: interaction.minTouchTarget, height: interaction.minTouchTarget, alignItems: "center", justifyContent: "center",
    borderRadius: radii.round, borderWidth: 1, borderColor: colors.border },
  layoutButtonActive: { backgroundColor: colors.surfaceStrong },
  selectionState: { gap: spacing.sm, padding: spacing.lg, borderRadius: 18, borderWidth: 1, borderColor: colors.borderSoft },
  // Desktop: an empty state is one quiet line, not a second card's worth of space.
  selectionStateRow: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingVertical: spacing.md },
  stateCopy: { flexShrink: 1, minWidth: 0, gap: 2 },
  stateCopyRow: { flex: 1 },
  stateActionRow: { marginTop: 0, alignSelf: "center" },
  stateTitle: { ...typeScale.body, color: colors.text, fontWeight: "700" },
  stateMessage: { ...typeScale.bodyCompact, color: colors.textMuted },
  stateAction: { minHeight: interaction.minTouchTarget, flexDirection: "row", alignItems: "center", alignSelf: "flex-start", gap: spacing.sm,
    paddingHorizontal: spacing.md, marginTop: spacing.xs, borderRadius: radii.round, backgroundColor: colors.blueSoft },
  stateActionHover: { opacity: 0.85 },
  stateActionText: { ...typeScale.bodyCompact, color: colors.blue, fontWeight: "700" },
  content: {
    paddingTop: spacing.md
  },
  todayMetric: { flex: 1, minWidth: 0 },
  featuredCards: { gap: spacing.sm },
  featuredGrid: { flexDirection: "row", flexWrap: "wrap" },
  featuredCell: { flexGrow: 1, flexBasis: "31%", minWidth: 240 },
  scopeNote: { ...typeScale.bodyCompact, color: colors.textMuted, lineHeight: 19 },
  reorderHint: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    minHeight: interaction.minTouchTarget,
    marginTop: spacing.xl,
    marginBottom: spacing.lg,
    paddingHorizontal: spacing.xs
  },
  reorderText: { flex: 1, color: colors.textMuted, ...typeScale.bodyCompact },
  reorderAction: { minHeight: 44, justifyContent: "center", paddingHorizontal: spacing.sm, borderRadius: radii.md },
  reorderActionPressed: { opacity: 0.7 },
  reorderActionText: { color: semantic.intelligence, ...typeScale.bodyCompact, fontWeight: "700" }
});
