import { useCallback, useEffect, useRef, useState } from "react";
import { Animated, Platform } from "react-native";
import * as Haptics from "expo-haptics";
import {
  createJinxReturnTimer, jinxClamp, jinxFlickTarget, jinxReturnDelayMs, jinxTravelDuration,
  sceneCopy, type JinxBounds, type JinxDockScene, type JinxPoint
} from "./jinx-motion";

const native = Platform.OS !== "web";
const zero = { x: 0, y: 0 };
const shotMs = 145;
const difference = (point: JinxPoint, dock: JinxPoint) => ({ x: point.x - dock.x, y: point.y - dock.y });
const impact = () => {
  if (Platform.OS === "android") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
};

type Flight = { from: JinxPoint; first: boolean; shot: boolean };
type Edge = "left" | "right" | "top" | "bottom";

export function useJinxDockMotion({ dock, area, height, canArrive, enabled, reduced, gotham, arrived, onArrive }: {
  dock: JinxPoint;
  area: JinxBounds;
  height: number;
  canArrive: boolean;
  enabled: boolean;
  reduced: boolean;
  gotham: boolean;
  arrived: boolean;
  onArrive: () => void;
}) {
  const [scene, setScene] = useState<JinxDockScene>("idle");
  const [parked, setParked] = useState<JinxPoint>(dock);
  const [flight, setFlight] = useState<Flight | null>(null);
  const [edge, setEdge] = useState<Edge>("right");
  const [wind, setWind] = useState({ direction: 0, lift: 0, speed: 0 });
  const [offset] = useState(() => new Animated.ValueXY(zero));
  const [pace] = useState(() => new Animated.Value(0));
  const [rope] = useState(() => new Animated.Value(0));
  const [turn] = useState(() => new Animated.Value(0));
  const [returnTimer] = useState(createJinxReturnTimer);
  const hold = useRef<ReturnType<typeof setTimeout> | null>(null);
  const motion = useRef<Animated.CompositeAnimation | null>(null);
  const point = useRef(dock);
  const dragStart = useRef(dock);

  const stop = useCallback(() => {
    returnTimer.cancel();
    if (hold.current !== null) clearTimeout(hold.current);
    hold.current = null;
    motion.current?.stop();
  }, [returnTimer]);

  const land = useCallback(() => {
    point.current = dock;
    offset.setValue(zero);
    setParked(dock);
    setFlight(null);
    setScene("idle");
  }, [dock, offset]);

  const fly = useCallback((from: JinxPoint, kind: "arrive" | "return") => {
    stop();
    setScene(kind);
    offset.setValue(difference(from, dock));
    pace.setValue(0);
    turn.setValue(0);
    rope.setValue(0);
    setFlight(reduced ? null : { from, first: kind === "arrive", shot: gotham });
    const glide = () => {
      const duration = jinxTravelDuration(kind, reduced);
      motion.current = Animated.parallel([
        Animated.timing(offset, { toValue: zero, duration, useNativeDriver: native, isInteraction: false }),
        Animated.timing(turn, { toValue: 1, duration, useNativeDriver: native, isInteraction: false }),
        Animated.timing(rope, { toValue: 0, duration, useNativeDriver: native, isInteraction: false })
      ]);
      motion.current.start(({ finished }) => {
        if (!finished) return;
        if (!gotham && !reduced) impact();
        land();
      });
    };
    if (!gotham || reduced) {
      glide();
      return;
    }
    motion.current = Animated.timing(rope, { toValue: 1, duration: shotMs, useNativeDriver: native, isInteraction: false });
    motion.current.start(({ finished }) => {
      if (!finished) return;
      impact();
      setFlight({ from, first: kind === "arrive", shot: false });
      glide();
    });
  }, [dock, gotham, land, offset, pace, reduced, rope, stop, turn]);

  useEffect(() => {
    const reset = setTimeout(land, 0);
    return () => { clearTimeout(reset); stop(); };
  }, [enabled, land, reduced, stop]);

  useEffect(() => {
    if (!enabled || !canArrive || arrived) return;
    const start = setTimeout(() => {
      onArrive();
      fly({ x: dock.x, y: reduced ? dock.y + 18 : height + 8 }, "arrive");
    }, 0);
    return () => clearTimeout(start);
  }, [arrived, canArrive, dock, enabled, fly, height, onArrive, reduced]);

  const arm = useCallback((where: JinxPoint) => {
    point.current = where;
    setParked(where);
    setScene("ready");
    pace.setValue(0);
    motion.current = Animated.timing(pace, { toValue: 1, duration: jinxReturnDelayMs, useNativeDriver: native, isInteraction: false });
    motion.current.start();
    returnTimer.ready(() => fly(where, "return"));
  }, [fly, pace, returnTimer]);

  const beginDrag = () => {
    stop();
    dragStart.current = point.current;
    setWind({ direction: 0, lift: 0, speed: 0 });
    setScene("drag");
  };

  const drag = (dx: number, dy: number, vx: number, vy: number) => {
    const next = jinxClamp({ x: dragStart.current.x + dx, y: dragStart.current.y + dy }, area);
    point.current = next;
    offset.setValue(difference(next, dock));
    if (!reduced) {
      const direction = -Math.sign(vx || dx);
      const speed = Math.min(5, Math.round(Math.hypot(vx, vy) * 4)) / 5;
      const lift = -Math.sign(vy || dy) * speed;
      setWind(previous => previous.direction === direction && previous.lift === lift && previous.speed === speed
        ? previous : { direction, lift, speed });
    }
  };

  const release = (vx: number, vy: number) => {
    const start = point.current;
    const target = jinxFlickTarget(start, { x: vx, y: vy }, area, reduced);
    if (!target) {
      arm(start);
      return;
    }
    setScene("flick");
    setParked(start);
    motion.current = Animated.timing(offset, {
      toValue: difference(target, dock), duration: sceneCopy.flick.duration, useNativeDriver: native, isInteraction: false
    });
    motion.current.start(({ finished }) => {
      if (!finished) return;
      point.current = target;
      setParked(target);
      const atLeft = Math.abs(target.x - area.minX) < .01;
      const atRight = Math.abs(target.x - area.maxX) < .01;
      setEdge(atLeft && vx < 0 ? "left" : atRight && vx > 0 ? "right" : vy < 0 ? "top" : "bottom");
      turn.setValue(0);
      setScene("edge");
      if (gotham) {
        impact();
      } else {
        motion.current = Animated.timing(turn, { toValue: 1, duration: 180, useNativeDriver: native, isInteraction: false });
        motion.current.start();
      }
      hold.current = setTimeout(() => {
        hold.current = null;
        arm(target);
      }, sceneCopy.edge.duration);
    });
  };

  const loop = () => {
    stop();
    land();
    setScene("loop");
    turn.setValue(0);
    motion.current = Animated.timing(turn, {
      toValue: 1, duration: jinxTravelDuration("loop", reduced), useNativeDriver: native, isInteraction: false
    });
    motion.current.start(({ finished }) => { if (finished) land(); });
  };

  return { scene, parked, flight, edge, wind, offset, pace, rope, turn, beginDrag, drag, release, loop };
}
