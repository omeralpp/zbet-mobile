import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useState } from "react";
import { Platform, Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { colors, iconSizes, interaction, radii, semantic, spacing, typeScale } from "@/src/theme/theme";
import { BtbIcon, type BtbIconName } from "./BtbIcon";

type SectionHeaderProps = {
  title: string;
  icon?: BtbIconName;
  caption?: string;
  actionLabel?: string;
  onAction?: () => void;
};

export function SectionHeader({
  title,
  icon,
  caption,
  actionLabel,
  onAction
}: SectionHeaderProps) {
  const [focused, setFocused] = useState(false);
  const { width, fontScale } = useWindowDimensions();
  const stacked = width / Math.max(1, fontScale) < 225;
  return (
    <View style={[styles.container, stacked && styles.stacked]}>
      <View style={stacked ? undefined : styles.copy}>
        <View style={styles.titleRow}>
          {icon ? <BtbIcon color={icon === "live" ? semantic.live : semantic.intelligence} name={icon} size={iconSizes.control} /> : null}
          <Text accessibilityRole="header" aria-level={2} style={styles.title}>{title}</Text>
        </View>
        {caption ? <Text style={styles.caption}>{caption}</Text> : null}
      </View>
      {actionLabel && onAction ? (
        <Pressable
          accessibilityLabel={`${title}, ${actionLabel}`}
          accessibilityRole="button"
          onBlur={() => setFocused(false)}
          onFocus={() => setFocused(true)}
          onPress={onAction}
          style={({ pressed, hovered }) => [
            styles.actionButton,
            hovered && styles.hovered,
            Platform.OS === "web" && focused && styles.focused,
            pressed && styles.pressed
          ]}
        >
          <Text style={styles.action}>{actionLabel}</Text>
          <MaterialCommunityIcons accessible={false} name="chevron-right" color={colors.blue} size={iconSizes.inline} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    gap: spacing.md,
    marginTop: spacing.xxl,
    marginBottom: spacing.md
  },
  copy: {
    flex: 1,
    minWidth: 0
  },
  stacked: { flexDirection: "column", alignItems: "flex-start", gap: spacing.sm },
  titleRow: { flexDirection: "row", alignItems: "center", gap: spacing.xs },
  title: {
    color: colors.text,
    flexShrink: 1,
    ...typeScale.moduleTitle
  },
  caption: {
    color: colors.textMuted,
    ...typeScale.bodyCompact,
    marginTop: 2
  },
  action: {
    color: colors.blue,
    flexShrink: 1,
    ...typeScale.bodyCompact,
    fontWeight: "700"
  },
  // The analytical blue on its own soft fill: a way into more of the same
  // data, never mistaken for the green primary action.
  actionButton: {
    alignItems: "center",
    backgroundColor: colors.blueSoft,
    borderRadius: radii.round,
    justifyContent: "center",
    minHeight: interaction.minTouchTarget,
    maxWidth: "100%",
    flexDirection: "row",
    gap: 2,
    paddingHorizontal: spacing.md
  },
  hovered: { backgroundColor: colors.surfaceStrong },
  focused: { outlineColor: semantic.intelligence, outlineOffset: -2, outlineStyle: "solid", outlineWidth: 2 },
  pressed: { opacity: 0.78 }
});
