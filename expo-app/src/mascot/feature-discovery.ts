import { allowsAmbientBibi, type BibiPresence } from "./bibi-presence";

export const featureDiscoveryVersion = 1;
export const featureDiscoveryStorageKey = "btb-mobile-next-bibi-discovery-v1";

/**
 * How often the product may volunteer something the user did not ask for.
 *
 * `QUIET` silences discovery entirely and does **not** touch the tutorial: one
 * is the product interrupting, the other is the user asking. Collapsing them
 * into a single "Bibi off" switch would mean a user who wants no interruptions
 * also loses the guide they can open on purpose.
 */
export type DiscoveryPace = "NORMAL" | "QUIET";

export interface DiscoveryHint {
  id: string;
  /** Exact tab route this hint makes sense on. */
  route: string;
  title: string;
  body: string;
  /** Wording for the web client, where the same capability is a different gesture. */
  webBody?: string;
  kind?: "screen" | "greeting";
}

export function createScreenInfoSession() {
  const entered = new Set<string>();
  const lines = new Map<string, string>();
  let current = "";
  let firstVisit = false;
  let greeted = false;
  return {
    enter(path: string) {
      if (path === current) return;
      current = path;
      firstVisit = !entered.has(path);
      entered.add(path);
    },
    greeting(path: string, line: string): DiscoveryHint | null {
      if (path !== "/" || current !== path || greeted) return null;
      greeted = true;
      return { id: "overview-greeting", route: path, kind: "greeting", title: "", body: line };
    },
    info(path: string, line: string | null, pace: DiscoveryPace, replay = false): DiscoveryHint | null {
      if (path === "/" || pace === "QUIET" || current !== path || (!replay && (!firstVisit || lines.has(path)))) return null;
      const text = lines.get(path) ?? line;
      if (!text) return null;
      lines.set(path, text);
      return { id: "screen:" + path, route: path, title: "", kind: "screen", body: text };
    }
  };
}

/**
 * What the product knows it hides well.
 *
 * Every hint names a capability that exists today and that has no visible
 * affordance — a long press, a heading that is also a control, a reset buried
 * in a settings list. A hint for something with a button on screen would be
 * noise, and a hint for something unbuilt would be a lie.
 *
 * Existing feature hints live on the tab routes. Screen information also
 * uses this bubble on detail routes, with separate per-launch pacing.
 */
export const discoveryHints: readonly DiscoveryHint[] = [
  {
    id: "overview-reorder",
    route: "/",
    title: "Özet düzenini sen kur",
    body: "Bir modülü basılı tutup istediğin yere taşı. Sıralaman cihazda kalır.",
    webBody: "Bir modülün üzerine gelip tutamacından sürükle ya da oklarla taşı. Sıralaman bu tarayıcıda kalır."
  },
  {
    id: "detail-panels",
    route: "/live",
    title: "Kullanmadığın modülü kapat",
    body: "Maç detayında modül başlığına dokun; o bölüm kapanır ve kapalı kalır.",
    webBody: "Maç detayında modül başlığına tıkla; o bölüm kapanır ve kapalı kalır."
  },
  // `super-star-filter` retired 2026-10-21: since RB1 the Super tab opens on
  // the rebuild report, and the star filter it named lives only in the
  // separate legacy A3 view, so the hint described a control the screen lacks.
  {
    id: "layout-reset",
    route: "/more",
    title: "Varsayılan ekran düzeni",
    body: "Ekran düzenini sıfırladıktan sonra Geri al ile önceki düzenine dönebilirsin."
  }
];

/**
 * The hint text for the surface it is shown on.
 *
 * Android reorders with a long press and the web client with a handle, so a
 * hint that names the gesture has to name the right one (NXT-OBS-249).
 */
export function discoveryHintBody(hint: DiscoveryHint, platform: string): string {
  return platform === "web" && hint.webBody ? hint.webBody : hint.body;
}

/**
 * Pacing for the whole discovery surface.
 *
 * One cooldown governs both the hint and the micro-animation that introduces
 * it, because they are one event. A second timer for the motion would be a
 * second thing to tune, and the two could drift into a mascot that gestures at
 * nothing.
 */
export const discoveryPacing = {
  /** Quiet window after any hint, so discovery cannot cluster. */
  cooldownMs: 4 * 60 * 60 * 1000,
  /** Ceiling per calendar day, independent of how much the app is opened. */
  maxPerDay: 2
} as const;

