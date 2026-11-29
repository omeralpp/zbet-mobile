import { useRef, useState, type PropsWithChildren } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Platform, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { mobileApi } from "@/src/api";
import { MobileApiError } from "@/src/api/mobile-api";
import { adaptationDeviationsQuery, queryKeys } from "@/src/api/queries";
import type { AdaptationDeviations, DeviationBand, DeviationBandChange } from "@/src/api/adaptations-schema";
import { SegmentedControl } from "@/src/components/FilterControls";
import { Screen } from "@/src/components/Screen";
import { EmptyState, ErrorState, LoadingState } from "@/src/components/StateView";
import { describeUiError } from "@/src/components/ui-error";
import { isAtLeast } from "@/src/layout/breakpoints";
import { useBreakpoint } from "@/src/layout/use-breakpoint";
import { colors, iconSizes, interaction, radii, semantic, spacing, typeScale } from "@/src/theme/theme";

const isWeb = Platform.OS === "web";
const number = new Intl.NumberFormat("tr-TR");
const activityOptions = [{ id: "ACTIVE", label: "Aktif" }, { id: "PASSIVE", label: "Pasif" }] as const;

function formatBand(deviation: string) {
  return `±${deviation.replace(".", ",")}`;
}

function formatCounter(value: number | null) {
  return value === null ? "Belirtilmemiş" : number.format(value);
}

function formatChange(at: string) {
  const date = new Date(at);
  return Number.isFinite(date.getTime())
    ? date.toLocaleString("tr-TR", { timeZone: "Europe/Istanbul", day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })
    : at;
}

function saveError(error: unknown) {
  if (error instanceof MobileApiError) {
    if (error.code === "LAST_ACTIVE_BAND") return "En az bir bant aktif kalmalı.";
    if (error.code === "ADAPTATIONS_READ_ONLY") return "Düzenleme şu anda kullanılamıyor. Bantları yenileyip tekrar kontrol et.";
    if (error.code === "INVALID_ADAPTATION") return "Sayaç 1–100.000 arasında bir tam sayı olmalı.";
  }
  return `Değişiklik kaydedilemedi. ${describeUiError(error).message}`;
}

function BandButton({ title, label, onPress, disabled = false, primary = false, id }: {
  title: string;
  label?: string;
  onPress: () => void;
  disabled?: boolean;
  primary?: boolean;
  id?: string;
}) {
  const [focused, setFocused] = useState(false);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label ?? title} disabled={disabled} nativeID={id}
      onBlur={() => setFocused(false)} onFocus={() => setFocused(true)} onPress={onPress}
      style={({ pressed, hovered }) => [
        styles.button, primary && styles.primaryButton, hovered && !disabled && !primary && styles.buttonHover,
        focused && isWeb && styles.focused, disabled && styles.disabled, pressed && styles.pressed
      ]}>
      <Text style={[styles.buttonText, primary && styles.primaryButtonText]}>{title}</Text>
    </Pressable>
  );
}

