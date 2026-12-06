import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";
import type { DataQualityIssue, DataQualityKind } from "@/src/utils/data-quality";
import { colors, iconSizes, interaction, radii, semantic, spacing, typeScale } from "@/src/theme/theme";

const issueNames: Record<DataQualityKind, string> = { STATISTICS: "Saha istatistikleri", ODDS: "Oran", SETTLEMENT: "Karar sonucu", LIVE_CONTEXT: "Gol ve kart akışı" };

/**
 * One "Veri durumu" notice for a detail screen (NXT-OBS-270). It lists only
 * what the screen's own data says is missing or out of date, and renders
 * nothing when every source is in order. Display only, on Android and web.
 */
export function DataQualityNotice({ issues, compact = false, style }: { issues: readonly DataQualityIssue[]; compact?: boolean; style?: StyleProp<ViewStyle> }) {
  const [open, setOpen] = useState(false);
  if (!issues.length) return null;
  const label = `Veri durumu: ${issues.map((issue) => issue.text).join(" ")}`;
  const details = issues.map((issue) => <Text key={issue.kind} style={styles.copy}>{issue.text}</Text>);
  if (compact) return (
    <View style={[styles.compact, style]}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} aria-expanded={open}
        onPress={() => setOpen(!open)} style={({ pressed }) => [styles.toggle, pressed && styles.pressed]}>
        <MaterialCommunityIcons aria-hidden color={semantic.warning} name="database-alert-outline" size={iconSizes.inline} />
        <View style={styles.toggleCopy}>
          <Text style={styles.title}>Veri durumu</Text>
          <Text style={styles.footnote}>{issues.map((issue) => issueNames[issue.kind]).join(" · ")}</Text>
        </View>
        <MaterialCommunityIcons aria-hidden color={colors.blue} name={open ? "chevron-up" : "chevron-down"} size={iconSizes.small} />
      </Pressable>
      {open ? <View style={styles.details}>{details}</View> : null}
    </View>
  );
  return (
    <View accessible accessibilityLabel={label} accessibilityLiveRegion="polite" style={[styles.notice, style]}>
      <View style={styles.heading}>
        <MaterialCommunityIcons color={semantic.warning} name="database-alert-outline" size={iconSizes.inline} />
        <Text style={styles.title}>Veri durumu</Text>
      </View>
      {details}
      <Text style={styles.footnote}>Ekranın geri kalanı son doğrulanan verilerle gösteriliyor.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  notice: { gap: spacing.xs, padding: spacing.lg, borderRadius: radii.lg, borderWidth: 1, borderColor: semantic.warning, backgroundColor: colors.backgroundElevated },
  heading: { flexDirection: "row", alignItems: "center", gap: spacing.sm, marginBottom: spacing.xs },
  compact: { backgroundColor: colors.backgroundElevated, borderRadius: radii.md, borderWidth: 1, borderColor: colors.borderSoft },
  toggle: { flexDirection: "row", alignItems: "center", gap: spacing.sm, paddingHorizontal: spacing.md, paddingVertical: spacing.xs, minHeight: interaction.minTouchTarget },
  toggleCopy: { flex: 1, minWidth: 0, flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: spacing.sm },
  details: { gap: spacing.xs, paddingHorizontal: spacing.md, paddingBottom: spacing.sm },
  pressed: { opacity: 0.72 },
  title: { ...typeScale.body, color: colors.text, fontWeight: "700" },
  copy: { ...typeScale.bodyCompact, color: colors.text },
  footnote: { ...typeScale.meta, color: colors.textMuted, marginTop: spacing.xs }
});
