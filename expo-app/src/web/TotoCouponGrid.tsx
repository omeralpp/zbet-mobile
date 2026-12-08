import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Link, type Href } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { TotoPrediction } from "@/src/api/schemas";
import { colors, iconSizes, radii, semantic, spacing, typeScale } from "@/src/theme/theme";
import { formatFixtureDateTime } from "@/src/utils/format";
import { couponCells, couponWidth, totoLiveLabel } from "./toto-coupon";

type ResultPresentation = (result: TotoPrediction["result"], row?: { actualResult: string | null; live?: TotoPrediction["live"] }) => { color: string; label: string };
const modelPoints = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 1 });

/**
 * Desktop Toto coupon (platform exception: wide web layout of the phone's
 * prediction list). One row per match with the 1/X/2 cells as they sit on a
 * real coupon: the main pick filled, other covered outcomes outlined, and the
 * settled result ringed. The match title opens its published selection.
 */
export function TotoCouponGrid({
  predictions,
  presentResult,
  pickHref
}: {
  predictions: readonly TotoPrediction[];
  presentResult: ResultPresentation;
  pickHref: (matchNo: number) => Href;
}) {
  const anyProvisional = predictions.some((prediction) => !prediction.actualResult && prediction.live?.provisionalResult);
  return (
    <View>
      <View style={styles.legend}>
        <View style={styles.legendItem}><View style={[styles.legendCell, styles.cellMain]} /><Text style={styles.meta}>Ana tahmin</Text></View>
        <View style={styles.legendItem}><View style={[styles.legendCell, styles.cellCovered]} /><Text style={styles.meta}>Ek seçenek</Text></View>
        <View style={styles.legendItem}><View style={[styles.legendCell, styles.cellActual]} /><Text style={styles.meta}>Gerçekleşen sonuç</Text></View>
        {anyProvisional ? <View style={styles.legendItem}><View style={[styles.legendCell, styles.cellProvisional]} /><Text style={styles.meta}>Geçici sonuç (resmî değil)</Text></View> : null}
      </View>
      <Text style={styles.meta}>Seçim gerekçesi için maç adını aç.</Text>
    <View role="table" aria-label="Toto kuponu" style={styles.table}>
      <View role="row" style={[styles.row, styles.headerRow]}>
        <Text role="columnheader" style={[styles.headerText, styles.no]}>#</Text>
        <Text role="columnheader" style={[styles.headerText, styles.match]}>Maç</Text>
        {["1", "X", "2"].map((outcome) => (
          <Text role="columnheader" key={outcome} style={[styles.headerText, styles.cellColumn]}>
            {outcome}
          </Text>
        ))}
        <Text role="columnheader" style={[styles.headerText, styles.confidence]}>Model puanı</Text>
        <Text role="columnheader" style={[styles.headerText, styles.status]}>Durum</Text>
      </View>
      {predictions.map((prediction, index) => {
        const cells = couponCells(prediction);
        const presentation = presentResult(prediction.result, prediction);
        const width = couponWidth(prediction);
        const live = totoLiveLabel(prediction);
        const pending = prediction.result === "OPEN" && !live?.inPlay;
        return (
          <View
            key={prediction.matchNo}
            role="row"
            style={[styles.row, index % 2 === 1 && styles.zebra]}
          >
            <Text role="cell" style={[styles.number, styles.no]}>{prediction.matchNo}</Text>
            <View role="cell" style={styles.match}>
              <Link href={pickHref(prediction.matchNo)} push asChild>
                <Pressable accessibilityRole="link"
                  accessibilityLabel={`${prediction.matchName}, seçim ayrıntısı`}
                  style={styles.matchAction}>
                  <Text style={styles.matchName}>{prediction.matchName}</Text>
                  <MaterialCommunityIcons aria-hidden name="chevron-right" color={semantic.intelligence} size={iconSizes.inline} />
                </Pressable>
              </Link>
              <Text numberOfLines={1} style={styles.meta}>
                {formatFixtureDateTime(prediction.matchDate, prediction.matchTime)}
                {width > 1 ? ` · ${width === 2 ? "çift" : "üçlü"}` : ""}
                {prediction.homeScore !== null && prediction.awayScore !== null
                  ? ` · Skor ${prediction.homeScore}-${prediction.awayScore}`
                  : ""}
                {live ? <Text style={live.inPlay ? styles.liveText : undefined}>{` · ${live.text}`}</Text> : null}
              </Text>
            </View>
            {cells.map((cell) => (
              <View role="cell" key={cell.outcome} accessibilityLabel={`${cell.outcome}${cell.main ? " ana tahmin" : cell.covered ? " kapsamada" : ", kapsamada değil"}${cell.actual ? ", gerçekleşen sonuç" : ""}${cell.provisional ? ", geçici sonuç" : ""}`} style={styles.cellColumn}>
                <View
                  style={[
                    styles.cell,
                    cell.covered && styles.cellCovered,
                    cell.main && styles.cellMain,
                    cell.actual && styles.cellActual,
                    cell.provisional && styles.cellProvisional
                  ]}
                >
                  <Text style={[styles.cellText, cell.main && styles.cellTextMain, !cell.covered && styles.cellTextOff]}>
                    {cell.outcome}
                  </Text>
                </View>
              </View>
            ))}
            <Text role="cell" style={[styles.meta, styles.confidence]}>{prediction.evidence?.draw ? "—" : modelPoints.format(prediction.confidence * 100)}</Text>
            <Text role="cell" aria-label={presentation.label} style={[styles.statusText, styles.status, { color: pending ? colors.textSubtle : presentation.color }]}>{pending ? "—" : presentation.label}</Text>
          </View>
        );
      })}
    </View>
    </View>
  );
}

