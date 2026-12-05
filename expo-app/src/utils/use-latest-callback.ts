import { useCallback, useEffect, useRef } from "react";

/**
 * A callback whose identity never changes but which always calls the latest
 * `callback` (owner 2026-12-05, Android crash in the f7c461d pair).
 *
 * A gesture built with `Gesture.*()` must keep one identity for the life of
 * its detector. When a dependency changes on every render, the detector drops
 * the old handler and attaches a new one. On Android (gesture-handler 3.3.0) a
 * dropped handler can stay on the orchestrator's list; when a ScrollView then
 * takes the touch, the orchestrator cancels it and throws "Manually handled
 * gesture had not been assigned to any detector". Gestures therefore depend
 * only on shared values and on callbacks made stable here.
 */
export function useLatestCallback<A extends unknown[], R>(callback: ((...args: A) => R) | undefined): (...args: A) => R | undefined {
  const latest = useRef(callback);
  useEffect(() => { latest.current = callback; });
  return useCallback((...args: A) => latest.current?.(...args), []);
}
