/**
 * The Gotham opening as a case file (owner direction 2026-12-10): Jinx opens
 * the night's match file. At night a searchlight crosses the skyline, finds
 * the football in the BTB shield and leaves as the horizon that carries into
 * Özet's skyline. On paper (light print) a desk lamp reveals the same dossier.
 *
 * Pure geometry, timing and quote choice; the scenes live in
 * AppLaunchScreen (daily, inside the existing brand window) and
 * GothamOpeningReplay (optional, from Daha Fazla → Görünüm).
 */

import { compareMoments, type PathMoment } from "./match-path-model";

export type OpeningPrint = "dark" | "light";

/** Where a light comes from and how it turns onto the ball. */
export interface BeamGeometry {
  /** Pivot of the light on the screen. */
  pivotX: number;
  pivotY: number;
  /** From the pivot to the ball. */
  length: number;
  /** Half-width of the cone where it meets the ball. */
  spread: number;
  /** Rotation of an upward-pointing cone that aims it at the ball. */
  aimDeg: number;
  /** Where the sweep starts: across the skyline at night, a small lamp swing on paper. */
  fromDeg: number;
}

/**
 * A searchlight rises from inside the skyline, left of centre, and sweeps
 * across it to the ball. A desk lamp hangs above the right edge and swings a
 * little onto the dossier.
 */
export function beamGeometry({ width, height, cityHeight, ballX, ballY, print }: {
  width: number;
  height: number;
  cityHeight: number;
  /** The ball's centre on the screen. */
  ballX: number;
  ballY: number;
  print: OpeningPrint;
}): BeamGeometry {
  const night = print === "dark";
  const pivotX = night ? width * 0.2 : width * 0.86;
  const pivotY = night ? height - cityHeight * 0.35 : -24;
  const dx = ballX - pivotX;
  const dy = ballY - pivotY;
  const length = Math.max(1, Math.hypot(dx, dy));
  // An upward cone points at -90° in screen angles; turn it onto the ball.
  const aimDeg = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
  const halfAngle = ((night ? 8 : 15) * Math.PI) / 180;
  return {
    pivotX,
    pivotY,
    length,
    spread: Math.tan(halfAngle) * length,
    aimDeg,
    fromDeg: night ? aimDeg - 48 : aimDeg + 22
  };
}

/** The optional replay: about three seconds, then the quote stays until dismissed. */
export const gothamReplayMs = 3000;

/** Millisecond marks of the replay, each [start, end]. */
export const gothamReplayTimeline = {
  /** The skyline and the closed file come out of the dark. */
  stage: [0, 400],
  /** Jinx arrives beside the file and opens it. */
  jinx: [300, 700],
  cover: [600, 1000],
  /** The light crosses the skyline and finds the ball in the shield. */
  beam: [900, 1900],
  /** The ball answers; the horizon leaves the shield toward the city. */
  glow: [1700, 2200],
  horizon: [1900, 2500],
  /** The title card: quote, then its attribution. */
  quote: [2300, 2800],
  attribution: [2500, 3000]
} as const satisfies Record<string, readonly [number, number]>;

export interface GothamQuote {
  id: string;
  /** Original English wording, shown unchanged in every app language. */
  text: string;
  speaker: string;
  work: string;
  episode: string | null;
  year: number;
  /** Official page checked for the wording. */
  sourceUrl: string;
  /**
   * EXACT: the official page prints the whole line. PARTIAL: it prints the
   * work and part of the line; the rest is the owner-supplied wording.
   */
  verification: "EXACT" | "PARTIAL";
  /** What the official page shows, for the record. */
  sourceNote: string;
}

/**
 * Bundled, verified quotes (checked 2026-12-10 against official DC pages).
 * A line enters the bank only when a DC page prints it verbatim and ties it
 * to a named work. Two lines qualify, so the replay can always avoid an
 * immediate repeat. Selection is local; nothing is generated or fetched.
 */
export const gothamQuotes: readonly GothamQuote[] = [
  {
    id: "btas-nothing-to-fear",
    text: "I am vengeance. I am the night. I am BATMAN!",
    speaker: "Batman",
    work: "Batman: The Animated Series",
    episode: "Nothing to Fear",
    year: 1992,
    sourceUrl: "https://www.dc.com/blog/2022/12/12/dc-shop-releases-exclusive-batman-the-animated-series-30th-anniversary-merchandise-and-apparel",
    verification: "EXACT",
    sourceNote: "DC press release (DC Publicity, 2022-12-12) prints the whole line, “I am vengeance. I am the night. I am BATMAN!”, as Kevin Conroy's line from the Scarecrow episode “Nothing to Fear”."
  },
  {
    id: "detective-33-origin",
    text: "Criminals are a superstitious cowardly lot…",
    speaker: "Batman",
    work: "Detective Comics #33",
    episode: null,
    year: 1939,
    sourceUrl: "https://www.dc.com/blog/2023/09/15/lighting-up-the-night-twelve-moments-that-defined-batman",
    verification: "EXACT",
    sourceNote: "DC editorial (2023-09-15) prints “Criminals are a superstitious cowardly lot,” as the line from Batman's origin in 1939's Detective Comics #33, where Bruce Wayne says it; the sentence continues in the comic, so the card ends with an ellipsis."
  }
];

