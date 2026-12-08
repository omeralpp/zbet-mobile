import { MaterialCommunityIcons } from "@expo/vector-icons";
import { DataQualityNotice } from "@/src/components/DataQualityNotice";
import { couponLegDataQuality } from "@/src/utils/data-quality";
import { useQuery } from "@tanstack/react-query";
import { useIsFocused, useRouter } from "expo-router";
import { Alert, Linking, StyleSheet, Text, View } from "react-native";
import { dailyCouponDateSchema } from "@/src/api/daily-coupons-schema";
import { dailyCouponEvidenceQuery, dailyCouponLatestOddsQuery, dailyCouponMatchStatesQuery, dailyCouponWindowQuery, dailyCouponsQuery, matchQuery } from "@/src/api/queries";
import { BetslipFillPanel } from "@/src/components/BetslipFillPanel";
import { BilyonerButton } from "@/src/components/BilyonerButton";
import { canFillOnBilyoner } from "@/src/components/betslip-fill-view";
import { CouponTicket } from "@/src/components/CouponTicket";
import { couponTimeline, evidenceBars, formatShare, legEvidence, matchPhase, tierRecord, type EvidenceBar, type MatchPhase, type TimelineStep } from "@/src/components/coupon-match-view";
import { latestOddsMap, legResultLabel, liveLegStates, oddsTrend, settlementPresentation, tierNames } from "@/src/components/daily-coupon-view";
import { TicketSeam, TonePill } from "@/src/components/DecisionTicket";
import { JinxCouponReading } from "@/src/components/JinxInsights";
import { Action, useRebuildClock } from "@/src/components/RebuildEvidencePanel";
import { Screen } from "@/src/components/Screen";
import { EmptyState, LoadingState } from "@/src/components/StateView";
import { SurfaceMaterial } from "@/src/components/SurfaceMaterial";
import { TeamLogo } from "@/src/components/TeamLogo";
import { classifyUiError } from "@/src/components/ui-error";
import { buildBilyonerMatchUrl } from "@/src/external/bilyoner";
import { isAtLeast } from "@/src/layout/breakpoints";
import { useBreakpoint } from "@/src/layout/use-breakpoint";
import { backFallbackTarget } from "@/src/navigation/back-fallback";
import { colors, iconSizes, radii, semantic, spacing, typeScale } from "@/src/theme/theme";
import { formatRate } from "@/src/utils/format";
import { istanbulDay } from "@/src/utils/rebuild-log";
import { fitTeamNameSize } from "@/src/utils/team-name-fit";
import { useState } from "react";

