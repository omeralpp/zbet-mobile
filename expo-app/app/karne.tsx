import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { dailyCouponWindowQuery, rebuildSeriesQuery, totoProgramsQuery } from "@/src/api/queries";
import { isSeriesPreparing, type RebuildSeriesAvailable } from "@/src/api/rebuild-schemas";
import { couponEntries, filterCoupons, summarizeCoupons, tierNames, tierOrder } from "@/src/components/daily-coupon-view";
import { JinxWeeklyMemo } from "@/src/components/JinxInsights";
import { KarneCurve } from "@/src/components/KarneCurve";
import { LogOutcomeSummary } from "@/src/components/LogOutcomeSummary";
import { RatingStars } from "@/src/components/RatingStars";
import { Screen } from "@/src/components/Screen";
import { useMinuteNow } from "@/src/components/TotoProgramCard";
import { ErrorState, LoadingState } from "@/src/components/StateView";
import { isAtLeast } from "@/src/layout/breakpoints";
import { useBreakpoint } from "@/src/layout/use-breakpoint";
import { colors, radii, semantic, spacing, typeScale } from "@/src/theme/theme";
import { formatSelection } from "@/src/utils/format";
import { KARNE_MIN_SAMPLE, cumulativeSeries, curveSummary, percent, shortDay, signedUnits, starRows, starVerdictText, totoRows } from "@/src/utils/karne";
import { formatRatio } from "@/src/utils/rebuild-display";
import { istanbulDay } from "@/src/utils/rebuild-log";

/**
 * Karne (owner 2026-12-05, APP_LEVEL_UP_REVIEW P1): "is BTB working, and is
 * it getting better?" in one place, since the RB1 regime started. Every
 * figure is the BFF's, at one hypothetical unit per decision; the interval
 * and the pilot caveat are always shown. Display only: no threshold, weight
 * or promotion reads from it.
 */
export default function KarneScreen() {
  const router = useRouter();
  const wide = isAtLeast(useBreakpoint(), "wide");
  const series = useQuery(rebuildSeriesQuery);
  return (
    <Screen edgeSwipeBack onEdgeSwipeBack={() => {
      if (router.canGoBack()) router.back();
      else router.replace("/");
    }} title="Karne" subtitle="RB1 modeli başladığından beri; her karar bir varsayımsal birimle." wide={wide}>
      {series.data?.availability === "AVAILABLE" ? <Report data={series.data} wide={wide} />
        : isSeriesPreparing(series.data) ? <LoadingState label="Karne hazırlanıyor: model başladığından beri her gün tek tek doğrulanıyor" />
        : series.data ? <ErrorState error={new Error("Karne şu an doğrulanamadı.")} onRetry={() => { void series.refetch(); }} />
          : series.isError ? <ErrorState error={series.error} onRetry={() => { void series.refetch(); }} />
            : <LoadingState label="Karne yükleniyor" />}
    </Screen>
  );
}

function Report({ data, wide }: { data: RebuildSeriesAvailable; wide: boolean }) {
  const points = cumulativeSeries(data.days);
  const summary = curveSummary(points);
  const overall = data.overall;
  const interval = overall.uncertainty;
  return (
    <View style={styles.page}>
      <LogOutcomeSummary counts={overall} hitRate={formatRatio(overall.hitRate)} net={overall.net} netLabel="Net birim" roi={formatRatio(overall.roi)} wide={wide} />
      <Text style={styles.caption}>
        {data.from ? `${shortDay(data.from)} - ${shortDay(data.through)}, İstanbul günleri. ` : ""}
        {interval ? `Birim başına getirinin %95 aralığı ${formatRatio(interval.lower)} ile ${formatRatio(interval.upper)} arası. ` : ""}
        Pilot dönemi: bu sonuçlar bir gözlem; kalibrasyon ya da kazanç kanıtı değil.
      </Text>

      {/* The week Jinx summed up on Özet, here in full. */}
      <JinxWeeklyMemo karneLink={false} />

      <View style={[styles.columns, wide && styles.columnsWide]}>
        <View style={[styles.column, wide && styles.columnWide]}>
          <Text accessibilityRole="header" aria-level={2} style={styles.sectionTitle}>Birikimli net</Text>
          <View style={[styles.panel, styles.pad]}>
            <KarneCurve points={points} />
            <Text style={styles.caption}>
              {summary.bestDay ? `En iyi gün ${shortDay(summary.bestDay.day)} (${signedUnits(summary.bestDay.net)}), ` : ""}
              {summary.worstDay ? `en zayıf gün ${shortDay(summary.worstDay.day)} (${signedUnits(summary.worstDay.net)}). ` : ""}
              Kesikli çizgi başlangıç seviyesidir.
            </Text>
          </View>
        </View>
        <View style={[styles.column, wide && styles.columnWide]}>
          <Text accessibilityRole="header" aria-level={2} style={styles.sectionTitle}>Yıldız sözünü tutuyor mu?</Text>
          <Text style={styles.caption}>Her yıldız seviyesinin tutma payı, aldığı oranların ima ettiği olasılığın yanında.</Text>
          <StarPanel byStar={data.byStar} />
        </View>
      </View>

      <View style={[styles.columns, wide && styles.columnsWide]}>
        <View style={[styles.column, wide && styles.columnWide]}>
          <Text accessibilityRole="header" aria-level={2} style={styles.sectionTitle}>Pazarlar</Text>
          <MarketPanel byMarket={data.byMarket} />
        </View>
        <View style={[styles.column, wide && styles.columnWide]}>
          <CouponPanel />
          <TotoPanel />
        </View>
      </View>
    </View>
  );
}

