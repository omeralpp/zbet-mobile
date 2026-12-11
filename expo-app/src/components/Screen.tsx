import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  type PropsWithChildren,
  type ReactNode,
  type RefObject
} from "react";
import {
  Image,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
  type GestureResponderEvent,
  type ScrollViewProps,
  type StyleProp,
  type ViewStyle
} from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { LinearGradient } from "expo-linear-gradient";
import { SafeAreaView } from "react-native-safe-area-context";
import { isAtLeast, resolveBreakpoint, wideContentMaxWidth } from "@/src/layout/breakpoints";
import { btbCompactMark } from "@/src/theme/brand-mark";
import { useLatestCallback } from "@/src/utils/use-latest-callback";
import { TodayButton } from "./TodayButton";
import { CitySkyline, skylineTones } from "./CitySkyline";
import { gotham } from "@/src/theme/theme-style";
import { RefreshDataButton } from "@/src/web/RefreshDataButton";
import { jinxDock } from "@/src/mascot/bibi-presence";
import { useJinxPreferences } from "@/src/mascot/JinxPreferencesProvider";
import {
  edgeSwipe,
  shouldActivateEdgeSwipe,
  shouldClaimSideSwipe,
  shouldCommitEdgeSwipe
} from "@/src/navigation/tab-swipe";
import {
  colors,
  gestureSpring,
  interaction,
  spacing,
  themeMode,
  typeScale
} from "@/src/theme/theme";
import { useReducedMotion } from "@/src/theme/use-reduced-motion";
import { runtimeConfig } from "@/src/config/runtime";
import { innerGesture } from "@/src/navigation/inner-gesture";

type ScreenProps = PropsWithChildren<{
  title?: string;
  /** Spoken heading when the visible title is not the page's name (a greeting). */
  titleAccessibilityLabel?: string;
  subtitle?: string;
  eyebrow?: string;
  action?: ReactNode;
  scroll?: boolean;
  edgeSwipeBack?: boolean;
  onEdgeSwipeBack?: () => void;
  /**
   * Semantic colour for the header trace when the screen currently carries that
   * state — `semantic.live` while live matches are on it, for example.
   *
   * Omitted, the trace stays inert. This is the only place the shell itself is
   * allowed to light up, and it only ever reports something true about the
   * content below it.
   */
  accent?: string;
  scrollRef?: RefObject<ScrollView | null>;
  contentStyle?: StyleProp<ViewStyle>;
  scrollProps?: Omit<ScrollViewProps, "contentContainerStyle">;
  /**
   * Web only: widen the content column with the window (960/1280/1560 px) for
   * screens laid out in columns. Native and reading-style screens keep 720.
   */
  wide?: boolean;
  /** Compact context that stays above the scrolling content. */
  fixedHeader?: ReactNode;
  /**
   * Top-level tab screens: the BTB brand bar with the refresh control. Phone
   * and narrow web only — from 768 px the desktop sidebar carries the brand
   * and the shell carries the refresh.
   */
  brand?: boolean;
  brandRefresh?: boolean;
  /**
   * Desktop web (≥768 px): the refresh control sits at the end of the title
   * row on every page, so it is always in the same place and never floats over
   * content. A page that has nothing to refresh sets this to false.
   */
  desktopRefresh?: boolean;
  showPreviewNotice?: boolean;
  /**
   * The cover of the day's file: the night city behind the header. Özet only,
   * where the launch scene's atmosphere completes.
   */
  cover?: boolean;
}>;

/**
 * Mark, name and refresh, with the right end left clear for Jinx, whose
 * overlay docks in that corner by default.
 */
function BrandBar({ mascotDock, refresh }: { mascotDock: boolean; refresh: boolean }) {
  return (
    <View style={[styles.brandBar, mascotDock && styles.brandBarWithDock]}>
      <Image accessibilityIgnoresInvertColors accessible={false} aria-hidden source={btbCompactMark} style={styles.brandMark} />
      <Text accessibilityRole="header" style={styles.brandName}>BTB</Text>
      <View style={styles.flex} />
      <TodayButton />
      {refresh ? <RefreshDataButton variant="icon" /> : null}
      {mascotDock ? <View style={styles.mascotDock} /> : null}
    </View>
  );
}

