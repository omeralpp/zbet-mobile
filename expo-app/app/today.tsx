import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { useIsFocused, useRouter } from "expo-router";
import { useState, type ComponentProps } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { dailyCouponWindowQuery, rebuildCohortsReportQuery, totoProgramsQuery } from "@/src/api/queries";
import { TonePill } from "@/src/components/DecisionTicket";
import { SegmentedControl } from "@/src/components/FilterControls";
import { RatingStars } from "@/src/components/RatingStars";
import { Action } from "@/src/components/RebuildEvidencePanel";
import { Screen } from "@/src/components/Screen";
import { EmptyState, LoadingState } from "@/src/components/StateView";
import { useMinuteNow } from "@/src/components/TotoProgramCard";
import { isAtLeast } from "@/src/layout/breakpoints";
import { useBreakpoint } from "@/src/layout/use-breakpoint";
import { colors, interaction, radii, semantic, spacing, typeScale } from "@/src/theme/theme";
import { istanbulDay } from "@/src/utils/rebuild-log";
import { buildTodayFeed, feedSummary, feedTime, filterFeedOutcome, type FeedItem, type FeedKind, type FeedOutcome } from "@/src/utils/today-feed";

/**
 * Bugün neler oldu (owner 2026-12-05, APP_LEVEL_UP_REVIEW P2): today's BTB
 * decisions, Daily Coupons and Toto in one timeline, newest first, each with
 * its current state. The coupon window includes recent coupons whose results
 * were recorded today, including coupons published before today.
 */
const icons: Record<FeedKind, { name: ComponentProps<typeof MaterialCommunityIcons>["name"]; color: string }> = {
  DECISION: { name: "star-four-points-outline", color: semantic.intelligence },
  COUPON: { name: "ticket-outline", color: colors.blue },
  COUPON_RESULT: { name: "ticket-confirmation-outline", color: colors.blue },
  TOTO: { name: "grid", color: colors.textMuted }
};
const filters = [
  { id: "ALL", label: "Tümü" }, { id: "DECISION", label: "Super" },
  { id: "COUPON", label: "Kuponlar" }, { id: "TOTO", label: "Toto" }
] as const;
type FeedFilter = (typeof filters)[number]["id"];
const outcomes = [{ id: "ALL", label: "Tüm sonuçlar" }, { id: "HIT", label: "Tutan" }, { id: "MISS", label: "Yatan" }] as const;

export default function TodayScreen() {
  const router = useRouter();
  const focused = useIsFocused();
  const [filter, setFilter] = useState<FeedFilter>("ALL");
  const [outcome, setOutcome] = useState<"ALL" | FeedOutcome>("ALL");
  const wide = isAtLeast(useBreakpoint(), "wide");
  const today = istanbulDay(useMinuteNow());
  const report = useQuery(rebuildCohortsReportQuery);
  const coupons = useQuery(dailyCouponWindowQuery(today, 7, focused));
  const programs = useQuery(totoProgramsQuery);
  const items = buildTodayFeed({ today, report: report.data, coupons: coupons.data?.entries, programs: programs.data });
  const loading = !items.length && (report.isPending || coupons.isPending || programs.isPending);
  const fetching = report.isFetching || coupons.isFetching || programs.isFetching;
  const category = items.filter((item) => filter === "ALL" || item.kind === filter || (filter === "COUPON" && item.kind === "COUPON_RESULT"));
  const visible = filterFeedOutcome(category, outcome);
  const summary = feedSummary(items);
  const missing = [report.isError || report.data?.availability === "UNAVAILABLE" ? "kararlar" : null,
    coupons.isError || coupons.data?.unavailableDays.length ? "kuponlar" : null,
    programs.isError ? "Toto" : null].filter(Boolean);
  const summaryParts = [
    report.data?.availability === "AVAILABLE" && `${summary.decisions} karar · ${summary.wins} tuttu · ${summary.losses} tutmadı · ${summary.pending} bekliyor`,
    summary.coupons > 0 && `${summary.coupons} kupon yayımlandı`,
    summary.couponResults > 0 && `${summary.couponResults} kupon sonucu`
  ].filter(Boolean);
  const refresh = () => {
    if (!fetching) void Promise.all([report.refetch(), coupons.refetch(), programs.refetch()]);
  };
  return (
    <Screen action={<Action busy={fetching} icon="refresh" onPress={refresh} title="Yenile" />} edgeSwipeBack onEdgeSwipeBack={() => {
      if (router.canGoBack()) router.back();
      else router.replace("/");
    }} title="Bugün neler oldu" wide={wide}>
      {loading ? <LoadingState label="Bugünün akışı yükleniyor" /> : (
        <View style={styles.page}>
          <SegmentedControl fill={!wide} label="Akış türü" onChange={setFilter} options={filters} value={filter} wrap />
          <SegmentedControl fill={!wide} label="Maç sonucu" onChange={setOutcome} options={outcomes} value={outcome} wrap />
          {summaryParts.length ? <Text accessibilityLiveRegion="polite" style={styles.summary}>{summaryParts.join(" · ")}</Text> : null}
          {missing.length ? <Text accessibilityLiveRegion="polite" style={styles.caption}>Verisi eksik olanlar: {missing.join(", ")}.</Text> : null}
          {visible.length ? (
            <View style={[styles.panel, wide && styles.panelWide]}>
              {visible.map((item, index) => <Row key={item.id} first={index === 0} item={item} showMatches={outcome !== "ALL"} />)}
            </View>
          ) : missing.length ? <EmptyState message="Yenile ile kaynakları yeniden kontrol edebilirsin." title="Bu görünümde doğrulanmış kayıt yok" />
            : items.length ? <EmptyState message="Diğer kayıtları görmek için filtreleri değiştirebilirsin." title="Bu filtrede kayıt yok" />
              : <EmptyState message="Kararlar, kupon sonuçları ve Toto değişiklikleri burada görünür." title="Bugün henüz kayıt yok" />}
        </View>
      )}
    </Screen>
  );
}