const dateTime = new Intl.DateTimeFormat("tr-TR", { timeZone: "Europe/Istanbul", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const dayLabel = new Intl.DateTimeFormat("tr-TR", { timeZone: "Europe/Istanbul", day: "numeric", month: "long" });
const clock = new Intl.DateTimeFormat("tr-TR", { timeZone: "Europe/Istanbul", hour: "2-digit", minute: "2-digit" });
const time = (value: string) => dateTime.format(new Date(value));

const phaseColor: Record<MatchPhase["kind"], string> = {
  UPCOMING: semantic.intelligence,
  LIVE: semantic.live,
  WAITING: semantic.warning,
  FINISHED: colors.textMuted
};

const barColor: Record<EvidenceBar["key"], string> = {
  ARCHIVE: semantic.intelligence,
  ESTIMATE: semantic.warning,
  IMPLIED: colors.textMuted
};

/**
 * Kupon maç detayı (NXT-OBS-267, owner 2026-12-03: "10 üstünden 10"). One
 * Daily Coupons leg as a match page: identity and live state, the published
 * and current price, the archive evidence beside the coupon model's estimate
 * and the price's own share, the leg's path from publication to the coupon
 * result, and the tier's recent record. Display only.
 */
export function CouponMatchDetailView({ fixture, day, tier: tierId, origin }: { fixture: string; day: string; tier: string; origin: string }) {
  const router = useRouter();
  const wide = isAtLeast(useBreakpoint(), "wide");
  const focused = useIsFocused();
  const now = useRebuildClock(focused);
  const today = istanbulDay(now);
  const valid = dailyCouponDateSchema.safeParse(day).success && day <= today && fixture.length > 0 && fixture.length <= 256
    && Object.hasOwn(tierNames, tierId);
  const query = useQuery({ ...dailyCouponsQuery(day, focused && day === today), enabled: valid });
  const publication = query.data?.status === "AVAILABLE" ? query.data : undefined;
  const bulletin = publication?.publication;
  const coupon = publication?.tiers.find((tier) => tier.tier === tierId);
  const leg = coupon?.legs.find((item) => item.fixtureId === fixture);
  const liveKeys = day === today ? coupon?.legs.flatMap((item) => item.matchKey && !item.finalScore ? [item.matchKey] : []) ?? [] : [];
  const matches = useQuery(dailyCouponMatchStatesQuery(liveKeys, focused));
  const live = liveLegStates(matches.isError ? undefined : matches.data);
  // Latest Bilyoner prices only while today's coupon is still open.
  const open = coupon?.status === "AVAILABLE" && coupon.settlement === "PENDING" && day === today
    && now < Math.min(...coupon.legs.map((item) => Date.parse(item.kickoffAt)));
  const odds = useQuery(dailyCouponLatestOddsQuery(focused && Boolean(open)));
  const latest = open && leg ? latestOddsMap(odds.isError ? undefined : odds.data).get(`${tierId}|${leg.fixtureId}`) : undefined;
  const evidence = useQuery(dailyCouponEvidenceQuery(day, valid && Boolean(publication)));
  const record = useQuery({ ...dailyCouponWindowQuery(day, 30, day === today && focused), enabled: valid && Boolean(publication) });
  // Crests come from the BTB match when the leg is a BTB fixture; its rows are cleared after the day closes,
  // so the statistics link appears only while the record exists.
  const match = useQuery({ ...matchQuery(leg?.matchKey ?? ""), enabled: Boolean(leg?.matchKey), retry: false });
  const back = () => {
    if (router.canGoBack()) router.back();
    else router.replace(backFallbackTarget("coupon-match/[fixture]", origin));
  };

  if (!leg || !bulletin || coupon?.status !== "AVAILABLE") {
    return <Screen edgeSwipeBack onEdgeSwipeBack={back} wide>
      {valid && query.isPending ? <LoadingState label="Kupon maç detayı yükleniyor" /> : (
        <EmptyState kind="NO_DECISION" title="Kupon maçı bulunamadı"
          message={query.isError || query.data?.status === "UNAVAILABLE" ? "Kupon yayını şu anda doğrulanamıyor." : "Bu seçim belirtilen kuponda bulunmuyor."} />
      )}
      {query.isError || query.data?.status === "UNAVAILABLE" ? <Action icon="refresh" title="Yeniden dene" onPress={() => { void query.refetch(); }} /> : null}
    </Screen>;
  }

  const liveMatch = leg.matchKey ? live.get(leg.matchKey) : undefined;
  const score = leg.finalScore ? `${leg.finalScore.home}–${leg.finalScore.away}` : liveMatch?.score ?? null;
  const phase = matchPhase(leg, liveMatch, now);
  const outcome = leg.result === "WON" ? "positive" : leg.result === "LOST" ? "negative" : leg.result === "PENDING" ? "pending" : "neutral";
  const couponOutcome = settlementPresentation[coupon.settlement];
  const legProof = legEvidence(evidence.isError ? undefined : evidence.data, coupon.tier, leg.fixtureId);
  const bars = evidenceBars(leg, legProof);
  const steps = couponTimeline({ publishedAt: bulletin.publishedAt, leg, tier: coupon, now });
  const summary = tierRecord(record.isError ? undefined : record.data?.entries, coupon.tier);
  const trend = oddsTrend(leg.odds, latest);
  const eventId = Number(leg.fixtureId);
  const openBilyoner = () => Linking.openURL(buildBilyonerMatchUrl(eventId)).catch(() =>
    Alert.alert("Bilyoner açılamadı", "Maç sayfası şu anda açılamıyor."));
  const fillable = canFillOnBilyoner(coupon, day, today, now);
  // NXT-OBS-270: what this leg's own data says is missing or out of date.
  const dataIssues = couponLegDataQuality({ open: Boolean(open),
    latestOdds: odds.isError ? undefined : odds.data?.legs.find((item) => item.tier === coupon.tier && item.fixtureId === leg.fixtureId), latestOddsFailed: odds.isError,
    latestOddsLoading: odds.isPending, awaitingLiveScore: Boolean(leg.matchKey && liveKeys.includes(leg.matchKey) && now >= Date.parse(leg.kickoffAt)),
    liveStatus: liveMatch?.status, liveFailed: matches.isError, result: leg.result, finalScore: Boolean(leg.finalScore) });

  const hero = (
    <View style={styles.hero}>
      <SurfaceMaterial accent={semantic.intelligence} radius={radii.lg} />
      <View style={styles.heroTop}>
        <Text style={styles.kicker}>{tierNames[coupon.tier]} · {bulletin.mode === "DEMO" ? "Örnek kupon" : "Günlük kupon"} · {dayLabel.format(new Date(leg.kickoffAt))}</Text>
        <View accessibilityLabel={`Maç durumu: ${phase.label}`} accessible style={[styles.phase, { borderColor: phaseColor[phase.kind] }]}>
          <View style={[styles.phaseDot, { backgroundColor: phaseColor[phase.kind] }]} />
          <Text style={[styles.phaseText, { color: phaseColor[phase.kind] }]}>{phase.label}</Text>
        </View>
      </View>

      <View style={styles.teams}>
        <HeroTeam heading name={leg.home} participantId={match.data?.homeParticipantId ?? null} />
        <View accessibilityLabel={score ? `Skor ${score}` : `Başlama ${clock.format(new Date(leg.kickoffAt))}`} accessible style={styles.center}>
          <Text style={[styles.score, !score && styles.kickoff]}>{score ?? clock.format(new Date(leg.kickoffAt))}</Text>
          <Text style={styles.meta}>{score ? phase.kind === "FINISHED" ? "Maç sonucu" : "Canlı skor" : "Başlama"}</Text>
        </View>
        <HeroTeam name={leg.away} participantId={match.data?.awayParticipantId ?? null} />
      </View>

      <View style={styles.seam}><TicketSeam inset={0} orientation="horizontal" /></View>

      <View style={[styles.selectionRow, !wide && styles.selectionRowNarrow]}>
        <View style={styles.selectionCopy}>
          <Text style={styles.kicker}>Kupon seçimi</Text>
          <Text style={styles.selection}>{leg.selection}</Text>
          <Text style={styles.meta}>{leg.market}</Text>
        </View>
        <View style={styles.priceBlock}>
          <View accessibilityLabel={`Yayınlanan oran ${formatRate(leg.odds)}`} accessible style={styles.price}>
            <Text style={styles.quote}>{formatRate(leg.odds)}</Text>
            <Text style={styles.meta}>yayınlanan oran</Text>
          </View>
          {latest !== undefined ? (
            <View accessibilityLabel={`Güncel Bilyoner oranı ${formatRate(latest)}${trend === "UP" ? ", yükseldi" : trend === "DOWN" ? ", düştü" : ", değişmedi"}`} accessible style={styles.price}>
              <View style={styles.latestRow}>
                {trend === "UP" || trend === "DOWN" ? <MaterialCommunityIcons aria-hidden color={trend === "UP" ? semantic.positive : semantic.negative}
                  name={trend === "UP" ? "arrow-up-bold" : "arrow-down-bold"} size={iconSizes.small} /> : null}
                <Text style={[styles.quoteLatest, trend === "UP" && { color: semantic.positive }, trend === "DOWN" && { color: semantic.negative }]}>{formatRate(latest)}</Text>
              </View>
              <Text style={styles.meta}>güncel Bilyoner</Text>
            </View>
          ) : null}
          <View accessibilityLabel={`Oranın karşılığı ${formatShare(1 / leg.odds)}`} accessible style={styles.price}>
            <Text style={styles.quoteShare}>{formatShare(1 / leg.odds)}</Text>
            <Text style={styles.meta}>oranın karşılığı</Text>
          </View>
        </View>
      </View>

      <View style={styles.resultRow}>
        <View style={styles.resultItem}>
          <Text style={styles.metaStrong}>Seçim</Text>
          <TonePill tone={outcome} label={leg.result ? legResultLabel[leg.result] : "Doğrulanmadı"} />
        </View>
        <View style={styles.resultItem}>
          <Text style={styles.metaStrong}>{tierNames[coupon.tier]} kuponu · {coupon.legs.length} maç · toplam {formatRate(coupon.totalOdds)}</Text>
          <TonePill tone={couponOutcome.tone} label={couponOutcome.label} />
        </View>
      </View>

      {/* One primary action: filling the coupon leads; opening the match page follows. */}
      <View style={[styles.actions, wide && styles.actionsWide]}>
        {Number.isSafeInteger(eventId) && eventId > 0 ? <BilyonerButton hint="Maçın Bilyoner sayfasını açar" onPress={() => { void openBilyoner(); }} style={wide ? styles.actionWide : undefined}
          variant={fillable ? "secondary" : "primary"} /> : null}
        {fillable ? <BetslipFillPanel style={wide ? styles.actionWide : undefined} target={{ tier: coupon.tier }} /> : null}
      </View>
    </View>
  );

  const evidenceCard = (
    <View style={styles.section}>
      <SurfaceMaterial radius={radii.lg} />
      <Text accessibilityRole="header" aria-level={2} style={styles.heading}>Seçimin gerekçesi</Text>
      <Text style={styles.body}>{leg.rationale}</Text>
      <View style={styles.bars}>
        {bars.map((bar) => <EvidenceRow bar={bar} key={bar.key} />)}
      </View>
      {legProof?.couponEstimate != null && coupon.legs.length > 1 ? (
        <Text style={styles.meta}>Kuponun tamamı için model tahmini {formatShare(legProof.couponEstimate)} · toplam oranın karşılığı {formatShare(1 / coupon.totalOdds)}</Text>
      ) : null}
      <Text style={styles.footnote}>Arşiv sayıları ve model tahmini yayın anında dondurulmuştur. Oranın karşılığı bahis şirketinin marjını da içerir; hiçbiri sonucun garantisi değildir.</Text>
      <JinxCouponReading day={day} fixtureId={leg.fixtureId} tier={coupon.tier} />
      {leg.matchKey && match.data ? <Action icon="chevron-right" title="Maçın tüm istatistikleri" onPress={() => {
        if (leg.matchKey) router.push({ pathname: "/match/[key]", params: { key: leg.matchKey, from: "/super" } });
      }} /> : leg.matchKey && classifyUiError(match.error) === "NOT_FOUND" ? (
        <Text style={styles.footnote} testID="coupon-match-record-closed">Maç kaydı gün sonunda kapandı; seçim ve sonuç bu sayfada.</Text>
      ) : null}
    </View>
  );

  const timeline = (
    <View style={styles.section}>
      <SurfaceMaterial radius={radii.lg} />
      <Text accessibilityRole="header" aria-level={2} style={styles.heading}>Seçimin yolu</Text>
      <View accessibilityRole="list" style={styles.timeline}>
        {steps.map((step, index) => <TimelineRow key={step.key} last={index === steps.length - 1} step={step} />)}
      </View>
    </View>
  );

  const recordCard = summary ? (
    <View style={styles.section}>
      <SurfaceMaterial radius={radii.lg} />
      <Text accessibilityRole="header" aria-level={2} style={styles.heading}>{tierNames[coupon.tier]} karnesi</Text>
      <Text style={styles.meta}>Son 30 gün · {dayLabel.format(new Date(`${day}T12:00:00Z`))} dahil · kupon başına 1 birim</Text>
      <View style={styles.stats}>
        <Stat label="kupon" value={String(summary.coupons)} />
        <Stat label="tuttu" tone={semantic.positive} value={String(summary.wins)} />
        <Stat label="yattı" tone={semantic.negative} value={String(summary.losses)} />
        <Stat label="isabet" value={summary.hitRate === null ? "—" : formatShare(summary.hitRate)} />
        <Stat label="birim" tone={summary.net > 0 ? semantic.positive : summary.net < 0 ? semantic.negative : undefined}
          value={`${summary.net > 0 ? "+" : ""}${summary.net.toFixed(2).replace(".", ",")}`} />
      </View>
      {summary.pending ? <Text style={styles.meta}>{summary.pending} kupon sonuç bekliyor.</Text> : null}
    </View>
  ) : null;

  const couponCard = coupon.legs.length > 1
    ? <CouponTicket day={day} eyebrow="Kuponun maçları" fillable={false} live={live} now={now} origin={origin} selectedFixture={leg.fixtureId} tier={coupon} />
    : (
      <View style={styles.section}>
        <SurfaceMaterial radius={radii.lg} />
        <Text accessibilityRole="header" aria-level={2} style={styles.heading}>Tek maçlık kupon</Text>
        <Text style={styles.body}>{tierNames[coupon.tier]} kuponu bugün yalnız bu seçimden oluşuyor; kuponun sonucu bu maçın sonucudur.</Text>
      </View>
    );

  return <Screen edgeSwipeBack onEdgeSwipeBack={back} wide contentStyle={styles.screen}>
    {hero}
    <DataQualityNotice issues={dataIssues} />
    {wide ? (
      <View style={styles.columns}>
        <View style={styles.mainColumn}>{evidenceCard}{timeline}</View>
        <View style={styles.sideColumn}>{recordCard}{couponCard}</View>
      </View>
    ) : <>{evidenceCard}{recordCard}{timeline}{couponCard}</>}
  </Screen>;
}

// The name shrinks until its longest word fits the measured column, so a
// single long word ("Grenoble", "Guingamp") is not cut mid-word (NXT-OBS-275).
function HeroTeam({ name, participantId, heading = false }: { name: string; participantId: string | null; heading?: boolean }) {
  const [columnWidth, setColumnWidth] = useState(0);
  const fontSize = fitTeamNameSize(name, columnWidth, { maxSize: typeScale.identity.fontSize, minSize: 11 });
  const lineHeight = Math.round(fontSize * (typeScale.identity.lineHeight / typeScale.identity.fontSize));
  return (
    <View onLayout={(event) => setColumnWidth(event.nativeEvent.layout.width)} style={styles.team}>
      <TeamLogo name={name} participantId={participantId} size="hero" />
      <Text
        {...(heading ? { accessibilityRole: "header" as const, "aria-level": 1 } : {})}
        numberOfLines={3}
        style={[styles.teamName, { fontSize, lineHeight }]}
      >
        {name}
      </Text>
    </View>
  );
}

function EvidenceRow({ bar }: { bar: EvidenceBar }) {
  const width = `${Math.max(2, Math.min(100, bar.share * 100))}%` as const;
  return (
    <View accessibilityLabel={`${bar.label} ${formatShare(bar.share)}. ${bar.detail}`} accessible style={styles.barRow}>
      <View style={styles.barHead}>
        <Text style={styles.barLabel}>{bar.label}</Text>
        <Text style={[styles.barValue, { color: barColor[bar.key] }]}>{formatShare(bar.share)}</Text>
      </View>
      <View style={styles.barTrack}><View style={[styles.barFill, { width, backgroundColor: barColor[bar.key] }]} /></View>
      <Text style={styles.meta}>{bar.detail}</Text>
    </View>
  );
}

function TimelineRow({ step, last }: { step: TimelineStep; last: boolean }) {
  return (
    <View accessibilityLabel={`${step.label}${step.at ? ` ${time(step.at)}` : ""}, ${step.done ? "tamamlandı" : "bekleniyor"}`} accessibilityRole="text" accessible style={styles.stepRow}>
      <View style={styles.stepRail}>
        <View style={[styles.stepDot, step.done ? styles.stepDotDone : styles.stepDotOpen]} />
        {last ? null : <View style={[styles.stepLine, step.done && styles.stepLineDone]} />}
      </View>
      <View style={styles.stepCopy}>
        <Text style={[styles.stepLabel, !step.done && styles.stepLabelOpen]}>{step.label}</Text>
        <Text style={styles.meta}>{step.at ? time(step.at) : step.done ? "Tamamlandı" : "Bekleniyor"}</Text>
      </View>
    </View>
  );
}

function Stat({ label, value, tone }: { label: string; value: string; tone?: string | undefined }) {
  return (
    <View accessibilityLabel={`${value} ${label}`} accessible style={styles.stat}>
      <Text style={[styles.statValue, tone ? { color: tone } : null]}>{value}</Text>
      <Text style={styles.meta}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { gap: spacing.lg },
  hero: { gap: spacing.md, padding: spacing.lg, borderRadius: radii.lg, borderWidth: 1, borderColor: colors.border, overflow: "hidden" },
  heroTop: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: spacing.sm },
  kicker: { ...typeScale.label, color: semantic.intelligence, fontWeight: "700" },
  phase: { flexDirection: "row", alignItems: "center", gap: spacing.xs, paddingHorizontal: spacing.sm, paddingVertical: 4, borderRadius: radii.round, borderWidth: 1 },
  phaseDot: { width: 8, height: 8, borderRadius: 4 },
  phaseText: { ...typeScale.label, fontWeight: "700" },
  teams: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  team: { flex: 1, minWidth: 0, alignItems: "center", gap: spacing.sm },
  teamName: { ...typeScale.identity, color: colors.text, fontWeight: "800", textAlign: "center", alignSelf: "stretch" },
  center: { alignItems: "center", minWidth: 72, gap: 2 },
  score: { ...typeScale.score, color: colors.text },
  kickoff: { color: semantic.intelligence },
  seam: { minHeight: 2 },
  selectionRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.lg },
  selectionRowNarrow: { flexDirection: "column", alignItems: "stretch" },
  selectionCopy: { flex: 1, minWidth: 0, gap: 2 },
  selection: { ...typeScale.moduleTitle, color: colors.text, fontWeight: "800" },
  priceBlock: { flexDirection: "row", flexWrap: "wrap", gap: spacing.lg },
  price: { gap: 2, minWidth: 72 },
  latestRow: { flexDirection: "row", alignItems: "center", gap: 2 },
  quote: { ...typeScale.metricCompact, color: semantic.intelligence },
  quoteLatest: { ...typeScale.metricCompact, color: colors.text },
  quoteShare: { ...typeScale.metricCompact, color: colors.text },
  resultRow: { flexDirection: "row", flexWrap: "wrap", gap: spacing.lg, paddingTop: spacing.xs, borderTopWidth: 1, borderTopColor: colors.borderSoft },
  resultItem: { gap: spacing.xs, alignItems: "flex-start", paddingTop: spacing.sm },
  actions: { gap: spacing.sm },
  actionsWide: { flexDirection: "row", alignItems: "flex-start" },
  actionWide: { flex: 1 },
  columns: { flexDirection: "row", alignItems: "flex-start", gap: spacing.lg },
  mainColumn: { flex: 3, minWidth: 0, gap: spacing.lg },
  sideColumn: { flex: 2, minWidth: 0, gap: spacing.lg },
  section: { gap: spacing.sm, padding: spacing.lg, borderRadius: radii.lg, borderWidth: 1, borderColor: colors.borderSoft, overflow: "hidden" },
  heading: { ...typeScale.moduleTitle, color: colors.text },
  body: { ...typeScale.body, color: colors.text },
  meta: { ...typeScale.meta, color: colors.textMuted },
  metaStrong: { ...typeScale.meta, color: colors.text, fontWeight: "700" },
  footnote: { ...typeScale.meta, color: colors.textMuted, fontStyle: "italic" },
  bars: { gap: spacing.md, paddingVertical: spacing.xs },
  barRow: { gap: 4 },
  barHead: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", gap: spacing.sm },
  barLabel: { ...typeScale.bodyCompact, color: colors.text, fontWeight: "700" },
  barValue: { ...typeScale.metricCompact },
  barTrack: { height: 8, borderRadius: 4, backgroundColor: colors.surfaceStrong, overflow: "hidden" },
  barFill: { height: 8, borderRadius: 4 },
  timeline: { gap: 0 },
  stepRow: { flexDirection: "row", gap: spacing.md },
  stepRail: { width: 14, alignItems: "center" },
  stepDot: { width: 12, height: 12, borderRadius: 6, marginTop: 4, borderWidth: 2 },
  stepDotDone: { backgroundColor: semantic.intelligence, borderColor: semantic.intelligence },
  stepDotOpen: { backgroundColor: "transparent", borderColor: colors.textMuted },
  stepLine: { flex: 1, width: 2, minHeight: 22, backgroundColor: colors.borderSoft },
  stepLineDone: { backgroundColor: semantic.intelligence },
  stepCopy: { flex: 1, paddingBottom: spacing.md, gap: 2 },
  stepLabel: { ...typeScale.bodyCompact, color: colors.text, fontWeight: "700" },
  stepLabelOpen: { color: colors.textMuted },
  stats: { flexDirection: "row", flexWrap: "wrap", gap: spacing.lg },
  stat: { minWidth: 56, gap: 2 },
  statValue: { ...typeScale.metricCompact, color: colors.text }
});