const styles = StyleSheet.create({
  legend: { flexDirection: "row", flexWrap: "wrap", gap: spacing.md, marginBottom: spacing.md },
  legendItem: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  legendCell: { width: 14, height: 14, borderRadius: 3, borderWidth: 1.5, borderColor: "transparent" },
  table: {
    marginTop: spacing.md,
    backgroundColor: colors.backgroundElevated,
    borderColor: colors.borderSoft,
    borderRadius: radii.lg,
    borderWidth: 1,
    marginBottom: spacing.xl,
    overflow: "hidden"
  },
  row: {
    alignItems: "center",
    borderBottomColor: colors.borderSoft,
    borderBottomWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    gap: spacing.sm,
    minHeight: 54,
    paddingHorizontal: spacing.md
  },
  headerRow: {
    backgroundColor: colors.background,
    minHeight: 38
  },
  zebra: {
    backgroundColor: `${colors.surface}40`
  },
  headerText: {
    ...typeScale.micro,
    color: colors.textSubtle,
    textTransform: "uppercase"
  },
  no: {
    textAlign: "center",
    width: 28
  },
  number: {
    ...typeScale.metricCompact,
    color: colors.textMuted
  },
  match: {
    flex: 1,
    minWidth: 0
  },
  matchAction: { alignItems: "center", flexDirection: "row", minHeight: 44, gap: spacing.xs, borderRadius: radii.sm },
  matchName: {
    ...typeScale.identityCompact,
    color: colors.text,
    flexShrink: 1
  },
  meta: {
    ...typeScale.meta,
    color: colors.textSubtle
  },
  cellColumn: {
    alignItems: "center",
    textAlign: "center",
    width: 44
  },
  cell: {
    alignItems: "center",
    borderColor: "transparent",
    borderRadius: radii.sm,
    borderWidth: 1.5,
    height: 30,
    justifyContent: "center",
    width: 34
  },
  cellCovered: {
    borderColor: semantic.positive
  },
  cellMain: {
    backgroundColor: semantic.positive
  },
  cellActual: {
    // A gold ring outside the cell marks the settled result.
    outlineColor: colors.gold,
    outlineStyle: "solid",
    outlineWidth: 2,
    outlineOffset: 2
  } as never,
  cellProvisional: {
    // Live provisional result: the settled ring, dashed, until the official result.
    outlineColor: colors.gold,
    outlineStyle: "dashed",
    outlineWidth: 2,
    outlineOffset: 2
  } as never,
  liveText: {
    color: semantic.positive
  },
  cellText: {
    ...typeScale.metricCompact,
    color: colors.text
  },
  cellTextMain: {
    color: colors.background
  },
  cellTextOff: {
    color: colors.textSubtle,
    opacity: 0.5
  },
  confidence: {
    textAlign: "right",
    width: 92
  },
  status: {
    textAlign: "right",
    width: 96
  },
  statusText: {
    ...typeScale.micro
  }
});
