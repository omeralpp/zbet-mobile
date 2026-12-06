import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { Link, useLocalSearchParams, usePathname, useRouter, type Href } from "expo-router";
import { Alert, Linking, Platform, Pressable, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { totoProgramQuery } from "@/src/api/queries";
import type { TotoPrediction } from "@/src/api/schemas";
import { BilyonerButton } from "@/src/components/BilyonerButton";
import { Screen } from "@/src/components/Screen";
import { EmptyState, ErrorState, LoadingState } from "@/src/components/StateView";
import { SurfaceMaterial } from "@/src/components/SurfaceMaterial";
import { TotoRefreshNotice } from "@/src/components/TotoRefreshNotice";
import { buildBilyonerMatchUrl } from "@/src/external/bilyoner";
import { detailFallbackPath } from "@/src/navigation/back-navigation";
import { colors, iconSizes, interaction, radii, semantic, spacing, typeScale } from "@/src/theme/theme";
import { formatFixtureDateTime, formatTimestamp } from "@/src/utils/format";
import { totoQueryView } from "@/src/utils/toto-query-view";
import { couponCells, totoLiveLabel, totoLiveState, type TotoOutcome } from "@/src/web/toto-coupon";

const outcomes = { "1": "Ev sahibi", X: "Beraberlik", "2": "Deplasman" } as const;
const reasons = new Map([
  ["MODEL_PICK", "Model, üç maç sonucu arasından en yüksek puanlı seçeneği ana tahmin olarak kaydetti."],
  ["HIGH_RISK", "Model bu maçı yüksek riskli olarak işaretledi. Ana tahmin, üç sonuç içinde en yüksek puanı alan seçenekti."],
  ["VALUE_SURPRISE", "Model bu maçı sürpriz adayı olarak işaretledi. Seçim puanında benzer maçlar, oranlar ve oynanma payı kullanıldı."],
  ["NO_SIM", "Benzer geçmiş maç bulunamadı. Ana tahmin oran ve oynanma payı verileriyle belirlendi."],
  ["NO_ODDS_DRAW", "Tahmin oranı bulunamadığı için noter kurası uygulandı ve üç sonuç da kupona alındı."]
]);
const resultLabels = { OPEN: "Bekliyor", MAIN_HIT: "Ana isabet", COVERED: "Ek kapsama", MISS: "Kapsam dışı" } as const;
const points = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 2 });

function PickLink({ href, label, icon, replace = false }: { href: Href; label: string; icon: "arrow-left" | "chevron-left" | "chevron-right"; replace?: boolean }) {
  return <Link href={href} replace={replace} asChild>
    <Pressable accessibilityRole="link" style={styles.link}>
      {icon !== "chevron-right" ? <MaterialCommunityIcons aria-hidden name={icon} color={semantic.intelligence} size={iconSizes.inline} /> : null}
      <Text style={styles.linkLabel}>{label}</Text>
      {icon === "chevron-right" ? <MaterialCommunityIcons aria-hidden name={icon} color={semantic.intelligence} size={iconSizes.inline} /> : null}
    </Pressable>
  </Link>;
}