/** "— Batman · Batman: The Animated Series, “Nothing to Fear” (1992)" */
export function quoteAttribution(quote: GothamQuote): string {
  const episode = quote.episode ? `, “${quote.episode}”` : "";
  return `— ${quote.speaker} · ${quote.work}${episode} (${quote.year})`;
}

/** A random quote, never the one just shown while another exists. */
export function pickGothamQuote(
  lastId: string | null,
  random: () => number = Math.random,
  bank: readonly GothamQuote[] = gothamQuotes
): GothamQuote | null {
  if (!bank.length) return null;
  const pool = bank.length > 1 ? bank.filter((quote) => quote.id !== lastId) : bank;
  const index = Math.min(pool.length - 1, Math.max(0, Math.floor(random() * pool.length)));
  return pool[index] ?? null;
}

/**
 * The Easter egg: a pinned match whose provider status is final gets Jinx's
 * "Tamamlandı" stamp in the Gotham style. The stamp opens Maçın yolu at the
 * last match event (goal or red card) when one is known.
 */
export function showsCaseClosedStamp({ gothamStyle, pinned, status }: {
  gothamStyle: boolean;
  pinned: boolean;
  status: string;
}): boolean {
  return gothamStyle && pinned && status === "FINISHED";
}

/** The route parameter value that opens Maçın yolu at the last match event. */
export const lastEventMoment = "last-event";

export function requestedMoment(value: string | undefined): typeof lastEventMoment | null {
  return value === lastEventMoment ? lastEventMoment : null;
}

type EventMoment = Pick<PathMoment, "key" | "kind" | "minute" | "added" | "sequence">;

/**
 * The last goal or red card in the timeline's own chronology
 * (`compareMoments`), so the stamp, the rail and Önceki/Sonraki an agree.
 * Null keeps the timeline's own default.
 */
export function lastEventKey(moments: readonly EventMoment[]): string | null {
  const events = moments.filter((moment) => moment.kind === "GOAL" || moment.kind === "RED_CARD");
  return events.length ? events.reduce((last, moment) => (compareMoments(moment, last) >= 0 ? moment : last)).key : null;
}

/** The replay's artwork (folder, shield and Jinx) at scale 1, around the shield's centre. */
export const replayArtSize = { width: 280, height: 216 } as const;

export interface ReplayLayout {
  /** "side": artwork left, quote right (short, wide windows); "stack": artwork above the quote. */
  mode: "side" | "stack";
  /** Scale of the artwork, never above 1. */
  scale: number;
  /** Screen centre of the shield. */
  centerX: number;
  centerY: number;
  /** The quote panel's frame; the panel scrolls when its text is taller. */
  panel: { left: number; right: number; top: number; bottom: number };
}

/**
 * Lays the replay out for any window (Codex review, 680 × 320 clipped the
 * credit): the artwork scales down instead of pushing the quote off screen,
 * the quote panel gets a bounded frame that scrolls with larger fonts, and
 * the area under the close button stays free.
 */
export function replayLayout({ width, height, insets, closeHeight = 44, gap = 16 }: {
  width: number;
  height: number;
  insets: { top: number; bottom: number; left: number; right: number };
  closeHeight?: number;
  gap?: number;
}): ReplayLayout {
  const top = insets.top + gap + closeHeight + gap / 2;
  const bottom = insets.bottom + gap;
  const side = width > height && height < 560;
  if (side) {
    const column = (width - insets.left - insets.right) * 0.45;
    const scale = Math.min(1, (height - insets.top - bottom - gap) / replayArtSize.height, (column - gap) / replayArtSize.width);
    return {
      mode: "side",
      scale: Math.max(0.3, scale),
      centerX: insets.left + column / 2,
      centerY: insets.top + (height - insets.top - insets.bottom) / 2,
      panel: { left: insets.left + column + gap / 2, right: insets.right + gap, top, bottom }
    };
  }
  const art = Math.max(0, (height - top - bottom) * 0.45);
  const scale = Math.min(1, art / replayArtSize.height, (width - 2 * gap) / replayArtSize.width);
  const inset = Math.max(gap, (width - 460) / 2);
  return {
    mode: "stack",
    scale: Math.max(0.3, scale),
    centerX: width / 2,
    centerY: top + art / 2,
    panel: { left: inset, right: inset, top: top + art + gap / 2, bottom }
  };
}
