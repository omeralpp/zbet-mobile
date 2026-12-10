import { useCallback, useRef, useState, type KeyboardEvent } from "react";
import {
  Platform,
  StyleSheet,
  View,
  type AccessibilityActionEvent,
  type GestureResponderEvent,
  type LayoutChangeEvent,
  type ViewStyle
} from "react-native";
import { innerGesture } from "@/src/navigation/inner-gesture";
import { colors, interaction, radii, semantic } from "@/src/theme/theme";
import { isHorizontalDrag, sliderFraction, sliderIndexAt, sliderKeyIndex } from "@/src/utils/step-slider";
import { gotham } from "@/src/theme/theme-style";

const THUMB = 24;
const web = Platform.OS === "web";

/** Native responder events are always touches; on web the responder reports the DOM event type. */
const isTouchEvent = (event: GestureResponderEvent) => !web || String((event.nativeEvent as { type?: string }).type ?? "").startsWith("touch");

/** Page coordinates from a responder event, a native touch event, or a DOM touch event (web). */
function pointOf(event: GestureResponderEvent): { x: number; y: number } {
  const native = event.nativeEvent as { pageX?: number; pageY?: number; changedTouches?: ArrayLike<{ pageX: number; pageY: number }>;
    touches?: ArrayLike<{ pageX: number; pageY: number }> };
  const touch = native.changedTouches?.[0] ?? native.touches?.[0];
  return { x: native.pageX ?? touch?.pageX ?? 0, y: native.pageY ?? touch?.pageY ?? 0 };
}

/**
 * A horizontal slider over evenly spaced steps. Touch, mouse and keyboard
 * move the same index; the caller owns the value and renders the readout.
 *
 * Native: the control takes a touch only once it moves clearly sideways, so a
 * vertical drag that starts on it still scrolls the page, and the screen's own
 * sideways-swipe claim leaves it alone (innerGesture). Once taken it keeps the
 * touch: the page cannot scroll it away mid-drag. A tap jumps to the step.
 * Web: a pointer press takes it at once; vertical touch panning stays the
 * browser's (touch-action: pan-y). Arrow, Page, Home and End keys step.
 */
