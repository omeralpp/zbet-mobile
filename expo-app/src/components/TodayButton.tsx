import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Pressable, StyleSheet } from "react-native";
import { colors, interaction, radii } from "@/src/theme/theme";

/**
 * The brand bar's way into Bugün neler oldu (owner 2026-12-05), beside the
 * refresh control and in its shape. Desktop web reaches the same screen
 * from the sidebar's Daha Fazla, the command palette and Özet.
 */
export function TodayButton() {
  const router = useRouter();
  return (
    <Pressable accessibilityHint="Bugünün kararlarını, kuponlarını ve Toto'sunu tek akışta açar" accessibilityLabel="Bugün neler oldu"
      accessibilityRole="link" onPress={() => router.push("/today" as never)}
      style={({ hovered, pressed }) => [styles.button, hovered && styles.hovered, pressed && styles.pressed]}>
      <MaterialCommunityIcons aria-hidden color={colors.blue} name="bell-outline" size={22} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { width: interaction.minTouchTarget, height: interaction.minTouchTarget, alignItems: "center", justifyContent: "center", borderRadius: radii.round },
  hovered: { backgroundColor: colors.surfaceStrong },
  pressed: { opacity: 0.6 }
});
