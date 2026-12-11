import { useCallback, useEffect, useState, type ReactNode } from "react";
import * as SplashScreen from "expo-splash-screen";
import { ErrorBoundary as RouterErrorBoundary, Stack, usePathname, type ErrorBoundaryProps } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Platform, StyleSheet, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { usePrefetchOverview } from "@/src/api/prefetch-overview";
import { useAuth } from "@/src/auth/AuthProvider";
import { AppLaunchScreen } from "@/src/components/AppLaunchScreen";
import { hasPlayedLaunch, markLaunchPlayed } from "@/src/components/launch-session";
import { BtbMascotOverlay } from "@/src/mascot/BtbMascotOverlay";
import { notifyMascotInteraction } from "@/src/mascot/interaction-activity";
import { DiscoveryProvider } from "@/src/mascot/DiscoveryProvider";
import { bibiPresence, hasJinxBrandDock, jinxDock, jinxDockVisible } from "@/src/mascot/bibi-presence";
import { useJinxPreferences } from "@/src/mascot/JinxPreferencesProvider";
import { isAtLeast } from "@/src/layout/breakpoints";
import { useBreakpoint } from "@/src/layout/use-breakpoint";
import { AndroidBackGuard } from "@/src/navigation/AndroidBackGuard";
import { needsBackFallback } from "@/src/navigation/back-fallback";
import { HeaderBackFallback } from "@/src/navigation/HeaderBackFallback";
import { AppProviders } from "@/src/providers/AppProviders";
import { useBrandFonts } from "@/src/theme/fonts";
import { applySystemTheme } from "@/src/theme/system-theme";
import { colors, gotham, themeMode } from "@/src/theme/theme";
import { useReducedMotion } from "@/src/theme/use-reduced-motion";
import { TutorialProvider } from "@/src/tutorial/TutorialProvider";
import { AppShell } from "@/src/web/AppShell";
import { runtimeConfig } from "@/src/config/runtime";
import { designLabAvailable } from "@/src/design-lab/jinx-motion";
import {
  installClientErrorReporting,
  reportClientError,
  setClientErrorRoute
} from "@/src/telemetry/install-client-error-reporting";

// The same shield is painted underneath the system splash. Let the shared
// launch own the transition so the native fade cannot cover the falling ball.
SplashScreen.setOptions({ duration: 0, fade: false });
SplashScreen.preventAutoHideAsync().catch(() => undefined);
// Client error reports (learning-loop audit 2026-11-29): both surfaces send
// redacted unhandled errors and rejections to the BFF; mock builds send none.
installClientErrorReporting();

/**
 * A render error anywhere under the root is reported once, then shown with
 * expo-router's own error screen and its retry action, unchanged.
 */
export function ErrorBoundary(props: ErrorBoundaryProps) {
  useEffect(() => {
    reportClientError("render", props.error);
  }, [props.error]);
  return <RouterErrorBoundary {...props} />;
}

