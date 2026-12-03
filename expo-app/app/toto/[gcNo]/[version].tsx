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
  type StyleProp,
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
  const inlineMetrics = desktop ? !split : width / Math.max(1, fontScale) >= 375;
  const view = totoQueryView(query);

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
      { value: program.coverageHits === null ? "—" : String(program.coverageHits), label: "Toplam kapsama" },
      { value: of(progress.maxCoverage), label: "En fazla kapsama" }]
    : program.status === "RESULTED" ? [{ value: of(program.mainHits), label: "Ana isabet" }, { value: of(program.coverageHits), label: "Toplam kapsama" }, ...plan]
    : [...plan, { value: program.mainHits === null ? "—" : String(program.mainHits), label: "Ana isabet" }, { value: program.coverageHits === null ? "—" : String(program.coverageHits), label: "Toplam kapsama" }];
  const meta = [program.status === "WAITING_RESULT" ? `${number.format(program.columns)} kolon · ${cost} maliyet` : null, progress.structure].filter(Boolean).join(" · ");
  const bilyonerAction = (style?: StyleProp<ViewStyle>) => (
    <BilyonerButton
      hint="Bilyoner uygulaması kuruluysa Spor Toto sayfasını uygulamada, değilse güvenli web sayfasında açar"
      label={"Bilyoner Spor Toto'da aç"}
      onPress={() => { void Linking.openURL(buildBilyonerTotoUrl()).catch(() => Alert.alert("Bilyoner açılamadı", "Bilyoner Spor Toto sayfası şu anda açılamıyor.")); }}
      {...(style ? { style } : {})}
    />
  );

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
            colors={[colors.green]}
            onRefresh={() => { void refresh(); }}
            refreshing={refreshing}
            tintColor={colors.green}
          />
        )
      }}
    >
      <View style={split ? styles.desktopColumns : undefined}>
      <View style={split ? styles.summaryColumn : desktop ? styles.summaryOverview : undefined}>
      <View style={[styles.hero, desktop && !split && styles.overviewCard]}>
        <SurfaceMaterial radius={radii.xl} />
        <Text style={styles.eyebrow}>{program.weekText}{span ? ` · ${span}` : ""}</Text>
        <Text accessibilityRole="header" role="heading" aria-level={1} style={styles.title}>Program {program.gcNo}</Text>
        <View
          style={[styles.statusPill, { backgroundColor: `${statusColor}1F` }]}
        >
          <Text style={[styles.status, { color: statusColor }]}>
            {formatProgramStatus(program.status)}
          </Text>
        </View>
        {metrics.length ? <View style={styles.metrics}>
          {metrics.map((metric) => (
            <View key={metric.label} style={[styles.metric, inlineMetrics && styles.overviewMetric]}>
              <Text style={styles.metricValue}>{metric.value}</Text>
              <Text style={styles.metricLabel}>{metric.label}</Text>
            </View>
          ))}
        </View> : null}
        {program.status !== "ACTIVE" ? (
          <View style={styles.hitGuide}>
            <Pressable accessibilityRole="button" accessibilityState={{ expanded: showHitGuide }} aria-expanded={showHitGuide}
              onPress={() => setShowHitGuide(!showHitGuide)} style={({ pressed }) => [styles.hitGuideButton, pressed && styles.pressed]}>
              <Text style={styles.hitGuideLabel}>İsabet ve kapsama nedir?</Text>
              <MaterialCommunityIcons accessible={false} color={semantic.intelligence} name={showHitGuide ? "chevron-up" : "chevron-down"} size={iconSizes.small} />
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
        {program.status === "WAITING_RESULT" && (progress.settled > 0 || progress.inPlay > 0) ? (
          <View style={styles.resultBlock}>
            <TotoProgressBar progress={progress} />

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
        {program.status === "RESULTED" && program.bestColumnHits !== null ? (
          <Text style={styles.kickoff}>Kupon tam sistem: en iyi kolon {outOf(program.bestColumnHits, progress.total)} doğru.</Text>
        ) : null}
        {tiers.length ? (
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
        {resultFilter !== "ALL" ? <Text style={styles.contextNote}>Programın tamamı · aşağıdaki filtreler yalnızca maç listesini daraltır.</Text> : null}
        {!program.costCurrency && metrics.length ? <Text style={styles.contextNote}>Maliyet birimi belirtilmiyor.</Text> : null}
        {meta ? <Text style={styles.distribution}>{meta}</Text> : null}
        <Text style={styles.updatedAt}>
          Son güncelleme: {formatTimestamp(program.updatedAt)}
        </Text>
      </View>
      {program.status === "ACTIVE" ? bilyonerAction(styles.bilyonerSlot) : null}
      </View>

      <View style={desktop ? styles.couponColumn : undefined}>
      {/* NXT-OBS-268 f: Jinx tells the program's coupon shape from its own facts. */}
      {program.predictions.length ? <JinxTotoReading gcNo={program.gcNo} version={program.version} /> : null}
      <ModuleHeading
        eyebrow="KUPON"
        title={program.predictions.length ? program.status === "RESULTED" ? "Maç sonuçları" : "Tahminler" : "Aktif fikstür"}
      />
      {program.status === "RESULTED" && progress.settled > 0 ? <View style={styles.listProgress}><TotoProgressBar progress={progress} /></View> : null}
      {program.predictions.length > 0 && progress.settled > 0 ? <View style={styles.listControls}>
        <View style={styles.filters}>
          {resultFilters.map(option => ({ option, count: filterTotoResults(program.predictions, option.value).length }))
            .filter(({ option, count }) => option.value === "ALL" || count > 0 || resultFilter === option.value)
            .map(({ option, count }) => <FilterChip key={option.value} label={option.label} count={count} countUnit="maç" selected={resultFilter === option.value} onPress={() => setResultFilter(option.value)} />)}
        </View>
        <Text accessibilityLiveRegion="polite" style={styles.contextNote}>{visiblePredictions.length} / {program.predictions.length} maç · {resultFilters.find(option => option.value === resultFilter)?.label}</Text>
      </View> : null}
      {program.predictions.length > 0 && visiblePredictions.length === 0 ? (
        <View style={styles.listControls}>
          <EmptyState title="Bu filtrede maç yok" message="Programın tüm maçlarına dönerek diğer sonuçları inceleyebilirsin." />
          <Action icon="chevron-right" title="Tüm maçları göster" onPress={() => setResultFilter("ALL")} />
        </View>
      ) : program.predictions.length && desktop ? (
        <TotoCouponGrid
          onOpen={openBilyoner}
          predictions={visiblePredictions}
          presentResult={predictionResultPresentation}
        />
      ) : program.predictions.length ? (
        <TotoCouponList
          onOpen={openBilyoner}
          predictions={visiblePredictions}
          presentResult={predictionResultPresentation}
        />
      ) : program.fixtures.length ? (
        program.fixtures.map((fixture) => (
          <Pressable
            accessibilityRole="link"
            accessibilityHint="Karşılaşmayı Bilyoner uygulamasında veya web sitesinde açar"
            accessibilityLabel={`${fixture.matchNo}. ${fixture.matchName}; tahmin hazırlanıyor`}
            accessibilityState={{ disabled: !fixture.eventId }}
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
              <Text numberOfLines={1} style={styles.matchName}>
                {fixture.matchName}
              </Text>
              <Text style={styles.predictionMeta}>
                {formatFixtureDateTime(
                  fixture.matchDate,
                  fixture.matchTime
                )}
              </Text>
            </View>
            <Text style={styles.waitingPrediction}>Tahmin hazırlanıyor</Text>
          </Pressable>
        ))
      ) : (
        <Text style={styles.emptyFixtures}>
          Bu program için fikstür bilgisi henüz yok.
        </Text>
      )}
      </View>
      </View>

      {/* Playing matters only before kickoff; a resulted program has no play action. */}
      {program.status === "WAITING_RESULT" || program.status === "ERROR" ? <View style={styles.actions}>{bilyonerAction()}</View> : null}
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
  summaryOverview: { flexDirection: "row", alignItems: "flex-start", gap: spacing.lg, marginBottom: spacing.lg },
  overviewCard: { flex: 1, minWidth: 0, marginTop: 0 },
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
    padding: spacing.xl,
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
    marginTop: spacing.sm
  },
  statusPill: {
    alignSelf: "flex-start",
    marginTop: spacing.md,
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
    marginTop: spacing.xl,
    paddingTop: spacing.lg,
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
    minHeight: 76,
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
    flex: 1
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
  waitingPrediction: {
    color: colors.gold,
    maxWidth: 72,
    textAlign: "right",
    ...typeScale.label
  },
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
  resultBlock: { gap: spacing.sm, marginTop: spacing.lg }
});
