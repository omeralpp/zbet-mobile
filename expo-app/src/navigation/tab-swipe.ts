export const edgeSwipe = {
  /** Width of the leading-edge activation zone. */
  startWidth: 32,
  /** Horizontal travel before the edge gesture may activate. */
  activationDx: 8,
  /** How much more horizontal than vertical the gesture must be. */
  directionRatio: 1.2,
  /** Travel that commits the stack back action on release. */
  commitDx: 76,
  /** Fling velocity that commits the stack back action. */
  commitVx: 0.65
} as const;

export function shouldActivateEdgeSwipe(
  startX: number,
  dx: number,
  dy: number
): boolean {
  "worklet";
  return (
    startX <= edgeSwipe.startWidth &&
    dx > edgeSwipe.activationDx &&
    dx > Math.abs(dy) * edgeSwipe.directionRatio
  );
}

export function shouldCommitEdgeSwipe(dx: number, vx: number): boolean {
  "worklet";
  return dx > edgeSwipe.commitDx || vx > edgeSwipe.commitVx;
}

/**
 * A sideways swipe is never a tap (NXT-OBS-288). Main tabs no longer take
 * horizontal swipes, so on Android a swipe across a full-width card ended
 * inside the card and fired its press. The screen claims such a move in the
 * capture phase, which cancels the pending press; native pagers and
 * horizontal lists keep their own scrolling.
 */
export const swipeIsNotTap = {
  /** Horizontal travel after which a touch is a swipe, not a tap. */
  claimDx: 12,
  /** How much more horizontal than vertical the move must be. */
  directionRatio: 1.2
} as const;

export function shouldClaimSideSwipe(dx: number, dy: number): boolean {
  return (
    Math.abs(dx) > swipeIsNotTap.claimDx &&
    Math.abs(dx) > Math.abs(dy) * swipeIsNotTap.directionRatio
  );
}
