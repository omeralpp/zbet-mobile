import type { ReactNode } from "react";
import { Animated, StyleSheet, Text, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { jinxDock } from "./bibi-presence";
import type { JinxPoint } from "./jinx-motion";
import { JinxAvatarGothamBack } from "./JinxAvatar";
import { JinxAvatarClassicBack } from "./JinxAvatarClassic";
import type { useJinxDockMotion } from "./use-jinx-dock-motion";

type Motion = ReturnType<typeof useJinxDockMotion>;
const size = jinxDock.size;
const flashlightTint = "#F2C230";
const progressStops = [0, .125, .25, .375, .5, .625, .75, .875, 1];

export function JinxFlightEffects({ dock, motion }: { dock: JinxPoint; motion: Motion }) {
  const flight = motion.flight;
  if (!flight) return null;
  const origin = flight.shot ? flight.from : dock;
  const target = flight.shot ? dock : flight.from;
  const dx = target.x - origin.x;
  const dy = target.y - origin.y;
  return (
    <>
      {flight.first ? (
        <Animated.View aria-hidden pointerEvents="none" style={[
          styles.searchlight,
          { left: dock.x + size / 2, top: dock.y + 20,
            opacity: motion.turn.interpolate({ inputRange: [0, .18, .75, 1], outputRange: [.04, .15, .1, 0] }),
            transform: [{ rotate: motion.turn.interpolate({ inputRange: [0, 1], outputRange: ["26deg", "62deg"] }) }] }
        ]}>
          <Svg width={58} height={244} viewBox="0 0 58 244"><Path d="M29 0 57 244H1Z" fill={flashlightTint} /></Svg>
        </Animated.View>
      ) : null}
      <View aria-hidden pointerEvents="none" style={[styles.ropeAnchor, {
        left: origin.x + size / 2, top: origin.y + size / 2,
        transform: [{ rotate: `${-Math.atan2(dx, dy)}rad` }]
      }]}>
        <Animated.View style={[styles.rope, { height: Math.hypot(dx, dy), transform: [{ scaleY: motion.rope }] }]} />
      </View>
    </>
  );
}

export function JinxDockPose({ motion, gotham, reduced, asleep, dockDirection, front }: {
  motion: Motion; gotham: boolean; reduced: boolean; asleep: boolean; dockDirection: number; front: ReactNode;
}) {
  const { scene, edge, turn, pace, wind } = motion;
  const glide = scene === "arrive" || scene === "return";
  if (asleep) {
    return gotham ? (
      <View style={styles.pose} testID="jinx-gotham-sleep">
        <View pointerEvents="none" style={styles.sleepLine} />
        <View style={styles.upsideDown}>{front}</View>
      </View>
    ) : <View style={styles.pose}>{front}<Text pointerEvents="none" style={styles.sleepMark}>zzz</Text></View>;
  }
  if (reduced && (glide || scene === "loop")) {
    return <Animated.View style={{ opacity: turn.interpolate({ inputRange: [0, 1], outputRange: [.35, 1] }) }}>{front}</Animated.View>;
  }
  const back = glide || scene === "ready" || scene === "drag" || scene === "flick" || scene === "edge" || scene === "loop";
  if (!back) return <>{front}</>;
  const countdown = scene === "ready" ? <View aria-hidden pointerEvents="none" style={styles.timer}>
    <Animated.View style={[styles.timerFill, { transform: [{ scaleX: pace }] }]} />
  </View> : null;
  if (reduced) return <View style={styles.pose}>{front}{countdown}</View>;
  const cape = scene === "drag" ? wind.direction * wind.speed : .16 * dockDirection;
  const flame = scene === "drag" ? wind.speed : scene === "edge" ? 0 : scene === "ready" ? .35 : 1;
  const headTurn = scene === "ready" ? dockDirection * 13 : 0;
  const art = gotham ? <JinxAvatarGothamBack size={size} wind={cape} lift={scene === "drag" ? wind.lift : 0} headTurn={headTurn} hook={scene === "ready"} />
    : <JinxAvatarClassicBack size={size} flame={flame} headTurn={headTurn} />;
  const rocking = scene === "ready"
    ? [{ rotate: `${dockDirection * 15}deg` }]
    : scene === "drag" ? [{ rotate: `${-wind.direction * wind.speed * 9}deg` }] : [];
  if (glide) {
    return (
      <View style={styles.pose}>
        <Animated.View testID="jinx-flight-back" style={{ opacity: turn.interpolate({ inputRange: [0, .9, 1], outputRange: [1, 1, 0] }),
          transform: [{ scaleX: turn.interpolate({ inputRange: [0, .82, .96, 1], outputRange: [1, 1, .12, .12] }) }] }}>{art}</Animated.View>
        <Animated.View style={[styles.front, { opacity: turn.interpolate({ inputRange: [0, .88, 1], outputRange: [0, 0, 1] }),
          transform: [{ scaleX: turn.interpolate({ inputRange: [0, .88, 1], outputRange: [.12, .12, 1] }) }] }]}>{front}</Animated.View>
      </View>
    );
  }
  if (scene === "loop") {
    return (
      <View style={styles.pose} testID="jinx-loop">
        {gotham ? <Animated.View aria-hidden pointerEvents="none" style={[styles.loopRope, {
          transform: [{ rotate: turn.interpolate({ inputRange: [0, 1], outputRange: ["45deg", "405deg"] }) }]
        }]} /> : null}
        <Animated.View style={{ transform: [
          { translateX: turn.interpolate({ inputRange: progressStops, outputRange: [0, 8, 0, -22, -44, -52, -44, -22, 0] }) },
          { translateY: turn.interpolate({ inputRange: progressStops, outputRange: [0, 22, 44, 52, 44, 22, 0, -8, 0] }) },
          { rotate: turn.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "360deg"] }) }
        ] }}>{art}</Animated.View>
      </View>
    );
  }
  if (scene === "edge") {
    if (gotham) {
      return <View style={styles.pose}>{art}<View aria-hidden pointerEvents="none" style={[styles.edgeHook, edgePosition[edge]]} /></View>;
    }
    const scale = turn.interpolate({ inputRange: [0, .58, 1], outputRange: [.78, 1.02, 1] });
    const horizontal = edge === "left" || edge === "right";
    return <Animated.View style={[styles.pose, { transform: [{ scaleX: horizontal ? scale : 1 }, { scaleY: horizontal ? 1 : scale }] }]}>{art}</Animated.View>;
  }
  return <View style={styles.pose}><View style={{ transform: rocking }}>{art}</View>{countdown}</View>;
}

