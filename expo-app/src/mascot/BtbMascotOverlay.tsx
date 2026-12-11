import { useEffect, useMemo, useRef, useState, type ComponentProps } from "react";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useGlobalSearchParams, usePathname, useRouter } from "expo-router";
import { Animated, AppState, PanResponder, Platform, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, iconSizes, numericFont, radii, semantic, shadows, themeMode, typeScale, textFont } from "@/src/theme/theme";
import { useTutorial } from "@/src/tutorial/TutorialProvider";
import { useLatestCallback } from "@/src/utils/use-latest-callback";
import { jinxSleepDelayMs } from "./idle-behavior";
import { subscribeMascotInteraction } from "./interaction-activity";
import { bibiPresence, jinxDock, jinxDockVisible } from "./bibi-presence";
import { resolveBubblePosition } from "./bubble-position";
import { discoveryHintBody } from "./feature-discovery";
import { useDiscovery } from "./DiscoveryProvider";
import { useJinxMotion } from "./use-jinx-motion";
import { useJinxDailyQuip } from "./use-jinx-daily-quip";
import { jinxGreeting } from "./jinx-greeting";
import { JinxAnimator } from "./JinxAnimator";
import { JinxDockPose, JinxFlightEffects } from "./JinxDockArt";
import { jinxClamp, jinxTapGapMs, nextJinxTap } from "./jinx-motion";
import { useJinxDockMotion } from "./use-jinx-dock-motion";
import { useJinxScreenInfo } from "./jinx-screen-info";
import { gotham } from "@/src/theme/theme-style";

const mascotSize = jinxDock.size;
const edgeMargin = jinxDock.edge;
const native = Platform.OS !== "web";
const discoverySettleMs = 320;
const moodBubbleMs = 7000;
type IconName = ComponentProps<typeof MaterialCommunityIcons>["name"];

const singleParam = (value: string | string[] | undefined) => Array.isArray(value) ? value[0] ?? "" : value ?? "";

