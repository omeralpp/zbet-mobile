import { useCallback, useEffect, useRef, useState } from "react";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Animated, Easing, Image, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Circle, Defs, RadialGradient, Stop } from "react-native-svg";
import { JinxAvatar } from "@/src/mascot/JinxAvatar";
import { btbLaunchMarkSize } from "@/src/theme/brand";
import { btbCompactMark } from "@/src/theme/brand-mark";
import { experiencePalettes } from "@/src/theme/experience-palette";
import { spacing, textFont, themeMode } from "@/src/theme/theme";
import { useReducedMotionPreference } from "@/src/theme/use-reduced-motion";
import { CitySkyline, skylineTones } from "./CitySkyline";
import { CaseFolder, SearchBeam, beamFrame, caseFolderTabHeight } from "./GothamCaseFileArt";
import { crestBall } from "./launch-policy";
import {
  beamGeometry,
  gothamReplayTimeline as marks,
  pickGothamQuote,
  quoteAttribution,
  replayLayout,
  type GothamQuote
} from "./gotham-opening";

/**
 * "Gotham açılışını izle" (Daha Fazla → Görünüm): the full case-file opening
 * in about three seconds. Jinx opens the night's file, the light crosses the
 * skyline and finds the ball, the horizon leaves for the city, and Jinx reads
 * one quote from the bundled, verified set. Silent; dismissible by the close
 * button, the system back and Escape; static under reduced motion. The daily
 * launch keeps its own short timing.
 */
const brand = experiencePalettes[themeMode];
const print = themeMode === "light" ? "light" : "dark";
const stage = btbLaunchMarkSize;
const ball = { x: stage * crestBall.centerX, y: stage * crestBall.centerY, size: stage * crestBall.diameter };
const glowSize = Math.round(ball.size * 2.6);
const folderWidth = Math.round(stage * 1.36);
const folderHeight = Math.round(stage * 1.2);
const jinxSize = 72;

// The quote shown last in this run of the app, so a replay never repeats it at once.
let lastQuoteId: string | null = null;

