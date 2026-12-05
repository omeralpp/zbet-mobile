/**
 * Font size for a team name in a narrow hero column (NXT-OBS-275).
 *
 * Text wraps between words, but a single word wider than its column is cut
 * inside the word ("Grenobl/e") on Android and web alike. The name keeps its
 * full size when its widest word fits, and shrinks until that word fits the
 * measured column. Below `minSize` a word that still does not fit may break,
 * because an unreadably small name is worse than a break.
 *
 * Widths come from Manrope 800, the bundled text face on both surfaces,
 * measured on web canvas at 100 px (2026-12-05): advance per glyph as a share
 * of the font size. Per-glyph sums match whole-word measurements within 1 %;
 * `SAFETY` covers hinting and rounding differences between renderers.
 */
const GLYPH_EM: readonly (readonly [string, number])[] = [
  ["'", 0.28],
  ["iljIıİíî", 0.3],
  [".", 0.32],
  ["f", 0.39],
  ["r", 0.41],
  ["-", 0.42],
  ["t", 0.44],
  ["1/", 0.45],
  ["()", 0.46],
  ["J", 0.51],
  ["F", 0.53],
  ["z7L", 0.54],
  ["ksş", 0.55],
  ["x", 0.56],
  ["vy", 0.57],
  ["acçáãåäàâ", 0.58],
  ["E3É5", 0.59],
  ["2", 0.6],
  ["eéëèêT", 0.61],
  ["bgğp4689", 0.62],
  ["doöqóøôY", 0.63],
  ["hnuüúñûB", 0.64],
  ["PV", 0.65],
  ["KRSŞX0&", 0.67],
  ["AZ", 0.68],
  ["D", 0.71],
  ["HNUÜ", 0.73],
  ["GĞ", 0.74],
  ["CÇ", 0.75],
  ["OÖQ", 0.76],
  ["w", 0.81],
  ["M", 0.86],
  ["m", 0.92],
  ["æ", 0.93],
  ["W", 0.99]
];
const glyphEm = new Map<string, number>(GLYPH_EM.flatMap(([glyphs, em]) => [...glyphs].map((glyph) => [glyph, em] as const)));
/** Glyphs outside the table count as a wide capital. */
const UNKNOWN_EM = 0.72;
const SAFETY = 1.06;

export function wordEm(word: string): number {
  return [...word].reduce((sum, glyph) => sum + (glyphEm.get(glyph) ?? UNKNOWN_EM), 0);
}

export function widestWordEm(name: string): number {
  return name.trim().split(/\s+/).reduce((max, word) => Math.max(max, wordEm(word)), 0);
}

export function fitTeamNameSize(name: string, columnWidth: number, options: { maxSize: number; minSize: number }): number {
  const { maxSize, minSize } = options;
  const em = widestWordEm(name) * SAFETY;
  if (!(columnWidth > 0) || em === 0) return maxSize;
  return Math.max(minSize, Math.min(maxSize, Math.floor(columnWidth / em)));
}