export function BtbMascotOverlay({ launchReady, arrived, onArrive }: { launchReady: boolean; arrived: boolean; onArrive: () => void }) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const router = useRouter();
  const params = useGlobalSearchParams<{ day?: string; tier?: string; match?: string; view?: string; couponDate?: string; fixtures?: string }>();
  const tutorial = useTutorial();
  const discovery = useDiscovery();
  const { state: character, dispatch, finish, preferences, reduceMotion } = useJinxMotion({ matchKey: "navigation:" + pathname, revision: "navigation" }, true);
  const presence = bibiPresence(pathname);
  const ambient = launchReady && jinxDockVisible(presence, preferences.hidden, preferences.ready);
  const { line, liveCount } = useJinxScreenInfo(pathname, {
    day: singleParam(params.day), tier: singleParam(params.tier), match: singleParam(params.match),
    view: singleParam(params.view), couponDate: singleParam(params.couponDate), fixtures: singleParam(params.fixtures)
  });
  const [moodBubble, setMoodBubble] = useState(false);
  const { quip: dailyQuip, loading: dailyLoading } = useJinxDailyQuip(moodBubble);
  const [openPath, setOpenPath] = useState<string | null>(null);
  const [sleeping, setSleeping] = useState(false);
  const [lastActivity, setLastActivity] = useState(0);
  const [appActive, setAppActive] = useState(() => AppState.currentState === "active");
  const [tutorialHeight, setTutorialHeight] = useState(176);
  const [discoveryHeight, setDiscoveryHeight] = useState(120);
  const [guideTranslation] = useState(() => new Animated.ValueXY({ x: 0, y: 0 }));
  const [pressScale] = useState(() => new Animated.Value(1));
  const taps = useRef<{ at: number; count: number } | null>(null);
  const tapTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const area = useMemo(() => {
    const minX = insets.left + edgeMargin;
    const minY = insets.top + edgeMargin;
    return { minX, minY, maxX: Math.max(minX, width - insets.right - mascotSize - edgeMargin),
      maxY: Math.max(minY, height - insets.bottom - mascotSize - edgeMargin) };
  }, [height, insets.bottom, insets.left, insets.right, insets.top, width]);
  const dock = useMemo(() => ({ x: area.maxX, y: area.minY }), [area]);
  const motion = useJinxDockMotion({ dock, area, height, arrived, onArrive, gotham, reduced: reduceMotion, enabled: ambient && appActive, canArrive: launchReady });
  const { scene, parked } = motion;
  const flying = scene === "arrive" || scene === "return" || scene === "flick" || scene === "loop";
  const available = ambient && appActive && arrived && scene === "idle";
  const guide = available ? tutorial.activeTip : null;
  const open = !guide && !flying && scene !== "drag" && openPath === pathname;

  useEffect(() => {
    const subscription = AppState.addEventListener("change", state => setAppActive(state === "active"));
    return () => subscription.remove();
  }, []);
  useEffect(() => subscribeMascotInteraction(() => {
    setSleeping(false);
    setLastActivity(value => value + 1);
  }), []);

  const enterScreen = discovery.enterScreen;
  const dismissHint = discovery.dismissActiveHint;
  const consider = discovery.consider;
  const activeHint = discovery.activeHint?.route === pathname ? discovery.activeHint : null;
  useEffect(() => enterScreen(pathname), [enterScreen, pathname]);
  useEffect(() => {
    const reset = setTimeout(() => {
      setOpenPath(null);
      setMoodBubble(false);
      setSleeping(false);
    }, 0);
    return () => {
      clearTimeout(reset);
      if (tapTimer.current !== null) clearTimeout(tapTimer.current);
      tapTimer.current = null;
      taps.current = null;
    };
  }, [ambient, appActive, pathname]);

  useEffect(() => {
    if (!available || open || moodBubble || sleeping || guide || activeHint) return;
    const timer = setTimeout(() => consider(pathname, {
      presence, tutorialActive: Boolean(guide), screenInfo: line, ...(pathname === "/" ? { greeting: jinxGreeting(liveCount) } : {})
    }), discoverySettleMs);
    return () => clearTimeout(timer);
  }, [activeHint, available, consider, guide, line, liveCount, moodBubble, open, pathname, presence, sleeping]);

  useEffect(() => {
    if (!activeHint?.kind || guide) return;
    const timer = setTimeout(dismissHint, activeHint.kind === "greeting" ? 2800 : 5300);
    return () => clearTimeout(timer);
  }, [activeHint, dismissHint, guide]);
  useEffect(() => {
    if (!moodBubble) return;
    const timer = setTimeout(() => setMoodBubble(false), moodBubbleMs);
    return () => clearTimeout(timer);
  }, [moodBubble]);
  useEffect(() => {
    if (!available || activeHint || moodBubble || open || guide || sleeping) return;
    const timer = setTimeout(() => setSleeping(true), jinxSleepDelayMs);
    return () => clearTimeout(timer);
  }, [activeHint, available, guide, lastActivity, moodBubble, open, pathname, sleeping]);

  const interactionBlocked = !available || open || Boolean(guide || activeHint || moodBubble) || sleeping;
  useEffect(() => { dispatch({ type: "interaction", blocked: interactionBlocked }); }, [dispatch, interactionBlocked]);
  const target = guide ? tutorial.activeTargetRect : null;
  const display = useMemo(() => {
    if (!guide) return parked;
    if (!target) return dock;
    const right = target.x + target.width + edgeMargin;
    const left = target.x - mascotSize - edgeMargin;
    return jinxClamp({ x: right <= area.maxX ? right : left, y: target.y - mascotSize * .45 }, area);
  }, [area, dock, guide, parked, target]);
  useEffect(() => {
    const next = { x: display.x - parked.x, y: display.y - parked.y };
    guideTranslation.stopAnimation();
    if (reduceMotion || flying || !ambient) {
      guideTranslation.setValue(next);
      return;
    }
    const animation = Animated.spring(guideTranslation, { toValue: next, damping: 17, stiffness: 116, mass: .8,
      useNativeDriver: native, isInteraction: false });
    animation.start();
    return () => animation.stop();
  }, [ambient, display, flying, guideTranslation, parked, reduceMotion]);

  const grant = useLatestCallback(() => {
    if (tapTimer.current !== null) clearTimeout(tapTimer.current);
    tapTimer.current = null;
    taps.current = null;
    setOpenPath(null);
    setMoodBubble(false);
    setSleeping(false);
    dismissHint();
    motion.beginDrag();
  });
  const dragged = useLatestCallback(motion.drag);
  const released = useLatestCallback(motion.release);
  const canDrag = useLatestCallback(() => !guide && ambient && !flying && appActive);
  const pan = useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponder: (_, gesture) => Boolean(canDrag()) && Math.max(Math.abs(gesture.dx), Math.abs(gesture.dy)) > 6,
    onPanResponderGrant: (_, gesture) => { grant(); dragged(gesture.dx, gesture.dy, gesture.vx, gesture.vy); },
    onPanResponderMove: (_, gesture) => dragged(gesture.dx, gesture.dy, gesture.vx, gesture.vy),
    onPanResponderRelease: (_, gesture) => {
      dragged(gesture.dx, gesture.dy, gesture.vx, gesture.vy);
      released(gesture.vx, gesture.vy);
    },
    onPanResponderTerminate: () => released(0, 0)
  }), [canDrag, dragged, grant, released]);

  const animatePress = (toValue: number) => {
    pressScale.stopAnimation();
    if (reduceMotion) { pressScale.setValue(1); return; }
    Animated.spring(pressScale, { toValue, damping: 15, stiffness: 240, useNativeDriver: native, isInteraction: false }).start();
  };
  const press = () => {
    setSleeping(false);
    setLastActivity(value => value + 1);
    const tap = nextJinxTap(taps.current, Date.now());
    taps.current = tap;
    if (tapTimer.current !== null) clearTimeout(tapTimer.current);
    if (tap.loop) {
      taps.current = null;
      tapTimer.current = null;
      setOpenPath(null);
      setMoodBubble(false);
      dismissHint();
      motion.loop();
      return;
    }
    tapTimer.current = setTimeout(() => {
      tapTimer.current = null;
      taps.current = null;
      dismissHint();
      setMoodBubble(false);
      setOpenPath(current => current === pathname ? null : pathname);
    }, jinxTapGapMs);
  };

  const menuItems: { key: string; icon: IconName; label: string; path?: string; badge?: number | null; action: () => void }[] = [
    { key: "home", icon: "view-grid-outline", label: "Özet", path: "/", action: () => router.replace("/") },
    { key: "live", icon: "radar", label: "Canlı", path: "/live", badge: liveCount, action: () => router.replace("/live") },
    { key: "super", icon: "chart-line", label: "Raporlar", path: "/super", action: () => router.replace("/super") },
    { key: "toto", icon: "ticket-outline", label: "Toto", path: "/toto", action: () => router.replace("/toto") },
    { key: "daily", icon: "message-text-outline", label: "Günlük yorum", action: () => setMoodBubble(true) },
    ...(scene === "idle" && line && discovery.pace !== "QUIET" ? [{ key: "screen", icon: "information-outline" as const, label: "Bu ekranda ne var?", action: () => consider(pathname, {
      presence, tutorialActive: Boolean(guide), screenInfo: line, replay: true
    }) }] : [])
  ];
  const menuRight = display.x > width / 2;
  const menuDown = display.y < height / 2;
  const menuWidth = Math.min(218, width - insets.left - insets.right - edgeMargin * 2);
  const menuStart = menuDown ? display.y + mascotSize + 8 : height - display.y + 8;
  const menuRoom = Math.max(44, height - menuStart - edgeMargin - (menuDown ? insets.bottom : insets.top));
  const bubbleWidth = Math.max(0, Math.min(300, width - insets.left - insets.right - edgeMargin * 2));
  const bubblePosition = (boxHeight: number, forGuide = false) => {
    const place = resolveBubblePosition({
      anchorSize: mascotSize, anchorX: display.x, anchorY: display.y, bubbleWidth,
      viewportWidth: width, viewportHeight: height, insetTop: insets.top, insetBottom: insets.bottom,
      insetLeft: insets.left, insetRight: insets.right, edgeMargin,
      estimatedHeight: boxHeight, target: forGuide ? target : null
    });
    return { left: display.x + place.left, top: display.y + place.top, width: bubbleWidth };
  };
  const flowHint = available && !guide && !open ? activeHint : null;
  const showMood = available && !guide && !flowHint && !open && moodBubble && (dailyQuip || dailyLoading);
  const characterState = { ...character, blocked: interactionBlocked,
    scene: guide ? "guide" as const : flowHint?.kind === "greeting" ? "greeting" as const : scene === "idle" ? character.scene : scene };

  if (!ambient || !arrived) return null;

  return (
    <View pointerEvents="box-none" style={StyleSheet.absoluteFill} testID="jinx-overlay">
      {gotham && !reduceMotion ? <JinxFlightEffects dock={dock} motion={motion} /> : null}
      {guide ? (
        <View accessibilityLiveRegion="polite" accessibilityRole="summary" testID="jinx-tutorial"
          onLayout={event => setTutorialHeight(event.nativeEvent.layout.height)}
          style={[styles.bubble, bubblePosition(tutorialHeight, true)]}>
          <Text style={styles.title}>{guide.title}</Text>
          <Text style={styles.body}>{guide.body}</Text>
          <View style={styles.actions}>
            <Pressable accessibilityRole="button" accessibilityLabel="Jinx rehberini kapat" onPress={() => tutorial.setEnabled(false)} style={styles.secondary}>
              <Text style={styles.secondaryText}>Rehberi kapat</Text>
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel={tutorial.hasNextOnPage ? "Sonraki rehber adımı" : "Bu rehber bilgisini tamamla"}
              onPress={tutorial.completeActiveTip} style={styles.primary}>
              <Text style={styles.primaryText}>{tutorial.hasNextOnPage ? "Sonraki" : "Anladım"}</Text>
            </Pressable>
          </View>
        </View>
      ) : null}
      {flowHint ? (
        <View accessibilityLiveRegion="polite" accessibilityRole="summary"
          testID={flowHint.kind === "greeting" ? "jinx-greeting" : flowHint.kind === "screen" ? "jinx-screen-note" : "jinx-discovery-hint"}
          pointerEvents={flowHint.kind ? "none" : "auto"}
          onLayout={event => setDiscoveryHeight(event.nativeEvent.layout.height)}
          style={[styles.bubble, flowHint.kind === "screen" && gotham && styles.caseFile, bubblePosition(discoveryHeight)]}>
          {!flowHint.kind ? <Text style={styles.eyebrow}>BUNU BİLİYOR MUYDUN</Text> : null}
          {flowHint.title ? <Text style={styles.title}>{flowHint.title}</Text> : null}
          <Text style={flowHint.kind === "screen" && gotham ? styles.caseFileText : flowHint.kind ? styles.title : styles.body}>
            {discoveryHintBody(flowHint, Platform.OS)}
          </Text>
          {!flowHint.kind ? <View style={styles.actions}>
            <Pressable accessibilityRole="button" accessibilityLabel="Jinx ipuçlarını sessize al" onPress={() => discovery.setPace("QUIET")} style={styles.secondary}>
              <Text style={styles.secondaryText}>Sessize al</Text>
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel="Bu ipucunu kapat" onPress={dismissHint} style={styles.primary}>
              <Text style={styles.primaryText}>Anladım</Text>
            </Pressable>
          </View> : null}
        </View>
      ) : null}
      {showMood ? (
        <Pressable accessibilityLiveRegion="polite" accessibilityRole="button" accessibilityLabel="Jinx günlük yorumunu kapat"
          onPress={() => setMoodBubble(false)} onLayout={event => setDiscoveryHeight(event.nativeEvent.layout.height)}
          style={[styles.bubble, bubblePosition(discoveryHeight)]}>
          <Text style={styles.title}>{dailyQuip?.title ?? "Günlük yorum yükleniyor"}</Text>
          {dailyQuip ? <Text style={styles.body}>{dailyQuip.body}</Text> : null}
        </Pressable>
      ) : null}
      {open ? <View pointerEvents="box-none" style={[styles.menu, { width: menuWidth,
        left: Math.min(width - insets.right - edgeMargin - menuWidth, Math.max(insets.left + edgeMargin, menuRight ? display.x + mascotSize - menuWidth : display.x)),
        ...(menuDown ? { top: menuStart } : { bottom: menuStart }) }]}>
        <ScrollView keyboardShouldPersistTaps="handled" style={{ maxHeight: menuRoom }}
          contentContainerStyle={[styles.menuContent, menuRight && styles.menuRight]}>
          {menuItems.map(item => {
            const current = item.path === pathname;
            const ink = item.key === "daily" ? semantic.intelligence : current ? colors.actionFill : colors.text;
            return (
              <Pressable accessibilityRole="button" accessibilityLabel={item.badge ? item.label + ", " + item.badge + " canlı maç" : item.label}
                accessibilityState={{ selected: current }} key={item.key}
                onPress={() => { setOpenPath(null); item.action(); }}
                style={({ pressed }) => [styles.menuItem, current && styles.menuCurrent, pressed && styles.pressed]}>
                <MaterialCommunityIcons color={ink} name={item.icon} size={iconSizes.control} />
                <Text numberOfLines={1} style={[styles.menuLabel, { color: ink }]}>{item.label}</Text>
                {item.badge ? <View style={styles.menuBadge}><Text style={styles.menuBadgeText}>{item.badge}</Text></View> : null}
              </Pressable>
            );
          })}
        </ScrollView>
      </View> : null}
      <Animated.View {...(guide || flying ? {} : pan.panHandlers)} testID={"jinx-dock-" + scene}
        style={[styles.anchor, { left: dock.x, top: dock.y, transform: [
          { translateX: motion.offset.x }, { translateY: motion.offset.y }, { translateX: guideTranslation.x }, { translateY: guideTranslation.y }
        ] }]}>
        <Animated.View style={{ transform: [{ scale: reduceMotion ? 1 : pressScale }] }}>
          <Pressable accessibilityRole="button"
            accessibilityLabel={guide ? "Jinx rehber anlatımı" : scene === "ready" ? "Jinx üç saniyede yerine dönüyor" : sleeping ? "Jinx uyuyor. Hızlı menüyü aç" : "Jinx hızlı menü"}
            accessibilityState={{ expanded: open, disabled: Boolean(guide) || flying }} aria-expanded={open} disabled={Boolean(guide) || flying}
            onPress={press} onPressIn={() => animatePress(.92)} onPressOut={() => animatePress(1)} style={styles.toggle}>
            <JinxDockPose motion={motion} gotham={gotham} reduced={reduceMotion} asleep={sleeping}
              dockDirection={Math.sign(dock.x - parked.x)} front={
              <JinxAnimator candidate="orb" compact size={mascotSize} dark={themeMode === "dark"} asleep={sleeping}
                state={characterState} mode={preferences.mode} forceReducedMotion={reduceMotion} onComplete={finish} />
            } />
          </Pressable>
        </Animated.View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  anchor: { position: "absolute", width: mascotSize, height: mascotSize, zIndex: 1000, elevation: 30 },
  toggle: { width: mascotSize, height: mascotSize, alignItems: "center", justifyContent: "center" },
  bubble: {
    position: "absolute", zIndex: 1001, borderRadius: 18, borderWidth: 1,
    borderColor: colors.border, backgroundColor: colors.surfaceStrong, paddingHorizontal: 14, paddingVertical: 12, ...shadows.card, elevation: 31
  },
  caseFile: { borderRadius: 5, borderLeftWidth: 4, borderColor: "#B6A782", backgroundColor: "#F3EBD8" },
  caseFileText: { fontFamily: Platform.select({ android: "monospace", web: "monospace" }), color: "#27334B", fontSize: 13, lineHeight: 20 },
  eyebrow: { ...typeScale.eyebrow, color: colors.textMuted, marginBottom: 4 },
  title: { ...textFont("700"), color: colors.text, fontSize: 15, lineHeight: 20 },
  body: { ...textFont("400"), color: colors.textMuted, fontSize: 14, lineHeight: 20, marginTop: 4 },
  actions: { alignItems: "center", flexDirection: "row", gap: 8, justifyContent: "flex-end", marginTop: 12 },
  secondary: { minHeight: 44, alignItems: "center", justifyContent: "center", paddingHorizontal: 10 },
  secondaryText: { ...typeScale.meta, color: colors.textMuted, fontWeight: "700" },
  primary: { minHeight: 48, alignItems: "center", justifyContent: "center", backgroundColor: colors.actionFill, borderRadius: radii.round, paddingHorizontal: 14 },
  primaryText: { ...typeScale.meta, color: colors.onAction, fontWeight: "700" },
  menu: { position: "absolute", zIndex: 1001, elevation: 31 },
  menuContent: { gap: 5, alignItems: "flex-start" },
  menuRight: { alignItems: "flex-end" },
  menuItem: { minHeight: 46, flexDirection: "row", flexShrink: 0, alignItems: "center", gap: 10, paddingHorizontal: 14,
    borderWidth: 1, borderColor: colors.border, borderRadius: radii.round, backgroundColor: colors.surface, ...shadows.card },
  menuCurrent: { backgroundColor: gotham ? colors.tealSoft : colors.greenSoft, borderColor: colors.actionFill },
  pressed: { backgroundColor: colors.surfaceStrong },
  menuLabel: { ...textFont("700"), fontSize: 14, flexShrink: 0 },
  menuBadge: { minWidth: 20, height: 20, paddingHorizontal: 5, borderRadius: 10, alignItems: "center", justifyContent: "center", backgroundColor: semantic.live },
  menuBadgeText: { ...numericFont("800"), color: colors.background, fontSize: 14, lineHeight: 16 }
});
