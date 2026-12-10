import * as Haptics from "expo-haptics";
import type { MaterialTopTabBarProps } from "expo-router/js-top-tabs";
import { Platform, Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useLiveMatchCount } from "@/src/api/use-live-match-count";
import { colors, iconSizes, interaction, numericFont, semantic, typeScale } from "@/src/theme/theme";
import { TabGlyph, tabLabels } from "./TabGlyph";
import { gotham } from "@/src/theme/theme-style";

export function BottomTabBar({ emitter, navigateToTab, state }: Pick<MaterialTopTabBarProps, "emitter" | "navigateToTab" | "state">) {
  const insets = useSafeAreaInsets();
  const { width, fontScale } = useWindowDimensions();
  const bottomPadding = Math.max(insets.bottom, 8);
  const liveCount = useLiveMatchCount();
  const needsWideReportsLabel = width / Math.max(1, fontScale) < 260;

  return (
    <View
      accessibilityRole="tablist"
      style={[
        styles.tabBar,
        { paddingBottom: bottomPadding }
      ]}
    >
      {state.routes.map((route, index) => {
        const focused = state.index === index;
        const label = tabLabels[route.name] ?? route.name;
        const color = focused ? gotham ? semantic.actionFill : semantic.positive : colors.textMuted;
        const badge = route.name === "live" && liveCount !== null && liveCount > 0 ? liveCount : null;

        return (
          <Pressable
            accessibilityLabel={badge ? `${label}, ${badge} canlı maç` : label}
            accessibilityRole="tab"
            aria-selected={focused}
            accessibilityState={{ selected: focused }}
            key={route.key}
            onLongPress={() =>
              emitter.emit({
                type: "tabLongPress",
                target: route.key
              })
            }
            onPress={() => {
              const event = emitter.emit({
                type: "tabPress",
                target: route.key,
                canPreventDefault: true
              });
              if (Platform.OS !== "web") {
                Haptics.selectionAsync().catch(() => undefined);
              }
              if (!focused && !event.defaultPrevented) {
                navigateToTab(route.key);
              }
            }}
            style={({ pressed }) => [
              styles.tabItem,
              needsWideReportsLabel && route.name === "super" && styles.wideTabItem,
              pressed && styles.tabItemPressed
            ]}
          >
            {/* The active tab sits on a soft action pill, so the selection
                reads by shape as well as colour. */}
            <View>
              {/* The shield's light slit: a short turquoise bar over the open tab. */}
              {focused && gotham ? <View aria-hidden pointerEvents="none" style={styles.slit} /> : null}
              <View style={[styles.iconPill, focused && styles.iconPillActive]}>
                <TabGlyph color={color} route={route.name} selected={focused} size={iconSizes.navigation} />
              </View>
              {/* Outside the clipped pill, so the count can sit on its edge. */}
              {badge ? (
                <View accessibilityElementsHidden aria-hidden pointerEvents="none" style={styles.badge}>
                  <Text allowFontScaling={false} style={styles.badgeText}>{badge}</Text>
                </View>
              ) : null}
            </View>
            <Text style={[styles.tabLabel, focused && styles.tabLabelActive, { color }]}>{label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    alignItems: "stretch",
    backgroundColor: colors.backgroundElevated,
    borderTopColor: colors.border,
    borderTopWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    paddingTop: 6
  },
  tabItem: {
    alignItems: "center",
    flex: 1,
    gap: 3,
    minHeight: interaction.minTouchTarget,
    minWidth: 0,
    paddingBottom: 4
  },
  tabItemPressed: {
    opacity: 0.68
  },
  wideTabItem: { flex: 1.2 },
  // Transparent and clipped from the first frame: on Android a fill added to
  // a view that mounted without one dropped the radius and drew a rectangle.
  iconPill: {
    alignItems: "center",
    backgroundColor: "transparent",
    borderRadius: 16,
    height: 30,
    justifyContent: "center",
    overflow: "hidden",
    width: 52
  },
  iconPillActive: {
    backgroundColor: gotham ? colors.tealSoft : colors.greenSoft
  },
  slit: {
    position: "absolute",
    top: -6,
    left: 20,
    width: 12,
    height: 2,
    backgroundColor: semantic.actionFill
  },
  badge: {
    position: "absolute",
    top: -5,
    right: 6,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: semantic.live
  },
  badgeText: {
    ...numericFont("800"),
    color: colors.background,
    fontSize: 13,
    lineHeight: 15
  },
  tabLabel: {
    ...typeScale.label,
    letterSpacing: 0,
    lineHeight: 16,
    textAlign: "center",
    width: "100%"
  },
  tabLabelActive: {
    fontWeight: "700"
  }
});