export function Screen({
  children,
  title,
  titleAccessibilityLabel,
  subtitle,
  eyebrow,
  action,
  scroll = true,
  edgeSwipeBack = false,
  onEdgeSwipeBack,
  accent,
  scrollRef,
  contentStyle,
  scrollProps,
  wide = false,
  fixedHeader,
  brand = false,
  brandRefresh = true,
  desktopRefresh = true,
  showPreviewNotice = true,
  cover: coverRequested = false
}: ScreenProps) {
  // The city cover and the file rule belong to the Gotham style only.
  const cover = coverRequested && gotham;
  const { width } = useWindowDimensions();
  const desktopWeb = Platform.OS === "web" && isAtLeast(resolveBreakpoint(width), "medium");
  const showsBrandBar = brand && !desktopWeb;
  const { ready: jinxReady, hidden: jinxHidden } = useJinxPreferences();
  const refreshControl = desktopWeb && desktopRefresh ? <RefreshDataButton /> : null;
  const actions = action || refreshControl ? (
    <View style={styles.actions}>{action}{refreshControl}</View>
  ) : null;
  const widened =
    wide && Platform.OS === "web"
      ? { maxWidth: wideContentMaxWidth(resolveBreakpoint(width)), paddingHorizontal: spacing.xxl }
      : null;
  const reduceMotion = useReducedMotion();
  const swipeX = useSharedValue(0);
  const gestureStartX = useSharedValue(0);
  const gestureStartY = useSharedValue(0);
  const gestureActivated = useSharedValue(false);

  // Screens pass a new onEdgeSwipeBack on every render; the gesture must not
  // follow it (see use-latest-callback.ts), so it reads the latest one.
  const commitEdgeSwipe = useLatestCallback(onEdgeSwipeBack);
  const swipeWidth = useSharedValue(width);
  useEffect(() => { swipeWidth.set(width); }, [swipeWidth, width]);

  // Main and page-local tabs use native pagers. `Screen` owns only the detail
  // screen's leading-edge back gesture, so no competing pan handler sits above
  // vertical lists or pager content.
  const panGesture = useMemo(() => {
    return Gesture.Pan()
      // Android has its own back gesture from the same edge and a back
      // button, so the handler stays disabled there (owner 2026-12-05,
      // NXT-OBS-274). An enabled handler on Android crashed the app when a
      // touch stopped a scroll fling: the ScrollView took the touch and
      // gesture-handler 3.3.0 (3.5.1 is the same) cancelled the pending
      // handler and threw "Manually handled gesture had not been assigned to
      // any detector". Reproduced on the emulator on every swipe-back screen;
      // a disabled handler is never recorded, as on the tab screens.
      .enabled(edgeSwipeBack && Platform.OS !== "android")
      .manualActivation(true)
      .maxPointers(1)
      .onTouchesDown((event) => {
        const touch = event.changedTouches[0];
        if (!touch) {
          return;
        }
        gestureStartX.set(touch.x);
        gestureStartY.set(touch.y);
        gestureActivated.set(false);
      })
      .onTouchesMove((event, stateManager) => {
        if (gestureActivated.get() || event.numberOfTouches !== 1) {
          if (event.numberOfTouches !== 1) {
            stateManager.fail();
          }
          return;
        }
        const touch = event.allTouches[0];
        if (!touch) {
          stateManager.fail();
          return;
        }
        const dx = touch.x - gestureStartX.get();
        const dy = touch.y - gestureStartY.get();
        const horizontal = Math.abs(dx);
        const vertical = Math.abs(dy);

        const shouldActivate = shouldActivateEdgeSwipe(
          gestureStartX.get(),
          dx,
          dy
        );
        if (shouldActivate) {
          gestureActivated.set(true);
          stateManager.activate();
          return;
        }

        const directionRatio = edgeSwipe.directionRatio;
        const activationDistance = edgeSwipe.activationDx;
        const wrongEdgeDirection = edgeSwipeBack && dx < -activationDistance;
        const verticalWon =
          vertical > activationDistance &&
          horizontal <= vertical * directionRatio;
        if (
          wrongEdgeDirection ||
          verticalWon ||
          (edgeSwipeBack && gestureStartX.get() > edgeSwipe.startWidth)
        ) {
          stateManager.fail();
        }
      })
      .onTouchesUp((_event, stateManager) => {
        if (!gestureActivated.get()) {
          stateManager.fail();
        }
      })
      .onTouchesCancelled((_event, stateManager) => {
        stateManager.fail();
      })
      .onUpdate((event) => {
        swipeX.set(Math.max(0, Math.min(swipeWidth.get(), event.translationX)));
      })
      .onEnd((event) => {
        const shouldCommit = shouldCommitEdgeSwipe(
          event.translationX,
          event.velocityX
        );
        swipeX.set(
          shouldCommit || reduceMotion ? 0 : withSpring(0, gestureSpring)
        );
        if (shouldCommit) {
          scheduleOnRN(commitEdgeSwipe);
        }
      })
      .onFinalize((_event, success) => {
        gestureActivated.set(false);
        if (!success) {
          swipeX.set(reduceMotion ? 0 : withSpring(0, gestureSpring));
        }
      });
  }, [
    commitEdgeSwipe,
    edgeSwipeBack,
    gestureActivated,
    gestureStartX,
    gestureStartY,
    reduceMotion,
    swipeX,
    swipeWidth
  ]);
  const touchStart = useRef({ x: 0, y: 0 });
  const recordTouchStart = useCallback((event: GestureResponderEvent) => {
    touchStart.current = { x: event.nativeEvent.pageX, y: event.nativeEvent.pageY };
    innerGesture.reset();
    return false;
  }, []);
  // A control that owns horizontal drags (the Toto budget slider) keeps them.
  const claimSideSwipe = useCallback((event: GestureResponderEvent) => !innerGesture.isClaimed() && shouldClaimSideSwipe(
    event.nativeEvent.pageX - touchStart.current.x,
    event.nativeEvent.pageY - touchStart.current.y
  ), []);
  const gestureEnabled = edgeSwipeBack;
  const gestureStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: swipeX.get() }]
  }));
  // A hairline that fades out from the leading edge rather than a rule that
  // crosses the screen: it reads as the residue of something moving through the
  // interface instead of as a divider, which is the whole difference between a
  // signature and a border. It is drawn only while the screen has a state to
  // report, so an inert screen has no rule under its title at all.
  // One header grammar on every page: eyebrow above, then the title and the
  // page's buttons on one centred row, then the subtitle. Buttons therefore
  // line up with the title whatever context surrounds it.
  const coverWidth = Math.min(width, widened?.maxWidth ?? width);
  const header =
    title || eyebrow || actions ? (
      <View style={[styles.headerBlock, cover && styles.coverBlock]}>
        {cover ? (
          <View aria-hidden pointerEvents="none" style={[styles.cover, { left: -(widened ? spacing.xxl : spacing.lg), right: -(widened ? spacing.xxl : spacing.lg) }]}>
            <CitySkyline beams={Boolean(widened)} height={coverHeight} tone={skylineTones[themeMode]} width={coverWidth} />
          </View>
        ) : null}
        <View style={[styles.header, showsBrandBar && styles.headerUnderBrand]}>
          {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}
          <View style={styles.titleRow}>
            <View style={styles.headerCopy}>
              {title ? <Text accessibilityLabel={titleAccessibilityLabel} accessibilityRole="header" role="heading" aria-level={1} style={styles.title}>{title}</Text> : null}
            </View>
            {actions}
          </View>
          {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
        </View>
        {/* Gotham: the file rule, a steel hairline with the shield's light slit
            at its start. It lights only while the screen reports something live.
            Classic: the accent trace alone. */}
        {gotham ? (
          <View style={[styles.rule, cover && styles.coverRule]}>
            <View style={[styles.ruleSlit, { backgroundColor: accent ?? colors.textMuted }]} />
            {accent ? (
              <LinearGradient colors={[accent, `${accent}00`]} end={{ x: 1, y: 0 }} start={{ x: 0, y: 0 }} style={styles.trace} />
            ) : <View style={styles.ruleLine} />}
          </View>
        ) : accent ? (
          <LinearGradient
            colors={[accent, `${accent}00`]}
            end={{ x: 1, y: 0 }}
            start={{ x: 0, y: 0 }}
            style={styles.traceClassic}
          />
        ) : null}
      </View>
    ) : null;

  const content = (
    <>
      {header}
      {children}
    </>
  );

  return (
    // A swipe-back screen is a pushed stack page under the native header,
    // which already clears the status bar; insetting it again left an empty
    // band between the header and the content on Android.
    <SafeAreaView edges={edgeSwipeBack ? [] : ["top"]} style={styles.safeArea}>
      {showsBrandBar ? <BrandBar mascotDock={jinxReady && !jinxHidden} refresh={brandRefresh} /> : null}
      {showPreviewNotice && runtimeConfig.useMocks ? <View style={styles.previewNotice}><Text style={styles.previewText}>Örnek veriler · canlı veri değil</Text></View> : null}
      <GestureDetector gesture={panGesture}>
        <Animated.View
          // A sideways swipe is never a tap (NXT-OBS-288): claiming it cancels the
          // press under the finger. Web keeps the browser rule (a dragged touch
          // never clicks), so only native screens claim.
          onStartShouldSetResponderCapture={Platform.OS === "web" ? undefined : recordTouchStart}
          onMoveShouldSetResponderCapture={Platform.OS === "web" ? undefined : claimSideSwipe}
          onResponderTerminationRequest={() => true}
          style={[styles.gestureRoot, gestureEnabled ? gestureStyle : null]}
        >
          {fixedHeader}
          {scroll ? (
            <ScrollView
              contentContainerStyle={[styles.content, widened, contentStyle]}
              keyboardShouldPersistTaps="handled"
              ref={scrollRef}
              showsVerticalScrollIndicator={false}
              {...scrollProps}
            >
              {content}
            </ScrollView>
          ) : (
            <View style={[styles.content, styles.flex, widened, contentStyle]}>
              {content}
            </View>
          )}
        </Animated.View>
      </GestureDetector>
    </SafeAreaView>
  );
}

