import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Link, type Href } from "expo-router";
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import type { TotoPrediction } from "@/src/api/schemas";
import { colors, iconSizes, radii, semantic, spacing, typeScale } from "@/src/theme/theme";
import { formatFixtureDateTime } from "@/src/utils/format";
import { couponCells, totoLiveLabel } from "@/src/web/toto-coupon";

type ResultPresentation = (result: TotoPrediction["result"], row?: { actualResult: string | null; live?: TotoPrediction["live"] }) => { color: string; label: string };

/**
 * Phone Toto coupon: the desktop grid's 1/X/2 encoding in one compact row per
 * match (main pick filled, other coverage outlined, settled result ringed),
 * with a result stripe. A row opens the saved selection details.
 */
export function TotoCouponList({ predictions, presentResult, pickHref }: {
  predictions: readonly TotoPrediction[]; presentResult: ResultPresentation; pickHref: (matchNo: number) => Href;
}) {
  const { width, fontScale } = useWindowDimensions();
  const stacked = width / Math.max(1, fontScale) < 310;
  const anyProvisional = predictions.some(prediction => !prediction.actualResult && prediction.live?.provisionalResult);
  return (
    <View>
      <View style={styles.legend}>
        <View style={styles.legendItem}><View style={[styles.legendCell, styles.cellMain]} /><Text style={styles.meta}>Ana tahmin</Text></View>
        <View style={styles.legendItem}><View style={[styles.legendCell, styles.cellCovered]} /><Text style={styles.meta}>Ek seçenek</Text></View>
        <View style={styles.legendItem}><View style={[styles.legendCell, styles.legendActual]} /><Text style={styles.meta}>Gerçekleşen sonuç</Text></View>
        {anyProvisional ? <View style={styles.legendItem}><View style={[styles.legendCell, styles.legendProvisional]} /><Text style={styles.meta}>Geçici sonuç</Text></View> : null}
      </View>
      <Text style={styles.hint}>Seçim gerekçesi için maçı aç.</Text>
      <View style={styles.table}>
        {!stacked ? <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden style={[styles.row, styles.headRow]}>
          <View style={styles.stripe} />
          <Text style={[styles.head, styles.no]}>#</Text>
          <Text style={[styles.head, styles.match]}>Maç</Text>
          {["1", "X", "2"].map(outcome => <Text key={outcome} style={[styles.head, styles.cellColumn]}>{outcome}</Text>)}
          <View style={styles.arrow} />
        </View> : null}
        {predictions.map((prediction, index) => {
          const presentation = presentResult(prediction.result, prediction);
          const score = prediction.homeScore !== null && prediction.awayScore !== null ? `${prediction.homeScore}-${prediction.awayScore}` : null;
          const when = formatFixtureDateTime(prediction.matchDate, prediction.matchTime);
          const live = totoLiveLabel(prediction);
          // A match that has not started has nothing to report yet: fifteen
          // identical "BEKLİYOR" badges only hid the rows that did change.
          const label = prediction.result === "OPEN" && !live?.inPlay ? null : presentation.label;
          return (
            <Link key={prediction.matchNo} href={pickHref(prediction.matchNo)} push asChild>
              <Pressable
                accessibilityHint="Seçim gerekçesini açar"
                accessibilityLabel={`${prediction.matchNo}. ${prediction.matchName}, ${prediction.evidence?.draw ? "kura üçlüsü" : `ana tahmin ${prediction.mainPick}`}, kapsama ${prediction.coverage}, ${presentation.label}${prediction.actualResult ? `, sonuç ${prediction.actualResult}` : ""}${live ? `, ${live.text}` : ""}`}
                accessibilityRole="link"
                style={StyleSheet.flatten([styles.row, styles.matchRow, index % 2 === 1 && styles.zebra])}
              >
                <View style={[styles.stripe, prediction.result !== "OPEN" && { backgroundColor: presentation.color }]} />
                <View style={[styles.matchAndOutcome, stacked && styles.matchAndOutcomeStacked]}>
                  <View style={styles.matchLead}>
                    <Text style={[styles.number, styles.no]}>{prediction.matchNo}</Text>
                    <View style={styles.match}>
                      <Text style={styles.matchName}>{prediction.matchName}</Text>
                      <Text style={[styles.meta, live?.inPlay && styles.liveText]}>{live ? live.text : score ? `Skor ${score}` : when}</Text>
                      {!stacked && label ? <Text style={[styles.outcomeLabel, { color: presentation.color }]}>{label}</Text> : null}
                    </View>
                  </View>
                  <View style={[styles.outcome, stacked && styles.outcomeStacked]}>
                    {stacked && label ? <Text style={[styles.outcomeLabel, { color: presentation.color }]}>{label}</Text> : null}
                    <View style={styles.cells}>
                      {couponCells(prediction).map(cell => (
                        <View key={cell.outcome} style={[styles.ring, cell.actual && styles.ringActual, cell.provisional && styles.ringProvisional]}>
                          <View style={[styles.cell, cell.covered && styles.cellCovered, cell.main && styles.cellMain]}>
                            <Text style={[styles.cellText, cell.main && styles.cellTextMain, !cell.covered && styles.cellTextOff]}>{cell.outcome}</Text>
                          </View>
                        </View>
                      ))}
                    </View>
                  </View>
                </View>
                <MaterialCommunityIcons aria-hidden style={styles.arrow} name="chevron-right" size={iconSizes.inline} color={semantic.intelligence} />
              </Pressable>
            </Link>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  legend: { flexDirection: "row", flexWrap: "wrap", gap: spacing.md, marginBottom: spacing.xs },
  legendItem: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  legendCell: { width: 14, height: 14, borderRadius: 3, borderWidth: 1.5, borderColor: "transparent" },
  legendActual: { borderColor: colors.gold, borderWidth: 2 },
  legendProvisional: { borderColor: colors.gold, borderWidth: 2, borderStyle: "dashed" },
  liveText: { color: semantic.positive },
  hint: { ...typeScale.meta, color: colors.textSubtle, marginBottom: spacing.sm },
  table: { backgroundColor: colors.backgroundElevated, borderColor: colors.borderSoft, borderRadius: radii.lg, borderWidth: 1, marginBottom: spacing.xl, overflow: "hidden" },
  row: { flexDirection: "row", alignItems: "center", gap: 6, minHeight: 48, paddingRight: spacing.sm },
  matchRow: { gap: 0 },
  matchAndOutcome: { flex: 1, minWidth: 0, flexDirection: "row", alignItems: "center", gap: 6, paddingVertical: spacing.xs },
  matchAndOutcomeStacked: { flexDirection: "column", alignItems: "stretch", paddingVertical: spacing.sm },
  matchLead: { flex: 1, minWidth: 0, flexDirection: "row", alignItems: "center", gap: 6, paddingLeft: 6 },
  outcome: { flexDirection: "row", alignItems: "center" },
  outcomeStacked: { flexWrap: "wrap", justifyContent: "space-between", gap: spacing.xs, marginLeft: 34 },
  outcomeLabel: { ...typeScale.meta, fontWeight: "700", flexShrink: 1 },
  cells: { flexDirection: "row", gap: 6 },
  headRow: { minHeight: 32, backgroundColor: colors.background },
  head: { ...typeScale.micro, color: colors.textSubtle, textTransform: "uppercase" },
  zebra: { backgroundColor: `${colors.surface}40` },
  // The result stripe repeats the row's outcome colour at the edge; open rows stay blank.
  stripe: { alignSelf: "stretch", width: 3, backgroundColor: "transparent" },
  no: { width: 22, textAlign: "center" },
  number: { ...typeScale.metricCompact, color: colors.textMuted },
  match: { flex: 1, minWidth: 0 },
  matchName: { ...typeScale.identityCompact, color: colors.text },
  meta: { ...typeScale.meta, color: colors.textSubtle },
  cellColumn: { width: 34, textAlign: "center" },
  ring: { width: 34, height: 32, alignItems: "center", justifyContent: "center", borderRadius: radii.sm + 2, borderWidth: 2, borderColor: "transparent" },
  ringActual: { borderColor: colors.gold },
  // Provisional (live) result: the official ring, dashed, until the official result arrives.
  ringProvisional: { borderColor: colors.gold, borderStyle: "dashed" },
  cell: { width: 26, height: 24, alignItems: "center", justifyContent: "center", borderRadius: radii.sm, borderWidth: 1.5, borderColor: "transparent" },
  cellCovered: { borderColor: semantic.positive },
  cellMain: { backgroundColor: semantic.positive },
  cellText: { ...typeScale.metricCompact, fontSize: 14, lineHeight: 16, color: colors.text },
  cellTextMain: { color: colors.background },
  cellTextOff: { color: colors.textSubtle, opacity: 0.5 },
  arrow: { width: 16, textAlign: "center" }
});