function PickReason({ prediction, wide }: { prediction: TotoPrediction; wide: boolean }) {
  const { evidence } = prediction;
  const reason = evidence ? reasons.get(evidence.draw ? "NO_ODDS_DRAW" : evidence.reasonCode ?? "") ?? evidence.reasonText : null;
  const scores = evidence?.scores;
  const scoreRows: { outcome: TotoOutcome; value: number | null }[] = scores ? [
    { outcome: "1", value: scores.home }, { outcome: "X", value: scores.draw }, { outcome: "2", value: scores.away }
  ] : [];
  return <View style={[styles.panel, wide && styles.wideEvidence]}>
    <Text accessibilityRole="header" aria-level={2} style={styles.sectionTitle}>Seçim gerekçesi</Text>
    <Text style={styles.reason}>{reason ?? "Bu program sürümünde seçim gerekçesi bulunamadı."}</Text>
    {evidence?.recordedAt ? <Text style={styles.meta}>Karar kaydı · {formatTimestamp(evidence.recordedAt)}</Text> : null}
    {scoreRows.some(({ value }) => value !== null) ? <View style={styles.breakdown}>
      <Text accessibilityRole="header" aria-level={3} style={styles.subheading}>1 / X / 2 model puanları</Text>
      {scoreRows.map(({ outcome, value }) => {
        const main = outcome === prediction.mainPick;
        return <View accessible accessibilityLabel={`${outcome}, ${outcomes[outcome]}${main ? ", ana tahmin" : ""}, ${value === null ? "puan kaydı yok" : `${points.format(value)} puan`}`}
          key={outcome} style={styles.scoreRow}>
          <Text style={[styles.scoreLabel, main && styles.mainText]}>{outcome} · {outcomes[outcome]}</Text>
          <View aria-hidden style={styles.track}>
            {value !== null ? <View style={[styles.fill, { width: `${value}%` }, main && styles.mainFill]} /> : null}
          </View>
          <Text style={styles.scoreValue}>{value === null ? "—" : points.format(value)}</Text>
        </View>;
      })}
      <Text style={styles.meta}>Puanlar modelin seçenekleri sıralamak için kullandığı 0–100 değerleridir.</Text>
    </View> : null}
    {evidence && (evidence.similarMatches !== null || evidence.scoreGap !== null) ? <View style={styles.metrics}>
      {evidence.similarMatches !== null ? <View style={styles.metric}><Text style={styles.metricValue}>{points.format(evidence.similarMatches)}</Text><Text style={styles.meta}>Benzer maç</Text></View> : null}
      {evidence.scoreGap !== null ? <View style={styles.metric}><Text style={styles.metricValue}>{points.format(evidence.scoreGap)}</Text><Text style={styles.meta}>İlk iki seçenek arasındaki puan farkı</Text></View> : null}
    </View> : null}
  </View>;
}

function PickResult({ prediction }: { prediction: TotoPrediction }) {
  const provisional = totoLiveState({ actualResult: null, live: prediction.live }) === "PROVISIONAL"
    && (!prediction.actualResult || prediction.actualResult === prediction.live?.provisionalResult);
  const live = totoLiveLabel(provisional ? { ...prediction, actualResult: null } : prediction);
  const official = provisional ? null : prediction.actualResult;
  const score = prediction.homeScore !== null && prediction.awayScore !== null ? `${prediction.homeScore}–${prediction.awayScore}` : null;
  const status = provisional ? "Geçici sonuç" : live?.inPlay ? "Canlı" : official && prediction.evidence?.draw ? "Kura kapsamında" : resultLabels[prediction.result];
  const tone = provisional ? colors.gold : live?.inPlay ? semantic.live : prediction.result === "MISS" ? semantic.negative
    : prediction.result === "MAIN_HIT" ? semantic.positive : prediction.result === "COVERED" ? colors.gold : colors.textMuted;
  return <View style={styles.panel}>
    <Text accessibilityRole="header" aria-level={2} style={styles.sectionTitle}>Maç sonucu</Text>
    <View style={styles.resultLine}>
      {official ? <Text style={styles.resultValue}>{official}</Text> : null}
      {score && official ? <Text style={styles.body}>Skor {score}</Text> : null}
      <Text style={[styles.status, { color: tone, backgroundColor: `${tone}18` }]}>{status}</Text>
    </View>
    {live ? <Text style={styles.meta}>{live.text}{provisional ? " · Resmî sonuç bekleniyor" : ""}</Text> : null}
    {!official && !live ? <Text style={styles.meta}>Resmî sonuç henüz açıklanmadı.</Text> : null}
  </View>;
}

