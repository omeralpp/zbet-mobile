import { useState } from "react";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { Platform, StyleSheet, Text, View } from "react-native";
import { dailyCouponLatestOddsQuery, dailyCouponMatchStatesQuery, dailyCouponsQuery } from "@/src/api/queries";
import { colors, iconSizes, radii, semantic, spacing, typeScale } from "@/src/theme/theme";
import { istanbulDay } from "@/src/utils/rebuild-log";
import { CouponTicket } from "./CouponTicket";
import { currentCouponMatchKeys, latestOddsMap, liveLegStates, sortedTiers, summarizeCoupons } from "./daily-coupon-view";
import { Action } from "./RebuildEvidencePanel";
import { SectionHeader } from "./SectionHeader";
import { SurfaceMaterial } from "./SurfaceMaterial";

function Notice({ icon, title, message, onRetry }: { icon: "progress-clock" | "cloud-alert-outline"; title: string; message: string; onRetry?: () => void }) {
  return (
    <View accessibilityLiveRegion="polite" style={styles.notice}>
      <SurfaceMaterial radius={radii.lg} />
      <MaterialCommunityIcons color={icon === "cloud-alert-outline" ? semantic.warning : semantic.intelligence} name={icon} size={iconSizes.control} />
      <View style={styles.noticeCopy}>
        <Text style={styles.noticeTitle}>{title}</Text>
        <Text style={styles.noticeText}>{message}</Text>
        {onRetry ? <Action icon="refresh" onPress={onRetry} title="Tekrar dene" /> : null}
      </View>
    </View>
  );
}

/**
 * Özet · Günlük kuponlar (owner direction 2026-11-17): today's three coupons
 * where the day starts, each match with its live or final score and a tap
 * through to the match. History and results live in Karar günlüğü.
 */
export function DailyCouponsOverview({ active, now }: { active: boolean; now: number }) {
  const router = useRouter();
  const [contentWidth, setContentWidth] = useState(0);
  const wide = Platform.OS === "web" && contentWidth >= 660;
  const today = istanbulDay(now);
  const query = useQuery({ ...dailyCouponsQuery(today, true), refetchInterval: active ? 30_000 : false });
  // A failed background refresh keeps the day's last verified list: the 11.00
  // bulletin does not change, and the next refresh retries on its own.
  const day = query.data;
  const tiers = day?.status === "AVAILABLE" ? sortedTiers(day) : [];
  const entries = tiers.flatMap((tier) => tier.status === "AVAILABLE" ? [{ day: today, tier }] : []);
  const matchQuery = useQuery(dailyCouponMatchStatesQuery(currentCouponMatchKeys(entries, today), active));
  const live = liveLegStates(matchQuery.isError ? undefined : matchQuery.data);
  // Latest Bilyoner prices while any of today's coupons is still open (owner 2026-12-02).
  const anyOpen = entries.some(({ tier }) => tier.settlement === "PENDING" && now < Math.min(...tier.legs.map((leg) => Date.parse(leg.kickoffAt))));
  const oddsQuery = useQuery(dailyCouponLatestOddsQuery(active && anyOpen));
  const latestOdds = latestOddsMap(oddsQuery.isError ? undefined : oddsQuery.data);
  const summary = summarizeCoupons(entries);
  const demo = day?.status === "AVAILABLE" && day.publication.mode === "DEMO";
  const caption = day?.status === "AVAILABLE"
    ? [demo ? "Örnek veri · gerçek kupon değil" : "Bugünün 11.00 bülteni",
      summary.coupons ? [summary.wins ? `${summary.wins} kupon kazandı` : null, summary.losses ? `${summary.losses} kupon kaybetti` : null,
        summary.pending ? `${summary.pending} kupon bekliyor` : null].filter(Boolean).join(" · ") : null].filter(Boolean).join(" · ")
    : "Banko, Dengeli ve Riskli kupon";

  return (
    <View onLayout={({ nativeEvent }) => setContentWidth(nativeEvent.layout.width)} style={styles.module}>
      <SectionHeader
        actionLabel="Kupon geçmişi"
        caption={caption}
        icon="ticket"
        onAction={() => router.push({ pathname: "/super", params: { view: "COUPONS" } } as never)}
        title="Günlük kuponlar"
      />
      {query.isPending ? <Notice icon="progress-clock" message="Bugünün kupon yayını kontrol ediliyor." title="Kuponlar yükleniyor" /> : null}
      {(query.isError && !query.data) || day?.status === "UNAVAILABLE" ? (
        <Notice icon="cloud-alert-outline" message="Bugünün kupon yayını doğrulanamadı. Geçmiş sonuçlar Karar günlüğünde." onRetry={() => { void query.refetch(); }} title="Kuponlar şu an alınamadı" />
      ) : null}
      {day?.status === "AWAITING_PUBLICATION" ? (
        <Notice icon="progress-clock" message="Kuponlar Türkiye saatiyle 11.00 bülteninden sonra burada görünür." title="Bugünün kuponları hazırlanıyor" />
      ) : null}
      {tiers.length ? (
        <View style={[styles.tiers, wide && styles.row]}>
          {tiers.map((tier) => (
            <CouponTicket collapsible compact={wide} day={today} key={`${today}:${tier.tier}`} latestOdds={latestOdds} live={live}
              now={now} showMatchProgress tier={tier} />
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  module: { gap: spacing.sm, width: "100%" },
  row: { flexDirection: "row", alignItems: "flex-start" },
  tiers: { gap: spacing.sm },
  notice: { flexDirection: "row", gap: spacing.md, padding: spacing.lg, borderRadius: radii.lg, borderWidth: 1, borderColor: colors.borderSoft, overflow: "hidden" },
  noticeCopy: { flex: 1, gap: spacing.xs },
  noticeTitle: { ...typeScale.body, color: colors.text, fontWeight: "700" },
  noticeText: { ...typeScale.bodyCompact, color: colors.textMuted }
});
