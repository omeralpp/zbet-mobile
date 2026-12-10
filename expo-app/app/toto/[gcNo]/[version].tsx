import { useState } from "react";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import {
  Alert,
  Linking,
  Platform,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
  type ViewStyle
} from "react-native";
import type { TotoPrediction } from "@/src/api/schemas";
import { totoProgramQuery } from "@/src/api/queries";
import { BilyonerButton } from "@/src/components/BilyonerButton";
import { ModuleHeading } from "@/src/components/ModuleHeading";
import { FilterChip } from "@/src/components/FilterChip";
import { Action } from "@/src/components/RebuildEvidencePanel";
import { TotoProgressBar, totoStatusColor, useMinuteNow } from "@/src/components/TotoProgramCard";
import { TotoCouponList } from "@/src/components/TotoCouponList";
import { TotoCouponBudget, useCouponBudget } from "@/src/components/TotoCouponBudget";
import { scenarioPredictions } from "@/src/utils/toto-budget";
import { JinxTotoReading } from "@/src/components/JinxInsights";
import { Screen } from "@/src/components/Screen";
import { SurfaceMaterial } from "@/src/components/SurfaceMaterial";
import { EmptyState, ErrorState, LoadingState } from "@/src/components/StateView";
import {
  buildBilyonerMatchUrl,
  buildBilyonerTotoUrl
} from "@/src/external/bilyoner";
import {
  colors,
  iconSizes,
  interaction,
  radii,
  semantic,
  shadows,
  spacing,
  typeScale,
  textFont,
  numericFont
} from "@/src/theme/theme";
import {
  formatFixtureDateTime,
  formatProgramStatus,
  formatTimestamp
} from "@/src/utils/format";
import { isAtLeast } from "@/src/layout/breakpoints";
import { useBreakpoint } from "@/src/layout/use-breakpoint";
import { filterTotoResults, type TotoResultFilter } from "@/src/utils/toto-results";
import { dayRange, formatCost, formatTotoPrize, kickoffLabel, kickoffText, nextMatchLine, outOf, payoutRows, totoProgress } from "@/src/utils/toto-lifecycle";
import { totoLiveState, type TotoLiveInput } from "@/src/web/toto-coupon";
import { TotoCouponGrid } from "@/src/web/TotoCouponGrid";
import { TotoRefreshNotice } from "@/src/components/TotoRefreshNotice";
import { totoQueryView } from "@/src/utils/toto-query-view";
import { gotham } from "@/src/theme/theme-style";

const resultFilters: { value: TotoResultFilter; label: string }[] = [
  { value: "ALL", label: "Tümü" },
  { value: "OPEN", label: "Bekliyor" },
  { value: "COVERAGE", label: "Kapsamada" },
  { value: "MISS", label: "Kapsam dışı" }
];

function predictionResultPresentation(result: TotoPrediction["result"], row?: { actualResult: string | null; live?: TotoLiveInput | null | undefined }): {
  color: string;
  label: string;
} {
  if (result === "MAIN_HIT") {
    return { color: semantic.positive, label: "ANA İSABET" };
  }
  if (result === "COVERED") {
    // Deliberately still the raw gold. A covered prediction is the middle tier
    // of a three-tier outcome scale, and it is neither a warning nor a partial
    // positive - the semantic vocabulary has no honest name for it yet.
    return { color: colors.gold, label: "EK KAPSAMA" };
  }
  if (result === "MISS") {
    return { color: semantic.negative, label: "KAPSAM DIŞI" };
  }
  // A finished match is already settled (settleTotoFromLive); one in play says so.
  if (row && totoLiveState(row) === "IN_PLAY") return { color: semantic.live, label: "CANLI" };
  return { color: semantic.intelligence, label: "BEKLİYOR" };
}

function openBilyoner(eventId: number | null): void {
  if (!eventId) {
    return;
  }
  Linking.openURL(buildBilyonerMatchUrl(eventId)).catch(() =>
    Alert.alert(
      "Bilyoner açılamadı",
      "Bu karşılaşmanın Bilyoner sayfası şu anda açılamıyor."
    )
  );
}

