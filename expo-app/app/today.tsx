import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import type { ComponentProps } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { dailyCouponsQuery, rebuildCohortsReportQuery, totoProgramsQuery } from "@/src/api/queries";
import { TonePill } from "@/src/components/DecisionTicket";
import { RatingStars } from "@/src/components/RatingStars";
import { Screen } from "@/src/components/Screen";
import { EmptyState, LoadingState } from "@/src/components/StateView";
import { useMinuteNow } from "@/src/components/TotoProgramCard";
import { isAtLeast } from "@/src/layout/breakpoints";
import { useBreakpoint } from "@/src/layout/use-breakpoint";
import { colors, interaction, radii, semantic, spacing, typeScale } from "@/src/theme/theme";
import { istanbulDay } from "@/src/utils/rebuild-log";
import { buildTodayFeed, feedSummary, feedTime, type FeedItem, type FeedKind } from "@/src/utils/today-feed";

/**
 * Bugün neler oldu (owner 2026-12-05, APP_LEVEL_UP_REVIEW P2): today's BTB
 * decisions, Daily Coupons and Toto in one timeline, newest first, each with
 * its current state. It reads what Özet already reads, so it adds no BFF
 * load; on the web, which has no push, it is where today's news waits.
 */
const icons: Record<FeedKind, { name: ComponentProps<typeof MaterialCommunityIcons>["name"]; color: string }> = {
  DECISION: { name: "star-four-points-outline", color: semantic.intelligence },
  COUPON: { name: "ticket-outline", color: colors.blue },
  COUPON_RESULT: { name: "ticket-confirmation-outline", color: colors.blue },
  TOTO: { name: "grid", color: colors.textMuted }
};

export default function TodayScreen() {
  const router = useRouter();
  const wide = isAtLeast(useBreakpoint(), "wide");
  const today = istanbulDay(useMinuteNow());
  const report = useQuery(rebuildCohortsReportQuery);
  const coupons = useQuery(dailyCouponsQuery(today, true));
  const programs = useQuery(totoProgramsQuery);
  const loading = report.isPending && coupons.isPending && programs.isPending;
  const items = buildTodayFeed({ today, report: report.data, coupons: coupons.data, programs: programs.data });
  const summary = feedSummary(items);
  const missing = [report.isError || report.data?.availability === "UNAVAILABLE" ? "kararlar" : null, coupons.isError ? "kuponlar" : null,
    programs.isError ? "Toto" : null].filter(Boolean);
  return (
    <Screen edgeSwipeBack onEdgeSwipeBack={() => {
      if (router.canGoBack()) router.back();
      else router.replace("/");
    }} title="Bugün neler oldu" subtitle="Bugünün kararları, kuponları ve Toto'su; en yenisi üstte." wide={wide}>
      {loading ? <LoadingState label="Bugünün akışı yükleniyor" /> : (
        <View style={styles.page}>
          <Text accessibilityLiveRegion="polite" style={styles.summary}>
            {summary.decisions ? `${summary.decisions} karar · ${summary.wins} tuttu · ${summary.losses} tutmadı · ${summary.pending} bekliyor` : "Bugün henüz karar yok"}
            {summary.coupons ? ` · ${summary.coupons} kupon` : ""}
          </Text>
          {missing.length ? <Text style={styles.caption}>Şu an okunamayanlar: {missing.join(", ")}. Akış kendiliğinden yenilenir.</Text> : null}
          {items.length ? (
            <View style={[styles.panel, wide && styles.panelWide]}>
              {items.map((item, index) => <Row key={item.id} first={index === 0} item={item} />)}
            </View>
          ) : <EmptyState message="Karar, kupon ya da Toto değişikliği olduğunda burada görünür." title="Bugün henüz bir şey olmadı" />}
        </View>
      )}
    </Screen>
  );
}

function Row({ item, first }: { item: FeedItem; first: boolean }) {
  const router = useRouter();
  const icon = icons[item.kind];
  return (
    <Pressable accessibilityLabel={`${feedTime(item.at)}, ${item.title}, ${item.detail}${item.stars ? `, ${item.stars} yıldız` : ""}${item.status ? `, ${item.status.label}` : ""}`}
      accessibilityRole="link" onPress={() => router.push(item.href as never)}
      style={({ hovered, pressed }) => [styles.row, !first && styles.rowDivider, hovered && styles.hovered, pressed && styles.pressed]}>
      <Text style={styles.time}>{feedTime(item.at)}</Text>
      <View style={styles.icon}><MaterialCommunityIcons aria-hidden color={icon.color} name={icon.name} size={18} /></View>
      <View style={styles.copy}>
        <Text numberOfLines={2} style={styles.title}>{item.title}</Text>
        <Text numberOfLines={2} style={styles.caption}>{item.detail}</Text>
        {item.stars ? <RatingStars rating={item.stars} size={12} /> : null}
      </View>
      {item.status ? <TonePill label={item.status.label} tone={item.status.tone} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  page: { gap: spacing.md },
  summary: { ...typeScale.bodyCompact, color: colors.text, fontWeight: "700" },
  caption: { ...typeScale.meta, color: colors.textMuted },
  panel: { borderRadius: radii.lg, borderWidth: 1, borderColor: colors.borderSoft, backgroundColor: colors.surface, overflow: "hidden" },
  panelWide: { maxWidth: 880 },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.md, minHeight: interaction.minTouchTarget, paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  rowDivider: { borderTopWidth: 1, borderTopColor: colors.borderSoft },
  hovered: { backgroundColor: colors.surfaceStrong },
  pressed: { opacity: 0.78 },
  time: { ...typeScale.metricCompact, color: colors.textMuted, width: 48, fontVariant: ["tabular-nums"] },
  icon: { width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center", backgroundColor: colors.surfaceStrong },
  copy: { flex: 1, minWidth: 0, gap: 2 },
  title: { ...typeScale.identityCompact, color: colors.text }
});
