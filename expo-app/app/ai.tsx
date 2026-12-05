import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { jinxAiStatusQuery } from "@/src/api/queries";
import type { JinxAiStatusV2, JinxLedger } from "@/src/api/jinx-insights-schema";
import { Screen } from "@/src/components/Screen";
import { ErrorState, LoadingState } from "@/src/components/StateView";
import { isAtLeast } from "@/src/layout/breakpoints";
import { useBreakpoint } from "@/src/layout/use-breakpoint";
import { colors, radii, semantic, spacing, typeScale } from "@/src/theme/theme";
import { featureCounters, modelOutcome } from "@/src/utils/jinx-ai-status";

/**
 * Yapay zekâ nasıl çalışıyor (NXT-OBS-268 e): the free model cascade, what
 * each Jinx feature has done today and the rules every line obeys. Owner
 * 2026-12-04 (Jinx review item 3): the persisted 7-day ledger (Istanbul days)
 * beside the quota (Google's Pacific day), timeouts per model and the owner's
 * "Bu cümle yanlış" flags. Read only; it shows what the BFF reports.
 */
const number = new Intl.NumberFormat("tr-TR");
const time = new Intl.DateTimeFormat("tr-TR", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Istanbul" });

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

const percent = (value: number) => `%${(Math.round(value * 1000) / 10).toFixed(1).replace(".", ",")}`;
const LEDGER_NAMES: Record<string, string> = { NEWS: "Maç gündemi", NOTES: "Jinx notları", LINES: "Maskot cümleleri", COUPON: "Kupon yorumu",
  DAILY: "Günün özeti", STORY: "Maç hikâyesi", TOTO: "Toto açıklayıcısı", SEARCH: "Doğal dille arama", ASK: "Jinx'e sor",
  DOSSIER: "Maç dosyası", WEEKLY: "Haftanın analizi", REVIEW: "Karar incelemesi", MOMENT: "Canlı an" };
const day = (iso: string | null) => (iso ? `${iso.slice(8, 10)}.${iso.slice(5, 7)}` : "");

function LedgerPanel({ ledger }: { ledger: JinxLedger }) {
  const rows = Object.entries(ledger.features).filter(([, f]) => f.REQUEST + f.CACHED + f.FACTS + f.MODEL > 0);
  return (
    <>
      <Text accessibilityRole="header" aria-level={2} style={styles.sectionTitle}>Son {ledger.days} gün</Text>
      <Text style={styles.caption}>
        {day(ledger.from)} - {day(ledger.through)}, İstanbul günleri. Model payı: sonuçlanan üretimlerin kaçını modelin yazdığı; kayıtlı metinden ya da olgulardan
        gösterilenler bu payı değiştirmez. Yalnızca sayılar tutulur; metin, soru ya da anahtar saklanmaz.
      </Text>
      <View style={styles.panel}>
        {rows.length ? rows.map(([id, f], index) => {
          const dropped = Object.values(f.rejected).reduce((sum, n) => sum + n, 0);
          const flags = Object.values(f.flags).reduce((sum, n) => sum + n, 0);
          const parts = [`model ${number.format(f.MODEL)}`, `olgu ${number.format(f.FACTS)}`,
            f.TIMEOUT ? `zaman aşımı ${number.format(f.TIMEOUT)}` : "", dropped ? `atılan cümle ${number.format(dropped)}` : "",
            flags ? `işaretlenen ${number.format(flags)}` : ""].filter(Boolean);
          return (
            <View key={id} style={[styles.row, index > 0 && styles.rowDivider]}>
              <View style={styles.rowCopy}>
                <Text style={styles.rowTitle}>{LEDGER_NAMES[id] ?? id}</Text>
                <Text style={styles.caption}>{parts.join(" · ")}</Text>
              </View>
              <Text style={styles.rate}>{f.modelRate === null ? "—" : percent(f.modelRate)}</Text>
            </View>
          );
        }) : <Text style={[styles.caption, styles.pad]}>Bu dönemde kayıt yok.</Text>}
      </View>
    </>
  );
}

function Status({ data, wide }: { data: JinxAiStatusV2; wide: boolean }) {
  return (
    <View style={[styles.columns, wide && styles.columnsWide]}>
      <View style={[styles.column, wide && styles.columnWide]}>
        <Text accessibilityRole="header" aria-level={2} style={styles.sectionTitle}>Modeller</Text>
        <Text style={styles.caption}>
          Kısa yeniden ifade işleri önce hızlı modelleri dener; maç dosyası, haftalık analiz ve karar incelemesi güçlü modelleri arka planda bekler.
          Kotası biten, zaman aşımına uğrayan ya da cevap vermeyen model bir süre dinlenir ve sıradaki denenir.
          {data.remainingToday !== null ? ` Bugün kalan ortak hak: ${number.format(data.remainingToday)}.` : ""}
          {data.quotaTimeZone === "America/Los_Angeles" ? " Kota Google'ın Pasifik gününe göre sıfırlanır (İstanbul saatiyle 10:00 ya da 11:00)." : ""}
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
                  {model.timeoutsToday ? ` · ${number.format(model.timeoutsToday)} zaman aşımı` : ""}
                  {modelOutcome(model.lastOutcome) ? ` · son deneme: ${modelOutcome(model.lastOutcome)}` : ""}
                </Text>
              </View>
              <View style={styles.meter}>
                <View style={[styles.meterFill, { width: `${model.dailyLimit ? Math.min(100, (model.usedToday / model.dailyLimit) * 100) : 0}%` }]} />
              </View>
            </View>
          )) : <Text style={[styles.caption, styles.pad]}>Model kullanılmıyor; Jinx yalnız olgu modunda çalışıyor.</Text>}
        </View>
        {data.ledger ? <LedgerPanel ledger={data.ledger} /> : null}
      </View>

      <View style={[styles.column, wide && styles.columnWide]}>
        <Text accessibilityRole="header" aria-level={2} style={styles.sectionTitle}>Özellikler</Text>
        <View style={styles.panel}>
          {data.features.map((feature, index) => (
            <View key={feature.id} style={[styles.row, index > 0 && styles.rowDivider]}>
              <View style={[styles.dot, { backgroundColor: feature.enabled ? semantic.positive : colors.textSubtle }]} />
              <View style={styles.rowCopy}>
                <Text style={styles.rowTitle}>{feature.name}</Text>
                <Text style={styles.caption}>{feature.enabled ? featureCounters(feature.telemetry) || "Açık" : "Kapalı"}</Text>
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
  // Stacked on phones, side by side when wide. Only the wide columns flex: a
  // flex: 1 column in the vertical scroll content can shrink under its rows
  // and let the next section draw over them.
  column: { minWidth: 0, gap: spacing.sm },
  columnWide: { flex: 1 },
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
  rate: { ...typeScale.metricCompact, color: semantic.intelligence, minWidth: 56, textAlign: "right", fontVariant: ["tabular-nums"] },
  dot: { width: 8, height: 8, borderRadius: 4 },
  rule: { flexDirection: "row", gap: spacing.sm, alignItems: "flex-start" },
  bullet: { width: 6, height: 6, borderRadius: 3, marginTop: 7, backgroundColor: semantic.intelligence },
  ruleText: { flex: 1, ...typeScale.bodyCompact, color: colors.text }
});