function numberParam(value: string | string[] | undefined): number {
  const raw = Array.isArray(value) ? value[0] : value;
  const parsed = Number(raw);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : 0;
}

export default function TotoProgramDetailScreen() {
  const params = useLocalSearchParams<{
    gcNo?: string | string[];
    version?: string | string[];
  }>();
  const router = useRouter();
  const gcNo = numberParam(params.gcNo);
  const version = numberParam(params.version);
  const handleEdgeSwipeBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/toto");
    }
  };
  const query = useQuery(totoProgramQuery(gcNo, version));
  const [resultFilter, setResultFilter] = useState<TotoResultFilter>("ALL");
  const [showHitGuide, setShowHitGuide] = useState(false);
  const [showProgramDetails, setShowProgramDetails] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const now = useMinuteNow();
  const refresh = async () => {
    setRefreshing(true);
    try { await query.refetch(); } finally { setRefreshing(false); }
  };
  // Desktop has a coupon grid; split only when both columns have room.
  const breakpoint = useBreakpoint();
  const { width, fontScale } = useWindowDimensions();
  const desktop = Platform.OS === "web" && isAtLeast(breakpoint, "wide");
  const split = desktop && width >= 1360;
  const compactSummary = width / Math.max(1, fontScale) < 600;
  const fullSummary = !compactSummary || showProgramDetails;
  const inlineMetrics = desktop ? !split : width / Math.max(1, fontScale) >= 375;
  const view = totoQueryView(query);
  // The budget slider lives here so the hit and coverage chart follows it.
  const budget = useCouponBudget("data" in view ? view.data.key : null, "data" in view ? view.data.couponBudget : undefined);

  if (view.kind === "loading") {
    return (
      <Screen edgeSwipeBack onEdgeSwipeBack={handleEdgeSwipeBack}>
        <LoadingState label="Toto programı hazırlanıyor" />
      </Screen>
    );
  }

  if (view.kind === "unavailable") {
    return (
      <Screen edgeSwipeBack onEdgeSwipeBack={handleEdgeSwipeBack}>
        <ErrorState
          error={query.error}
          message={
            query.error instanceof Error
              ? query.error.message
              : "Toto programı alınamadı."
          }
          onRetry={() => query.refetch()}
        />
      </Screen>
    );
  }

  const program = view.data;
  const statusColor = totoStatusColor(program.status);
  const progress = totoProgress(program, now);
  // A slider step other than the model coupon re-reads the settled results
  // against its picks. Coverage keeps the recorded count and adds the
  // scenario's difference; the main pick, and so the main hits, never change.
  const scenarioStep = budget.plan.kind === "READY" && budget.scenario && progress.settled > 0 ? budget.scenario : null;
  const coverageProgress = scenarioStep && budget.plan.kind === "READY"
    ? totoProgress({ ...program, predictions: scenarioPredictions(budget.plan, scenarioStep, program.predictions) }, now) : progress;
  const coverageHits = program.coverageHits === null ? null : program.coverageHits + coverageProgress.coverageHits - progress.coverageHits;
  const coverageLabel = scenarioStep ? "Toplam kapsama · senaryo" : "Toplam kapsama";
  // The chart then names the scenario; the filters and rows stay the published coupon's.
  const scenarioScope = scenarioStep ? `Seçili senaryo · ${new Intl.NumberFormat("tr-TR").format(scenarioStep.columns)} kolon · ${progress.total} maç` : undefined;
  const scenarioNote = scenarioStep && program.status !== "ACTIVE"
    ? `Kupon bütçesi senaryosu: ${new Intl.NumberFormat("tr-TR").format(scenarioStep.columns)} kolon. Model kuponunda toplam kapsama ${program.coverageHits ?? "—"}.` : null;
  const nextLine = nextMatchLine(progress, kickoffLabel);
  const visiblePredictions = filterTotoResults(program.predictions, resultFilter);
  const number = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 2 });
  const of = (count: number | null) => outOf(count, progress.total);
  const span = progress.firstKickoff !== null && progress.lastKickoff !== null ? dayRange(progress.firstKickoff, progress.lastKickoff) : null;
  // SAP's coupon close when known, otherwise the first kickoff.
  const when = progress.deadline ? { label: progress.deadline.label, text: kickoffText(progress.deadline.at, now) } : { label: "İlk maç", text: "tarih bekleniyor" };
  const cost = formatCost(program.cost, program.costCurrency);
  const plan = [{ value: number.format(program.columns), label: "kolon" }, { value: cost, label: "maliyet" }];
  const tiers = program.status === "RESULTED" && program.payouts?.length && program.costCurrency ? payoutRows(program.payouts, program.costCurrency) : [];
  // The overview answers this lifecycle's question: when play starts, how the
  // open program is going, or how it ended. Each count appears once.
  const metrics = program.status === "ACTIVE" ? progress.planned ? plan : []
    : program.status === "WAITING_RESULT" ? [{ value: `${progress.settled}/${progress.total}`, label: "sonuçlandı" },
      { value: program.mainHits === null ? "—" : String(program.mainHits), label: "Ana isabet" },
      { value: coverageHits === null ? "—" : String(coverageHits), label: coverageLabel },
      { value: of(coverageProgress.maxCoverage), label: "En fazla kapsama" }]
    : program.status === "RESULTED" ? [{ value: of(program.mainHits), label: "Ana isabet" }, { value: of(coverageHits), label: coverageLabel }, ...plan]
    : [...plan, { value: program.mainHits === null ? "—" : String(program.mainHits), label: "Ana isabet" }, { value: program.coverageHits === null ? "—" : String(program.coverageHits), label: "Toplam kapsama" }];
  const meta = [program.status === "WAITING_RESULT" ? `${number.format(program.columns)} kolon · ${cost} maliyet` : null, progress.structure].filter(Boolean).join(" · ");
  const summaryMetrics = fullSummary || program.status === "ACTIVE" ? metrics
    : program.status === "WAITING_RESULT" ? metrics.filter((_, index) => index !== 1 && index !== 3) : metrics.slice(0, 2);
  const pickHref = (matchNo: number) => `/toto/${program.gcNo}/${program.version}/match/${matchNo}` as const;
  const bilyonerAction = program.status !== "RESULTED" ? (
    <BilyonerButton
      hint="Bilyoner uygulaması kuruluysa Spor Toto sayfasını uygulamada, değilse güvenli web sayfasında açar"
      label={"Bilyoner Spor Toto'da aç"}
      variant="secondary"
      onPress={() => { void Linking.openURL(buildBilyonerTotoUrl()).catch(() => Alert.alert("Bilyoner açılamadı", "Bilyoner Spor Toto sayfası şu anda açılamıyor.")); }}
    />
  ) : null;

  return (
    <Screen
      edgeSwipeBack
      onEdgeSwipeBack={handleEdgeSwipeBack}
      wide
      contentStyle={styles.screen}
      fixedHeader={view.kind === "retained" ? <TotoRefreshNotice receivedAt={view.receivedAt} refreshing={query.isFetching} onRetry={() => { void refresh(); }} /> : undefined}
      scrollProps={{
        alwaysBounceVertical: true,
        refreshControl: (
          <RefreshControl
            colors={[gotham ? colors.actionFill : colors.green]}
            onRefresh={() => { void refresh(); }}
            refreshing={refreshing}
            tintColor={gotham ? colors.actionFill : colors.green}
          />
        )
      }}
    >
      <View style={split ? styles.desktopColumns : undefined}>
      <View style={split ? [styles.summaryColumn, styles.stickySummary] : styles.summaryOverview}>
      <View style={styles.hero}>
        <SurfaceMaterial radius={radii.xl} />
        <Text style={styles.eyebrow}>{program.weekText || span}</Text>
        <View style={styles.heroHeading}>
          <Text accessibilityRole="header" role="heading" aria-level={1} style={styles.title}>Program {program.gcNo}</Text>
          <View style={[styles.statusPill, { backgroundColor: `${statusColor}1F` }]}>
            <Text style={[styles.status, { color: statusColor }]}>{formatProgramStatus(program.status)}</Text>
          </View>
        </View>
        {summaryMetrics.length ? <View style={styles.metrics}>
          {summaryMetrics.map((metric) => (
            <View key={metric.label} style={[styles.metric, !compactSummary && inlineMetrics && styles.overviewMetric]}>
              <Text style={styles.metricValue}>{metric.value}</Text>
              <Text style={styles.metricLabel}>{metric.label}</Text>
            </View>
          ))}
        </View> : null}
        {scenarioNote ? <Text accessibilityLiveRegion="polite" style={styles.scenarioNote}>{scenarioNote}</Text> : null}
        {fullSummary && program.status !== "ACTIVE" && progress.settled > 0 ? (
          <View style={styles.hitGuide}>
            <Pressable accessibilityRole="button" accessibilityState={{ expanded: showHitGuide }} aria-expanded={showHitGuide}
              onPress={() => setShowHitGuide(!showHitGuide)} style={({ pressed }) => [styles.hitGuideButton, pressed && styles.pressed]}>
              <Text style={styles.hitGuideLabel}>İsabet ve kapsama nedir?</Text>
              <MaterialCommunityIcons aria-hidden color={semantic.intelligence} name={showHitGuide ? "chevron-up" : "chevron-down"} size={iconSizes.small} />
            </Pressable>
            {showHitGuide ? <View style={styles.hitGuideCopy}>
              <Text style={styles.prizeDescription}>Ana isabet, ana tahmini doğru çıkan maçları sayar.</Text>
              <Text style={styles.prizeDescription}>Toplam kapsama, ana tahmini veya kupondaki ek seçeneklerden biri doğru çıkan maçları sayar.</Text>
              {program.status === "WAITING_RESULT" ? <Text style={styles.prizeDescription}>En fazla kapsama, kalan tüm maçlar kapsama girerse ulaşılabilecek üst sınırdır.</Text> : null}
            </View> : null}
          </View>
        ) : null}
        {program.status === "ACTIVE" ? (
          <Text style={styles.kickoff}>{progress.planned ? when.label : `${program.predictions.length ? "Henüz kolon planı yok" : "Tahmin hazırlanıyor"} · ${when.label.toLocaleLowerCase("tr-TR")}`} {when.text}</Text>
        ) : null}
        {fullSummary && program.status === "WAITING_RESULT" && (progress.settled > 0 || progress.inPlay > 0) ? (
          <View style={styles.resultBlock}>
            <TotoProgressBar progress={coverageProgress} scopeLabel={scenarioScope} showScope={Boolean(scenarioScope)} />
          </View>
        ) : null}
        {program.status === "WAITING_RESULT" && nextLine ? (
          <Text style={styles.kickoff}>{nextLine}</Text>
        ) : null}
        {program.status === "RESULTED" && program.theoreticalPrize !== null ? (
          <View style={styles.prizeRow}>
            <View style={styles.prizeHeading}>
              <Text style={styles.prizeLabel}>Teorik ikramiye</Text>
              <Text style={styles.prizeValue}>
                {formatTotoPrize(program.theoreticalPrize, program.theoreticalPrizeCurrency)}
              </Text>
            </View>
            <Text style={styles.prizeDescription}>Kuponun oynandığı varsayılarak hesaplanan tutar.{program.theoreticalPrizeCurrency ? "" : " Para birimi belirtilmiyor."}</Text>
            {program.payoutDescription ? <Text style={styles.prizeDescription}>{program.payoutDescription}</Text> : null}
          </View>
        ) : null}
        {fullSummary && program.status === "RESULTED" && program.bestColumnHits !== null ? (
          <Text style={styles.kickoff}>Kupon tam sistem: en iyi kolon {outOf(program.bestColumnHits, progress.total)} doğru.</Text>
        ) : null}
        {fullSummary && tiers.length ? (
          <View style={styles.tiers}>
            <Text style={styles.prizeLabel}>İkramiye kademeleri</Text>
            {tiers.map((tier) => (
              <View accessible accessibilityLabel={`${tier.label}, ${tier.detail}, ${tier.oursLabel}`} key={tier.key} style={styles.tierRow}>
                <Text style={[styles.tierLabel, tier.ours > 0 && styles.tierWon]}>{tier.label}</Text>
                <View style={styles.tierCopy}>
                  <Text style={styles.tierDetail}>{tier.detail}</Text>
                  <Text style={[styles.tierOurs, tier.ours > 0 && styles.tierWon]}>{tier.oursLabel}</Text>
                </View>
              </View>
            ))}
            <Text style={styles.prizeDescription}>Tutarlar resmî ikramiye dağılımından hesaplanır.</Text>
          </View>
        ) : null}
        {fullSummary && !program.costCurrency && metrics.length ? <Text style={styles.contextNote}>Maliyet birimi belirtilmiyor.</Text> : null}
        {fullSummary && meta ? <Text style={styles.distribution}>{meta}</Text> : null}
        {fullSummary || !program.predictions.length ? <Text style={styles.updatedAt}>Son güncelleme: {formatTimestamp(program.updatedAt)}</Text> : null}
        {compactSummary && program.predictions.length ? <Pressable accessibilityRole="button"
          accessibilityState={{ expanded: showProgramDetails }} aria-expanded={showProgramDetails}
          onPress={() => setShowProgramDetails(!showProgramDetails)} style={({ pressed }) => [styles.hitGuideButton, pressed && styles.pressed]}>
          <Text style={styles.hitGuideLabel}>Program ayrıntıları</Text>
          <MaterialCommunityIcons aria-hidden color={semantic.intelligence} name={showProgramDetails ? "chevron-up" : "chevron-down"} size={iconSizes.small} />
        </Pressable> : null}
      </View>
      {split && bilyonerAction ? <View style={styles.bilyonerSlot}>{bilyonerAction}</View> : null}
      </View>

      <View style={desktop ? styles.couponColumn : undefined}>
      {program.predictions.length ? <TotoCouponBudget program={program} state={budget} /> : null}
      <ModuleHeading
        eyebrow=""
        title={program.predictions.length ? program.status === "RESULTED" ? "Maç sonuçları" : "Tahminler" : "Fikstür"}
      />
      {!program.predictions.length && program.fixtures.length ? <Text style={styles.fixtureScope}>{program.fixtures.length} maç · {program.status === "ACTIVE" ? "Tahmin henüz yayımlanmadı" : "Bu sürümde tahmin kaydı yok"}</Text> : null}
      {program.status === "RESULTED" && progress.settled > 0 ? <View style={styles.listProgress}><TotoProgressBar progress={coverageProgress} scopeLabel={scenarioScope} /></View> : null}
      {scenarioScope && program.predictions.length ? <Text style={styles.fixtureScope}>Filtreler ve maç satırları yayımlanan model kuponunun sonuçlarını gösterir.</Text> : null}
      {program.predictions.length > 0 && progress.settled > 0 ? <View style={styles.listControls}>
        <View style={styles.filters}>
          {resultFilters.map(option => ({ option, count: filterTotoResults(program.predictions, option.value).length }))
            .filter(({ option, count }) => option.value === "ALL" || count > 0 || resultFilter === option.value)
            .map(({ option, count }) => <FilterChip key={option.value} compact={compactSummary} label={option.label} count={count} countUnit="maç" selected={resultFilter === option.value} onPress={() => setResultFilter(option.value)} />)}
        </View>
        {resultFilter !== "ALL" ? <Text accessibilityLiveRegion="polite" style={styles.contextNote}>{visiblePredictions.length} / {program.predictions.length} maç gösteriliyor</Text> : null}
      </View> : null}
      {program.predictions.length > 0 && visiblePredictions.length === 0 ? (
        <View style={styles.listControls}>
          <EmptyState title="Bu filtrede maç yok" message="Programın tüm maçlarına dönerek diğer sonuçları inceleyebilirsin." />
          <Action icon="chevron-right" title="Tüm maçları göster" onPress={() => setResultFilter("ALL")} />
        </View>
      ) : program.predictions.length && desktop ? (
        <TotoCouponGrid
          pickHref={pickHref}
          predictions={visiblePredictions}
          presentResult={predictionResultPresentation}
        />
      ) : program.predictions.length ? (
        <TotoCouponList
          pickHref={pickHref}
          predictions={visiblePredictions}
          presentResult={predictionResultPresentation}
        />
      ) : program.fixtures.length ? (
        program.fixtures.map((fixture) => (
          <Pressable
            accessibilityRole={fixture.eventId ? "link" : undefined}
            accessibilityHint={fixture.eventId ? "Karşılaşmayı Bilyoner'de açar" : undefined}
            accessibilityLabel={`${fixture.matchNo}. ${fixture.matchName}, ${formatFixtureDateTime(fixture.matchDate, fixture.matchTime)}`}
            disabled={!fixture.eventId}
            key={fixture.matchNo}
            onPress={() => openBilyoner(fixture.eventId)}
            style={({ pressed }) => [
              styles.predictionCard,
              pressed && styles.pressed
            ]}
          >
            <View style={styles.matchNo}>
              <Text style={styles.matchNoText}>{fixture.matchNo}</Text>
            </View>
            <View style={styles.predictionCopy}>
              <Text style={styles.matchName}>
                {fixture.matchName}
              </Text>
              <Text style={styles.predictionMeta}>
                {formatFixtureDateTime(
                  fixture.matchDate,
                  fixture.matchTime
                )}
              </Text>
            </View>
            {fixture.eventId ? <MaterialCommunityIcons aria-hidden color={semantic.intelligence} name="open-in-new" size={iconSizes.inline} /> : null}
          </Pressable>
        ))
      ) : (
        <Text style={styles.emptyFixtures}>
          Bu program için fikstür bilgisi henüz yok.
        </Text>
      )}
      {program.predictions.length ? <JinxTotoReading key={program.key} gcNo={program.gcNo} version={program.version} /> : null}
      </View>
      </View>

      {!split && bilyonerAction ? <View style={styles.actions}>{bilyonerAction}</View> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: {
    paddingTop: spacing.lg
  },
  desktopColumns: {
    alignItems: "flex-start",
    flexDirection: "row",
    gap: spacing.xxl
  },
  summaryColumn: {
    flexBasis: 320,
    flexGrow: 0,
    flexShrink: 0
  },
  stickySummary: { position: "sticky", top: spacing.lg } as unknown as ViewStyle,
  summaryOverview: { marginBottom: spacing.lg },
  metric: { flexBasis: "44%", flexGrow: 1, minWidth: 0 },
  overviewMetric: { flexBasis: "20%", minWidth: 60 },
  contextNote: { color: colors.textMuted, ...typeScale.label, lineHeight: 18, marginTop: spacing.sm },
  listControls: { gap: spacing.sm, marginBottom: spacing.md },
  listProgress: { marginBottom: spacing.md },
  filters: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  couponColumn: {
    flex: 1,
    minWidth: 0
  },
  hero: {
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    padding: spacing.lg,
    ...shadows.card
  },
  // Bronze, like every other module and hero label. The week was BTB green,
  // which spent the positive accent on a date.
  eyebrow: {
    color: colors.bronze,
    ...typeScale.eyebrow
  },
  title: {
    ...textFont("800"),
    color: colors.text,
    fontSize: 27,
    flexShrink: 1
  },
  heroHeading: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: spacing.md, rowGap: spacing.xs, marginTop: spacing.sm },
  statusPill: {
    alignSelf: "flex-start",
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radii.round
  },
  status: {
    ...typeScale.micro,
    textTransform: "uppercase"
  },
  metrics: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    gap: spacing.md,
    marginTop: spacing.lg,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.borderSoft
  },
  metricValue: {
    color: colors.text,
    ...typeScale.metric
  },
  metricLabel: {
    color: colors.textSubtle,
    ...typeScale.label,
    marginTop: spacing.xs
  },
  distribution: {
    color: colors.textMuted,
    ...typeScale.bodyCompact,
    marginTop: spacing.lg
  },
  updatedAt: {
    color: colors.textSubtle,
    ...typeScale.label,
    marginTop: spacing.sm
  },
  prizeRow: {
    marginTop: spacing.lg,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.borderSoft
  },
  prizeHeading: { flexDirection: "row", flexWrap: "wrap", alignItems: "baseline", justifyContent: "space-between", columnGap: spacing.sm },
  prizeLabel: {
    ...textFont("800"),
    color: colors.text,
    fontSize: 12
  },
  prizeDescription: {
    color: colors.textSubtle,
    ...typeScale.label,
    marginTop: spacing.xs
  },
  prizeValue: {
    ...numericFont("800"),
    color: colors.text,
    fontSize: 15,
  },
  hitGuide: { marginTop: spacing.sm },
  hitGuideButton: { minHeight: interaction.minTouchTarget, flexDirection: "row", alignItems: "center", gap: spacing.sm },
  hitGuideLabel: { flexShrink: 1, ...typeScale.bodyCompact, fontWeight: "700", color: semantic.intelligence },
  hitGuideCopy: { gap: spacing.xs },
  predictionCard: {
    minHeight: 60,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    backgroundColor: colors.backgroundElevated,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    borderRadius: radii.lg,
    padding: spacing.md,
    marginBottom: spacing.sm
  },
  pressed: {
    opacity: 0.76
  },
  matchNo: {
    width: 38,
    height: 38,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.md,
    backgroundColor: colors.surfaceStrong
  },
  matchNoText: {
    ...numericFont("800"),
    color: colors.blue,
    fontSize: 14
  },
  predictionCopy: {
    flex: 1,
    minWidth: 0
  },
  matchName: {
    ...textFont("800"),
    color: colors.text,
    fontSize: 13
  },
  predictionMeta: {
    color: colors.textSubtle,
    ...typeScale.label,
    marginTop: spacing.xs
  },
  fixtureScope: { ...typeScale.bodyCompact, color: colors.textSubtle, marginBottom: spacing.md },
  emptyFixtures: {
    ...textFont("400"),
    color: colors.textMuted,
    textAlign: "center",
    fontSize: 12,
    paddingVertical: spacing.xxl
  },
  actions: {
    gap: spacing.md,
    marginTop: spacing.xxl
  },
  bilyonerSlot: { marginTop: spacing.lg },
  kickoff: { color: colors.textMuted, ...typeScale.bodyCompact, marginTop: spacing.md },
  // Prize tiers: a tier that pays any coupon column takes the prize's gold.
  tiers: { gap: spacing.sm, marginTop: spacing.lg, paddingTop: spacing.md, borderTopWidth: 1, borderTopColor: colors.borderSoft },
  tierRow: { flexDirection: "row", alignItems: "flex-start", gap: spacing.md },
  tierLabel: { ...typeScale.metricCompact, fontSize: 14, lineHeight: 18, color: colors.textMuted, width: 64 },
  tierCopy: { flex: 1, minWidth: 0, gap: 2 },
  tierDetail: { color: colors.textSubtle, ...typeScale.label, letterSpacing: 0 },
  tierOurs: { color: colors.textMuted, ...typeScale.label, letterSpacing: 0, fontWeight: "700" },
  tierWon: { color: colors.gold },
  resultBlock: { gap: spacing.sm, marginTop: spacing.lg },
  scenarioNote: { color: semantic.intelligence, ...typeScale.bodyCompact, marginTop: spacing.md }
});
