import { useEffect, useId, useState } from "react";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { selectionComparisonQuery, selectionHistoryQuery, selectionShadowQuery } from "@/src/api/queries";
import type { MatchDetail } from "@/src/api/schemas";
import { emptySelectionComparison, type SelectionProposal } from "@/src/api/selection-comparison-schema";
import { colors, iconSizes, radii, semantic, spacing, typeScale } from "@/src/theme/theme";
import { formatRate, formatSelection, formatSigned, formatTimestamp } from "@/src/utils/format";
import { BtbIcon } from "./BtbIcon";
import { currentSelectionComparison, currentShadowForecast, historicalSelection, selectionArmDescriptions, selectionArmLabels, selectionArmStatus, selectionLabReadStatus } from "./selection-lab-view";
import { SurfaceMaterial } from "./SurfaceMaterial";

function Chevron({ open }: { open: boolean }) {
  return <MaterialCommunityIcons accessible={false} color={semantic.intelligence}
    name={open ? "chevron-up" : "chevron-down"} size={iconSizes.control} />;
}

const shadowStatus = {
  NO_SHADOW_CAPTURE: "Bu maç için deneysel tahmin kaydı yok.",
  SHADOW_SOURCE_UNAVAILABLE: "Doğrulanmış maç verisi bekleniyor.",
  NO_CURRENT_SHADOW_FORECAST: "Bu maç durumuna ait tahmin bekleniyor.",
  SHADOW_RECEIPT_INVALID: "Tahmin kaydı doğrulanamadı.",
  SHADOW_STATE_CHANGED: "Maç durumu değişti.",
  SHADOW_EXPIRED: "Tahminin süresi doldu."
};

function ShadowForecast({ match, active, now }: { match: MatchDetail; active: boolean; now: number }) {
  const query = useQuery({ ...selectionShadowQuery(active ? match.key : ""),
    refetchInterval: active && match.status === "LIVE" ? 15000 : false });
  const data = query.data;
  if (!active || !data || data.reason === "SHADOW_NOT_CONFIGURED") return null;
  const current = query.isError ? null : currentShadowForecast(data, match, now);
  const reason = query.isError ? "Deneysel tahmin alınamadı."
    : data.availability === "AVAILABLE" ? "Yeni maç durumu için tahmin bekleniyor." : shadowStatus[data.reason];
  return (
    <View style={styles.shadow}>
      <Text accessibilityRole="header" style={styles.research}>Deneysel · doğrulanıyor</Text>
      {current ? <>
        <Text style={styles.methodTitle}>C2 · Maç sonucu</Text>
        <View style={styles.forecastGrid}>
          {([["Ev", current.c2.home], ["Beraberlik", current.c2.draw], ["Dep", current.c2.away]] as const).map(([label, value]) => (
            <View key={label} style={styles.forecastCell}>
              <Text style={styles.caption}>{label}</Text>
              <Text style={styles.rate}>%{(100 * value).toFixed(1).replace(".", ",")}</Text>
            </View>
          ))}
        </View>
        <Text style={styles.caption}>{formatTimestamp(current.asOf)} · {current.state.elapsed}′ · {current.state.homeScore}–{current.state.awayScore}</Text>
        <Text style={styles.caption}>C3 · Belirsizlik incelemesi bekleniyor.</Text>
      </> : <Text style={styles.caption}>{reason}</Text>}
    </View>
  );
}

