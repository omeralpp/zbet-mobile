/**
 * A control that owns horizontal drags inside a screen (a slider) marks the
 * touch in its capture phase. The screen's sideways-swipe claim
 * (NXT-OBS-288) then leaves that touch alone, so dragging the control never
 * becomes a cancelled press or a swipe. Every new touch clears the mark.
 */
let claimed = false;

export const innerGesture = {
  /** Called by the screen first on every touch start. */
  reset(): void {
    claimed = false;
  },
  /** Called by a control under the finger; returns false so capture continues. */
  claim(): false {
    claimed = true;
    return false;
  },
  isClaimed(): boolean {
    return claimed;
  }
};