function BandRow({ band, editable, activeCount, savingBand, onSave }: {
  band: DeviationBand;
  editable: boolean;
  activeCount: number;
  savingBand: string | null;
  onSave: (deviation: string, change: DeviationBandChange) => Promise<boolean>;
}) {
  const [editing, setEditing] = useState(false);
  const [counterDraft, setCounterDraft] = useState<string | null>(null);
  const [activeDraft, setActiveDraft] = useState<boolean | null>(null);
  const [feedback, setFeedback] = useState<{ message: string; error: boolean } | null>(null);
  const counter = counterDraft ?? (band.counter === null ? "" : String(band.counter));
  const active = activeDraft ?? band.active;
  const parsed = Number(counter.trim());
  const valid = /^\d{1,6}$/.test(counter.trim()) && parsed >= 1 && parsed <= 100000;
  const changesCounter = valid && parsed !== band.counter;
  const changesActive = active !== band.active;
  const wouldCloseLastBand = band.active && !active && activeCount <= 1;
  const counterError = !valid && (counterDraft !== null || changesActive);
  const name = formatBand(band.deviation);
  const label = `${name} bandı`;
  const editId = `edit-deviation-${band.deviation}`;
  const counterHintId = `counter-hint-${band.deviation}`;
  const saving = savingBand === band.deviation;

  const closeEditor = () => {
    setEditing(false);
    setCounterDraft(null);
    setActiveDraft(null);
    // The save or cancel control disappears with the form. Return web focus to the entry point.
    if (isWeb) requestAnimationFrame(() => document.getElementById(editId)?.focus());
  };

  const save = async () => {
    if (!valid || wouldCloseLastBand || (!changesCounter && !changesActive) || savingBand !== null) return;
    setFeedback(null);
    try {
      const saved = await onSave(band.deviation, {
        ...(changesCounter ? { counter: parsed } : {}),
        ...(changesActive ? { active } : {})
      });
      if (saved) {
        closeEditor();
        setFeedback({ message: `${label} kaydedildi.`, error: false });
      }
    } catch (error) {
      setFeedback({ message: saveError(error), error: true });
    }
  };

  return (
    <View style={styles.band}>
      <View style={styles.bandRow}>
        <View style={styles.bandCopy}>
          <Text accessibilityRole="header" aria-level={3} style={styles.bandTitle}>{label}</Text>
          <Text style={[styles.status, band.active ? styles.statusActive : styles.statusPassive]}>{band.active ? "Aktif" : "Pasif"}</Text>
        </View>
        <View style={styles.counterSummary}>
          <Text style={styles.fieldLabel}>Sayaç</Text>
          <Text style={styles.counterValue}>{formatCounter(band.counter)}</Text>
        </View>
        {editable && !editing ? (
          <BandButton id={editId} title="Düzenle" label={`${name} bandını düzenle`}
            onPress={() => { setFeedback(null); setEditing(true); }} />
        ) : null}
      </View>

      {editable && editing ? (
        <View style={styles.editor}>
          <View style={styles.editorFields}>
            <View style={styles.field}>
              <Text style={styles.fieldLabel}>Yeni sayaç</Text>
              <TextInput accessibilityLabel={`${name} bandının yeni sayacı`} aria-describedby={counterHintId}
                aria-invalid={counterError} autoFocus editable={!saving} inputMode="numeric" keyboardType="number-pad"
                onChangeText={(text) => { setCounterDraft(text); setFeedback(null); }}
                style={[styles.counterInput, counterError && styles.inputInvalid]} value={counter} />
              <Text nativeID={counterHintId} accessibilityLiveRegion={counterError ? "polite" : "none"}
                style={[styles.caption, counterError && styles.warning]}>1–100.000 arasında bir tam sayı.</Text>
            </View>
            <View style={styles.field}>
              <Text style={styles.fieldLabel}>Tahmin durumu</Text>
              <SegmentedControl fill roomy label={`${name} bandının tahmin durumu`} options={activityOptions}
                value={active ? "ACTIVE" : "PASSIVE"} onChange={(value) => {
                  if (saving) return;
                  setActiveDraft(value === "ACTIVE");
                  setFeedback(null);
                }} />
              <Text style={styles.caption}>{active ? "Bu banttaki maçlar tahmin alır." : "Bu banttaki maçlar yüklenir, tahmin almaz."}</Text>
            </View>
          </View>
          {wouldCloseLastBand ? <Text role="alert" style={[styles.caption, styles.warning]}>En az bir bant aktif kalmalı.</Text> : null}
          {changesActive && !wouldCloseLastBand ? <Text style={styles.caption}>Aktiflik kaydedilince canlı tahminde hemen geçerli olur.</Text> : null}
          <View style={styles.editorActions}>
            <BandButton title="Vazgeç" label={`${name} bandındaki değişikliklerden vazgeç`} disabled={saving}
              onPress={() => { closeEditor(); setFeedback(null); }} />
            <BandButton title={saving ? "Kaydediliyor" : "Kaydet"} label={`${name} bandını kaydet`} primary
              disabled={!valid || wouldCloseLastBand || savingBand !== null || (!changesCounter && !changesActive)}
              onPress={() => { void save(); }} />
          </View>
        </View>
      ) : null}
      {feedback ? (
        <Text accessibilityLiveRegion="polite" role={feedback.error ? "alert" : "status"}
          style={[styles.feedback, feedback.error ? styles.warning : styles.confirmed]}>{feedback.message}</Text>
      ) : null}
    </View>
  );
}

function Panel({ children }: PropsWithChildren) {
  return <View style={styles.panel}>{children}</View>;
}

