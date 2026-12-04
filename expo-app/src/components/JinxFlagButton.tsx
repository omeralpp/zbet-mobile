import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useState } from "react";
import { Pressable, StyleSheet, Text } from "react-native";
import { mobileApi } from "@/src/api";
import type { JinxFlagFeature } from "@/src/api/jinx-insights-schema";
import { colors, interaction, radii, semantic, typeScale } from "@/src/theme/theme";

/**
 * "Bu cümle yanlış" (owner 2026-12-04, Jinx review item 3). One press counts
 * one WRONG flag for the feature in the BFF's AI ledger; no sentence, match
 * or question leaves the device, so the flag carries counts only. The flag
 * changes nothing on screen besides this button and never reaches a model,
 * decision or coupon.
 */
export function JinxFlagButton({ feature, label = "Bu cümle yanlış" }: { feature: JinxFlagFeature; label?: string }) {
  const [state, setState] = useState<"IDLE" | "SENDING" | "SENT" | "FAILED">("IDLE");
  const send = async () => {
    setState("SENDING");
    try { setState((await mobileApi.flagJinxLine(feature, "WRONG")).recorded ? "SENT" : "FAILED"); }
    catch { setState("FAILED"); }
  };
  if (state === "SENT") {
    return <Text accessibilityLiveRegion="polite" style={styles.done}>İşaretlendi, teşekkürler</Text>;
  }
  return (
    <Pressable accessibilityHint="Yanlış bir cümle olduğunu Jinx'in kalite sayacına bildirir; metin gönderilmez" accessibilityLabel={label}
      accessibilityRole="button" accessibilityState={{ busy: state === "SENDING" }} disabled={state === "SENDING"} hitSlop={8}
      onPress={() => { void send(); }} style={({ hovered, pressed }) => [styles.button, hovered && styles.hover, pressed && styles.pressed]}>
      <MaterialCommunityIcons accessible={false} color={colors.textSubtle} name="flag-outline" size={14} />
      <Text style={styles.text}>{state === "FAILED" ? "Gönderilemedi, yeniden dene" : label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { flexDirection: "row", alignItems: "center", alignSelf: "flex-start", gap: 4, minHeight: interaction.minTouchTarget / 1.5,
    paddingHorizontal: 6, borderRadius: radii.sm },
  text: { ...typeScale.label, letterSpacing: 0, color: colors.textSubtle },
  done: { ...typeScale.label, letterSpacing: 0, color: semantic.intelligence, paddingHorizontal: 6, paddingVertical: 4 },
  hover: { backgroundColor: colors.surfaceStrong },
  pressed: { opacity: 0.72 }
});