function Row({ item, first, showMatches }: { item: FeedItem; first: boolean; showMatches: boolean }) {
  const router = useRouter();
  const [expanded, setExpanded] = useState(false);
  const icon = icons[item.kind];
  const matches = item.matches ?? [];
  const hits = matches.filter((match) => match.outcome === "HIT").length;
  const misses = matches.length - hits;
  return (
    <View style={!first && styles.rowDivider}>
      <Pressable accessibilityLabel={`${feedTime(item.at)}, ${item.title}, ${item.detail}${item.stars ? `, ${item.stars} yıldız` : ""}${item.status ? `, ${item.status.label}` : ""}`}
        accessibilityRole="link" onPress={() => router.push(item.href as never)}
        style={({ hovered, pressed }) => [styles.row, hovered && styles.hovered, pressed && styles.pressed]}>
        <Text style={styles.time}>{feedTime(item.at)}</Text>
        <View style={styles.icon}><MaterialCommunityIcons aria-hidden color={icon.color} name={icon.name} size={18} /></View>
        <View style={styles.copy}>
          <Text numberOfLines={2} style={styles.title}>{item.title}</Text>
          <Text numberOfLines={2} style={styles.caption}>{item.detail}</Text>
          {item.stars ? <RatingStars rating={item.stars} size={12} /> : null}
        </View>
        {item.status ? <TonePill label={item.status.label} tone={item.status.tone} /> : null}
      </Pressable>
      {matches.length ? (
        <View style={styles.results}>
          {!showMatches ? <Pressable accessibilityLabel={`${item.title}, maç sonuçları, ${hits} tuttu, ${misses} yattı`} accessibilityRole="button"
            accessibilityState={{ expanded }} aria-expanded={expanded} onPress={() => setExpanded(!expanded)}
            style={({ hovered, pressed }) => [styles.resultsToggle, hovered && styles.hovered, pressed && styles.pressed]}>
            <Text style={styles.caption}>{hits} tuttu · {misses} yattı</Text>
            <MaterialCommunityIcons aria-hidden color={colors.textMuted} name={expanded ? "chevron-up" : "chevron-down"} size={18} />
          </Pressable> : null}
          {expanded || showMatches ? matches.map((match) => (
            <View key={match.id} style={styles.matchRow}>
              <View style={styles.copy}>
                <Text style={styles.title}>{match.title}</Text>
                <Text style={styles.caption}>{match.detail}</Text>
              </View>
              <TonePill label={match.label} tone={match.outcome === "HIT" ? "positive" : "negative"} />
            </View>
          )) : null}
        </View>
      ) : null}
    </View>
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
  title: { ...typeScale.identityCompact, color: colors.text },
  results: { paddingHorizontal: spacing.lg, paddingBottom: spacing.sm },
  resultsToggle: { flexDirection: "row", alignItems: "center", gap: spacing.xs, minHeight: interaction.minTouchTarget, alignSelf: "flex-start" },
  matchRow: { flexDirection: "row", alignItems: "center", gap: spacing.md, minHeight: interaction.minTouchTarget,
    paddingVertical: spacing.sm, borderTopWidth: 1, borderTopColor: colors.borderSoft }
});