export default function TotoPickDetailScreen() {
  const { gcNo, version, matchNo } = useLocalSearchParams<{ gcNo: string; version: string; matchNo: string }>();
  const pathname = usePathname();
  const router = useRouter();
  const parent = detailFallbackPath(pathname, "");
  const goBack = () => router.canGoBack() ? router.back() : router.replace(parent);
  const { width } = useWindowDimensions();
  const wide = Platform.OS === "web" && width >= 1080;
  const query = useQuery(totoProgramQuery(Number(gcNo), Number(version)));
  const view = totoQueryView(query);
  const program = view.kind === "current" || view.kind === "retained" ? view.data : undefined;
  const prediction = program?.predictions.find((item) => item.matchNo === Number(matchNo));
  const eventId = prediction?.eventId;
  const fixture = program?.fixtures.find((item) => item.matchNo === Number(matchNo));
  const pickIndex = prediction && program ? program.predictions.indexOf(prediction) : -1;
  const previous = pickIndex > 0 ? program?.predictions[pickIndex - 1] : undefined;
  const next = pickIndex >= 0 ? program?.predictions[pickIndex + 1] : undefined;
  const pickHref = (number: number): Href => `/toto/${Number(gcNo)}/${Number(version)}/match/${number}`;

  return <Screen wide edgeSwipeBack onEdgeSwipeBack={goBack} contentStyle={styles.page}
    fixedHeader={view.kind === "retained" ? <TotoRefreshNotice receivedAt={view.receivedAt} refreshing={query.isFetching} onRetry={() => void query.refetch()} /> : undefined}>
    <View style={styles.content}>
      <Pressable accessibilityRole="link" onPress={goBack} style={({ pressed, hovered }) => [styles.link, (pressed || hovered) && styles.linkActive]}>
        <MaterialCommunityIcons aria-hidden name="arrow-left" color={semantic.intelligence} size={iconSizes.inline} />
        <Text style={styles.linkLabel}>{program ? `Program ${program.gcNo}` : "Toto programına dön"}</Text>
      </Pressable>
      {view.kind === "loading" ? <LoadingState label="Seçim ayrıntısı yükleniyor" />
        : view.kind === "unavailable" ? <ErrorState error={query.error} message="Seçim ayrıntısı alınamadı." onRetry={() => query.refetch()} />
          : prediction && program ? <>
            <View style={styles.hero}>
              <SurfaceMaterial radius={radii.xl} />
              <Text style={styles.eyebrow}>MAÇ {prediction.matchNo} · SÜRÜM {program.version}</Text>
              <Text accessibilityRole="header" aria-level={1} style={styles.title}>{prediction.matchName}</Text>
              <Text style={styles.meta}>{formatFixtureDateTime(prediction.matchDate, prediction.matchTime)}</Text>
              <View style={styles.selection}>
                {couponCells(prediction).map(({ outcome, main, covered }) => {
                  const mainPick = main && !prediction.evidence?.draw;
                  const label = prediction.evidence?.draw && covered ? "Kura" : mainPick ? "Ana tahmin" : covered ? "Ek seçenek" : "Kuponda yok";
                  return <View accessible accessibilityLabel={`${outcome} ${outcomes[outcome]}, ${label}`} key={outcome}
                    style={[styles.option, covered && styles.covered, mainPick && styles.mainOption]}>
                    <View style={styles.optionHeading}>
                      <Text style={[styles.optionValue, mainPick && styles.mainText]}>{outcome}</Text>
                      <Text style={styles.optionName}>{outcomes[outcome]}</Text>
                    </View>
                    <Text style={styles.meta}>{label}</Text>
                  </View>;
                })}
              </View>
            </View>
            <View style={[styles.columns, wide && styles.wideColumns]}>
              <PickReason prediction={prediction} wide={wide} />
              <View style={[styles.side, wide && styles.wideSide]}>
                {prediction.evidence?.removedPicks.length ? <View style={styles.panel}>
                  <Text accessibilityRole="header" aria-level={2} style={styles.sectionTitle}>Kapsama değişikliği</Text>
                  <Text style={styles.body}>Kolon sınırına uymak için {prediction.evidence.removedPicks.map((pick) => `${pick} (${outcomes[pick]})`).join(", ")} yayımlanan kupondan çıkarıldı.</Text>
                </View> : null}
                <PickResult prediction={prediction} />
                {eventId ? <BilyonerButton variant="secondary" hint="Karşılaşmanın Bilyoner sayfasını açar"
                  onPress={() => { void Linking.openURL(buildBilyonerMatchUrl(eventId)).catch(() => Alert.alert("Bilyoner açılamadı", "Karşılaşmanın sayfası şu anda açılamıyor.")); }} /> : null}
              </View>
            </View>
            {previous || next ? <View style={styles.pager}>
              {previous ? <PickLink href={pickHref(previous.matchNo)} label={`Önceki maç · ${previous.matchNo}`} icon="chevron-left" replace /> : <View />}
              {next ? <PickLink href={pickHref(next.matchNo)} label={`Sonraki maç · ${next.matchNo}`} icon="chevron-right" replace /> : null}
            </View> : null}
          </> : <EmptyState title={fixture?.matchName ?? "Maç bulunamadı"}
            message={fixture ? "Bu maç için bu program sürümünde yayımlanmış bir seçim yok." : "Bu sıra numarası programın fikstüründe yok."} />}
    </View>
  </Screen>;
}

