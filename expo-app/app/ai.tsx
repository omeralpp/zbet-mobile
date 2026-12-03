import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { jinxAiStatusQuery } from "@/src/api/queries";
import type { JinxAiStatus } from "@/src/api/jinx-insights-schema";
import { Screen } from "@/src/components/Screen";
import { ErrorState, LoadingState } from "@/src/components/StateView";
import { isAtLeast } from "@/src/layout/breakpoints";
import { useBreakpoint } from "@/src/layout/use-breakpoint";
import { colors, radii, semantic, spacing, typeScale } from "@/src/theme/theme";

/**
 * Yapay zekâ nasıl çalışıyor (NXT-OBS-268 e): the free model cascade in the
 * order it is tried (strongest first, then down the list, one shared daily
 * cap), what each Jinx feature has done today and the rules every line obeys.
 * Read only; it shows what the BFF reports and invents nothing.
 */
const number = new Intl.NumberFormat("tr-TR");
const time = new Intl.DateTimeFormat("tr-TR", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Istanbul" });

function counters(telemetry: Record<string, unknown> | null) {
  if (!telemetry) return [];
  return Object.entries(telemetry).filter(([, value]) => typeof value === "number").map(([key, value]) => `${key} ${number.format(value as number)}`);
}

export default function AiStatusScreen() {
  const router = useRouter();
  const wide = isAtLeast(useBreakpoint(), "wide");
  const query = useQuery(jinxAiStatusQuery);
  return (
    <Screen edgeSwipeBack onEdgeSwipeBack={() => {
      if (router.canGoBack()) router.back();
      else router.replace("/more");
    }} title="Yapay zekâ nasıl çalışıyor" subtitle="Jinx'in modelleri, günlük bütçesi ve kuralları." wide={wide}>
      {query.data ? <Status data={query.data} wide={wide} />
        : query.isError ? <ErrorState error={query.error} onRetry={() => { void query.refetch(); }} />
          : <LoadingState label="Yapay zekâ durumu yükleniyor" />}
    </Screen>
  );
}

function Status({ data, wide }: { data: JinxAiStatus; wide: boolean }) {
  return (
    <View style={[styles.columns, wide && styles.columnsWide]}>
      <View style={styles.column}>
        <Text accessibilityRole="header" aria-level={2} style={styles.sectionTitle}>Modeller · denenme sırası</Text>
        <Text style={styles.caption}>
          En güçlü model önce denenir; kotası biten ya da cevap vermeyen model atlanır ve sıradaki denenir.
          {data.remainingToday !== null ? ` Bugün kalan ortak hak: ${number.format(data.remainingToday)}.` : ""}
        </Text>
        <View style={styles.panel}>
          {data.models.length ? data.models.map((model, index) => (
            <View key={model.model} style={[styles.row, index > 0 && styles.rowDivider]}>
              <Text style={styles.order}>{index + 1}</Text>
              <View style={styles.rowCopy}>
                <Text style={styles.rowTitle}>{model.model}</Text>
                <Text style={styles.caption}>
                  Bugün {number.format(model.usedToday)} / {number.format(model.dailyLimit)}
                  {model.restingUntil ? ` · ${time.format(new Date(model.restingUntil))} saatine kadar dinleniyor` : ""}
                  {model.lastOutcome ? ` · son: ${model.lastOutcome}` : ""}
                </Text>
              </View>
              <View style={styles.meter}>
                <View style={[styles.meterFill, { width: `${model.dailyLimit ? Math.min(100, (model.usedToday / model.dailyLimit) * 100) : 0}%` }]} />
              </View>
            </View>
          )) : <Text style={[styles.caption, styles.pad]}>Model kullanılmıyor; Jinx yalnız olgu modunda çalışıyor.</Text>}
        </View>
      </View>

      <View style={styles.column}>
        <Text accessibilityRole="header" aria-level={2} style={styles.sectionTitle}>Özellikler</Text>
        <View style={styles.panel}>
          {data.features.map((feature, index) => (
            <View key={feature.id} style={[styles.row, index > 0 && styles.rowDivider]}>
              <View style={[styles.dot, { backgroundColor: feature.enabled ? semantic.positive : colors.textSubtle }]} />
              <View style={styles.rowCopy}>
                <Text style={styles.rowTitle}>{feature.name}</Text>
                <Text style={styles.caption}>{feature.enabled ? counters(feature.telemetry).join(" · ") || "Açık" : "Kapalı"}</Text>
              </View>
            </View>
          ))}
        </View>

        <Text accessibilityRole="header" aria-level={2} style={styles.sectionTitle}>Kurallar</Text>
        <View style={[styles.panel, styles.pad]}>
          {data.guardrails.map((rule) => (
            <View key={rule} style={styles.rule}>
              <View style={styles.bullet} />
              <Text style={styles.ruleText}>{rule}</Text>
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  columns: { gap: spacing.xl },
  columnsWide: { flexDirection: "row", alignItems: "flex-start" },
  column: { flex: 1, minWidth: 0, gap: spacing.sm },
  sectionTitle: { ...typeScale.moduleTitle, color: colors.text, marginTop: spacing.sm },
  caption: { ...typeScale.meta, color: colors.textMuted },
  panel: { borderRadius: radii.lg, borderWidth: 1, borderColor: colors.borderSoft, backgroundColor: colors.surface, overflow: "hidden" },
  pad: { padding: spacing.lg, gap: spacing.sm },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  rowDivider: { borderTopWidth: 1, borderTopColor: colors.borderSoft },
  order: { ...typeScale.metricCompact, color: semantic.intelligence, width: 20, textAlign: "center" },
  rowCopy: { flex: 1, minWidth: 0, gap: 2 },
  rowTitle: { ...typeScale.identityCompact, color: colors.text },
  meter: { width: 72, height: 6, borderRadius: 3, backgroundColor: colors.surfaceStrong, overflow: "hidden" },
  meterFill: { height: 6, backgroundColor: semantic.intelligence },
  dot: { width: 8, height: 8, borderRadius: 4 },
  rule: { flexDirection: "row", gap: spacing.sm, alignItems: "flex-start" },
  bullet: { width: 6, height: 6, borderRadius: 3, marginTop: 7, backgroundColor: semantic.intelligence },
  ruleText: { flex: 1, ...typeScale.bodyCompact, color: colors.text }
});
