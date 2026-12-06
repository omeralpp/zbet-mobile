import { useState } from "react";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { usePathname, useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { DailyCouponLeg, DailyCouponTier } from "@/src/api/daily-coupons-schema";
import { colors, iconSizes, interaction, radii, semantic, shadows, spacing, typeScale } from "@/src/theme/theme";
import { formatRate } from "@/src/utils/format";
import { TonePill, toneColor } from "./DecisionTicket";
import { couponMatchProgress, latestTotalOdds, legResultLabel, oddsTrend, settlementPresentation, tierNames, type LatestOdds, type LiveLegState } from "./daily-coupon-view";
import { SurfaceMaterial } from "./SurfaceMaterial";
import { BetslipFillPanel } from "./BetslipFillPanel";
import { canFillOnBilyoner } from "./betslip-fill-view";
import { istanbulDay } from "@/src/utils/rebuild-log";

const time = new Intl.DateTimeFormat("tr-TR", { timeZone: "Europe/Istanbul", hour: "2-digit", minute: "2-digit" });

const legIcon = {
  PENDING: { name: "clock-outline", tone: "pending" },
  WON: { name: "check-circle", tone: "positive" },
  LOST: { name: "close-circle", tone: "negative" },
  VOID: { name: "minus-circle-outline", tone: "neutral" }
} as const;

/**
 * Published price, and once Bilyoner's price has moved, the latest one with
 * an up or down mark (owner 2026-12-02). `onlyLatest` draws the latest price
 * and mark under a total that is already shown.
 */
function OddsChange({ first, latest, onlyLatest = false }: { first: number; latest: number | undefined; onlyLatest?: boolean }) {
  const trend = oddsTrend(first, latest);
  if (trend === null || trend === "SAME" || latest === undefined) {
    return onlyLatest ? null : <Text style={styles.odds}>{formatRate(first)}</Text>;
  }
  const color = trend === "UP" ? semantic.positive : semantic.negative;
  return (
    <View style={styles.oddsChange}>
      {onlyLatest ? null : <Text style={styles.oddsFirst}>{formatRate(first)}</Text>}
      <MaterialCommunityIcons aria-hidden color={color} name={trend === "UP" ? "arrow-up-bold" : "arrow-down-bold"} size={iconSizes.inline} />
      <Text style={[styles.odds, { color }]}>{formatRate(latest)}</Text>
    </View>
  );
}

function LegRow({ leg, live, onOpen, now, latest }: { leg: DailyCouponLeg; live: LiveLegState | undefined; onOpen: (() => void) | undefined; now: number; latest: number | undefined }) {
  // Owner 2026-12-02: a match in play shows the live mark, not the waiting clock.
  const inPlay = (!leg.result || leg.result === "PENDING") && (live?.status === "LIVE" || live?.status === "HALF_TIME");
  const icon = leg.result && !inPlay ? legIcon[leg.result] : null;
  const lost = leg.result === "LOST";
  const score = leg.finalScore ? `MS ${leg.finalScore.home}–${leg.finalScore.away}` : live?.score;
  const status = leg.result && leg.result !== "PENDING" ? legResultLabel[leg.result]
    : live?.label ?? (Date.parse(leg.kickoffAt) <= now ? "Skor bekleniyor" : `Başlama ${time.format(new Date(leg.kickoffAt))}`);
  const label = `${leg.home} – ${leg.away}, ${leg.market} ${leg.selection}, oran ${formatRate(leg.odds)}${latest !== undefined && oddsTrend(leg.odds, latest) !== "SAME" ? `, güncel oran ${formatRate(latest)}` : ""}, ${status}${score ? `, ${score}` : ""}`;
  // Before kickoff the start time takes the score's place, so the right
  // column always reads "score or start" and the row needs no third line.
  const upcoming = !score && !lost && !live?.label && (!leg.result || leg.result === "PENDING") && Date.parse(leg.kickoffAt) > now;
  const body = (
    <>
      <View accessible={false} style={styles.legIcon}>
        {inPlay ? <MaterialCommunityIcons accessibilityLabel="Canlı" color={semantic.live} name="access-point" size={iconSizes.small} />
          : icon ? <MaterialCommunityIcons color={toneColor[icon.tone]} name={icon.name} size={iconSizes.small} />
          : <View style={styles.legDot} />}
      </View>
      <View style={styles.legCopy}>
        <View style={styles.legLine}>
          <Text numberOfLines={2} style={[styles.fixture, lost && styles.fixtureLost]}>{leg.home} – {leg.away}</Text>
          {score ? <Text style={[styles.score, lost && { color: semantic.negative }]}>{score}</Text>
            : upcoming ? <Text style={styles.kickoff}>{time.format(new Date(leg.kickoffAt))}</Text> : null}
        </View>
        <View style={styles.legLine}>
          <Text numberOfLines={2} style={styles.selection}>{leg.market} · {leg.selection}</Text>
          <OddsChange first={leg.odds} latest={latest} />
        </View>
        {upcoming ? null : <Text style={[styles.meta, lost && styles.lostText]}>{lost ? "Kuponu yatıran maç" : status}</Text>}
      </View>
      {onOpen ? <MaterialCommunityIcons aria-hidden color={colors.textMuted} name="chevron-right" size={iconSizes.small} /> : null}
    </>
  );
  if (!onOpen) return <View accessibilityLabel={label} accessible style={[styles.leg, lost && styles.legLost]}>{body}</View>;
  return (
    <Pressable accessibilityHint="Maç detayını açar" accessibilityLabel={label} accessibilityRole="button" onPress={onOpen}
      style={({ hovered, pressed }) => [styles.leg, lost && styles.legLost, (hovered || pressed) && styles.legPressed]}>
      {body}
    </Pressable>
  );
}

/**
 * One Daily Coupons tier as a ticket: its result, total odds and every match,
 * each match with its own result and final score, and a tap through to the
 * match detail. A lost coupon names the match that lost it.
 */
export function CouponTicket({ day, tier, live, eyebrow, compact = false, collapsible = false, now, showMatchProgress = false, selectedFixture, origin, fillable = true, latestOdds }: {
  day: string;
  tier: DailyCouponTier;
  live?: ReadonlyMap<string, LiveLegState>;
  eyebrow?: string;
  compact?: boolean;
  collapsible?: boolean;
  now: number;
  showMatchProgress?: boolean;
  selectedFixture?: string;
  origin?: string;
  /** Offer "Bilyoner'de doldur" while today's coupon is still open (every coupon card, owner 2026-12-02). */
  fillable?: boolean;
  /** Latest Bilyoner price per `tier|fixtureId` while the coupon is still open (owner 2026-12-02). */
  latestOdds?: LatestOdds;
}) {
  const router = useRouter();
  const from = usePathname();
  const [expanded, setExpanded] = useState(false);
  if (tier.status === "NO_QUALIFYING_COUPON") {
    return (
      <View style={[styles.ticket, compact && styles.ticketCompact]}>
        <SurfaceMaterial radius={radii.lg} />
        {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}
        <Text accessibilityRole="header" aria-level={3} style={styles.tier}>{tierNames[tier.tier]}</Text>
        <Text style={styles.meta}>Bugün bu risk aralığında uygun kupon çıkmadı.</Text>
      </View>
    );
  }
  const result = settlementPresentation[tier.settlement];
  // Latest prices show only while the coupon can still be played.
  const firstKickoff = Math.min(...tier.legs.map((leg) => Date.parse(leg.kickoffAt)));
  const open = tier.settlement === "PENDING" && day === istanbulDay(now) && now < firstKickoff;
  const latestTotal = open ? latestTotalOdds(tier, latestOdds) : null;
  const progress = collapsible && open && Number.isFinite(firstKickoff) ? `${tier.legs.length} maç · İlk maç ${time.format(firstKickoff)}`
    : showMatchProgress ? couponMatchProgress(tier, live, now)
    : tier.settlement === "PENDING"
      ? `${tier.legs.filter((leg) => leg.result === "WON").length}/${tier.legs.length} maç tuttu`
      : `${tier.legs.length} maç`;
  return (
    <View style={[styles.ticket, compact && styles.ticketCompact]}>
      <SurfaceMaterial {...(tier.settlement === "PENDING" ? { accent: semantic.intelligence } : {})} radius={radii.lg} />
      {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}
      <View style={[styles.head, collapsible && compact && styles.overviewHead]}>
        <View style={styles.headCopy}>
          <Text accessibilityRole="header" aria-level={3} style={styles.tier}>{tierNames[tier.tier]}</Text>
          <View style={styles.headMeta}>
            <TonePill label={result.label} tone={result.tone} />
            <Text style={styles.meta}>{progress}</Text>
          </View>
        </View>
        <View accessibilityLabel={`Toplam oran ${formatRate(tier.totalOdds)}${latestTotal !== null && oddsTrend(tier.totalOdds, latestTotal) !== "SAME" ? `, güncel ${formatRate(latestTotal)}` : ""}`} accessible style={styles.total}>
          <Text style={styles.totalOdds}>{formatRate(tier.totalOdds)}</Text>
          {latestTotal !== null && oddsTrend(tier.totalOdds, latestTotal) !== "SAME" ? <OddsChange first={tier.totalOdds} latest={latestTotal} onlyLatest /> : null}
          <Text style={styles.meta}>toplam oran</Text>
        </View>
      </View>
      {collapsible ? (
        <Pressable accessibilityRole="button" accessibilityLabel={`${tierNames[tier.tier]} · ${expanded ? "Maçları gizle" : "Maçları göster"}`}
          accessibilityState={{ expanded }} aria-expanded={expanded} onPress={() => setExpanded(!expanded)}
          style={({ hovered, pressed }) => [styles.disclosure, (hovered || pressed) && styles.legPressed]}>
          <Text style={styles.disclosureText}>{expanded ? "Maçları gizle" : "Maçları göster"}</Text>
          <MaterialCommunityIcons aria-hidden name={expanded ? "chevron-up" : "chevron-down"} color={semantic.intelligence} size={iconSizes.inline} />
        </Pressable>
      ) : null}
      {!collapsible || expanded ? <View style={styles.legs}>
        {tier.legs.map((leg) => (
          <LegRow key={leg.fixtureId} latest={open ? latestOdds?.get(`${tier.tier}|${leg.fixtureId}`) : undefined} leg={leg} live={leg.matchKey ? live?.get(leg.matchKey) : undefined} now={now}
            onOpen={selectedFixture === leg.fixtureId ? undefined : () => router.push({ pathname: "/coupon-match/[fixture]",
              params: { fixture: leg.fixtureId, day, tier: tier.tier, from: origin ?? from } } as never)} />
        ))}
      </View> : null}
      {(!collapsible || expanded) && fillable && canFillOnBilyoner(tier, day, istanbulDay(now), now) ? <BetslipFillPanel target={{ tier: tier.tier }} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  ticket: { gap: spacing.sm, padding: spacing.md, borderRadius: radii.lg, borderWidth: 1, borderColor: colors.borderSoft, overflow: "hidden", ...shadows.card },
  ticketCompact: { flex: 1, minWidth: 0 },
  eyebrow: { ...typeScale.eyebrow, color: colors.textMuted },
  head: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: spacing.sm },
  overviewHead: { minHeight: 61 },
  headCopy: { flex: 1, minWidth: 0, gap: spacing.xs },
  headMeta: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: spacing.sm },
  tier: { ...typeScale.moduleTitle, color: colors.text },
  total: { alignItems: "flex-end" },
  totalOdds: { ...typeScale.metric, color: colors.text },
  legs: { borderTopWidth: 1, borderTopColor: colors.borderSoft },
  disclosure: { minHeight: interaction.minTouchTarget, flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    gap: spacing.sm, borderTopWidth: 1, borderTopColor: colors.borderSoft, paddingHorizontal: spacing.xs },
  disclosureText: { ...typeScale.bodyCompact, fontWeight: "700", color: semantic.intelligence },
  leg: { minHeight: interaction.minTouchTarget, flexDirection: "row", alignItems: "center", gap: spacing.sm, paddingVertical: spacing.sm,
    paddingHorizontal: spacing.xs, borderBottomWidth: 1, borderBottomColor: colors.borderSoft, borderRadius: radii.sm },
  legLost: { backgroundColor: semantic.negativeSoft },
  legPressed: { backgroundColor: colors.surfaceStrong },
  legIcon: { width: 22, alignItems: "center" },
  legDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.border },
  legCopy: { flex: 1, minWidth: 0, gap: 2 },
  legLine: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", gap: spacing.sm },
  fixture: { ...typeScale.identity, color: colors.text, fontWeight: "700", flexShrink: 1 },
  fixtureLost: { color: colors.text },
  // Never shrinks: a long team name truncates instead of wrapping the score.
  score: { ...typeScale.metricCompact, color: colors.text, flexShrink: 0 },
  kickoff: { ...typeScale.metricCompact, color: colors.textMuted, flexShrink: 0 },
  selection: { ...typeScale.bodyCompact, color: colors.textMuted, flexShrink: 1 },
  odds: { ...typeScale.metricCompact, color: colors.text, flexShrink: 0 },
  oddsChange: { flexDirection: "row", alignItems: "center", gap: 2, flexShrink: 0 },
  oddsFirst: { ...typeScale.meta, color: colors.textMuted },
  meta: { ...typeScale.meta, color: colors.textMuted },
  lostText: { color: semantic.negative, fontWeight: "700" }
});