const styles = StyleSheet.create({
  page: { paddingTop: spacing.md },
  content: { width: "100%", maxWidth: 1040, alignSelf: "center", gap: spacing.md },
  link: { alignSelf: "flex-start", flexDirection: "row", alignItems: "center", gap: spacing.xs,
    minHeight: interaction.minTouchTarget, paddingHorizontal: spacing.sm, borderRadius: radii.md },
  linkActive: { backgroundColor: colors.surfaceStrong },
  linkLabel: { ...typeScale.bodyCompact, fontWeight: "700", color: semantic.intelligence },
  hero: { padding: spacing.lg, gap: spacing.sm, borderWidth: 1, borderColor: colors.borderSoft, borderRadius: radii.xl },
  eyebrow: { ...typeScale.eyebrow, color: colors.bronze },
  title: { ...typeScale.pageTitle, color: colors.text },
  meta: { ...typeScale.label, color: colors.textSubtle },
  selection: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, marginTop: spacing.sm },
  option: { flexBasis: 75, flexGrow: 1, minWidth: 0, gap: spacing.xs, padding: spacing.sm, borderRadius: radii.md,
    borderColor: colors.borderSoft, borderWidth: 1, backgroundColor: colors.background },
  covered: { borderColor: `${semantic.positive}80` },
  mainOption: { backgroundColor: `${semantic.positive}16`, borderColor: semantic.positive },
  optionHeading: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 3 },
  optionValue: { ...typeScale.metricCompact, color: colors.text },
  optionName: { ...typeScale.label, color: colors.textMuted },
  mainText: { color: semantic.positive },
  columns: { gap: spacing.md },
  wideColumns: { flexDirection: "row", alignItems: "flex-start" },
  wideEvidence: { flex: 6 },
  side: { gap: spacing.md },
  wideSide: { flex: 4 },
  panel: { minWidth: 0, gap: spacing.sm, backgroundColor: colors.backgroundElevated, padding: spacing.lg,
    borderWidth: 1, borderColor: colors.borderSoft, borderRadius: radii.lg },
  sectionTitle: { ...typeScale.identity, color: colors.text, fontWeight: "800" },
  subheading: { ...typeScale.bodyCompact, fontWeight: "700", color: colors.text },
  reason: { ...typeScale.body, color: colors.text },
  body: { ...typeScale.bodyCompact, color: colors.textMuted },
  breakdown: { borderTopWidth: 1, borderTopColor: colors.borderSoft, paddingTop: spacing.md, marginTop: spacing.xs, gap: spacing.sm },
  scoreRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  scoreLabel: { flexBasis: "40%", ...typeScale.label, color: colors.textMuted },
  track: { flex: 1, height: 6, backgroundColor: colors.surfaceStrong, borderRadius: radii.round, overflow: "hidden" },
  fill: { height: "100%", backgroundColor: semantic.intelligence, borderRadius: radii.round },
  mainFill: { backgroundColor: semantic.positive },
  scoreValue: { minWidth: 36, textAlign: "right", ...typeScale.metricCompact, color: colors.text },
  metrics: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, marginTop: spacing.sm },
  metric: { flexBasis: 110, flexGrow: 1, gap: spacing.xs, borderRadius: radii.md, backgroundColor: colors.surface, padding: spacing.md },
  metricValue: { ...typeScale.metric, color: colors.text },
  resultLine: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, alignItems: "center" },
  resultValue: { ...typeScale.metric, color: colors.text },
  status: { ...typeScale.label, fontWeight: "700", borderRadius: radii.round, paddingHorizontal: spacing.sm, paddingVertical: spacing.xs },
  pager: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", gap: spacing.sm, borderTopWidth: 1,
    borderTopColor: colors.borderSoft, paddingTop: spacing.sm }
});
