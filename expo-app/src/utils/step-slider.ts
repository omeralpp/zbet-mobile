/**
 * Index math for a slider that snaps to evenly spaced steps. Pure, so the
 * touch, mouse and keyboard paths share one tested rule.
 */

/** The step nearest to `x` on a track `width` wide with `count` steps. */
export function sliderIndexAt(x: number, width: number, count: number): number {
  if (count <= 1 || !(width > 0)) return 0;
  const fraction = Math.min(Math.max(x / width, 0), 1);
  return Math.round(fraction * (count - 1));
}

/** The thumb's position, 0 to 1, for a step. */
export function sliderFraction(index: number, count: number): number {
  return count <= 1 ? 0 : Math.min(Math.max(index / (count - 1), 0), 1);
}

/** Arrow keys move one step, Page keys a tenth of the range, Home and End to the ends. Null for other keys. */
export function sliderKeyIndex(key: string, index: number, count: number): number | null {
  if (count <= 0) return null;
  const page = Math.max(1, Math.round((count - 1) / 10));
  const clamp = (value: number) => Math.min(Math.max(value, 0), count - 1);
  switch (key) {
    case "ArrowLeft":
    case "ArrowDown":
      return clamp(index - 1);
    case "ArrowRight":
    case "ArrowUp":
      return clamp(index + 1);
    case "PageDown":
      return clamp(index - page);
    case "PageUp":
      return clamp(index + page);
    case "Home":
      return 0;
    case "End":
      return count - 1;
    default:
      return null;
  }
}

/** A drag claims the control only once it is clearly horizontal; a vertical drag stays the page's scroll. */
export function isHorizontalDrag(dx: number, dy: number): boolean {
  return Math.abs(dx) > 6 && Math.abs(dx) > Math.abs(dy) * 1.2;
}
