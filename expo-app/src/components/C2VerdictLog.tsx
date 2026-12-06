import { type ReactNode, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { FlatList, Platform, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { c2ReasonLabel, c2UnavailableLabel, c2VerdictLabels, type C2VerdictRecord, type C2Verdicts } from "@/src/api/c2-verdicts-schema";
import { c2VerdictsQuery, rebuildCohortsReportQuery } from "@/src/api/queries";
import { isAtLeast } from "@/src/layout/breakpoints";
import { useBreakpoint } from "@/src/layout/use-breakpoint";
import { colors, semantic, shadows, spacing, typeScale } from "@/src/theme/theme";
import { formatSelection } from "@/src/utils/format";
import { formatQuote, formatRatio, formatUnits, unitsTone } from "@/src/utils/rebuild-display";
import { istanbulDay, resolvePeriod, type LogPeriodChoice } from "@/src/utils/rebuild-log";
import { ResultPill, TonePill, toneColor } from "./DecisionTicket";
import { SegmentedControl } from "./FilterControls";
import { Action, Card } from "./RebuildEvidencePanel";
import { EmptyState, LoadingState } from "./StateView";
import { LogOutcomeSummary } from "./LogOutcomeSummary";
import { LogPeriodControl } from "./LogPeriodControl";
import { LogToolbar } from "./LogToolbar";
import { ReportDetailsCard } from "./ReportBreakdown";
import { SurfaceMaterial } from "./SurfaceMaterial";
import { c2Counts, c2Filters, c2Tone, filterC2, formatEffect, formatProbability, type C2Filter } from "./c2-view";

const istanbulTime = new Intl.DateTimeFormat("tr-TR", { timeZone: "Europe/Istanbul", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
const ratio = (value: string | null) => (value === null ? null : Number(value));
type Stats = NonNullable<C2Verdicts["summary"]>["all"];

function VerdictCard({ record }: { record: C2VerdictRecord }) {
  const tone = record.result.net === null ? "neutral" : unitsTone(record.result.net);
  const final = record.result.finalHome === null ? null : `MS ${record.result.finalHome}–${record.result.finalAway}`;
  const teams = record.homeTeam && record.awayTeam ? `${record.homeTeam} – ${record.awayTeam}` : `Maç ${record.fixtureKey}`;
  const note = record.verdict === "NO_DATA" ? c2ReasonLabel(record.reason) : null;
  return (
    <View accessibilityLabel={`${teams}, ${formatSelection(record.market)}, C2 ${c2VerdictLabels[record.verdict]}`} style={styles.card}>
      <SurfaceMaterial accent={record.result.state === "PENDING" ? semantic.intelligence : undefined} radius={20} />
      <View style={styles.rowBetween}>
        <TonePill dot label={`C2 ${c2VerdictLabels[record.verdict].toLocaleUpperCase("tr-TR")}`} tone={c2Tone(record.verdict)} />
        <View style={styles.rowStart}>
          {final ? <Text style={styles.finalScore}>{final}</Text> : null}
          <ResultPill state={record.result.state} />
        </View>
      </View>
      <Text numberOfLines={2} style={styles.team}>{teams}</Text>
      <Text numberOfLines={2} style={styles.meta}>
        {[record.league || null, `${istanbulTime.format(new Date(record.decidedAt))} şampiyon kararı`].filter(Boolean).join(" · ")}
      </Text>
      {record.verdict !== "NO_DATA" ? (
        <Text style={styles.metric}>
          Form {formatProbability(record.probability)} · ortalama {formatProbability(record.probabilityNeutral)} · etki {formatEffect(record.formEffect)}
        </Text>
      ) : null}
      {note ? <Text style={styles.note}>{note}</Text> : null}
      <View style={styles.cardFoot}>
        <View style={styles.flexCopy}>
          <Text style={styles.market}>{formatSelection(record.market)}</Text>
          <Text style={styles.footLabel}>{record.minute}′ seçim · {record.homeScore}–{record.awayScore}</Text>
        </View>
        <View style={styles.figure}>
          <Text style={styles.quote}>{formatQuote(record.quote)}</Text>
          <Text style={styles.footLabel}>seçim oranı</Text>
        </View>
        <View style={[styles.figure, styles.units]}>
          <Text style={[styles.net, { color: tone === "neutral" ? colors.textMuted : toneColor[tone] }]}>{formatUnits(record.result.net)}</Text>
          <Text style={styles.footLabel}>birim</Text>
        </View>
      </View>
    </View>
  );
}

function Comparison({ summary, wide }: { summary: NonNullable<C2Verdicts["summary"]>; wide: boolean }) {
  const rows: readonly [string, Stats, "positive" | "negative" | "neutral"][] = [
    ["Onay", summary.approve, "positive"], ["Veto", summary.veto, "negative"], ["Veri yok", summary.noData, "neutral"]];
  return (
    <View style={[styles.compare, wide && styles.compareWide]}>
      {rows.map(([label, stats, tone]) => (
        <View accessibilityLabel={`${label}: ${stats.decisions} karar, net ${formatUnits(stats.net)} birim`} key={label} style={styles.compareCell}>
          <TonePill dot label={label.toLocaleUpperCase("tr-TR")} tone={tone} />
          <Text style={styles.compareValue}>{formatUnits(stats.net)}</Text>
          <Text style={styles.footLabel}>net birim · getiri {formatRatio(ratio(stats.roi))}</Text>
          <Text style={styles.footLabel}>
            {stats.decisions} karar · {stats.settled ? `${stats.wins}/${stats.settled} isabet` : "sonuçlanan yok"}
            {stats.pending ? ` · ${stats.pending} bekliyor` : ""}
          </Text>
        </View>
      ))}
    </View>
  );
}

/**
 * Araştırma · C2 (owner decision 2026-12-05): the form filter's verdict on
 * every champion decision of 1, 7 or 30 Istanbul days, with the champion's own
 * settlement. Approved and vetoed picks are compared; the champion is unchanged.
 */
export function C2VerdictLog({ ruleControl }: { ruleControl?: ReactNode }) {
  const breakpoint = useBreakpoint();
  const wide = Platform.OS === "web" && isAtLeast(breakpoint, "wide");
  const [choice, setChoice] = useState<LogPeriodChoice>({ kind: "today" });
  const [periodOpen, setPeriodOpen] = useState(false);
  const [filter, setFilter] = useState<C2Filter>("ALL");
  const [refreshing, setRefreshing] = useState(false);
  const [openedAt] = useState(() => Date.now());
  const { data: report } = useQuery(rebuildCohortsReportQuery);
  const today = istanbulDay(report ? Date.parse(report.asOf) : openedAt);
  const period = resolvePeriod(choice, today);
  const query = useQuery(c2VerdictsQuery(period.through, period.days, period.through === today));
  const refresh = async () => {
    setRefreshing(true);
    try { await query.refetch(); } finally { setRefreshing(false); }
  };
  const value = query.data;
  const records = value?.records ?? [];
  const visible = filterC2(records, filter);
  const counts = c2Counts(records);
  const toolbar = (
    <LogToolbar
      wide={wide}
      period={<LogPeriodControl align={wide ? "right" : "left"} choice={choice} onChange={setChoice}
        onOpenChange={setPeriodOpen} open={periodOpen} period={period} today={today} />}
      results={query.isLoading || value?.availability === "AVAILABLE" ? (
        <SegmentedControl fill={!wide} label="C2 kararı" wrap onChange={(next) => { setPeriodOpen(false); setFilter(next); }}
          options={value ? c2Filters.map((item) => ({ ...item, count: counts[item.id] })) : c2Filters} value={filter} />
      ) : null}
    >
      {ruleControl}
    </LogToolbar>
  );

  if (query.isLoading) return <View style={styles.stack}>{toolbar}<LoadingState label="C2 kararları hazırlanıyor" /></View>;
  if (query.isError || !value) {
    return (
      <View style={styles.stack}>
        {toolbar}
        <Card>
          <View style={styles.waiting}>
            <TonePill dot label="VERİ ALINAMADI" tone="neutral" />
            <Action icon="refresh" onPress={() => { void query.refetch(); }} title="Yenile" />
          </View>
        </Card>
      </View>
    );
  }
  if (value.availability !== "AVAILABLE" || !value.summary || !value.rule) {
    return (
      <View style={styles.stack}>
        {toolbar}
        <EmptyState kind="NO_DECISION" message={c2UnavailableLabel(value.reason)} title="C2 · Form filtresi hazırlanıyor" />
      </View>
    );
  }
  const { summary, rule } = value;
  const empty = records.length
    ? <EmptyState kind="NO_DECISION" message="Filtreyi değiştirerek bu dönemin diğer kararlarını görebilirsin." title="Bu filtrede karar yok" />
    : <EmptyState kind="NO_DECISION" message="C2, şampiyonun bu dönemdeki kararlarını sınadıkça burada görünür." title="Bu dönemde C2 kararı yok" />;
  const header = (
    <View style={styles.listHead}>
      <LogOutcomeSummary context={{ title: "Şampiyon sonuçları · C2 kapsamı",
        detail: `${summary.all.decisions} karar · ${summary.all.settled} sonuçlandı${filter !== "ALL" ? ` · listede ${visible.length} karar` : ""}` }}
        counts={summary.all} hitRate={formatRatio(ratio(summary.all.hitRate))} net={summary.all.net}
        netLabel="Net birim" roi={formatRatio(ratio(summary.all.roi))} wide={wide} />
      <Text style={styles.scopeText}>
        {`Onay veya veto verilen kararlar ${summary.horizon.judged} / ${summary.horizon.target}${summary.horizon.reached ? " · hedef tamamlandı" : ""}`}
      </Text>
      <Comparison summary={summary} wide={wide} />
      <ReportDetailsCard caption="Form, puan tablosu ve sonuç hesabı" title="C2 nasıl değerlendirir?" wide={wide}
        notes={<Text style={styles.note}>
          {`C2, Şampiyon kararını takımların maç öncesi formu ve puan tablosuyla değerlendirir. Bu veriler seçimin şansını ortalama iki takıma göre ${(100 * rule.delta).toFixed(1).replace(".", ",")} puandan fazla düşürürse Veto, diğer durumlarda Onay verir. Gerekli veri eksikse Veri yok gösterilir. Sonuçlar Şampiyonun karar anındaki oranından 1 varsayımsal birimle hesaplanır. C2 karşılaştırma amaçlıdır.`}
        </Text>} />
    </View>
  );
  const refreshControl = <RefreshControl colors={[colors.gold]} onRefresh={() => { void refresh(); }} refreshing={refreshing} tintColor={colors.gold} />;
  const closePeriod = () => setPeriodOpen(false);
  return (
    <View style={styles.stack}>
      {toolbar}
      {wide ? (
        <ScrollView contentContainerStyle={styles.wideContent} onScroll={periodOpen ? closePeriod : undefined}
          refreshControl={refreshControl} style={styles.fill}>
          {header}
          {visible.length ? (
            <View style={styles.grid}>
              {visible.map((record) => <View key={record.decisionId} style={styles.gridItem}><VerdictCard record={record} /></View>)}
            </View>
          ) : empty}
        </ScrollView>
      ) : (
        <FlatList
          ItemSeparatorComponent={() => <View style={styles.cardGap} />}
          ListEmptyComponent={empty}
          ListHeaderComponent={header}
          contentContainerStyle={styles.pageList}
          data={visible}
          keyExtractor={(record) => record.decisionId}
          onScrollBeginDrag={closePeriod}
          refreshControl={refreshControl}
          renderItem={({ item }) => <VerdictCard record={item} />}
          showsVerticalScrollIndicator={false}
          style={styles.fill}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  stack: { flex: 1, gap: spacing.md, width: "100%" },
  listHead: { gap: spacing.sm, marginBottom: spacing.md },
  scopeText: { color: colors.textMuted, ...typeScale.meta },
  note: { color: colors.textMuted, ...typeScale.label, letterSpacing: 0 },
  waiting: { gap: spacing.sm, alignItems: "flex-start" },
  pageList: { paddingBottom: 112 },
  wideContent: { gap: spacing.md, paddingBottom: spacing.xxl },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.md },
  gridItem: { flexBasis: "31.5%", minWidth: 0 },
  cardGap: { height: 12 },
  compare: { gap: spacing.sm },
  compareWide: { flexDirection: "row" },
  compareCell: { flex: 1, minWidth: 0, gap: 2, padding: spacing.md, borderRadius: 16, borderWidth: 1, borderColor: colors.borderSoft, alignItems: "flex-start" },
  compareValue: { color: colors.text, ...typeScale.metric, fontWeight: "800" },
  flexCopy: { flex: 1, minWidth: 0 },
  card: { gap: spacing.sm, padding: 14, borderRadius: 20, borderWidth: 1, borderColor: colors.borderSoft, ...shadows.card },
  rowBetween: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: spacing.sm },
  rowStart: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  finalScore: { color: colors.text, ...typeScale.metricCompact },
  team: { color: colors.text, ...typeScale.identity, fontWeight: "700" },
  meta: { color: colors.textMuted, ...typeScale.meta },
  metric: { color: colors.text, ...typeScale.bodyCompact, fontVariant: ["tabular-nums"] },
  cardFoot: { flexDirection: "row", alignItems: "flex-end", gap: 14, paddingTop: 10, borderTopWidth: 1, borderTopColor: colors.border },
  market: { color: colors.text, ...typeScale.bodyCompact, fontSize: 15, lineHeight: 20, fontWeight: "700" },
  figure: { alignItems: "flex-end" },
  units: { minWidth: 48 },
  quote: { color: colors.text, ...typeScale.metric },
  net: { ...typeScale.metric, fontWeight: "800" },
  footLabel: { color: colors.textMuted, ...typeScale.label, letterSpacing: 0 }
});
