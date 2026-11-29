import { Redirect } from "expo-router";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { AuthPage } from "@/src/auth/AuthPage";
import { useAuth } from "@/src/auth/AuthProvider";
import { colors, spacing, typeScale } from "@/src/theme/theme";
import { useReducedMotion } from "@/src/theme/use-reduced-motion";

export default function AuthCallbackScreen() {
  const auth = useAuth();
  const reduceMotion = useReducedMotion();

  if (auth.status === "authenticated" || auth.status === "preview") {
    return <Redirect href="/" />;
  }
  if (
    auth.status === "unauthenticated" ||
    auth.status === "configuration-error"
  ) {
    return <Redirect href="/sign-in" />;
  }

  return (
    <AuthPage title="Giriş doğrulanıyor">
      <View role="status" accessibilityLiveRegion="polite" style={styles.status}>
        {reduceMotion ? null : <ActivityIndicator accessible={false} color={colors.actionFill} />}
        <Text style={styles.statusText}>Oturumun hazırlanıyor. Bu ekran kendiliğinden kapanacak.</Text>
      </View>
    </AuthPage>
  );
}

const styles = StyleSheet.create({
  status: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  statusText: { ...typeScale.body, flex: 1, color: colors.textMuted }
});
