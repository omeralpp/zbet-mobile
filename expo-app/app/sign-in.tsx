import { useRef, useState } from "react";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { AuthPage } from "@/src/auth/AuthPage";
import { useAuth } from "@/src/auth/AuthProvider";
import { resolveAuthEntryPresentation } from "@/src/auth/entry-policy";
import { runtimeConfig } from "@/src/config/runtime";
import { colors, iconSizes, radii, semantic, spacing, typeScale } from "@/src/theme/theme";
import { useReducedMotion } from "@/src/theme/use-reduced-motion";

export default function SignInScreen() {
  const auth = useAuth();
  const activeRequest = useRef(false);
  const [submitting, setSubmitting] = useState(false);
  const [focused, setFocused] = useState(false);
  const reduceMotion = useReducedMotion();
  const presentation = resolveAuthEntryPresentation(runtimeConfig.authMode);
  const unavailable = auth.status === "configuration-error";
  const canRetry = unavailable && auth.retryDiscovery !== null;
  const busy = submitting || auth.retryingDiscovery;
  const title = unavailable ? "Giriş şu anda kullanılamıyor" : auth.reauthRequired ? "Oturumu yenile" : "BTB’ye giriş";
  const description = unavailable
    ? canRetry
      ? auth.error ?? "Giriş servisine şu anda ulaşılamıyor."
      : "Erişim için uygulama yöneticinle iletişime geç."
    : presentation.description;
  const label = canRetry
    ? busy ? "Bağlantı kontrol ediliyor…" : "Bağlantıyı yeniden dene"
    : busy ? "Giriş sürüyor…" : auth.reauthRequired ? "Yeniden giriş yap" : presentation.buttonText;

  const activate = async () => {
    if (busy || activeRequest.current) return;
    if (canRetry) {
      auth.retryDiscovery?.();
      return;
    }
    activeRequest.current = true;
    setSubmitting(true);
    try {
      await auth.signIn();
    } finally {
      activeRequest.current = false;
      setSubmitting(false);
    }
  };

  return (
    <AuthPage title={title}>
      <Text accessibilityLiveRegion={unavailable ? "polite" : undefined} style={styles.description}>{description}</Text>
      {!unavailable && auth.error ? (
        <View accessibilityLiveRegion="polite" role="alert" style={styles.errorBox}>
          <MaterialCommunityIcons accessible={false} color={semantic.warning} name="alert-circle-outline" size={iconSizes.control} />
          <Text style={styles.errorText}>{auth.error}</Text>
        </View>
      ) : null}

      {!unavailable || canRetry ? (
        <Pressable
          accessibilityLabel={label}
          accessibilityRole="button"
          accessibilityState={{ busy, disabled: busy }}
          aria-busy={busy}
          disabled={busy}
          onBlur={() => setFocused(false)}
          onFocus={() => setFocused(true)}
          onPress={() => { void activate(); }}
          style={({ pressed }) => [styles.button, focused && styles.focused, pressed && styles.pressed]}
        >
          <Text style={styles.buttonText}>{label}</Text>
          {busy ? (
            reduceMotion ? null : <ActivityIndicator accessible={false} color={colors.onAction} />
          ) : (
            <MaterialCommunityIcons accessible={false} color={colors.onAction} name={canRetry ? "refresh" : "arrow-right"} size={iconSizes.control} />
          )}
        </Pressable>
      ) : null}
      {busy ? (
        <Text accessibilityLiveRegion="polite" role="status" style={styles.status}>
          {canRetry ? "Giriş servisine bağlanılıyor." : "Tarayıcıya geçip kurumsal girişini tamamla."}
        </Text>
      ) : null}
    </AuthPage>
  );
}

const styles = StyleSheet.create({
  description: { ...typeScale.body, color: colors.textMuted },
  errorBox: { flexDirection: "row", alignItems: "flex-start", gap: spacing.sm, padding: spacing.md, borderRadius: radii.md, backgroundColor: semantic.warningSoft },
  errorText: { ...typeScale.body, flex: 1, color: colors.text },
  button: {
    minHeight: 52, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: spacing.sm,
    borderRadius: radii.md, backgroundColor: colors.actionFill, paddingHorizontal: spacing.md, paddingVertical: spacing.sm
  },
  focused: { outlineColor: semantic.intelligence, outlineOffset: 2, outlineStyle: "solid", outlineWidth: 2 },
  pressed: { opacity: 0.82 },
  buttonText: { ...typeScale.body, flexShrink: 1, color: colors.onAction, fontWeight: "700" },
  status: { ...typeScale.bodyCompact, color: colors.textMuted }
});
