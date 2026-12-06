import type { PropsWithChildren, ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { spacing } from "@/src/theme/theme";

export function LogToolbar({ children, period, results, wide }: PropsWithChildren<{ period: ReactNode; results: ReactNode; wide: boolean }>) {
  const date = <View style={styles.period}>{period}</View>;
  return (
    <View style={[styles.toolbar, wide && styles.toolbarWide]}>
      {wide ? null : date}
      <View style={[styles.filters, wide && styles.filtersWide]}>
        {children ? <View style={styles.scope}>{children}</View> : null}
        {results}
      </View>
      {wide ? date : null}
    </View>
  );
}

const styles = StyleSheet.create({
  toolbar: { gap: spacing.sm, zIndex: 20 },
  toolbarWide: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.lg },
  filters: { gap: spacing.sm, flexShrink: 1 },
  filtersWide: { flexDirection: "row", flexWrap: "wrap", alignItems: "center" },
  scope: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: spacing.sm },
  period: { alignSelf: "flex-start", zIndex: 20 }
});