export function GothamOpeningReplay({ visible, onClose }: { visible: boolean; onClose(): void }) {
  // One close per opening, whichever path asks first (Kapat, back, Escape).
  const closed = useRef(false);
  useEffect(() => {
    if (visible) closed.current = false;
  }, [visible]);
  const close = useCallback(() => {
    if (closed.current) return;
    closed.current = true;
    onClose();
  }, [onClose]);

  // react-native-web's Modal listens for Escape only after its fade-in has
  // finished, so a press as soon as Kapat appears was lost. Listen from the
  // moment the replay opens; focus handling stays with the Modal.
  useEffect(() => {
    if (!visible || Platform.OS !== "web" || typeof document === "undefined") return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      close();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [visible, close]);

  return (
    <Modal animationType="fade" onRequestClose={close} statusBarTranslucent transparent={false} visible={visible}>
      {visible ? <ReplayScene onClose={close} /> : null}
    </Modal>
  );
}

function ease(value: Animated.Value, [start, end]: readonly [number, number], easing = Easing.bezier(0.2, 0.7, 0.25, 1)) {
  return Animated.sequence([
    Animated.delay(start),
    Animated.timing(value, { toValue: 1, duration: end - start, easing, useNativeDriver: true })
  ]);
}

function ReplayScene({ onClose }: { onClose(): void }) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  // Wait for the device answer: an unknown preference must not settle the scene early.
  const { ready, reduceMotion } = useReducedMotionPreference();
  const [quote] = useState<GothamQuote | null>(() => {
    const picked = pickGothamQuote(lastQuoteId);
    lastQuoteId = picked?.id ?? lastQuoteId;
    return picked;
  });
  const [values] = useState(() => ({
    stage: new Animated.Value(0),
    jinx: new Animated.Value(0),
    cover: new Animated.Value(0),
    beam: new Animated.Value(0),
    beamOpacity: new Animated.Value(0),
    glow: new Animated.Value(0),
    horizon: new Animated.Value(0),
    quote: new Animated.Value(0),
    attribution: new Animated.Value(0)
  }));

  const cityHeight = Math.min(180, Math.max(96, height * 0.2));
  // Short or landscape windows scale the artwork and bound the quote panel,
  // so the line, its credit and Kapat always stay on screen.
  const layout = replayLayout({ width, height, insets, gap: spacing.lg });
  const k = layout.scale;
  const stageLeft = layout.centerX - stage / 2;
  const stageTop = layout.centerY - stage / 2;
  const ballX = layout.centerX + (ball.x - stage / 2) * k;
  const ballY = layout.centerY + (ball.y - stage / 2) * k;
  const beam = beamGeometry({ width, height, cityHeight, ballX, ballY, print });

  useEffect(() => {
    const v = values;
    if (!ready) return;
    if (reduceMotion) {
      // The finished composition, at once: the file open, the ball lit, the quote read.
      for (const key of ["stage", "jinx", "cover", "glow", "horizon", "quote", "attribution"] as const) v[key].setValue(1);
      v.beam.setValue(1);
      v.beamOpacity.setValue(0);
      return;
    }
    const [beamStart, beamEnd] = marks.beam;
    const fade = Math.round((beamEnd - beamStart) / 4);
    const scene = Animated.parallel([
      ease(v.stage, marks.stage),
      ease(v.jinx, marks.jinx),
      ease(v.cover, marks.cover, Easing.inOut(Easing.cubic)),
      ease(v.beam, marks.beam, Easing.inOut(Easing.quad)),
      Animated.sequence([
        Animated.delay(beamStart),
        Animated.timing(v.beamOpacity, { toValue: 1, duration: fade, useNativeDriver: true }),
        Animated.delay(beamEnd - beamStart - 2 * fade),
        Animated.timing(v.beamOpacity, { toValue: 0, duration: fade, useNativeDriver: true })
      ]),
      ease(v.glow, marks.glow, Easing.out(Easing.quad)),
      ease(v.horizon, marks.horizon, Easing.out(Easing.cubic)),
      ease(v.quote, marks.quote),
      ease(v.attribution, marks.attribution)
    ]);
    scene.start();
    return () => scene.stop();
  }, [ready, reduceMotion, values]);

  const v = values;
  const rise = (value: Animated.Value, distance: number) => ({
    opacity: value,
    transform: [{ translateY: value.interpolate({ inputRange: [0, 1], outputRange: [distance, 0] }) }]
  });
  const attribution = quote ? quoteAttribution(quote) : "";

  return (
    <View accessibilityViewIsModal style={styles.root} testID="gotham-replay">
      <Animated.View
        accessibilityElementsHidden
        aria-hidden
        importantForAccessibility="no-hide-descendants"
        pointerEvents="none"
        style={[beamFrame(beam), {
          opacity: v.beamOpacity,
          transform: [{ rotate: v.beam.interpolate({ inputRange: [0, 1], outputRange: [`${beam.fromDeg}deg`, `${beam.aimDeg}deg`] }) }]
        }]}
      >
        <SearchBeam geometry={beam} id="btbReplayBeam" print={print} />
      </Animated.View>

      {/* The horizon leaves the ball and runs to the edge, toward Özet's city. */}
      <View pointerEvents="none" style={[styles.horizonClip, { left: ballX, top: ballY - 0.5, width: width - ballX }]}>
        <Animated.View style={[styles.horizon, {
          opacity: v.horizon,
          transform: [{ translateX: v.horizon.interpolate({ inputRange: [0, 1], outputRange: [-(width - ballX), 0] }) }]
        }]} />
      </View>

      <Animated.View aria-hidden pointerEvents="none" style={[styles.stage, { left: stageLeft, top: stageTop, opacity: v.stage, transform: [{ scale: k }] }]}>
        <View style={styles.folder}>
          <CaseFolder height={folderHeight} print={print} width={folderWidth} />
        </View>
        <Image accessible={false} fadeDuration={0} resizeMode="contain" source={btbCompactMark} style={styles.shield} />
        <Animated.View style={[styles.glow, {
          opacity: v.glow.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, 1, 0.7] }),
          transform: [{ scale: v.glow.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1] }) }]
        }]}>
          <Svg height={glowSize} width={glowSize}>
            <Defs>
              <RadialGradient cx="50%" cy="50%" id="btbReplayGlow" r="50%">
                <Stop offset="0" stopColor={brand.warning} stopOpacity={0.55} />
                <Stop offset="0.45" stopColor={brand.warning} stopOpacity={0.18} />
                <Stop offset="1" stopColor={brand.warning} stopOpacity={0} />
              </RadialGradient>
            </Defs>
            <Circle cx={glowSize / 2} cy={glowSize / 2} fill="url(#btbReplayGlow)" r={glowSize / 2} />
          </Svg>
        </Animated.View>
        {/* The file's front cover: Jinx lifts it off the shield. */}
        <Animated.View style={[styles.cover, {
          opacity: v.cover.interpolate({ inputRange: [0, 0.8, 1], outputRange: [1, 0.4, 0] }),
          transform: [{ translateY: v.cover.interpolate({ inputRange: [0, 1], outputRange: [0, -stage * 0.7] }) }]
        }]} />
        <Animated.View style={[styles.jinx, {
          opacity: v.jinx,
          transform: [{ translateX: v.jinx.interpolate({ inputRange: [0, 1], outputRange: [36, 0] }) }]
        }]}>
          <JinxAvatar size={jinxSize} />
        </Animated.View>
      </Animated.View>

      <View pointerEvents="none" style={styles.city}>
        <CitySkyline height={cityHeight} tone={skylineTones[print]} width={width} />
      </View>

      {quote ? (
        <View
          pointerEvents="box-none"
          style={[styles.panel, layout.panel, layout.mode === "side" && styles.panelSide]}
          testID="gotham-replay-panel"
        >
          <ScrollView bounces={false} contentContainerStyle={styles.panelContent} style={styles.panelScroll} testID="gotham-replay-scroll">
            <Animated.View
              accessible
              accessibilityLabel={`Jinx dosyadan bir alıntı okuyor. ${quote.text} ${attribution}`}
              style={[styles.card, rise(v.quote, 10)]}
              testID="gotham-replay-quote"
            >
              <Text style={styles.cardEyebrow}>Jinx dosyadan okuyor</Text>
              {/* The quote keeps its original English in every app language. */}
              <Text lang="en" style={styles.quote}>{quote.text}</Text>
              <Animated.Text lang="en" style={[styles.attribution, { opacity: v.attribution }]} testID="gotham-replay-attribution">{attribution}</Animated.Text>
            </Animated.View>
          </ScrollView>
        </View>
      ) : null}

      <Pressable
        accessibilityLabel="Gotham açılışını kapat"
        accessibilityRole="button"
        hitSlop={8}
        onPress={onClose}
        style={({ pressed }) => [styles.close, { top: insets.top + spacing.md }, pressed && styles.closePressed]}
        testID="gotham-replay-close"
      >
        <MaterialCommunityIcons aria-hidden color={brand.text} name="close" size={22} />
        <Text style={styles.closeLabel}>Kapat</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: brand.background, overflow: "hidden" },
  stage: { position: "absolute", width: stage, height: stage },
  folder: {
    position: "absolute",
    left: (stage - folderWidth) / 2,
    top: (stage - folderHeight) / 2 - caseFolderTabHeight
  },
  shield: { width: stage, height: stage },
  glow: {
    position: "absolute",
    left: ball.x - glowSize / 2,
    top: ball.y - glowSize / 2,
    width: glowSize,
    height: glowSize
  },
  cover: {
    position: "absolute",
    left: (stage - folderWidth) / 2,
    top: (stage - folderHeight) / 2,
    width: folderWidth,
    height: folderHeight,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: brand.border,
    backgroundColor: print === "light" ? "#F4EFE5" : brand.surface
  },
  jinx: {
    position: "absolute",
    left: (stage + folderWidth) / 2 - jinxSize * 0.45,
    top: stage - jinxSize * 0.55
  },
  horizonClip: { position: "absolute", height: 1, overflow: "hidden" },
  horizon: { position: "absolute", left: 0, right: 0, top: 0, height: 1, backgroundColor: brand.border },
  city: { position: "absolute", left: 0, right: 0, bottom: 0 },
  panel: { position: "absolute", justifyContent: "flex-start" },
  panelSide: { justifyContent: "center" },
  panelScroll: { flexGrow: 0, flexShrink: 1 },
  panelContent: { flexGrow: 0 },
  card: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    gap: spacing.xs,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: brand.border,
    backgroundColor: print === "light" ? "#FBF9F4" : "rgba(19, 27, 43, 0.92)"
  },
  cardEyebrow: { ...textFont("800"), color: brand.accent, fontSize: 11, lineHeight: 14, letterSpacing: 1.4, textTransform: "uppercase" },
  quote: { ...textFont("800"), color: brand.text, fontSize: 21, lineHeight: 27 },
  attribution: { ...textFont("500"), color: brand.muted, fontSize: 12, lineHeight: 16 },
  close: {
    position: "absolute",
    right: spacing.md,
    minHeight: 44,
    paddingHorizontal: spacing.md,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: brand.border,
    backgroundColor: print === "light" ? "#FBF9F4" : brand.surface
  },
  closePressed: { opacity: 0.7 },
  closeLabel: { ...textFont("700"), color: brand.text, fontSize: 14, lineHeight: 18 }
});
