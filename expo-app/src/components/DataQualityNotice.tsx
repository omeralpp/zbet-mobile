import { MaterialCommunityIcons } from "@expo/vector-icons";
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";
import type { DataQualityIssue } from "@/src/utils/data-quality";
import { colors, iconSizes, radii, semantic, spacing, typeScale } from "@/src/theme/theme";

/**
 * One "Veri durumu" notice for a detail screen (NXT-OBS-270). It lists only
 * what the screen's own data says is missing or out of date, and renders
 * nothing when every source is in order. Display only, on Android and web.
 */
export function DataQualityNotice({ issues, style }: { issues: readonly DataQualityIssue[]; style?: StyleProp<ViewStyle> }) {
  if (!issues.length) return null;
  const label = `Veri durumu: ${issues.map((issue) => issue.text).join(" ")}`;
  return (
    <View accessible accessibilityLabel={label} accessibilityLiveRegion="polite" style={[styles.notice, style]}>
      <View style={styles.heading}>
        <MaterialCommunityIcons color={semantic.warning} name="database-alert-outline" size={iconSizes.inline} />
        <Text style={styles.title}>Veri durumu</Text>
      </View>
      {issues.map((issue) => (
        <Text key={issue.kind} style={styles.copy}>{issue.text}</Text>
      ))}
      <Text style={styles.footnote}>Ekranın geri kalanı son doğrulanan verilerle gösteriliyor.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  notice: { gap: spacing.xs, padding: spacing.lg, borderRadius: radii.lg, borderWidth: 1, borderColor: semantic.warning, backgroundColor: colors.backgroundElevated },
  heading: { flexDirection: "row", alignItems: "center", gap: spacing.sm, marginBottom: spacing.xs },
  title: { ...typeScale.body, color: colors.text, fontWeight: "700" },
  copy: { ...typeScale.bodyCompact, color: colors.text },
  footnote: { ...typeScale.meta, color: colors.textMuted, marginTop: spacing.xs }
});
