import { useCallback, useEffect, useRef, useState } from "react";
import {
  Animated,
  Easing,
  Image,
  StyleSheet,
  Text,
  View,
  useWindowDimensions
} from "react-native";
import Svg, { Circle, Defs, RadialGradient, Stop } from "react-native-svg";
import { btbLaunchMarkSize } from "@/src/theme/brand";
import { btbCompactMark } from "@/src/theme/brand-mark";
import { experiencePalettes } from "@/src/theme/experience-palette";
import { useReducedMotionPreference } from "@/src/theme/use-reduced-motion";
import { spacing, textFont, themeMode } from "@/src/theme/theme";
import { CitySkyline, skylineTones } from "./CitySkyline";
import { AppLaunchScreenClassic } from "./AppLaunchScreenClassic";
import { CaseFolder, SearchBeam, beamFrame, caseFolderTabHeight } from "./GothamCaseFileArt";
import { beamGeometry } from "./gotham-opening";
import { JinxAvatar } from "@/src/mascot/JinxAvatar";
import { gotham } from "@/src/theme/theme-style";
import {
  createLaunchCompletion,
  crestBall,
  launchBrandHoldMs,
  launchChoreography,
  launchExitDuration,
  launchIntroDuration,
  launchPreparingDelayMs,
  launchRevealDeadlineMs,
  resolveLaunchReveal,
  type LaunchReveal
} from "./launch-policy";

type AppLaunchScreenProps = {
  ready: boolean;
  /** The app is mounted underneath; fade out and report when gone. */
  exiting: boolean;
  onComplete(): void;
  onExited(): void;
  onPresented(): void;
};

/**
 * One scene from the system splash to Özet (Gotham, 2026-12-09): Jinx opens
 * the night's match file (case-file opening, 2026-12-10).
 *
 * The accepted shield, in the Gotham colours, appears where the system splash
 * left it, and its file comes up behind it. At night a searchlight rises from
 * the skyline, crosses it and finds the ball; on paper a desk lamp swings onto
 * the same dossier. A horizon then leaves the shield at the ball's height and
 * the city rises under it. The hand-off fades into Özet, whose cover carries
 * the same city. Timing is the accepted brand window (launch-policy); the full
 * three-second scene with Jinx is the optional replay (GothamOpeningReplay).
 */
const brand = experiencePalettes[themeMode];
const ground = brand.background;
const stage = btbLaunchMarkSize;
const haloSize = 296;
const ringSize = 216;
const compactRingSize = 168;
// The signal light is centred on the shield's own ball.
const ball = { x: stage * crestBall.centerX, y: stage * crestBall.centerY, size: stage * crestBall.diameter };
const glowSize = Math.round(ball.size * 2.4);
// The horizon starts under the opaque shield, so it seems to leave its rim.
const horizonY = ball.y;
const horizonFrom = ball.x;
// The file the shield sits in; its tab rises above the folder.
const folderWidth = Math.round(stage * 1.36);
const folderHeight = Math.round(stage * 1.2);
const launchJinxSize = 48;
const print = themeMode === "light" ? "light" : "dark";

const ease = Easing.bezier(0.2, 0.7, 0.25, 1);

function timing(value: Animated.Value, toValue: number, duration: number, easing = ease) {
  return Animated.timing(value, { toValue, duration: Math.max(0, duration), easing, useNativeDriver: true });
}

/** A searchlight disc of the emblem yellow, brightest on the ball. */
function SignalGlow() {
  return (
    <Svg height={glowSize} width={glowSize}>
      <Defs>
        <RadialGradient cx="50%" cy="50%" id="btbLaunchSignal" r="50%">
          <Stop offset="0" stopColor={brand.warning} stopOpacity={0.5} />
          <Stop offset="0.45" stopColor={brand.warning} stopOpacity={0.18} />
          <Stop offset="1" stopColor={brand.warning} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Circle cx={glowSize / 2} cy={glowSize / 2} fill="url(#btbLaunchSignal)" r={glowSize / 2} />
    </Svg>
  );
}

