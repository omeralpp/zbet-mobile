import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, type StyleProp, type ViewStyle } from "react-native";
import { colors, iconSizes, radii, spacing, typeScale } from "@/src/theme/theme";

/**
 * The app's one way to open Bilyoner (owner requests 2026-11-03, NXT-OBS-243).
 *
 * Every screen used to draw its own Bilyoner action: a 48 pt outlined box on
 * Maç detayı, a 50 pt full-width pill on Toto, plain text links elsewhere, and
 * two spellings of the suffix. The owner then chose one look for all of them:
 * the theme turquoise (Toto green until 2026-12-02) with dark ink, spanning its column with the label centred,
 * shaped like Super kararı's "Maç detayına git" (56 pt, 18 pt corners). It
 * keeps the front-vowel spelling "Bilyoner'de" and announces itself as a
 * link, because it leaves the app.
 */
export function BilyonerButton({
  hint,
  label = "Bilyoner'de aç",
  onPress,
  style,
  icon = "open-in-new",
  role = "link",
  variant = "primary",
  busy = false
}: {
  hint: string;
  label?: string;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
  /** Filling the owner's Bilyoner betslip stays in the app: a button with its own icon. */
  icon?: "open-in-new" | "ticket-confirmation-outline";
  role?: "link" | "button";
  variant?: "primary" | "secondary";
  busy?: boolean;
}) {
  const secondary = variant === "secondary";
  return (
    <Pressable
      accessibilityHint={hint}
      accessibilityLabel={label}
      accessibilityRole={role}
      accessibilityState={{ busy }}
      onPress={onPress}
      style={({ hovered, pressed }) => [styles.button, secondary && styles.secondary, hovered && styles.hover, pressed && styles.pressed, style]}
    >
      <Text style={[styles.label, secondary && styles.secondaryLabel]}>{label}</Text>
      <MaterialCommunityIcons aria-hidden color={secondary ? colors.blue : colors.background} name={icon} size={iconSizes.small} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: "center",
    alignSelf: "stretch",
    // Theme turquoise (owner 2026-12-02), replacing the Toto green.
    backgroundColor: colors.teal,
    borderRadius: 18,
    flexDirection: "row",
    gap: spacing.sm,
    justifyContent: "center",
    minHeight: 56,
    paddingHorizontal: spacing.lg
  },
  hover: { opacity: 0.9 },
  pressed: { opacity: 0.8 },
  label: { ...typeScale.identity, color: colors.background, fontWeight: "700" },
  secondary: { alignSelf: "flex-start", minHeight: 44, paddingHorizontal: spacing.md, borderRadius: radii.round, backgroundColor: colors.backgroundElevated, borderColor: colors.borderSoft, borderWidth: 1 },
  secondaryLabel: { ...typeScale.bodyCompact, color: colors.blue, fontWeight: "700" }
});