function Bar({ value, color, label }: { value: number | null; color: string; label: string }) {
  return (
    <View accessible={false} style={styles.barRow}>
      <Text style={styles.barLabel}>{label}</Text>
      <View style={styles.track}><View style={[styles.fill, { width: `${Math.round((value ?? 0) * 100)}%`, backgroundColor: color }]} /></View>
      <Text style={styles.barValue}>{percent(value)}</Text>
    </View>
  );
}

function StarPanel({ byStar }: { byStar: RebuildSeriesAvailable["byStar"] }) {
  return (
    <View style={styles.panel}>
      {starRows(byStar).map((row, index) => (
        <View key={row.stars} accessible accessibilityLabel={`${row.stars} yıldız: ${row.settled} sonuçlanan karar, tutma ${percent(row.hitRate)}, oranların ima ettiği ${percent(row.implied)}. ${starVerdictText[row.verdict]}.`}
          style={[styles.starRow, index > 0 && styles.rowDivider, row.verdict === "THIN" || row.verdict === "NONE" ? styles.thin : null]}>
          <View style={styles.starHead}>
            <RatingStars rating={row.stars} size={13} />
            <Text style={styles.count}>{row.settled} karar</Text>
          </View>
          <Bar color={semantic.intelligence} label="Tuttu" value={row.hitRate} />
          <Bar color={colors.textSubtle} label="Oranlar" value={row.implied} />
          <Text style={[styles.verdict, row.verdict === "ABOVE" && { color: semantic.positive }, row.verdict === "BELOW" && { color: semantic.negative }]}>
            {starVerdictText[row.verdict]}{row.verdict === "THIN" ? ` · en az ${KARNE_MIN_SAMPLE} karar gerekir` : ""}
          </Text>
        </View>
      ))}
    </View>
  );
}

function MarketPanel({ byMarket }: { byMarket: RebuildSeriesAvailable["byMarket"] }) {
  const rows = byMarket.filter((m) => m.recommendations > 0).slice(0, 10);
  return (
    <View style={styles.panel}>
      {rows.length ? rows.map((m, index) => (
        <View key={m.market} style={[styles.row, index > 0 && styles.rowDivider, m.settled < KARNE_MIN_SAMPLE && styles.thin]}>
          <View style={styles.rowCopy}>
            <Text numberOfLines={2} style={styles.rowTitle}>{formatSelection(m.market)}</Text>
            <Text style={styles.caption}>{m.settled} sonuçlanan · tutma {percent(m.hitRate)}{m.settled < KARNE_MIN_SAMPLE ? " · az veri" : ""}</Text>
          </View>
          <Text style={[styles.net, { color: Number(m.net) >= 0 ? semantic.positive : semantic.negative }]}>{signedUnits(Number(m.net))}</Text>
        </View>
      )) : <Text style={[styles.caption, styles.pad]}>Henüz sonuçlanan karar yok.</Text>}
    </View>
  );
}