function RootNavigator() {
  const auth = useAuth();
  const pathname = usePathname();
  const reduceMotion = useReducedMotion();
  const fontsReady = useBrandFonts();
  const breakpoint = useBreakpoint();
  const jinxPreferences = useJinxPreferences();
  const [skippedLaunch] = useState(hasPlayedLaunch);
  const [launchComplete, setLaunchComplete] = useState(skippedLaunch);
  // The launch stays mounted over the app until its hand-off fade ends.
  const [launchShown, setLaunchShown] = useState(!skippedLaunch);
  const [jinxArrived, setJinxArrived] = useState(false);
  const markJinxArrived = useCallback(() => setJinxArrived(true), []);
  const hasSession =
    auth.status === "authenticated" || auth.status === "preview";
  const dockVisible = hasSession && jinxDockVisible(bibiPresence(pathname), jinxPreferences.hidden, jinxPreferences.ready);
  const rightDockLane = dockVisible && Platform.OS === "web" && isAtLeast(breakpoint, "medium");
  const topDockLane = dockVisible && !rightDockLane && !hasJinxBrandDock(pathname);
  // Özet's reads start under the brand, so the first screen opens filled.
  usePrefetchOverview(hasSession && !launchComplete);
  const handleLaunchComplete = useCallback(() => {
    markLaunchPlayed();
    setLaunchComplete(true);
  }, []);
  const handleLaunchExited = useCallback(() => setLaunchShown(false), []);
  const handleLaunchPresented = useCallback(() => {
    SplashScreen.hideAsync().catch(() => undefined);
  }, []);

  useEffect(() => {
    applySystemTheme(themeMode, colors.background);
  }, []);

  useEffect(() => {
    setClientErrorRoute(pathname);
  }, [pathname]);

  // Always the last child, so the launch keeps its animation state while the
  // app mounts underneath it.
  const launch = launchShown ? (
    <AppLaunchScreen
      exiting={launchComplete}
      onComplete={handleLaunchComplete}
      onExited={handleLaunchExited}
      onPresented={handleLaunchPresented}
      ready={auth.status !== "loading" && fontsReady}
    />
  ) : null;
  // Classic: the launch is the brand's night pitch in both themes. Gotham: the
  // launch scene follows the selected print, so the status bar does too (white
  // icons on the day paper read 1.2:1).
  const statusBarStyle = gotham
    ? themeMode === "light" ? "dark" : "light"
    : launchShown || themeMode !== "light" ? "light" : "dark";

  let app: ReactNode = null;
  if (launchComplete && skippedLaunch && (auth.status === "loading" || !fontsReady)) {
    // A skipped launch (web reload) must still wait for the auth answer, or the
    // guards below would bounce a deep link through the sign-in route. Only the
    // web build skips the launch, and its preview/edge modes never re-enter
    // "loading" after boot (only native OAuth sign-in does). It also waits for
    // the bundled faces, so a reload never paints in the fallback font first.
    app = <View style={[styles.root, { backgroundColor: colors.background }]} />;
  } else if (launchComplete) {
    app = (
      <>
        <View style={styles.root}>
        {/* Routes without the brand dock open under a stack header, and that
            header already adds the status-bar inset below this lane; adding it
            here too left a second empty strip on detail screens. */}
        {topDockLane ? <View aria-hidden style={{ height: jinxDock.lane }} /> : null}
        <View style={styles.appRow}>
        <View style={styles.appContent}>
        <AppShell signedIn={hasSession} immersive={pathname === "/design-lab"}>
        <Stack
          screenOptions={({ navigation, route }) => ({
            animation: reduceMotion ? "none" : "slide_from_right",
            contentStyle: { backgroundColor: colors.background },
            headerStyle: { backgroundColor: colors.backgroundElevated },
            headerTintColor: colors.text,
            headerShadowVisible: false,
            headerBackTitle: "Geri",
            // A screen opened without history still gets a way up (NXT-OBS-256).
            ...(needsBackFallback(navigation.canGoBack(), Platform.OS, breakpoint)
              ? { headerLeft: () => <HeaderBackFallback routeName={route.name} /> }
              : {})
          })}
        >
          <Stack.Protected guard={hasSession}>
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen name="daily-coupons" options={{ title: "Günlük Kuponlar", headerShown: Platform.OS !== "web" || breakpoint === "compact" }} />
            <Stack.Screen name="coupon-match/[fixture]" options={{ title: "Kupon maç detayı" }} />
        <Stack.Screen name="bilyoner-fill" options={{ title: "Bilyoner" }} />
            <Stack.Screen
              name="match/[key]"
              options={{ title: "Maç detayı" }}
            />
            <Stack.Screen
              name="super/[key]"
              options={{ title: "Super kararı" }}
            />
            <Stack.Screen
              name="toto/[gcNo]/[version]"
              options={{ title: "Toto programı" }}
            />
            <Stack.Screen name="toto/[gcNo]/[version]/match/[matchNo]" options={{ title: "Toto seçim ayrıntısı" }} />
            <Stack.Screen name="adaptations" options={{ title: "Uyarlamalar", headerShown: Platform.OS !== "web" || breakpoint === "compact" }} />
        <Stack.Screen name="jinx" options={{ title: "Jinx'e sor", headerShown: Platform.OS !== "web" || breakpoint === "compact" }} />
        <Stack.Screen name="ai" options={{ title: "Yapay zekâ", headerShown: Platform.OS !== "web" || breakpoint === "compact" }} />
        <Stack.Screen name="karne" options={{ title: "Karne", headerShown: Platform.OS !== "web" || breakpoint === "compact" }} />
        <Stack.Screen name="today" options={{ title: "Bugün", headerShown: Platform.OS !== "web" || breakpoint === "compact" }} />
          </Stack.Protected>
          <Stack.Protected guard={hasSession && designLabAvailable(runtimeConfig)}>
            <Stack.Screen name="design-lab" options={{ title: "Tasarım atölyesi", headerShown: false }} />
          </Stack.Protected>
          <Stack.Protected guard={!hasSession}>
            <Stack.Screen name="sign-in" options={{ headerShown: false }} />
          </Stack.Protected>
          <Stack.Screen name="auth" options={{ headerShown: false }} />
          <Stack.Screen name="+not-found" options={{ title: "Bulunamadı" }} />
        </Stack>
        </AppShell>
        </View>
        {rightDockLane ? <View aria-hidden style={{ width: jinxDock.lane }} /> : null}
        </View>
        </View>
        <AndroidBackGuard />
        {hasSession ? <BtbMascotOverlay arrived={jinxArrived} onArrive={markJinxArrived} launchReady={!launchShown} /> : null}
      </>
    );
  }

  return (
    <>
      <StatusBar style={statusBarStyle} />
      {app}
      {launch}
    </>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView
      onTouchStart={notifyMascotInteraction}
      style={styles.root}
    >
      <SafeAreaProvider>
        <AppProviders>
          <TutorialProvider>
            {/* Inside the tutorial so discovery can stand down while a guide
                step is on screen; the two never compete for Bibi. */}
            <DiscoveryProvider>
              <RootNavigator />
            </DiscoveryProvider>
          </TutorialProvider>
        </AppProviders>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1
  },
  appRow: { flex: 1, flexDirection: "row" },
  appContent: { flex: 1, minWidth: 0 }
});
