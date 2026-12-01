import { useQuery } from "@tanstack/react-query";
import { useIsFocused, useRouter } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { dailyCouponDateSchema } from "@/src/api/daily-coupons-schema";
import { dailyCouponMatchStatesQuery, dailyCouponsQuery } from "@/src/api/queries";
import { CouponTicket } from "@/src/components/CouponTicket";
import { legResultLabel, liveLegStates, settlementPresentation, tierNames } from "@/src/components/daily-coupon-view";
import { TicketSeam, TonePill } from "@/src/components/DecisionTicket";
import { Action, useRebuildClock } from "@/src/components/RebuildEvidencePanel";
import { Screen } from "@/src/components/Screen";
import { EmptyState, LoadingState } from "@/src/components/StateView";
import { SurfaceMaterial } from "@/src/components/SurfaceMaterial";
import { isAtLeast } from "@/src/layout/breakpoints";
import { useBreakpoint } from "@/src/layout/use-breakpoint";
import { backFallbackTarget } from "@/src/navigation/back-fallback";
import { colors, radii, semantic, spacing, typeScale } from "@/src/theme/theme";
import { formatRate } from "@/src/utils/format";
import { istanbulDay } from "@/src/utils/rebuild-log";

const dateTime = new Intl.DateTimeFormat("tr-TR", { timeZone: "Europe/Istanbul", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const time = (value: string) => dateTime.format(new Date(value));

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
  const score = leg.finalScore ? `${leg.finalScore.home}–${leg.finalScore.away}` : liveMatch?.score;
  const progress = leg.finalScore ? "Maç sonucu" : liveMatch?.label ?? (Date.parse(leg.kickoffAt) > now
    ? "Başlama " + time(leg.kickoffAt) : "Skor bekleniyor · " + time(leg.kickoffAt));
  const outcome = leg.result === "WON" ? "positive" : leg.result === "LOST" ? "negative" : leg.result === "PENDING" ? "pending" : "neutral";
  const couponOutcome = settlementPresentation[coupon.settlement];
  return <Screen edgeSwipeBack onEdgeSwipeBack={back} wide contentStyle={styles.screen}>
    <View style={[styles.hero, wide && styles.wide]}>
      <SurfaceMaterial accent={semantic.intelligence} radius={radii.lg} />
      <View style={[styles.identity, wide && styles.column]}>
        <Text style={styles.kicker}>{tierNames[coupon.tier]} · {bulletin.mode === "DEMO" ? "Örnek kupon" : "Günlük kupon"}</Text>
        <Text accessibilityRole="header" aria-level={1} style={styles.teams}>{leg.home}{"\n"}{leg.away}</Text>
        <View style={styles.scoreRow}>
          {score ? <Text style={styles.score}>{score}</Text> : null}
          <Text style={styles.meta}>{progress}</Text>
        </View>
      </View>
      <View style={[styles.divider, wide && styles.verticalDivider]} />
      <View style={[styles.selection, wide && styles.column]}>
        <Text style={styles.kicker}>Kupon seçimi</Text>
        <Text style={styles.heading}>{leg.selection}</Text>
        <Text style={styles.meta}>{leg.market}</Text>
        <View style={styles.scoreRow}>
          <Text style={styles.quote}>{formatRate(leg.odds)}</Text>
          <Text style={styles.meta}>Yayınlanan oran</Text>
        </View>
      </View>
      <View style={wide ? styles.verticalSeam : styles.seam}><TicketSeam inset={0} orientation={wide ? "vertical" : "horizontal"} /></View>
      <View style={[styles.outcome, wide && styles.column]}>
        <Text style={styles.kicker}>Seçim sonucu</Text>
        <View style={styles.pill}><TonePill tone={outcome} label={leg.result ? legResultLabel[leg.result] : "Doğrulanmadı"} /></View>
        <Text style={styles.meta}>{tierNames[coupon.tier]} kuponu · toplam oran {formatRate(coupon.totalOdds)}</Text>
        <View style={styles.pill}><TonePill tone={couponOutcome.tone} label={couponOutcome.label} /></View>
      </View>
    </View>

    <View style={styles.section}>
      <SurfaceMaterial radius={radii.lg} />
      <Text accessibilityRole="header" aria-level={2} style={styles.heading}>Seçimin gerekçesi</Text>
      <Text style={styles.body}>{leg.rationale}</Text>
      <View style={styles.metaRow}>
        <Text style={styles.meta}>Bülten · {time(bulletin.publishedAt)}</Text>
        <Text style={styles.meta}>{leg.quoteTimeBasis === "CAPTURE_UPPER_BOUND" ? "Oran kayıt sınırı" : "Oran kaydı"} · {time(leg.quotedAt)}</Text>
        {coupon.settlementUpdatedAt ? <Text style={styles.meta}>Kupon sonucu · {time(coupon.settlementUpdatedAt)}</Text> : null}
      </View>
      {leg.matchKey ? <Action icon="chevron-right" title="Maçın tüm istatistikleri" onPress={() => {
        if (leg.matchKey) router.push({ pathname: "/match/[key]", params: { key: leg.matchKey, from: "/super" } });
      }} /> : null}
    </View>

    {coupon.legs.length > 1 ? <CouponTicket day={day} tier={coupon} live={live} now={now} eyebrow="Kuponun maçları"
      selectedFixture={leg.fixtureId} origin={origin} /> : null}
  </Screen>;
}

const styles = StyleSheet.create({
  screen: { gap: spacing.lg },
  hero: { borderRadius: radii.lg, borderWidth: 1, borderColor: colors.border, overflow: "hidden" },
  wide: { flexDirection: "row", alignItems: "stretch" },
  column: { flex: 1 },
  identity: { minWidth: 0, padding: spacing.lg, gap: spacing.sm },
  selection: { minWidth: 0, padding: spacing.lg, gap: spacing.xs },
  outcome: { minWidth: 0, padding: spacing.lg, gap: spacing.sm },
  divider: { height: 1, backgroundColor: colors.borderSoft, marginHorizontal: spacing.lg },
  verticalDivider: { width: 1, height: "auto", marginHorizontal: 0, marginVertical: spacing.lg },
  seam: { paddingHorizontal: spacing.md, minHeight: 2 },
  verticalSeam: { width: 2, marginVertical: spacing.md },
  kicker: { ...typeScale.label, color: semantic.intelligence, fontWeight: "700" },
  teams: { ...typeScale.moduleTitle, color: colors.text, fontWeight: "800" },
  heading: { ...typeScale.moduleTitle, color: colors.text },
  body: { ...typeScale.body, color: colors.text },
  meta: { ...typeScale.meta, color: colors.textMuted },
  metaRow: { flexDirection: "row", flexWrap: "wrap", gap: spacing.md },
  scoreRow: { flexDirection: "row", flexWrap: "wrap", alignItems: "baseline", gap: spacing.sm },
  score: { ...typeScale.metricCompact, color: colors.text },
  quote: { ...typeScale.metricCompact, color: semantic.intelligence },
  pill: { alignSelf: "flex-start" },
  section: { gap: spacing.sm, padding: spacing.lg, borderRadius: radii.lg, borderWidth: 1, borderColor: colors.borderSoft, overflow: "hidden" }
});
