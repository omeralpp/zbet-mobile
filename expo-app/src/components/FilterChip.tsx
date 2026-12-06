import { useState } from "react";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Platform, Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";
import { colors, iconSizes, interaction, radii, semantic, spacing, typeScale } from "@/src/theme/theme";
import { controlHeight, controlHitSlop, controlRadius } from "./FilterControls";

export function FilterChip({
  label,
  count,
  countUnit = "kayıt",
  selected,
  onPress,
  dot,
  style,
  compact = false
}: {
  label: string;
  count?: number;
  countUnit?: string;
  selected: boolean;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
  /** Status colour of what the chip filters to, drawn as a leading dot. */
  dot?: string | undefined;
  /** The 36-point Karar günlüğü size (touch target kept by hit slop). */
  compact?: boolean;
}) {
  const [focused, setFocused] = useState(false);
  return (
    <Pressable
      accessibilityLabel={count === undefined ? label : `${label}, ${count} ${countUnit}`}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      aria-pressed={selected}
      hitSlop={compact ? controlHitSlop : undefined}
      onBlur={() => setFocused(false)}
      onFocus={() => setFocused(true)}
      onPress={onPress}
      style={({ pressed, hovered }) => [
        styles.chip,
        compact && styles.compact,
        style,
        hovered && !selected && styles.hovered,
        selected && styles.selected,
        Platform.OS === "web" && focused && styles.focused,
        pressed && styles.pressed
      ]}
    >
      <View aria-hidden style={styles.mark}>
        {selected ? <MaterialCommunityIcons color={colors.onAction} name="check" size={iconSizes.small} />
          : dot ? <View style={[styles.dot, { backgroundColor: dot }]} /> : null}
      </View>
      <Text style={[styles.label, compact && styles.compactLabel, selected && styles.selectedLabel]}>{label}</Text>
      {count === undefined ? null : (
        <Text style={[styles.count, compact && styles.compactCount, selected && styles.selectedLabel]}>{count}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: interaction.minTouchTarget,
    flexDirection: "row",
    flexShrink: 1,
    maxWidth: "100%",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: spacing.md,
    borderRadius: radii.round,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border
  },
  compact: { minHeight: controlHeight, height: controlHeight, paddingHorizontal: 12, borderRadius: controlRadius },
  compactLabel: { fontSize: 13, lineHeight: 18 },
  compactCount: { fontSize: 14, lineHeight: 18 },
  hovered: {
    backgroundColor: colors.surfaceStrong
  },
  selected: {
    backgroundColor: colors.actionFill,
    borderColor: colors.actionFill
  },
  focused: { outlineColor: semantic.intelligence, outlineOffset: 1, outlineStyle: "solid", outlineWidth: 2 },
  mark: { width: iconSizes.small, alignItems: "center", justifyContent: "center" },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4
  },
  label: {
    flexShrink: 1,
    color: colors.text,
    ...typeScale.body,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "700"
  },
  count: {
    color: colors.text,
    ...typeScale.metricCompact,
    fontSize: 16
  },
  selectedLabel: {
    color: colors.onAction
  },
  pressed: {
    opacity: 0.7
  }
});
