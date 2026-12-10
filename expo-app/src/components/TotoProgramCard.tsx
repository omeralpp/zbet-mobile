import { useEffect, useState } from "react";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { usePathname, useRouter } from "expo-router";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import type { TotoProgram } from "@/src/api/schemas";
import {
  colors,
  iconSizes,
  radii,
  semantic,
  shadows,
  spacing,
  typeScale
} from "@/src/theme/theme";
import { SurfaceMaterial } from "./SurfaceMaterial";
import { hasTheoreticalPrize, totoProgramTone } from "@/src/utils/toto-status";
import { dayRange, formatCost, formatTotoPrize, kickoffCountdown, kickoffLabel, kickoffText, nextMatchLine, outOf, programAction, totoProgress } from "@/src/utils/toto-lifecycle";
import { formatProgramStatus } from "@/src/utils/format";

export function totoStatusColor(status: TotoProgram["status"]): string {
  const tone = totoProgramTone(status);
  // Waiting for results wears the v40 board's gold (owner decision
  // 2026-10-21); the tone itself stays "open" in toto-status.ts.
  return tone === "LIVE"
    ? semantic.live
    : tone === "OPEN"
      ? colors.gold
      : tone === "PROBLEM"
        ? semantic.negative
        : colors.textMuted;
}

/** Countdowns read in whole minutes; a per-second clock would re-render every card. */
export function useMinuteNow() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const timer = setInterval(() => setNow(Date.now()), 60_000); return () => clearInterval(timer); }, []);
  return now;
}