/** Height of Özet's city cover; the header's text sits above its skyline. */
const coverHeight = 112;

const styles = StyleSheet.create({
  previewNotice: { backgroundColor: colors.goldSoft, paddingHorizontal: spacing.lg, paddingVertical: spacing.xs },
  previewText: { ...typeScale.meta, color: colors.gold },
  safeArea: {
    flex: 1,
    backgroundColor: colors.background
  },
  flex: {
    flex: 1
  },
  gestureRoot: {
    flex: 1
  },
  content: {
    width: "100%",
    maxWidth: interaction.contentMaxWidth,
    alignSelf: "center",
    paddingHorizontal: spacing.lg,
    paddingBottom: 112
  },
  brandBar: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.sm,
    height: 64,
    paddingLeft: spacing.lg,
    paddingRight: 6
  },
  brandMark: {
    height: 32,
    width: 32
  },
  brandName: {
    color: colors.text,
    ...typeScale.decision,
    fontWeight: "800",
    letterSpacing: 0.6
  },
  brandBarWithDock: { height: jinxDock.lane },
  mascotDock: {
    width: jinxDock.size + jinxDock.edge
  },
  headerBlock: {
    marginBottom: spacing.lg
  },
  header: {
    minHeight: 64,
    paddingTop: spacing.lg,
    justifyContent: "flex-end"
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.md
  },
  actions: {
    flexDirection: "row",
    flexShrink: 0,
    alignItems: "center",
    gap: spacing.sm
  },
  headerUnderBrand: {
    minHeight: 0,
    paddingTop: 2
  },
  headerCopy: {
    flex: 1
  },
  rule: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: spacing.md
  },
  ruleSlit: {
    width: 14,
    height: 2,
    marginRight: 4
  },
  ruleLine: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border
  },
  trace: {
    flex: 1,
    height: 1,
    opacity: 0.9
  },
  traceClassic: {
    height: 1,
    opacity: 0.9,
    marginTop: spacing.md
  },
  // The title and story sit in the sky; the city keeps the lower half.
  coverBlock: {
    paddingBottom: 96
  },
  cover: {
    position: "absolute",
    bottom: 0,
    height: coverHeight
  },
  coverRule: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0
  },
  eyebrow: {
    // Previously BTB green on every screen, which made the brand accent ambient
    // and left it unable to mean "won" anywhere else. Muted here, so green is
    // spent only where it reports something.
    color: colors.textMuted,
    ...typeScale.eyebrow,
    marginBottom: 2
  },
  title: {
    color: colors.text,
    ...typeScale.pageTitle
  },
  subtitle: {
    ...typeScale.bodyCompact,
    color: colors.textMuted,
    marginTop: spacing.xs
  }
});
