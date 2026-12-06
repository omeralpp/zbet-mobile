import { useCallback, useState, useSyncExternalStore, type PropsWithChildren } from "react";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { usePathname, useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { edgeRecoveryNeeded, reopenEdgeSession, subscribeToEdgeRecovery } from "@/src/auth/edge-session";
import { isAtLeast } from "@/src/layout/breakpoints";
import { useBreakpoint } from "@/src/layout/use-breakpoint";
import { colors, iconSizes, interaction, radii, semantic, spacing, typeScale } from "@/src/theme/theme";
import { CommandPalette } from "./CommandPalette";
import { DesktopSidebar } from "./DesktopSidebar";
import { ShortcutHelp } from "./ShortcutHelp";
import { RefreshDataButton } from "./RefreshDataButton";
import type { ShortcutAction } from "./shortcuts";
import { useDesktopShortcuts } from "./use-desktop-shortcuts";
import { useSidebarPreference } from "./sidebar-preference";
import { AccessibleDialog } from "./AccessibleDialog";

const mainContentId = "btb-main-content";

/**
 * Desktop frame around every signed-in screen, detail screens included, so
 * navigation never disappears behind a pushed page. A compact window keeps the
 * phone layout and its bottom bar; the keyboard works at every width.
 */
export function AppShell({ children, signedIn, immersive = false }: PropsWithChildren<{ signedIn: boolean; immersive?: boolean }>) {
  const router = useRouter();
  const pathname = usePathname();
  const breakpoint = useBreakpoint();
  const [overlay, setOverlay] = useState<"palette" | "help" | null>(null);
  const [returnFocus, setReturnFocus] = useState<HTMLElement | null>(null);
  const [skipLinkFocused, setSkipLinkFocused] = useState(false);
  const recoveryNeeded = useSyncExternalStore(subscribeToEdgeRecovery, edgeRecoveryNeeded, () => false);
  const openOverlay = useCallback((next: "palette" | "help") => {
    setReturnFocus(document.activeElement instanceof HTMLElement ? document.activeElement : null);
    setOverlay(next);
  }, []);

  const onAction = useCallback(
    (action: ShortcutAction) => {
      if (action.kind === "navigate") {
        setOverlay(null);
        router.navigate(action.path);
      } else if (action.kind === "palette") {
        openOverlay("palette");
      } else if (action.kind === "help") {
        openOverlay("help");
      } else {
        setOverlay(null);
      }
    },
    [router, openOverlay]
  );
  const navigationEnabled = signedIn && !immersive;
  useDesktopShortcuts(onAction, !navigationEnabled || overlay !== null);
  const close = useCallback(() => setOverlay(null), []);

  const desktop = navigationEnabled && isAtLeast(breakpoint, "medium");
  const sidebar = useSidebarPreference(isAtLeast(breakpoint, "wide"));

  return (
    <View style={styles.shell}>
      {navigationEnabled ? (
        <a
          href={`#${mainContentId}`}
          onBlur={() => setSkipLinkFocused(false)}
          onClick={(event) => {
            const main = document.getElementById(mainContentId);
            if (!main) return;
            event.preventDefault();
            main.focus({ preventScroll: true });
          }}
          onFocus={() => setSkipLinkFocused(true)}
          style={{
            position: "absolute",
            top: 0,
            left: spacing.md,
            zIndex: 10,
            padding: spacing.sm,
            borderRadius: radii.md,
            transform: skipLinkFocused ? `translateY(${spacing.sm}px)` : "translateY(-120%)",
            backgroundColor: colors.actionFill,
            color: colors.onAction,
            fontWeight: 700
          }}
        >
          Ana içeriğe geç
        </a>
      ) : null}
      {desktop ? (
        <DesktopSidebar
          expanded={sidebar.expanded}
          onOpenHelp={() => openOverlay("help")}
          onOpenPalette={() => openOverlay("palette")}
          onToggleExpanded={sidebar.toggle}
        />
      ) : null}
      {/* Desktop keeps the refresh beside the page title, clear of Jinx's
          corner; a narrow window gets it in each screen's brand bar instead. */}
      <View nativeID={mainContentId} role="main" style={styles.content} tabIndex={-1}>
        {signedIn && recoveryNeeded ? (
          <View style={styles.recovery}>
            <View role="alert" style={styles.recoveryMessage}>
              <MaterialCommunityIcons aria-hidden color={semantic.warning} name="lock-clock" size={iconSizes.control} />
              <View style={styles.recoveryCopy}>
                <Text style={styles.recoveryTitle}>Oturumu yenile</Text>
                <Text style={styles.recoveryText}>Girişten sonra bu sayfaya döneceksin.</Text>
              </View>
            </View>
            <Pressable accessibilityRole="button" onPress={reopenEdgeSession} style={styles.recoveryButton}>
              <Text style={styles.recoveryButtonText}>Yeniden giriş yap</Text>
            </Pressable>
          </View>
        ) : null}
        <View style={styles.content}>
          {children}
          {desktop && pathname !== "/" && pathname !== "/super" ? <View style={styles.toolbar}><RefreshDataButton /></View> : null}
        </View>
      </View>
      {navigationEnabled && overlay === "palette" ? <AccessibleDialog label="Yüklenen verilerde ara" onClose={close} returnFocus={returnFocus}><CommandPalette onClose={close} /></AccessibleDialog> : null}
      {navigationEnabled && overlay === "help" ? <AccessibleDialog label="Klavye kısayolları" onClose={close} returnFocus={returnFocus}><ShortcutHelp onClose={close} /></AccessibleDialog> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  toolbar: { position: "absolute", top: 18, right: 96, zIndex: 2 },
  shell: {
    backgroundColor: colors.background,
    flex: 1,
    flexDirection: "row"
  },
  content: {
    flex: 1,
    minWidth: 0
  },
  recovery: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: spacing.md, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, backgroundColor: colors.backgroundElevated, borderBottomWidth: 1, borderBottomColor: colors.border },
  recoveryMessage: { flex: 1, flexBasis: 220, flexDirection: "row", alignItems: "center", gap: spacing.sm },
  recoveryCopy: { flex: 1, minWidth: 0 },
  recoveryTitle: { ...typeScale.bodyCompact, fontWeight: "700", color: colors.text },
  recoveryText: { ...typeScale.bodyCompact, color: colors.textMuted },
  recoveryButton: { justifyContent: "center", minHeight: interaction.minTouchTarget, paddingVertical: spacing.sm, paddingHorizontal: spacing.md, borderRadius: radii.md, backgroundColor: colors.actionFill },
  recoveryButtonText: { ...typeScale.bodyCompact, fontWeight: "700", color: colors.onAction }
});
