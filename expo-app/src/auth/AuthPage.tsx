import type { PropsWithChildren } from "react";
import { Image, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { SurfaceMaterial } from "@/src/components/SurfaceMaterial";
import { btbCompactMark } from "@/src/theme/brand-mark";
import { colors, radii, shadows, spacing, typeScale } from "@/src/theme/theme";

export function AuthPage({ title, children }: PropsWithChildren<{ title: string }>) {
  return (
    <SafeAreaView style={styles.page}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.card}>
          <SurfaceMaterial radius={radii.xl} />
          <View style={styles.brand}>
            <Image accessibilityIgnoresInvertColors accessible={false} aria-hidden source={btbCompactMark} style={styles.mark} />
            <Text style={styles.brandName}>BTB</Text>
          </View>
          <Text accessibilityRole="header" role="heading" aria-level={1} style={styles.title}>{title}</Text>
          {children}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.background },
  content: { flexGrow: 1, justifyContent: "center", alignItems: "center", paddingHorizontal: spacing.lg, paddingVertical: spacing.xxxl },
  card: { width: "100%", maxWidth: 440, gap: spacing.lg, padding: spacing.xl, borderRadius: radii.xl, borderWidth: 1, borderColor: colors.borderSoft, ...shadows.card },
  brand: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  mark: { width: 42, height: 42 },
  brandName: { ...typeScale.moduleTitle, color: colors.text },
  title: { ...typeScale.pageTitle, color: colors.text }
});