export interface DiscoveryState {
  version: number;
  pace: DiscoveryPace;
  /**
   * Hints already offered. A hint is retired when it is *shown*, not when it is
   * acknowledged: the user cannot un-see it, so offering it again would be
   * repetition whatever they did with it.
   */
  seenHintIds: string[];
  lastShownAt: number | null;
  /** Local calendar day the counter belongs to. */
  dayStamp: string | null;
  shownOnDay: number;
}

export function defaultDiscoveryState(): DiscoveryState {
  return {
    version: featureDiscoveryVersion,
    pace: "NORMAL",
    seenHintIds: [],
    lastShownAt: null,
    dayStamp: null,
    shownOnDay: 0
  };
}

/**
 * The local calendar day a timestamp belongs to.
 *
 * Local rather than UTC: the cap is a promise about the user's day, and a user
 * in Türkiye would otherwise see the counter reset at 03:00.
 */
export function discoveryDayStamp(now: number): string {
  const date = new Date(now);
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  const day = `${date.getDate()}`.padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

export function parseDiscoveryState(raw: string | null): DiscoveryState {
  if (!raw) {
    return defaultDiscoveryState();
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    if (
      typeof parsed !== "object" ||
      parsed === null ||
      !("version" in parsed) ||
      parsed.version !== featureDiscoveryVersion
    ) {
      return defaultDiscoveryState();
    }
    const known = new Set(discoveryHints.map((hint) => hint.id));
    const seen =
      "seenHintIds" in parsed && Array.isArray(parsed.seenHintIds)
        ? parsed.seenHintIds.filter(
            (id): id is string => typeof id === "string" && known.has(id)
          )
        : [];
    const lastShownAt =
      "lastShownAt" in parsed && typeof parsed.lastShownAt === "number"
        ? parsed.lastShownAt
        : null;
    const shownOnDay =
      "shownOnDay" in parsed &&
      typeof parsed.shownOnDay === "number" &&
      Number.isFinite(parsed.shownOnDay)
        ? Math.max(0, Math.floor(parsed.shownOnDay))
        : 0;
    return {
      version: featureDiscoveryVersion,
      // Anything other than a stored `QUIET` resolves to `NORMAL`, so a
      // corrupted store cannot silently disable a feature the user never
      // switched off.
      pace: "pace" in parsed && parsed.pace === "QUIET" ? "QUIET" : "NORMAL",
      seenHintIds: [...new Set(seen)],
      lastShownAt,
      dayStamp:
        "dayStamp" in parsed && typeof parsed.dayStamp === "string"
          ? parsed.dayStamp
          : null,
      shownOnDay
    };
  } catch {
    return defaultDiscoveryState();
  }
}

/** How many hints have been shown on the day `now` falls in. */
export function shownToday(state: DiscoveryState, now: number): number {
  return state.dayStamp === discoveryDayStamp(now) ? state.shownOnDay : 0;
}

/**
 * The hint the product may offer right now, or `null`.
 *
 * Order matters. The tutorial and presence checks come before pacing so that a
 * suppressed hint never spends a slot.
 */
export function nextDiscoveryHint(
  pathname: string,
  state: DiscoveryState,
  now: number,
  context: { presence: BibiPresence; tutorialActive: boolean }
): DiscoveryHint | null {
  if (state.pace === "QUIET") {
    return null;
  }
  // A guide the user opened always outranks something the product volunteered.
  if (context.tutorialActive) {
    return null;
  }
  if (!allowsAmbientBibi(context.presence)) {
    return null;
  }
  if (shownToday(state, now) >= discoveryPacing.maxPerDay) {
    return null;
  }
  if (
    state.lastShownAt !== null &&
    now - state.lastShownAt < discoveryPacing.cooldownMs
  ) {
    return null;
  }
  const seen = new Set(state.seenHintIds);
  return (
    discoveryHints.find(
      (hint) => hint.route === pathname && !seen.has(hint.id)
    ) ?? null
  );
}

/** Retires a hint and charges it against the cooldown and the daily cap. */
export function recordDiscoveryShown(
  state: DiscoveryState,
  hintId: string,
  now: number
): DiscoveryState {
  const stamp = discoveryDayStamp(now);
  return {
    ...state,
    seenHintIds: state.seenHintIds.includes(hintId)
      ? state.seenHintIds
      : [...state.seenHintIds, hintId],
    lastShownAt: now,
    dayStamp: stamp,
    shownOnDay: shownToday(state, now) + 1
  };
}

export function setDiscoveryPace(
  state: DiscoveryState,
  pace: DiscoveryPace
): DiscoveryState {
  return { ...state, pace };
}