const styles = StyleSheet.create({
  pose: { width: size, height: size },
  front: { ...StyleSheet.absoluteFill },
  ropeAnchor: { position: "absolute", height: 0, width: 0 },
  rope: { position: "absolute", left: -1, top: 0, width: 2, transformOrigin: "top center", backgroundColor: "#91A5CB" },
  searchlight: { position: "absolute", marginLeft: -29, transformOrigin: "top center" },
  loopRope: { position: "absolute", top: 31, left: 33, height: 32, width: 2, backgroundColor: "#91A5CB", transformOrigin: "top center" },
  edgeHook: { position: "absolute", width: 14, height: 10, borderTopWidth: 2, borderRightWidth: 2, borderColor: flashlightTint },
  sleepLine: { position: "absolute", top: 0, left: 33, height: 19, width: 2, backgroundColor: "#91A5CB" },
  upsideDown: { transform: [{ translateY: 8 }, { scale: .75 }, { rotate: "180deg" }] },
  sleepMark: { position: "absolute", top: 0, right: 0, color: "#55B6AB", fontSize: 12, fontWeight: "700" },
  timer: { position: "absolute", width: 34, left: 17, bottom: 1, height: 3, backgroundColor: "#526473", borderRadius: 2 },
  timerFill: { flex: 1, borderRadius: 2, backgroundColor: "#69DED2", transformOrigin: "left center" }
});

const edgePosition = StyleSheet.create({
  left: { left: 0, top: 30, transform: [{ scaleX: -1 }] },
  right: { right: 0, top: 30 },
  top: { left: 27, top: 0, transform: [{ rotate: "-90deg" }] },
  bottom: { left: 27, bottom: 0, transform: [{ rotate: "90deg" }] }
});