function CouponPanel() {
  const today = istanbulDay(useMinuteNow());
  const window = useQuery(dailyCouponWindowQuery(today, 30, true));
  if (!window.data) return null;
  const entries = couponEntries(window.data.entries);
  return (
    <>
      <Text accessibilityRole="header" aria-level={2} style={styles.sectionTitle}>Günlük kuponlar · son 30 gün</Text>
      <View style={styles.panel}>
        {tierOrder.map((tier, index) => {
          const s = summarizeCoupons(filterCoupons(entries, tier, "ALL"));
          return (
            <View key={tier} style={[styles.row, index > 0 && styles.rowDivider]}>
              <View style={styles.rowCopy}>
                <Text style={styles.rowTitle}>{tierNames[tier]}</Text>
                <Text style={styles.caption}>{s.wins} tuttu · {s.losses} tutmadı{s.pending ? ` · ${s.pending} bekliyor` : ""}</Text>
              </View>
              <Text style={[styles.net, { color: s.net >= 0 ? semantic.positive : semantic.negative }]}>{signedUnits(s.net)}</Text>
            </View>
          );
        })}
      </View>
    </>
  );
}

function TotoPanel() {
  const programs = useQuery(totoProgramsQuery);
  const rows = totoRows(programs.data ?? []).slice(-8);
  if (!rows.length) return null;
  return (
    <>
      <Text accessibilityRole="header" aria-level={2} style={styles.sectionTitle}>Spor Toto</Text>
      <View style={styles.panel}>
        {rows.map((row, index) => (
          <View key={row.gcNo} accessible accessibilityLabel={`${row.label}: ana tahmin ${row.mainHits} / ${row.matches}${row.coverageHits !== null ? `, kapsam ${row.coverageHits}` : ""}`}
            style={[styles.row, index > 0 && styles.rowDivider]}>
            <Text style={[styles.rowTitle, styles.totoLabel]}>{row.label}</Text>
            <View style={styles.totoBars}>
              <View style={styles.track}><View style={[styles.fill, { width: `${(row.coverageHits ?? 0) / Math.max(1, row.matches) * 100}%`, backgroundColor: colors.border }]} />
                <View style={[styles.fill, styles.overlay, { width: `${row.mainHits / Math.max(1, row.matches) * 100}%`, backgroundColor: semantic.intelligence }]} /></View>
            </View>
            <Text style={styles.count}>{row.mainHits} ana{row.coverageHits !== null ? ` · ${row.coverageHits} kapsam` : ""} / {row.matches}</Text>
          </View>
        ))}
      </View>
      <Text style={styles.caption}>Koyu çubuk ana tahmin, açık çubuk kolonların kapsadığı isabet.</Text>
    </>
  );
}

const styles = StyleSheet.create({
  page: { gap: spacing.md },
  columns: { gap: spacing.lg },
  columnsWide: { flexDirection: "row", alignItems: "flex-start" },
  // Only the wide columns flex (see app/ai.tsx): a flex: 1 column in the
  // vertical scroll content can shrink under its rows.
  column: { minWidth: 0, gap: spacing.sm },
  columnWide: { flex: 1 },
  sectionTitle: { ...typeScale.moduleTitle, color: colors.text, marginTop: spacing.sm },
  caption: { ...typeScale.meta, color: colors.textMuted },
  panel: { borderRadius: radii.lg, borderWidth: 1, borderColor: colors.borderSoft, backgroundColor: colors.surface, overflow: "hidden" },
  pad: { padding: spacing.lg, gap: spacing.sm },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  rowDivider: { borderTopWidth: 1, borderTopColor: colors.borderSoft },
  rowCopy: { flex: 1, minWidth: 0, gap: 2 },
  rowTitle: { ...typeScale.identityCompact, color: colors.text },
  net: { ...typeScale.metricCompact, minWidth: 56, textAlign: "right", fontVariant: ["tabular-nums"] },
  count: { ...typeScale.meta, color: colors.textMuted, fontVariant: ["tabular-nums"] },
  thin: { opacity: 0.6 },
  starRow: { paddingHorizontal: spacing.lg, paddingVertical: spacing.md, gap: 6 },
  starHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  verdict: { ...typeScale.meta, color: colors.textMuted, fontWeight: "700" },
  barRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  barLabel: { ...typeScale.meta, color: colors.textMuted, width: 56 },
  barValue: { ...typeScale.meta, color: colors.text, width: 40, textAlign: "right", fontVariant: ["tabular-nums"] },
  track: { flex: 1, height: 8, borderRadius: 4, backgroundColor: colors.surfaceStrong, overflow: "hidden" },
  fill: { height: 8, borderRadius: 4 },
  overlay: { position: "absolute", left: 0, top: 0 },
  totoLabel: { width: 104 },
  totoBars: { flex: 1, minWidth: 0 }
});