export function StepSlider({
  count,
  index,
  markIndex,
  label,
  valueText,
  onChange
}: {
  count: number;
  index: number;
  /** A step marked on the track (the model coupon). */
  markIndex?: number;
  label: string;
  valueText: string;
  onChange: (index: number) => void;
}) {
  const [width, setWidth] = useState(0);
  const [active, setActive] = useState(false);
  const trackLeft = useRef(0);
  const start = useRef({ x: 0, y: 0, moved: false });
  const last = useRef(index);

  const moveTo = useCallback((pageX: number) => {
    const next = sliderIndexAt(pageX - trackLeft.current, Math.max(0, width - THUMB), count);
    if (next !== last.current) {
      last.current = next;
      onChange(next);
    }
  }, [count, onChange, width]);

  // The track's children ignore touches, so the touch target is always the
  // track; the page offset found at the start holds for the whole drag.
  const anchor = (event: GestureResponderEvent) => {
    if (web) {
      const rect = (event.currentTarget as unknown as HTMLElement).getBoundingClientRect();
      trackLeft.current = rect.left + window.scrollX + THUMB / 2;
    } else trackLeft.current = event.nativeEvent.pageX - event.nativeEvent.locationX + THUMB / 2;
    last.current = index;
  };

  // A mouse press takes the slider at once. A touch, on Android and in a
  // phone browser alike, takes it only once it moves clearly sideways: a
  // vertical drag that starts on the track still scrolls the page, and a tap
  // that never moved jumps to the step.
  const responder = {
    onStartShouldSetResponderCapture: web ? undefined : innerGesture.claim,
    onStartShouldSetResponder: (event: GestureResponderEvent) => web && count > 1 && !isTouchEvent(event),
    onTouchStart(event: GestureResponderEvent) {
      const point = pointOf(event);
      start.current = { x: point.x, y: point.y, moved: false };
      anchor(event);
    },
    onTouchMove(event: GestureResponderEvent) {
      const point = pointOf(event);
      if (Math.abs(point.x - start.current.x) > 6 || Math.abs(point.y - start.current.y) > 6) start.current.moved = true;
    },
    onTouchEnd(event: GestureResponderEvent) {
      if (!start.current.moved && count > 1) moveTo(pointOf(event).x);
    },
    onMoveShouldSetResponder: (event: GestureResponderEvent) => count > 1 && isTouchEvent(event) && isHorizontalDrag(
      event.nativeEvent.pageX - start.current.x,
      event.nativeEvent.pageY - start.current.y
    ),
    // Returning true keeps the native scroll view from taking the touch back.
    onResponderGrant(event: GestureResponderEvent) {
      if (!isTouchEvent(event)) anchor(event);
      setActive(true);
      moveTo(event.nativeEvent.pageX);
      return true;
    }
  };

  const keyboard = web ? {
    tabIndex: 0 as const,
    onKeyDown(event: KeyboardEvent) {
      const next = sliderKeyIndex(event.key, index, count);
      if (next === null) return;
      event.preventDefault();
      if (next !== index) onChange(next);
    }
  } : {};

  const onAccessibilityAction = (event: AccessibilityActionEvent) => {
    const next = sliderKeyIndex(event.nativeEvent.actionName === "increment" ? "ArrowRight" : "ArrowLeft", index, count);
    if (next !== null && next !== index) onChange(next);
  };

  const travel = Math.max(0, width - THUMB);
  const thumbLeft = sliderFraction(index, count) * travel;
  const markLeft = markIndex === undefined ? null : sliderFraction(markIndex, count) * travel + THUMB / 2 - 1;

  return (
    <View
      accessible
      accessibilityLabel={label}
      accessibilityRole="adjustable"
      accessibilityValue={{ min: 1, max: count, now: index + 1, text: valueText }}
      accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
      onAccessibilityAction={onAccessibilityAction}
      role="slider"
      aria-label={label}
      aria-valuemin={1}
      aria-valuemax={count}
      aria-valuenow={index + 1}
      aria-valuetext={valueText}
      onLayout={(event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width)}
      onResponderMove={(event: GestureResponderEvent) => moveTo(event.nativeEvent.pageX)}
      onResponderRelease={() => setActive(false)}
      onResponderTerminate={() => setActive(false)}
      onResponderTerminationRequest={() => false}
      style={[styles.root, web && styles.web]}
      {...responder}
      {...keyboard}
    >
      <View pointerEvents="none" style={styles.track}>
        <View style={[styles.fill, { width: thumbLeft + THUMB / 2 }]} />
      </View>
      {markLeft !== null ? <View pointerEvents="none" style={[styles.mark, { left: markLeft }]} /> : null}
      <View pointerEvents="none" style={[styles.thumb, { left: thumbLeft }, active && styles.thumbActive]} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    height: interaction.preferredTouchTarget,
    justifyContent: "center",
    borderRadius: radii.md
  },
  web: { cursor: "pointer", touchAction: "pan-y", userSelect: "none" } as unknown as ViewStyle,
  track: {
    height: 6,
    marginHorizontal: THUMB / 2,
    borderRadius: radii.round,
    backgroundColor: colors.surfaceStrong,
    overflow: "hidden"
  },
  fill: { height: "100%", backgroundColor: gotham ? semantic.actionFill : semantic.intelligence },
  // The model reference: a brass rule inside a page-coloured halo, so it
  // stays visible where it crosses the turquoise fill (brass on turquoise
  // alone reads 1.1-1.2:1). The marginLeft keeps the brass core on the step.
  mark: gotham ? {
    position: "absolute",
    top: interaction.preferredTouchTarget / 2 - 13,
    width: 6,
    height: 26,
    marginLeft: -2,
    borderRadius: 3,
    borderWidth: 2,
    borderColor: colors.background,
    backgroundColor: colors.bronze
  } : {
    position: "absolute",
    top: interaction.preferredTouchTarget / 2 - 11,
    width: 2,
    height: 22,
    borderRadius: 1,
    backgroundColor: colors.gold
  },
  thumb: {
    position: "absolute",
    top: interaction.preferredTouchTarget / 2 - THUMB / 2,
    width: THUMB,
    height: THUMB,
    borderRadius: THUMB / 2,
    backgroundColor: colors.backgroundElevated,
    borderWidth: 3,
    borderColor: gotham ? semantic.actionFill : semantic.intelligence
  },
  thumbActive: { transform: [{ scale: 1.15 }] }
});
