import { memo, useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";
import type { RebuildPressureHistory } from "@/src/api/rebuild-statistics-schemas";
import { colors, radii, spacing, typeScale } from "@/src/theme/theme";
import { observedPressureTotals } from "@/src/utils/pressure-totals";
import { SurfaceMaterial } from "./SurfaceMaterial";

const points = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 1 });

export const PressureTotalsChart = memo(function PressureTotalsChart({ history, elapsed, homeTeam, awayTeam, loading, failed, notStarted }: {
  history: RebuildPressureHistory | undefined;
  elapsed: number | undefined;
  homeTeam: string;
  awayTeam: string;
  loading: boolean;
  failed: boolean;
  notStarted: boolean;
}) {
  const values = useMemo(() => observedPressureTotals(notStarted ? undefined : history, elapsed), [history, elapsed, notStarted]);
  const max = Math.max(values.total.home, values.total.away);
  const rows = [["İlk yarı toplamı", values.first], ["İkinci yarı toplamı", values.second], ["Maç geneli", values.total]] as const;
  return (
    <View style={styles.card}>
      <SurfaceMaterial radius={radii.lg} />
      <View style={styles.legend}>
        <Text style={[styles.team, { color: colors.blue }]}>{homeTeam}</Text>
        <Text style={[styles.team, styles.right, { color: colors.orange }]}>{awayTeam}</Text>
      </View>
      {rows.map(([label, value]) => (
        <View key={label} style={styles.period}>
          <View style={styles.periodHead}>
            <Text style={styles.label}>{label}</Text>
            <Text style={styles.meta}>{value.seconds ? `${points.format(value.seconds / 60)} dk ölçüm` : "Ölçüm yok"}</Text>
          </View>
          {value.seconds ? <View style={styles.chart} accessible accessibilityLabel={`${label}, ${homeTeam} ${points.format(value.home)}, ${awayTeam} ${points.format(value.away)} baskı birimi`}>
            <View style={styles.barSide}>
              <Text style={[styles.value, { color: colors.blue }]}>{points.format(value.home)}</Text>
              <View style={[styles.track, styles.alignRight]}><View style={[styles.fill, { width: `${max ? 100 * value.home / max : 0}%`, backgroundColor: colors.blue }]} /></View>
            </View>
            <View style={styles.barSide}>
              <View style={styles.track}><View style={[styles.fill, { width: `${max ? 100 * value.away / max : 0}%`, backgroundColor: colors.orange }]} /></View>
              <Text style={[styles.value, { color: colors.orange }]}>{points.format(value.away)}</Text>
            </View>
          </View> : null}
        </View>
      ))}
      <Text style={styles.meta}>{failed ? (values.total.seconds ? "Yenileme başarısız. Son ölçümler gösteriliyor." : "Baskı ölçümleri alınamadı.")
        : loading && !values.total.seconds ? "Baskı ölçümleri yükleniyor…" : notStarted ? "Ölçümler maç başladıktan sonra görünür."
          : "Ağırlıklı baskı birimi · Toplamlara yalnızca ölçülen aralıklar girer."}</Text>
    </View>
  );
});

const styles = StyleSheet.create({
  card: { gap: spacing.sm, padding: spacing.md, borderRadius: radii.lg, borderWidth: 1, borderColor: colors.borderSoft, overflow: "hidden" },
  legend: { flexDirection: "row", gap: spacing.md },
  team: { ...typeScale.bodyCompact, flex: 1, fontWeight: "700" },
  right: { textAlign: "right" },
  period: { paddingTop: spacing.sm, gap: spacing.xs, borderTopWidth: 1, borderTopColor: colors.borderSoft },
  periodHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", flexWrap: "wrap", gap: spacing.xs },
  label: { ...typeScale.bodyCompact, color: colors.text, fontWeight: "700" },
  meta: { ...typeScale.meta, color: colors.textMuted },
  chart: { flexDirection: "row", gap: spacing.xs, alignItems: "center" },
  barSide: { flexDirection: "row", alignItems: "center", gap: spacing.xs, flex: 1, minWidth: 0 },
  track: { height: 7, flex: 1, backgroundColor: colors.surfaceStrong, borderRadius: radii.round, overflow: "hidden" },
  alignRight: { alignItems: "flex-end" },
  fill: { height: "100%", borderRadius: radii.round },
  value: { ...typeScale.label, fontWeight: "700", fontVariant: ["tabular-nums"] }
});
