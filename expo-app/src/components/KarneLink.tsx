import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, type StyleProp, type ViewStyle } from "react-native";
import { colors, iconSizes, interaction, radii, spacing, typeScale } from "@/src/theme/theme";

/**
 * The way into Karne (owner 2026-12-05) from Özet's week, the Karar günlüğü
 * and Daha Fazla: the analytical blue on its soft fill, like SectionHeader's
 * "more of the same data" action, never the green primary action.
 */
export function KarneLink({ compact = false, label = "Karne", style }: { compact?: boolean; label?: string; style?: StyleProp<ViewStyle> }) {
  const router = useRouter();
  return (
    <Pressable accessibilityHint="Model başladığından beri performans ekranını açar" accessibilityRole="link" accessibilityLabel={label}
      onPress={() => router.push("/karne" as never)}
      style={({ hovered, pressed }) => [styles.button, hovered && styles.hovered, pressed && styles.pressed, style]}>
      <MaterialCommunityIcons aria-hidden color={colors.blue} name="chart-line" size={iconSizes.inline} />
      <Text style={styles.text}>{label}</Text>
      {compact ? null : <MaterialCommunityIcons aria-hidden color={colors.blue} name="chevron-right" size={iconSizes.inline} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { flexDirection: "row", alignItems: "center", alignSelf: "flex-start", gap: 4, minHeight: interaction.minTouchTarget,
    paddingHorizontal: spacing.md, borderRadius: radii.round, backgroundColor: colors.blueSoft },
  text: { ...typeScale.bodyCompact, color: colors.blue, fontWeight: "700" },
  hovered: { backgroundColor: colors.surfaceStrong },
  pressed: { opacity: 0.78 }
});