export default function AdaptationsScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const query = useQuery(adaptationDeviationsQuery);
  const breakpoint = useBreakpoint();
  const wide = isWeb && isAtLeast(breakpoint, "wide");
  const [helpOpen, setHelpOpen] = useState(false);
  const [savingBand, setSavingBand] = useState<string | null>(null);
  const busy = useRef(false);
  const mutation = useMutation({
    mutationFn: ({ deviation, change }: { deviation: string; change: DeviationBandChange }) => mobileApi.updateAdaptationDeviation(deviation, change),
    onMutate: () => queryClient.cancelQueries({ queryKey: queryKeys.adaptationDeviations }),
    onSuccess: (data: AdaptationDeviations) => queryClient.setQueryData(queryKeys.adaptationDeviations, data)
  });

  const data = query.data;
  const editable = isWeb && data?.editable === true;
  const activeCount = data?.bands.filter((band) => band.active).length ?? 0;
  const save = async (deviation: string, change: DeviationBandChange) => {
    if (busy.current || !editable) return false;
    busy.current = true;
    setSavingBand(deviation);
    try {
      await mutation.mutateAsync({ deviation, change });
      return true;
    } finally {
      busy.current = false;
      setSavingBand(null);
    }
  };

  const readOnly = !isWeb ? "Bantları burada inceleyebilir, web uygulamasında düzenleyebilirsin."
    : data && !editable ? data.readOnlyReason ?? "Bant düzenleme şu anda kullanılamıyor." : null;
  const help = (
    <Panel>
      <Pressable accessibilityLabel="Bantlar nasıl çalışır?" accessibilityRole="button" accessibilityState={{ expanded: helpOpen }} aria-expanded={helpOpen}
        onPress={() => setHelpOpen((open) => !open)} style={({ pressed }) => [styles.helpButton, pressed && styles.pressed]}>
        <Text style={styles.helpTitle}>Bantlar nasıl çalışır?</Text>
        <MaterialCommunityIcons accessible={false} color={semantic.intelligence} name={helpOpen ? "chevron-up" : "chevron-down"} size={iconSizes.control} />
      </Pressable>
      {helpOpen ? (
        <View style={styles.helpCopy}>
          <Text style={styles.caption}>Sayaç, bant için gereken benzer geçmiş maç sayısıdır. Maç, sayacı karşılanan ilk banda alınır. Hiçbir bandı karşılamayan maç yüklenmez.</Text>
          <Text style={styles.caption}>Aktif banttakiler tahmin alır. Pasif banttakiler yalnızca yüklenir.</Text>
          <Text style={styles.caption}>Sayaç bir sonraki yüklemede ve maç öncesi oran kontrolünde, aktiflik ise canlı tahminde hemen uygulanır.</Text>
        </View>
      ) : null}
    </Panel>
  );

  return (
    <Screen edgeSwipeBack onEdgeSwipeBack={() => {
      if (router.canGoBack()) router.back();
      else router.replace("/more");
    }} title="Sapma bantları" wide={wide}>
      <View style={[styles.columns, wide && styles.columnsWide]}>
        <View style={[styles.main, wide && styles.mainWide]}>
          {readOnly ? (
            <View style={styles.banner}>
              <MaterialCommunityIcons accessible={false} color={semantic.intelligence} name={isWeb ? "lock-outline" : "monitor"} size={iconSizes.inline} />
              <Text style={styles.bannerText}>{readOnly}</Text>
            </View>
          ) : null}
          {!wide ? help : null}
          {data ? (
            <>
              <View style={styles.summary}>
                <Text accessibilityRole="header" aria-level={2} style={styles.sectionTitle}>Bantlar</Text>
                {data.bands.length ? <Text style={styles.caption}>{activeCount} aktif · {data.bands.length - activeCount} pasif</Text> : null}
              </View>
              {query.isError ? (
                <View style={styles.banner}>
                  <Text style={styles.bannerText}>Son alınan bantlar gösteriliyor.</Text>
                  <BandButton title="Yenile" onPress={() => { void query.refetch(); }} />
                </View>
              ) : null}
              {data.bands.length ? (
                <Panel>
                  {data.bands.map((band) => (
                    <BandRow key={band.deviation} band={band} activeCount={activeCount} editable={editable} savingBand={savingBand} onSave={save} />
                  ))}
                </Panel>
              ) : <EmptyState title="Bant bulunamadı" message="Tanımlanan sapma bantları burada görünür." />}
            </>
          ) : query.isError ? <ErrorState error={query.error} onRetry={() => { void query.refetch(); }} />
            : <LoadingState label="Bantlar yükleniyor" />}
        </View>

        <View style={[styles.secondary, wide && styles.secondaryWide]}>
          {wide ? help : null}

          {data ? (
            <View style={styles.history}>
              <Text accessibilityRole="header" aria-level={2} style={styles.sectionTitle}>Son değişiklikler</Text>
              <Panel>
                {data.changes.length ? data.changes.map((item, index) => (
                  <View key={`${item.changedAt}:${item.deviation}:${index}`} style={styles.historyRow}>
                    <View style={styles.historyHeading}>
                      <Text style={styles.bandTitle}>{formatBand(item.deviation)} bandı</Text>
                      <Text style={styles.caption}>{formatChange(item.changedAt)}</Text>
                    </View>
                    {item.counter.from !== item.counter.to ? (
                      <Text style={styles.historyChange}>Sayaç {formatCounter(item.counter.from)} → {formatCounter(item.counter.to)}</Text>
                    ) : null}
                    {item.active.from !== item.active.to ? (
                      <Text style={styles.historyChange}>{item.active.to ? "Pasif → Aktif" : "Aktif → Pasif"}</Text>
                    ) : null}
                  </View>
                )) : <Text style={styles.historyRow}>{data.editable ? "Henüz değişiklik kaydı yok." : "Değişiklik geçmişi bu kaynakta sunulmuyor."}</Text>}
              </Panel>
            </View>
          ) : null}
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  columns: { gap: spacing.xl },
  columnsWide: { flexDirection: "row", alignItems: "flex-start", gap: spacing.xxl },
  main: { minWidth: 0, gap: spacing.md },
  mainWide: { flex: 5 },
  secondary: { minWidth: 0, gap: spacing.xl },
  secondaryWide: { flex: 3 },
  summary: { flexDirection: "row", flexWrap: "wrap", alignItems: "baseline", justifyContent: "space-between", gap: spacing.sm },
  sectionTitle: { color: colors.text, ...typeScale.identity, fontWeight: "800" },
  caption: { color: colors.textMuted, ...typeScale.bodyCompact },
  banner: { flexDirection: "row", alignItems: "center", gap: spacing.sm, padding: spacing.md, borderRadius: radii.md,
    borderWidth: 1, borderColor: colors.borderSoft, backgroundColor: colors.surface },
  bannerText: { flex: 1, minWidth: 0, color: colors.text, ...typeScale.bodyCompact },
  panel: { borderRadius: radii.lg, borderWidth: 1, borderColor: colors.borderSoft, backgroundColor: colors.backgroundElevated },
  band: { paddingHorizontal: spacing.lg, paddingVertical: spacing.md, gap: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.borderSoft },
  bandRow: { minHeight: 56, flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: spacing.md },
  bandCopy: { flex: 1, minWidth: 104, gap: spacing.xs },
  bandTitle: { color: colors.text, ...typeScale.identity, fontWeight: "700" },
  status: { alignSelf: "flex-start", borderRadius: radii.round, paddingHorizontal: spacing.sm, paddingVertical: 2,
    ...typeScale.label, letterSpacing: 0, fontWeight: "700" },
  statusActive: { color: semantic.positive, backgroundColor: semantic.positiveSoft },
  statusPassive: { color: colors.textMuted, backgroundColor: colors.surfaceStrong },
  counterSummary: { minWidth: 42, flexShrink: 1, gap: 2 },
  fieldLabel: { color: colors.textMuted, ...typeScale.bodyCompact, fontWeight: "700" },
  counterValue: { color: colors.text, ...typeScale.metricCompact, fontSize: 18, lineHeight: 22 },
  editor: { gap: spacing.md, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.borderSoft, paddingTop: spacing.md },
  editorFields: { flexDirection: "row", flexWrap: "wrap", columnGap: spacing.lg, rowGap: spacing.md },
  field: { flexGrow: 1, flexBasis: 170, minWidth: 0, gap: spacing.xs },
  counterInput: { width: "100%", minHeight: interaction.minTouchTarget, paddingHorizontal: spacing.sm,
    borderWidth: 1, borderColor: colors.border, borderRadius: radii.md, color: colors.text, backgroundColor: colors.background, ...typeScale.body },
  inputInvalid: { borderColor: semantic.warning },
  editorActions: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "flex-end", gap: spacing.sm },
  button: { minHeight: interaction.minTouchTarget, paddingHorizontal: spacing.md, justifyContent: "center",
    borderRadius: radii.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  buttonHover: { backgroundColor: colors.surfaceStrong },
  primaryButton: { backgroundColor: colors.actionFill, borderColor: colors.actionFill },
  buttonText: { color: colors.text, ...typeScale.bodyCompact, fontWeight: "700" },
  primaryButtonText: { color: colors.onAction },
  focused: { outlineColor: semantic.intelligence, outlineOffset: 1, outlineStyle: "solid", outlineWidth: 2 },
  disabled: { opacity: 0.45 },
  pressed: { opacity: 0.76 },
  feedback: { ...typeScale.bodyCompact },
  warning: { color: semantic.warning },
  confirmed: { color: semantic.positive },
  helpButton: { minHeight: interaction.minTouchTarget, flexDirection: "row", alignItems: "center", gap: spacing.sm, padding: spacing.md },
  helpTitle: { flex: 1, minWidth: 0, color: semantic.intelligence, ...typeScale.bodyCompact, fontWeight: "700" },
  helpCopy: { gap: spacing.sm, paddingHorizontal: spacing.md, paddingBottom: spacing.md },
  history: { gap: spacing.sm },
  historyRow: { color: colors.textMuted, ...typeScale.bodyCompact, paddingHorizontal: spacing.lg, paddingVertical: spacing.md, gap: spacing.xs,
    borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.borderSoft },
  historyHeading: { flexDirection: "row", flexWrap: "wrap", alignItems: "baseline", justifyContent: "space-between", gap: spacing.xs },
  historyChange: { color: colors.text, ...typeScale.bodyCompact }
});
