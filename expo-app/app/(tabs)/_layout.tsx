import { useMemo } from "react";
import { TopTabs } from "expo-router/js-top-tabs";
import { StyleSheet, useWindowDimensions } from "react-native";
import { BottomTabBar } from "@/src/navigation/BottomTabBar";
import { colors } from "@/src/theme/theme";

/**
 * One gesture rule on every surface (owner decision 2026-12-07, NXT-OBS-288):
 * main destinations change only through the bottom bar (Android) or the
 * rail/tabs (web), and open at once. A horizontal swipe never leaves a screen;
 * it only moves between that screen's own views (Canlı scopes, Raporlar
 * views). This follows the Material bottom-navigation rule and removes the
 * nested-pager edge handoff that let Canlı and Raporlar drift to a neighbour.
 */
export default function TabLayout() {
  const { width } = useWindowDimensions();
  const initialLayout = useMemo(() => ({ width }), [width]);

  return (
    <TopTabs
      initialLayout={initialLayout}
      keyboardDismissMode="on-drag"
      overScrollMode="never"
      screenOptions={{
        animationEnabled: false,
        lazy: false,
        sceneStyle: styles.scene,
        swipeEnabled: false
      }}
      tabBar={(props) => <BottomTabBar {...props} />}
      tabBarPosition="bottom"
    >
      <TopTabs.Screen name="index" options={{ title: "Özet" }} />
      <TopTabs.Screen name="live" options={{ title: "Canlı" }} />
      <TopTabs.Screen name="super" options={{ title: "Raporlar" }} />
      <TopTabs.Screen name="toto" options={{ title: "Toto" }} />
      <TopTabs.Screen name="more" options={{ title: "Daha Fazla" }} />
    </TopTabs>
  );
}

const styles = StyleSheet.create({
  scene: {
    backgroundColor: colors.background
  }
});