function Method({ arm, current, open, onPress, onResultsPress, wide }: {
  arm: SelectionProposal;
  current: boolean;
  open: boolean;
  onPress: () => void;
  onResultsPress: (() => void) | null;
  wide: boolean;
}) {
  const bodyId = "selection-method-" + useId();
  const label = selectionArmLabels[arm.id];
  const status = selectionArmStatus(arm);
  const summary = current ? status.headline : null;
  const choice = arm.selection ? formatSelection(arm.selection.market) : null;

  return (
    <View style={[styles.method, wide && styles.wideMethod]}>
      <Pressable accessibilityRole="button" accessibilityLabel={label}
        accessibilityHint={arm.selection ? choice + " · " + formatRate(arm.selection.quote) : summary ?? undefined}
        accessibilityState={{ expanded: open }} aria-expanded={open} aria-controls={open ? bodyId : undefined}
        onPress={onPress}
        style={({ pressed, hovered }) => [styles.methodToggle, hovered && styles.hover, pressed && styles.pressed]}>
        <View style={styles.copy}>
          <Text style={styles.methodTitle}>{label}</Text>
          {choice || summary ? <Text style={arm.selection ? styles.selection : styles.caption}>{choice ?? summary}</Text> : null}
        </View>
        {arm.selection ? <Text style={styles.rate}>{formatRate(arm.selection.quote)}</Text> : null}
        <Chevron open={open} />
      </Pressable>
      {open ? (
        <View nativeID={bodyId} style={styles.methodBody}>
          <Text style={styles.caption}>{selectionArmDescriptions[arm.id]}</Text>
          {current && !arm.selection && status.note ? <Text style={styles.caption}>{status.note}</Text> : null}
          {arm.probability !== null ? <Text style={styles.metric}>Model olasılığı %{(100 * arm.probability).toFixed(1)}</Text> : null}
          {arm.expectedNet !== null ? <Text style={styles.metric}>Beklenen net {formatSigned(arm.expectedNet, 3)} birim</Text> : null}
          {arm.form ? <Text style={styles.caption}>
            Form örneklemi · ev {arm.form.homeN} · dep {arm.form.awayN}
            {"\n"}Saha örneklemi · ev {arm.form.homeVenueN} · dep {arm.form.awayVenueN}
          </Text> : null}
          {arm.trialId ? <Text selectable style={styles.caption}>Deney: {arm.trialId}</Text> : null}
          {onResultsPress ? (
            <Pressable accessibilityRole="link" accessibilityLabel="C3 sonuçlarını aç" onPress={onResultsPress}
              style={({ pressed, hovered }) => [styles.refresh, hovered && styles.hover, pressed && styles.pressed]}>
              <Text style={styles.refreshText}>C3 sonuçlarını aç</Text>
              <MaterialCommunityIcons accessible={false} color={semantic.intelligence} name="arrow-right" size={iconSizes.inline} />
            </Pressable>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

export function SelectionLab({ match, focused, wide }: { match: MatchDetail; focused: boolean; wide: boolean }) {
  const router = useRouter();
  const query = useQuery({ ...selectionComparisonQuery(focused ? match.key : ""), refetchInterval: focused && match.status === "LIVE" ? 15000 : false });
  const historyQuery = useQuery({ ...selectionHistoryQuery(focused ? match.key : ""), refetchInterval: focused && match.status === "LIVE" ? 30000 : false });
  const [now, setNow] = useState(Date.now);
  const [open, setOpen] = useState(false);
  const [headerFocused, setHeaderFocused] = useState(false);
  const [expanded, setExpanded] = useState<SelectionProposal["id"] | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const bodyId = "selection-lab-" + useId();
  const historyId = "selection-history-" + useId();

  useEffect(() => {
    if (!focused) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [focused]);

  const current = currentSelectionComparison(query.data, match, now, query.isError || !focused);
  const data = current ?? emptySelectionComparison(match.key);
  const first = historicalSelection(historyQuery.data, match.key, now, historyQuery.isError || !focused);
  const reason = query.data?.availability === "AVAILABLE" ? "FOOTBALL_STATE_CHANGED" : query.data?.reason ?? "NOT_PUBLISHED";
  const status = selectionLabReadStatus({ failed: query.isError, loading: query.isLoading,
    elapsed: current?.state?.elapsed, hasHistory: Boolean(first), reason });
  const historyStatus = historyQuery.isError ? "Geçmiş alınamadı"
    : historyQuery.isLoading ? "Yükleniyor…"
    : first ? formatSelection(first.market) + " · " + first.state.elapsed + "′"
    : historyQuery.data?.reason === "PUBLICATION_PENDING" ? "İlk karar doğrulanıyor"
    : historyQuery.data?.reason === "HISTORY_INVALID" ? "Karar doğrulanamadı"
    : "Kayıt yok";

  const method = (arm: SelectionProposal) => (
    <Method key={arm.id} arm={arm} current={Boolean(current)}
      wide={wide && arm.id !== "C1"}
      onResultsPress={arm.id === "C3" ? () => router.push({ pathname: "/super", params: { view: "LAB", rule: "C3" } }) : null}
      open={expanded === arm.id} onPress={() => setExpanded(value => value === arm.id ? null : arm.id)} />
  );

  return (
    <View style={styles.panel}>
      <SurfaceMaterial radius={radii.lg} />
      <Pressable accessibilityRole="button" accessibilityLabel="Seçim Laboratuvarı" accessibilityHint={status.headline}
        accessibilityState={{ expanded: open }} aria-expanded={open} aria-controls={open ? bodyId : undefined}
        onFocus={() => setHeaderFocused(true)} onBlur={() => setHeaderFocused(false)}
        onPress={() => setOpen(value => !value)}
        style={({ pressed, hovered }) => [styles.header, hovered && styles.hover,
          Platform.OS === "web" && headerFocused && styles.focus, pressed && styles.pressed]}>
        <View style={styles.iconTile}>
          <BtbIcon color={semantic.intelligence} name="statistics" size={iconSizes.control} />
        </View>
        <View style={styles.copy}>
          <Text style={styles.title}>Seçim Laboratuvarı</Text>
          <Text accessibilityLiveRegion="polite" style={styles.caption}>{status.headline}</Text>
        </View>
        <Chevron open={open} />
      </Pressable>
      {open ? (
        <View nativeID={bodyId} style={styles.body}>
          <View style={styles.summary}>
            <Text accessibilityRole="header" style={styles.sectionTitle}>Yöntemler</Text>
            <Text style={styles.research}>Araştırma</Text>
          </View>
          {status.note ? <Text style={styles.caption}>{status.note}</Text> : null}
          <View style={[styles.methods, wide && styles.wideMethods]}>
            {data.proposals.filter(arm => arm.id !== "C1").map(method)}
          </View>
          <ShadowForecast match={match} active={focused} now={now} />
          <View style={styles.method}>
            <Pressable accessibilityRole="button" accessibilityLabel="C1 karar geçmişi" accessibilityHint={historyStatus}
              accessibilityState={{ expanded: historyOpen }} aria-expanded={historyOpen}
              aria-controls={historyOpen ? historyId : undefined}
              onPress={() => setHistoryOpen(value => !value)}
              style={({ pressed, hovered }) => [styles.methodToggle, hovered && styles.hover, pressed && styles.pressed]}>
              <View style={styles.copy}>
                <Text style={styles.methodTitle}>C1 karar geçmişi</Text>
                <Text style={styles.caption}>{historyStatus}</Text>
              </View>
              <Chevron open={historyOpen} />
            </Pressable>
            {historyOpen ? (
              <View nativeID={historyId} style={styles.historyBody}>
                {first ? (
                  <View style={styles.historyFacts}>
                    <Text style={styles.metric}>İlk karar · {formatSelection(first.market)} · {formatRate(first.quote)}</Text>
                    <Text style={styles.caption}>
                      {first.state.elapsed}′ · {first.state.homeScore}–{first.state.awayScore} · {first.state.period === "1H" ? "İlk yarı" : "İkinci yarı"}
                    </Text>
                    {first.reference ? <Text style={styles.caption}>
                      Aynı andaki BTB: {formatSelection(first.reference.market)} · {formatRate(first.reference.quote)}
                    </Text> : null}
                    <Text style={styles.caption}>Geçmişteki varsayımsal karar ve oran.</Text>
                  </View>
                ) : null}
                {method(data.proposals[1]!)}
              </View>
            ) : null}
          </View>
          {!query.isLoading && (!current || historyQuery.isError) ? (
            <Pressable accessibilityRole="button"
              accessibilityState={{ busy: query.isFetching || historyQuery.isFetching }}
              disabled={query.isFetching || historyQuery.isFetching || !focused}
              onPress={() => { if (!current) void query.refetch(); if (historyQuery.isError) void historyQuery.refetch(); }}
              style={({ pressed, hovered }) => [styles.refresh, hovered && styles.hover, pressed && styles.pressed]}>
              <MaterialCommunityIcons accessible={false} color={semantic.intelligence} name="refresh" size={iconSizes.inline} />
              <Text style={styles.refreshText}>{query.isFetching || historyQuery.isFetching ? "Yenileniyor…" : "Yenile"}</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { borderRadius: radii.lg, borderWidth: 1, borderColor: colors.borderSoft, marginVertical: spacing.md, overflow: "hidden" },
  header: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingHorizontal: spacing.lg, paddingVertical: spacing.md, minHeight: 64 },
  copy: { flex: 1, minWidth: 0, gap: spacing.xs },
  iconTile: { width: 36, height: 36, borderRadius: radii.md, alignItems: "center", justifyContent: "center", backgroundColor: colors.blueSoft },
  title: { ...typeScale.moduleTitle, color: colors.text },
  caption: { ...typeScale.bodyCompact, color: colors.textMuted },
  body: { borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.borderSoft, padding: spacing.lg, gap: spacing.md },
  summary: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, alignItems: "center", justifyContent: "space-between" },
  sectionTitle: { ...typeScale.label, color: colors.text },
  research: { ...typeScale.label, color: semantic.intelligence, backgroundColor: colors.blueSoft, borderRadius: radii.round, paddingHorizontal: spacing.md, paddingVertical: spacing.xs },
  methods: { gap: spacing.sm },
  wideMethods: { flexDirection: "row", alignItems: "flex-start" },
  method: { minWidth: 0, borderWidth: 1, borderColor: colors.borderSoft, borderRadius: radii.md, backgroundColor: colors.background, overflow: "hidden" },
  wideMethod: { flex: 1 },
  methodToggle: { minHeight: 52, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, flexDirection: "row", alignItems: "center", gap: spacing.sm },
  methodTitle: { ...typeScale.label, color: colors.text },
  selection: { ...typeScale.bodyCompact, color: colors.text },
  rate: { ...typeScale.label, color: semantic.intelligence, borderRadius: radii.sm, backgroundColor: colors.blueSoft, overflow: "hidden", paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, fontVariant: ["tabular-nums"] },
  methodBody: { borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.borderSoft, padding: spacing.md, gap: spacing.xs },
  metric: { ...typeScale.bodyCompact, color: colors.text },
  historyBody: { borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.borderSoft, padding: spacing.md, gap: spacing.md },
  historyFacts: { gap: spacing.xs },
  shadow: { alignItems: "flex-start", gap: spacing.sm, padding: spacing.md, borderRadius: radii.md, borderWidth: 1, borderColor: colors.borderSoft },
  forecastGrid: { alignSelf: "stretch", flexDirection: "row", flexWrap: "wrap", gap: spacing.md },
  forecastCell: { gap: spacing.xs, flexGrow: 1, alignItems: "flex-start" },
  hover: { backgroundColor: colors.surfaceStrong },
  pressed: { opacity: 0.8 },
  focus: { outlineColor: semantic.intelligence, outlineWidth: 2, outlineStyle: "solid", outlineOffset: -2 },
  refresh: { minHeight: 44, paddingHorizontal: spacing.md, borderRadius: radii.md, alignSelf: "flex-start", flexDirection: "row", alignItems: "center", gap: spacing.sm },
  refreshText: { ...typeScale.label, color: semantic.intelligence }
});