function CrestHalo() {
  return (
    <Svg height={haloSize} width={haloSize}>
      <Defs>
        <RadialGradient cx="50%" cy="50%" id="btbLaunchHalo" r="50%">
          <Stop offset="0" stopColor={brand.accent} stopOpacity={themeMode === "light" ? 0.16 : 0.24} />
          <Stop offset="0.5" stopColor={brand.accent} stopOpacity={0.06} />
          <Stop offset="1" stopColor={brand.accent} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Circle cx={haloSize / 2} cy={haloSize / 2} fill="url(#btbLaunchHalo)" r={haloSize / 2} />
    </Svg>
  );
}

/** The launch of the active style: the accepted ball landing, or the Gotham city. */
export function AppLaunchScreen(props: AppLaunchScreenProps) {
  return gotham ? <AppLaunchScreenGotham {...props} /> : <AppLaunchScreenClassic {...props} />;
}

function AppLaunchScreenGotham({ ready, exiting, onComplete, onExited, onPresented }: AppLaunchScreenProps) {
  const { height, width, fontScale } = useWindowDimensions();
  const cityHeight = Math.min(180, Math.max(96, height * 0.2));
  // The stage is centred on the screen, so the ball's screen point follows.
  const beam = beamGeometry({ width, height, cityHeight, ballX: width / 2 - stage / 2 + ball.x, ballY: height / 2 - stage / 2 + ball.y, print });
  const compact = height < 400 + fontScale * 60;
  const preference = useReducedMotionPreference();
  const { ready: motionKnown, reduceMotion } = preference;
  const [startedAt] = useState(Date.now);
  const [completion] = useState(createLaunchCompletion);
  const [layoutReady, setLayoutReady] = useState(false);
  const [markReady, setMarkReady] = useState(false);
  const [presentedAt, setPresentedAt] = useState<number | null>(null);
  const [heldUntil, setHeldUntil] = useState<number | null>(null);
  const [reveal, setReveal] = useState<LaunchReveal>("PENDING");
  const [showPreparing, setShowPreparing] = useState(false);
  const handleLayout = useCallback(() => setLayoutReady(true), []);
  const handleMarkLoaded = useCallback(() => setMarkReady(true), []);
  const canPresent = layoutReady && markReady;
  const introStart = presentedAt ?? startedAt;
  const holdUntil = introStart + launchBrandHoldMs(preference);
  const brandHeld = heldUntil === holdUntil;

  // Start the animation window when the app's shield can actually paint.
  // Before that, Android is still displaying the same shield in its splash.
  useEffect(() => {
    if (!canPresent || presentedAt !== null || brandHeld) return;
    const frame = requestAnimationFrame(() => {
      onPresented();
      setPresentedAt(Date.now());
    });
    return () => cancelAnimationFrame(frame);
  }, [brandHeld, canPresent, onPresented, presentedAt]);

  const [values] = useState(() => ({
    pitch: new Animated.Value(0),
    wordmark: new Animated.Value(0),
    tagline: new Animated.Value(0),
    halo: new Animated.Value(0),
    sweep: new Animated.Value(0),
    sweepOpacity: new Animated.Value(0),
    horizon: new Animated.Value(0),
    city: new Animated.Value(0),
    exit: new Animated.Value(1),
    dots: new Animated.Value(0)
  }));

  // Decide once how the brand appears; re-evaluated until it is decided. A
  // decision available now lands on the next tick, otherwise the fallback
  // reveals the static brand.
  useEffect(() => {
    if (reveal !== "PENDING" || (presentedAt === null && !brandHeld)) return;
    const presented = presentedAt !== null;
    const elapsed = Date.now() - introStart;
    const deadline = presented ? launchRevealDeadlineMs(preference) : 0;
    const decided = !presented || resolveLaunchReveal({ current: "PENDING", layoutReady: true, preference, elapsedMs: elapsed }) !== "PENDING";
    const timer = setTimeout(() => {
      const elapsedMs = Math.max(decided ? 0 : deadline, Date.now() - introStart);
      setReveal(current => presented ? resolveLaunchReveal({ current, layoutReady: true, preference, elapsedMs }) : "STATIC");
    }, decided ? 0 : Math.max(0, deadline - elapsed));
    return () => clearTimeout(timer);
  }, [brandHeld, introStart, preference, presentedAt, reveal]);

  useEffect(() => {
    if (reveal === "PENDING") return;
    const v = values;
    // The finished composition: static brand, interrupted landing or no time left.
    const settle = () => {
      v.pitch.setValue(1);
      v.wordmark.setValue(1);
      v.tagline.setValue(1);
      v.halo.setValue(0.6);
      v.sweepOpacity.setValue(0);
      v.horizon.setValue(1);
      v.city.setValue(1);
    };
    const plan = reveal === "INTRO"
      ? launchChoreography(launchIntroDuration({ layoutReady: true, preference: { ready: true, reduceMotion: false }, alreadyStarted: false, elapsedMs: Date.now() - introStart }))
      : null;
    if (!plan) {
      settle();
      return;
    }
    v.sweep.setValue(0);
    v.sweepOpacity.setValue(0);
    v.horizon.setValue(0);
    v.city.setValue(0);
    const sweepFadeMs = Math.round(plan.dropMs / 4);
    const landing = Animated.parallel([
      timing(v.pitch, 1, plan.entrance),
      Animated.sequence([Animated.delay(plan.wordmarkAt), timing(v.wordmark, 1, plan.wordmarkMs)]),
      Animated.sequence([Animated.delay(plan.taglineAt), timing(v.tagline, 1, plan.wordmarkMs)]),
      // A signal light finds the ball once, opening like a searchlight.
      Animated.sequence([Animated.delay(plan.dropAt), timing(v.sweep, 1, plan.dropMs + plan.squashMs, Easing.inOut(Easing.quad))]),
      Animated.sequence([
        Animated.delay(plan.dropAt),
        timing(v.sweepOpacity, 1, sweepFadeMs),
        Animated.delay(Math.max(0, plan.dropMs + plan.squashMs - 2 * sweepFadeMs)),
        timing(v.sweepOpacity, 0, sweepFadeMs)
      ]),
      // When the light settles, a horizon leaves the shield at the ball's
      // height and the city rises beneath it; the halo answers once.
      Animated.sequence([
        Animated.delay(plan.impactAt),
        Animated.parallel([
          timing(v.horizon, 1, plan.rippleMs, Easing.out(Easing.cubic)),
          timing(v.city, 1, plan.rippleMs + plan.settleMs, Easing.out(Easing.cubic)),
          Animated.sequence([
            timing(v.halo, 1, plan.haloRiseMs, Easing.out(Easing.quad)),
            timing(v.halo, 0.6, plan.haloSettleMs)
          ])
        ])
      ])
    ]);
    landing.start();
    return () => {
      landing.stop();
      settle();
    };
  }, [introStart, reveal, values]);

  useEffect(() => {
    const timer = setTimeout(() => setHeldUntil(holdUntil), Math.max(0, holdUntil - Date.now()));
    return () => clearTimeout(timer);
  }, [holdUntil]);

  // The native shield covers its app counterpart until it can paint. The
  // bounded brand hold also lets the wordmark take over if the image stalls.
  const canHideNative = layoutReady && brandHeld && presentedAt === null;
  useEffect(() => {
    if (!canHideNative) return;
    const frame = requestAnimationFrame(onPresented);
    return () => cancelAnimationFrame(frame);
  }, [canHideNative, onPresented]);

  useEffect(() => {
    completion.complete(ready, layoutReady && brandHeld, onComplete);
  }, [brandHeld, completion, layoutReady, onComplete, ready]);

  // A slow start earns a truthful line; a fast one never flashes it.
  useEffect(() => {
    if (ready) return;
    const timer = setTimeout(() => setShowPreparing(true), Math.max(0, launchPreparingDelayMs - (Date.now() - startedAt)));
    return () => clearTimeout(timer);
  }, [ready, startedAt]);
  const preparing = showPreparing && !ready;

  const motion = motionKnown && !reduceMotion;
  useEffect(() => {
    if (!preparing || !motion) {
      values.dots.setValue(0);
      return;
    }
    const loop = Animated.loop(timing(values.dots, 1, 1200, Easing.linear));
    loop.start();
    return () => loop.stop();
  }, [motion, preparing, values.dots]);

  // The preference at the moment of exit decides the fade; a later change must
  // not restart or cut it, so the effect below reads these through refs.
  const exitDuration = launchExitDuration(preference);
  const exitDurationRef = useRef(exitDuration);
  const onExitedRef = useRef(onExited);
  useEffect(() => {
    exitDurationRef.current = exitDuration;
    onExitedRef.current = onExited;
  }, [exitDuration, onExited]);

  // The app is already mounted underneath: one frame for it to paint, then fade.
  useEffect(() => {
    if (!exiting) return;
    const duration = exitDurationRef.current;
    if (!duration) {
      onExitedRef.current();
      return;
    }
    let fade: Animated.CompositeAnimation | null = null;
    const frame = requestAnimationFrame(() => {
      fade = timing(values.exit, 0, duration, Easing.out(Easing.cubic));
      fade.start(({ finished }) => {
        if (finished) onExitedRef.current();
      });
    });
    return () => {
      cancelAnimationFrame(frame);
      fade?.stop();
    };
  }, [exiting, values.exit]);

  const v = values;
  // The hand-off clears the brand in the first half of the fade and the night
  // pitch over the whole of it, so the app never shows through a double image.
  const contentFade = v.exit.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, 0, 1] });
  const lift = (value: Animated.Value, distance: number) => ({
    opacity: value,
    transform: [{ translateY: value.interpolate({ inputRange: [0, 1], outputRange: [distance, 0] }) }]
  });
  const dot = (offset: number) => ({
    opacity: v.dots.interpolate({
      inputRange: [0, offset, offset + 0.2, offset + 0.4, 1],
      outputRange: [0.3, 0.3, 1, 0.3, 0.3]
    })
  });

  return (
    <Animated.View
      accessibilityElementsHidden={exiting}
      importantForAccessibility={exiting ? "no-hide-descendants" : "auto"}
      pointerEvents={exiting ? "none" : "auto"}
      style={[styles.overlay, { opacity: v.exit }]}
      testID="launch-root"
    >
      <View onLayout={handleLayout} style={styles.container}>
        {/* The light rises behind the skyline and turns onto the ball. */}
        {reveal === "INTRO" ? (
          <Animated.View
            accessibilityElementsHidden
            aria-hidden
            importantForAccessibility="no-hide-descendants"
            pointerEvents="none"
            style={[beamFrame(beam), {
              opacity: v.sweepOpacity,
              transform: [{ rotate: v.sweep.interpolate({ inputRange: [0, 1], outputRange: [`${beam.fromDeg}deg`, `${beam.aimDeg}deg`] }) }]
            }]}
            testID="launch-beam"
          >
            <SearchBeam geometry={beam} id="btbLaunchBeam" print={print} />
          </Animated.View>
        ) : null}
        <Animated.View
          style={[
            styles.content,
            { opacity: contentFade, transform: [{ scale: v.exit.interpolate({ inputRange: [0, 1], outputRange: [1.08, 1] }) }] }
          ]}
        >
          <View style={styles.logoStage}>
            <Animated.View pointerEvents="none" style={[styles.folder, { opacity: v.pitch }]} testID="launch-file">
              <CaseFolder height={folderHeight} print={print} width={folderWidth} />
            </Animated.View>
            <Animated.View pointerEvents="none" style={[styles.halo, { opacity: v.halo }]}>
              <CrestHalo />
            </Animated.View>
            {/* A horizon leaves the shield at the ball's height and runs to the screen edge. */}
            <View pointerEvents="none" style={styles.horizonClip}>
              <Animated.View
                style={[styles.horizon, { opacity: v.horizon, transform: [{ translateX: v.horizon.interpolate({ inputRange: [0, 1], outputRange: [-width, 0] }) }] }]}
              />
            </View>
            <Image
              accessible={false}
              aria-hidden
              accessibilityIgnoresInvertColors
              fadeDuration={0}
              onLoadEnd={handleMarkLoaded}
              resizeMode="contain"
              source={btbCompactMark}
              style={styles.logo}
              testID="launch-shield"
            />
            {reveal === "INTRO" ? (
              <Animated.View
                accessibilityElementsHidden
                aria-hidden
                importantForAccessibility="no-hide-descendants"
                pointerEvents="none"
                style={[styles.signal, {
                  opacity: v.sweepOpacity,
                  transform: [{ scale: v.sweep.interpolate({ inputRange: [0, 1], outputRange: [0.55, 1.1] }) }]
                }]}
                testID="launch-light"
              >
                <SignalGlow />
              </Animated.View>
            ) : null}
            {/* Jinx, in the cowl, at the corner of the file he opens. He arrives
                with the wordmark, so the launch timing is unchanged. */}
            <Animated.View pointerEvents="none" style={[styles.launchJinx, lift(v.wordmark, 6)]} testID="launch-jinx">
              <JinxAvatar size={launchJinxSize} />
            </Animated.View>
          </View>
          <View style={[styles.wordmark, compact && styles.wordmarkCompact]}>
            <Animated.Text accessibilityRole="header" style={[styles.brand, lift(v.wordmark, 8)]}>BTB</Animated.Text>
            {compact ? null : <Animated.Text style={[styles.tagline, lift(v.tagline, 6)]}>BETTER THAN BET</Animated.Text>}

            {preparing ? (
              <View
                accessibilityLabel="Uygulama hazırlanıyor"
                accessibilityLiveRegion="polite"
                accessibilityRole="progressbar"
                accessibilityValue={{ text: "Hazırlanıyor; kalan süre bilinmiyor" }}
                style={styles.statusRow}
                testID="launch-status"
              >
                <Text style={styles.status}>Uygulama hazırlanıyor</Text>
                <View accessibilityElementsHidden aria-hidden importantForAccessibility="no-hide-descendants" style={styles.dots}>
                  <Animated.View style={[styles.dot, dot(0)]} />
                  <Animated.View style={[styles.dot, dot(0.2)]} />
                  <Animated.View style={[styles.dot, dot(0.4)]} />
                </View>
              </View>
            ) : null}
          </View>
        </Animated.View>
        <Animated.View
          pointerEvents="none"
          style={[styles.city, {
            opacity: Animated.multiply(v.city, contentFade),
            transform: [{ translateY: v.city.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }]
          }]}
        >
          <CitySkyline height={cityHeight} tone={skylineTones[themeMode]} width={width} />
        </Animated.View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 2000,
    elevation: 40,
    backgroundColor: ground,
    overflow: "hidden"
  },
  container: { flex: 1 },
  content: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center"
  },
  logoStage: {
    width: stage,
    height: stage
  },
  launchJinx: {
    position: "absolute",
    left: (stage + folderWidth) / 2 - launchJinxSize * 0.5,
    top: stage - launchJinxSize * 0.45
  },
  folder: {
    position: "absolute",
    left: (stage - folderWidth) / 2,
    top: (stage - folderHeight) / 2 - caseFolderTabHeight
  },
  halo: {
    position: "absolute",
    left: (stage - haloSize) / 2,
    top: (stage - haloSize) / 2,
    width: haloSize,
    height: haloSize
  },
  // From the ball's centre (under the shield) to past the screen edge; the
  // line slides out of this clip, so it only ever grows away from the shield.
  horizonClip: {
    position: "absolute",
    left: horizonFrom,
    right: -2000,
    top: horizonY - 0.5,
    height: 1,
    overflow: "hidden"
  },
  horizon: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 0,
    height: 1,
    backgroundColor: brand.border
  },
  logo: {
    width: stage,
    height: stage
  },
  signal: {
    position: "absolute",
    left: ball.x - glowSize / 2,
    top: ball.y - glowSize / 2,
    width: glowSize,
    height: glowSize
  },
  city: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0
  },
  wordmark: {
    position: "absolute",
    top: "50%",
    marginTop: ringSize / 2 + spacing.md,
    left: spacing.lg,
    right: spacing.lg,
    alignItems: "center"
  },
  wordmarkCompact: {
    marginTop: compactRingSize / 2 + spacing.sm
  },
  brand: {
    ...textFont("800"),
    color: brand.text,
    fontSize: 32,
    lineHeight: 36,
    letterSpacing: 4
  },
  tagline: {
    ...textFont("800"),
    marginTop: 6,
    color: brand.accent,
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 2.4
  },
  statusRow: {
    marginTop: spacing.md,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm
  },
  status: {
    ...textFont("500"),
    color: brand.muted,
    fontSize: 13,
    lineHeight: 18
  },
  dots: {
    flexDirection: "row",
    gap: 4
  },
  dot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: brand.accent
  }
});