/** Settled outcomes as one proportional bar: main hits, other coverage, misses, open. */
export function TotoProgressBar({ progress, showScope = true, scopeLabel }: {
  progress: Pick<ReturnType<typeof totoProgress>, "mainHits" | "coveredOnly" | "misses" | "open" | "total"> & Partial<Pick<ReturnType<typeof totoProgress>, "inPlay" | "waiting">>;
  showScope?: boolean;
  /** Names whose coupon the bar counts, e.g. a Kupon bütçesi scenario; seen and spoken. */
  scopeLabel?: string | undefined;
}) {
  // Open rows split by the live feed: in play, or not yet played.
  const inPlay = progress.inPlay ?? 0;
  const parts = [
    { label: "Ana isabet", count: progress.mainHits, color: colors.green },
    { label: "Ek kapsama", count: progress.coveredOnly, color: colors.gold },
    { label: "Kapsam dışı", count: progress.misses, color: colors.red },
    { label: "Canlı", count: inPlay, color: semantic.live },
    { label: "Bekliyor", count: progress.waiting ?? progress.open, color: colors.textSubtle }
  ].filter(part => part.count > 0);
  if (!parts.length) return null;
  const scope = scopeLabel ?? `Listelenen ${progress.total} maç`;
  return (
    <View style={styles.progress} accessible accessibilityLabel={`${scope}. ${parts.map(part => `${part.label} ${part.count}`).join(", ")}`}>
      {showScope ? <Text style={styles.metricLabel}>{scope}</Text> : null}
      <View style={styles.track}>
        {parts.map(part => <View key={part.label} style={[styles.segment, { flex: part.count, backgroundColor: part.color }]} />)}
      </View>
      <View style={styles.legend}>
        {parts.map(part => (
          <View key={part.label} style={styles.legendItem}>
            <View style={[styles.legendMark, { backgroundColor: part.color }]} />
            <Text style={styles.metricLabel}>{part.label} {part.count}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

function Metric({ value, label, detail }: { value: string; label: string; detail?: string | undefined }) {
  return (
    <View style={styles.metric}>
      <Text style={styles.metricValue}>{value}</Text>
      <Text style={styles.metricLabel}>{label}</Text>
      {detail ? <Text style={styles.metricLabel}>{detail}</Text> : null}
    </View>
  );
}

export function TotoArchiveColumns() {
  return (
    <View aria-hidden style={[styles.archiveLine, styles.archiveHead]}>
      <Text style={[styles.metricLabel, styles.archiveProgram]}>Program</Text>
      <Text style={[styles.metricLabel, styles.archiveMetric]}>Ana isabet</Text>
      <Text style={[styles.metricLabel, styles.archiveMetric]}>Toplam kapsama</Text>
      <Text style={[styles.metricLabel, styles.archivePrize]}>Teorik ikramiye</Text>
      <View style={styles.archiveArrow} />
    </View>
  );
}

/**
 * A program card shaped by its lifecycle: an unplanned program says when play
 * starts, a planned one shows its coupon and first kickoff, a waiting one its
 * running results against the matches still open, and a resulted one its final
 * x/15. `compact` is the history card of the Programlar list.
 */
export function TotoProgramCard({ program, showContextNote = true, archiveRow = false, compact = false, overview = false, stretch = false }: {
  program: TotoProgram;
  showContextNote?: boolean;
  archiveRow?: boolean;
  compact?: boolean;
  overview?: boolean;
  stretch?: boolean;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [focused, setFocused] = useState(false);
  const now = useMinuteNow();
  const progress = totoProgress(program, now);
  const nextLine = nextMatchLine(progress, kickoffLabel);
  const tone = totoProgramTone(program.status);
  const statusColor = totoStatusColor(program.status);
  // Current programs and errors earn an accent; completed history recedes.
  const inPlay = tone === "LIVE" || tone === "OPEN";
  const highlighted = inPlay || tone === "PROBLEM";
  const number = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 2 });
  const capacity = Math.min(1, program.maxColumns > 0 ? program.columns / program.maxColumns : 0);
  const span = progress.firstKickoff !== null && progress.lastKickoff !== null ? dayRange(progress.firstKickoff, progress.lastKickoff) : null;
  const prize = program.theoreticalPrize !== null && hasTheoreticalPrize(program) ? formatTotoPrize(program.theoreticalPrize, program.theoreticalPrizeCurrency) : null;
  const prizeLabel = program.theoreticalPrizeCurrency ? "Teorik ikramiye" : "Teorik ikramiye · para birimi bilinmiyor";
  const of = (count: number | null) => count === null ? "—" : progress.total ? outOf(count, progress.total) : String(count);
  const settled = progress.total ? of(progress.settled) : "—";
  const mainHitDetail = program.mainHits !== null && program.mainHits !== progress.mainHits ? `Ana isabet ${of(program.mainHits)}` : undefined;
  const countdown = progress.deadline ? progress.deadline.label === "Kupon kapanışı" && progress.deadline.at <= now
    ? "Kapandı" : kickoffCountdown(progress.deadline.at, now) : null;
  const cost = formatCost(program.cost, program.costCurrency);
  const plan = `${number.format(program.columns)} kolon · ${cost} maliyet`;
  // SAP's coupon close when known, otherwise the first kickoff.
  const when = progress.deadline
    ? { label: progress.deadline.label, text: countdown === "Kapandı" ? `${kickoffLabel(progress.deadline.at)} · Kapandı` : kickoffText(progress.deadline.at, now) }
    : { label: "İlk maç", text: "tarih bekleniyor" };
  const whenLower = `${when.label.toLocaleLowerCase("tr-TR")} ${when.text}`;
  const unplanned = program.status === "ACTIVE" && !progress.planned;
  const preparation = program.predictions.length ? "Henüz kolon planı yok" : "Tahmin hazırlanıyor";
  const action = programAction(program.status, !unplanned);
  const open = () => router.push({ pathname: "/toto/[gcNo]/[version]", params: { gcNo: program.gcNo, version: program.version, from: pathname } } as never);
  const spoken = [`Program ${program.gcNo}`, span ?? program.weekText, formatProgramStatus(program.status),
    unplanned ? `${preparation}, ${whenLower}`
      : program.status === "ACTIVE" ? `${plan}${program.costCurrency ? "" : ", maliyet birimi belirtilmedi"}, ${whenLower}`
      : program.status === "WAITING_RESULT" ? `${progress.total ? `${settled} maç sonuçlandı` : "Maç listesi bekleniyor"}, toplam kapsama ${of(program.coverageHits)}, ana isabet ${of(program.mainHits)}, olası en yüksek kapsama ${of(progress.maxCoverage)}${nextLine ? `, ${nextLine}` : ""}`
      : `ana isabet ${of(program.mainHits)}, toplam kapsama ${of(program.coverageHits)}, ${prize ? `${prizeLabel} ${prize}` : "teorik ikramiye bilgisi yok"}`].join(", ");
  const showFocus = Platform.OS === "web" && focused;

  if (overview) {
    return (
      <Pressable accessibilityHint="Toto program detayını açar" accessibilityLabel={spoken} accessibilityRole="button" onPress={open}
        onBlur={() => setFocused(false)} onFocus={() => setFocused(true)}
        style={({ pressed, hovered }) => [styles.row, hovered && styles.hover, showFocus && styles.focused, pressed && styles.pressed]}>
        <View style={styles.rowHeader}>
          <View style={styles.rowCopy}>
            <Text style={styles.rowTitle}>Program {program.gcNo}</Text>
            <Text style={styles.week}>{span ?? program.weekText}</Text>
          </View>
          <Text style={[styles.status, { color: statusColor }]}>{formatProgramStatus(program.status)}</Text>
          <MaterialCommunityIcons aria-hidden color={semantic.intelligence} name="chevron-right" size={iconSizes.small} />
        </View>
        {program.status === "ACTIVE" ? (
          <Text style={styles.kickoffText}>{unplanned ? "Plan hazırlanıyor" : plan} · {whenLower}</Text>
        ) : program.status === "WAITING_RESULT" || program.status === "RESULTED" ? (
          <>
            <View style={styles.rowHeader}>
              <Text style={styles.rowValue}>{progress.settled}/{progress.total}</Text>
              <Text style={[styles.rowCopy, styles.metricLabel]}>maç sonuçlandı</Text>
            </View>
            <TotoProgressBar progress={progress} />
            {program.status === "WAITING_RESULT" && nextLine ? <Text style={styles.kickoffText}>{nextLine}</Text> : null}
          </>
        ) : <Text style={styles.kickoffText}>{plan}</Text>}
      </Pressable>
    );
  }

  if (archiveRow) {
    return (
      <Pressable accessibilityHint="Toto program detayını açar" accessibilityLabel={spoken} accessibilityRole="button" onPress={open}
        onBlur={() => setFocused(false)} onFocus={() => setFocused(true)}
        style={({ pressed, hovered }) => [styles.row, styles.archiveLine, hovered && styles.hover, showFocus && styles.focused, pressed && styles.pressed]}>
        <View style={styles.archiveProgram}>
          <Text style={styles.rowTitle}>Program {program.gcNo}</Text>
          <Text style={styles.week}>{span ?? program.weekText}</Text>
        </View>
        <Text style={[styles.rowValue, styles.archiveMetric]}>{of(program.mainHits)}</Text>
        <Text style={[styles.rowValue, styles.archiveMetric]}>{of(program.coverageHits)}</Text>
        <View style={styles.archivePrize}>
          <Text style={[styles.rowPrizeValue, !prize && styles.metricLabel]}>{prize ?? "—"}</Text>
          {prize && !program.theoreticalPrizeCurrency ? <Text style={styles.metricLabel}>Para birimi bilinmiyor</Text> : null}
        </View>
        <MaterialCommunityIcons aria-hidden color={semantic.intelligence} name="chevron-right" size={iconSizes.small} style={styles.archiveArrow} />
      </Pressable>
    );
  }

  if (compact) {
    return (
      <Pressable accessibilityHint="Toto program detayını açar" accessibilityLabel={spoken} accessibilityRole="button" onPress={open}
        onBlur={() => setFocused(false)} onFocus={() => setFocused(true)}
        style={({ pressed, hovered }) => [styles.row, hovered && styles.hover, showFocus && styles.focused, pressed && styles.pressed]}>
        <View style={styles.rowHeader}>
          <View style={styles.rowCopy}>
            <Text style={styles.rowTitle}>Program {program.gcNo}</Text>
            <Text style={styles.week}>{span ?? program.weekText}</Text>
          </View>
          <MaterialCommunityIcons aria-hidden color={semantic.intelligence} name="chevron-right" size={iconSizes.small} />
        </View>
        <View style={styles.rowMetrics}>
          <View style={styles.metric}>
            <Text style={styles.rowValue}>{of(program.mainHits)}</Text>
            <Text style={styles.metricLabel}>Ana isabet</Text>
          </View>
          <View style={styles.metric}>
            <Text style={styles.rowValue}>{of(program.coverageHits)}</Text>
            <Text style={styles.metricLabel}>Toplam kapsama</Text>
          </View>
        </View>
        <View style={styles.rowPrize}>
          <Text style={styles.metricLabel}>{prize ? prizeLabel : "Teorik ikramiye"}</Text>
          <Text style={[styles.rowPrizeValue, !prize && styles.metricLabel]}>{prize ?? "—"}</Text>
        </View>
      </Pressable>
    );
  }

  return (
    <Pressable
      accessibilityHint={action}
      accessibilityLabel={spoken}
      accessibilityRole="button"
      onBlur={() => setFocused(false)}
      onFocus={() => setFocused(true)}
      onPress={open}
      style={({ pressed, hovered }) => [styles.card, stretch && styles.stretch, hovered && styles.hover, showFocus && styles.focused, pressed && styles.pressed]}
    >
      <SurfaceMaterial
        {...(highlighted ? { accent: statusColor } : {})}
        radius={20}
      />
      <View style={styles.header}>
        <View style={styles.identity}>
          <View style={styles.icon}>
            <MaterialCommunityIcons
              aria-hidden
              color={highlighted ? statusColor : colors.textMuted}
              name={program.status === "WAITING_RESULT" ? "chart-timeline-variant" : "ticket-confirmation-outline"}
              size={iconSizes.control}
            />
          </View>
          <View style={styles.headerCopy}>
            <Text style={styles.title}>Program {program.gcNo}</Text>
            <Text style={styles.week}>{program.weekText}</Text>
          </View>
        </View>
        <View style={styles.statusStack}>
          <View
            style={[styles.statusPill, highlighted ? { backgroundColor: `${statusColor}24` } : null]}
          >
            {highlighted ? <View style={[styles.statusDot, { backgroundColor: statusColor }]} /> : null}
            <Text style={[styles.status, { color: highlighted ? statusColor : colors.text }]}>
              {formatProgramStatus(program.status).toLocaleUpperCase("tr-TR")}
            </Text>
          </View>
        </View>
      </View>

      {program.status === "ACTIVE" ? (
        <View style={styles.cardContent}>
          <View style={styles.detailBox}>
            <MaterialCommunityIcons aria-hidden color={statusColor} name="clock-outline" size={iconSizes.control} />
            <View style={styles.detailCopy}>
              <Text style={styles.metricLabel}>{when.label}</Text>
              <View style={styles.deadlineRow}>
                <Text style={styles.detailValue}>{progress.deadline ? kickoffLabel(progress.deadline.at) : "Tarih bekleniyor"}</Text>
                {countdown ? <Text style={styles.metricLabel}>{countdown}</Text> : null}
              </View>
            </View>
          </View>
          {unplanned ? (
            <Text style={styles.kickoffText}>{preparation}{progress.total ? ` · ${progress.total} maç listelendi` : ""}</Text>
          ) : (
            <>
              <View style={styles.metrics}>
                <Metric label="kolon" value={number.format(program.columns)} />
                <Metric label="maliyet" value={cost} />
                <View style={styles.structureMetric}>
                  <Text style={styles.structure}>{progress.structure ?? "—"}</Text>
                  <Text style={styles.metricLabel}>kupon yapısı</Text>
                </View>
              </View>
              <View style={styles.capacityBlock}>
                <View style={styles.track}>
                  <View style={[styles.fill, { width: `${capacity * 100}%` }]} />
                </View>
                <View style={styles.capacityRow}>
                  <Text style={styles.capacityLabel}>Kolon kapasitesi</Text>
                  <Text style={styles.capacityValue}>
                    {number.format(program.columns)} / {number.format(program.maxColumns)}
                  </Text>
                </View>
              </View>
            </>
          )}
        </View>
      ) : program.status === "WAITING_RESULT" ? (
        <View style={styles.cardContent}>
          <View style={styles.trackingMetrics}>
            <Metric label="Maç sonuçlandı" value={settled} />
            <Metric detail={mainHitDetail} label="Toplam kapsama" value={of(program.coverageHits)} />
            <Metric label="Olası en yüksek kapsama" value={of(progress.maxCoverage)} />
          </View>
          <TotoProgressBar progress={progress} showScope={false} />
          {nextLine ? (
            <View style={styles.detailBox}>
              <MaterialCommunityIcons aria-hidden color={statusColor} name="soccer" size={iconSizes.inline} />
              <Text style={styles.kickoffText}>{nextLine}</Text>
            </View>
          ) : null}
          <Text style={styles.metricLabel}>{plan}</Text>
        </View>
      ) : program.status === "RESULTED" ? (
        <>
          <View style={styles.metrics}>
            <Metric detail={`Ana isabet ${of(program.mainHits)}`} label="Toplam kapsama" value={of(program.coverageHits)} />
            <Metric label="kolon" value={number.format(program.columns)} />
            <Metric label="maliyet" value={cost} />
          </View>
          {span ? <Text style={styles.kickoffText}>{span}</Text> : null}
          {prize ? <View style={styles.rowPrize}><Text style={styles.metricLabel}>{prizeLabel}</Text><Text style={styles.rowPrizeValue}>{prize}</Text></View> : null}
        </>
      ) : (
        <View style={styles.metrics}>
          <Metric label="kolon" value={number.format(program.columns)} />
          <Metric label="maliyet" value={cost} />
          <Metric detail={`Ana isabet ${program.mainHits ?? "—"}`} label="Toplam kapsama" value={program.coverageHits === null ? "—" : String(program.coverageHits)} />
        </View>
      )}

      {showContextNote && !unplanned ? <Text style={styles.contextNote}>Kapsama kupon kazancı değildir.{program.costCurrency ? "" : " Maliyet birimi kaynakta belirtilmiyor."}</Text> : null}

      <View style={styles.open}>
        <View style={styles.openAction}>
          <Text style={styles.openText}>{action}</Text>
          <MaterialCommunityIcons color={semantic.intelligence} name="chevron-right" size={iconSizes.small} />
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    padding: spacing.lg,
    gap: 14,
    marginBottom: spacing.md,
    ...shadows.card
  },
  stretch: { flex: 1 },
  pressed: {
    opacity: 0.76
  },
  hover: { borderColor: semantic.intelligence },
  focused: { outlineColor: semantic.intelligence, outlineOffset: -2, outlineStyle: "solid", outlineWidth: 2 },
  header: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: spacing.md
  },
  identity: { flexDirection: "row", alignItems: "center", flex: 1, minWidth: 166, gap: spacing.md },
  icon: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 14,
    backgroundColor: colors.surfaceStrong
  },
  headerCopy: {
    flex: 1,
    minWidth: 0
  },
  title: {
    color: colors.text,
    ...typeScale.moduleTitle
  },
  week: {
    color: colors.textMuted,
    ...typeScale.bodyCompact
  },
  statusPill: {
    alignItems: "center",
    backgroundColor: colors.surfaceStrong,
    borderRadius: radii.round,
    flexDirection: "row",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5
  },
  statusDot: {
    borderRadius: 3,
    height: 6,
    width: 6
  },
  statusStack: {
    alignItems: "flex-end",
    marginLeft: "auto",
    flexShrink: 0,
    gap: spacing.xs
  },
  status: {
    ...typeScale.eyebrow
  },
  // Values never break inside a number: on a narrow phone a metric that no
  // longer fits moves to the next line whole (₺17.280 used to split in two).
  metrics: {
    flexDirection: "row",
    flexWrap: "wrap",
    columnGap: spacing.md,
    rowGap: spacing.sm,
    paddingVertical: spacing.md,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.border
  },
  cardContent: { gap: spacing.md },
  trackingMetrics: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  metric: {
    flexGrow: 1,
    flexShrink: 0
  },
  structureMetric: { flexGrow: 1, flexShrink: 1, flexBasis: 112, minWidth: 0 },
  metricValue: {
    color: colors.text,
    ...typeScale.metric,
    fontSize: 28,
    lineHeight: 30,
    fontWeight: "800"
  },
  metricLabel: {
    color: colors.textMuted,
    ...typeScale.label,
    letterSpacing: 0
  },
  structure: { color: colors.text, ...typeScale.bodyCompact, fontWeight: "700", minHeight: 30 },
  detailBox: {
    flexDirection: "row", alignItems: "center", gap: spacing.sm, padding: spacing.sm,
    borderRadius: radii.md, backgroundColor: colors.backgroundElevated
  },
  detailCopy: { flex: 1, minWidth: 0, gap: 2 },
  deadlineRow: { flexDirection: "row", flexWrap: "wrap", alignItems: "baseline", columnGap: spacing.sm, rowGap: 2 },
  detailValue: { color: colors.text, ...typeScale.identity, fontWeight: "700" },
  kickoffText: { flexShrink: 1, color: colors.textMuted, ...typeScale.bodyCompact },
  capacityBlock: {
    gap: 6
  },
  progress: { gap: spacing.sm },
  legend: { flexDirection: "row", flexWrap: "wrap", columnGap: spacing.md, rowGap: spacing.xs },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 4 },
  legendMark: { width: 7, height: 7, borderRadius: 4 },
  track: {
    flexDirection: "row",
    gap: 2,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.surfaceStrong,
    overflow: "hidden"
  },
  segment: { height: "100%" },
  // Capacity is a readout, not an outcome, so it takes the analytical accent
  // rather than the colour of a won decision.
  fill: {
    height: "100%",
    borderRadius: 3,
    backgroundColor: semantic.intelligence
  },
  capacityRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "baseline"
  },
  capacityLabel: {
    color: colors.textMuted,
    ...typeScale.label,
    fontWeight: "700",
    letterSpacing: 0
  },
  capacityValue: {
    color: colors.text,
    ...typeScale.metricCompact,
    fontSize: 14,
    lineHeight: 18
  },
  open: {
    alignItems: "center",
    flexWrap: "wrap",
    justifyContent: "flex-end",
    flexDirection: "row",
    marginTop: "auto"
  },
  openAction: { flexDirection: "row", alignItems: "center", gap: 2 },
  openText: {
    color: semantic.intelligence,
    ...typeScale.bodyCompact,
    fontSize: 14,
    fontWeight: "700"
  },
  contextNote: { ...typeScale.bodyCompact, color: colors.textMuted },
  row: {
    gap: spacing.sm,
    minHeight: 64,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    marginBottom: spacing.sm,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    backgroundColor: colors.backgroundElevated
  },
  rowHeader: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  archiveLine: { flexDirection: "row", alignItems: "center", gap: spacing.lg },
  archiveHead: { paddingHorizontal: spacing.lg, paddingVertical: spacing.xs, borderWidth: 1, borderColor: "transparent" },
  archiveProgram: { flex: 2, minWidth: 0, gap: 2 },
  archiveMetric: { flex: 1.1, textAlign: "right", minWidth: 0 },
  archivePrize: { flex: 1.5, minWidth: 0, alignItems: "flex-end", textAlign: "right" },
  archiveArrow: { width: iconSizes.small },
  rowCopy: { flex: 1, minWidth: 0, gap: 2 },
  rowTitle: { color: colors.text, ...typeScale.identity, fontWeight: "700" },
  rowMetrics: { flexDirection: "row", gap: spacing.md, paddingTop: spacing.sm, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.borderSoft },
  rowPrize: { flexDirection: "row", flexWrap: "wrap", alignItems: "baseline", justifyContent: "space-between", columnGap: spacing.sm },
  rowPrizeValue: { color: colors.text, ...typeScale.metricCompact, fontSize: 16 },
  rowValue: { color: colors.text, ...typeScale.metricCompact, fontSize: 20, lineHeight: 22 }
});
