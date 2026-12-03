import type { JinxSearchIntent } from "@/src/api/jinx-insights-schema";

/**
 * Natural-language search (NXT-OBS-268 d): the BFF turns a typed sentence into
 * the app's own filters; this maps them onto routes that exist. Only filters a
 * screen accepts through its route are applied; the rest are named as
 * understood so the owner can pick them on the screen, never silently dropped.
 */
export interface IntentTarget {
  href: string;
  label: string;
  /** Turkish chips of everything Jinx understood, applied or not. */
  understood: string[];
  /** Understood filters the target screen cannot take from its route. */
  notApplied: string[];
}

const DAY_LABEL = { TODAY: "bugün", YESTERDAY: "dün", LAST_7: "son 7 gün", LAST_30: "son 30 gün" } as const;
const RESULT_LABEL = { WON: "tutanlar", LOST: "tutmayanlar", PENDING: "bekleyenler" } as const;
const SCOPE_LABEL = { LIVE: "canlı maçlar", ALL: "tüm maçlar", SUPER: "Super kararları", COUPONS: "günlük kuponlar", TOTO: "Toto", REPORT: "rapor" } as const;

export function intentTarget(intent: JinxSearchIntent | null | undefined): IntentTarget | null {
  if (!intent) return null;
  const understood: string[] = [];
  if (intent.scope) understood.push(SCOPE_LABEL[intent.scope]);
  if (intent.minStars) understood.push(`${intent.minStars}+ yıldız`);
  if (intent.result) understood.push(RESULT_LABEL[intent.result]);
  if (intent.day) understood.push(DAY_LABEL[intent.day]);
  if (intent.team) understood.push(`“${intent.team}”`);
  const pending = (applied: string[]) => understood.filter((chip) => !applied.includes(chip));

  // Live stars are the one filter the Canlı route carries.
  if (intent.minStars && (!intent.scope || intent.scope === "LIVE" || (intent.scope === "SUPER" && !intent.day && !intent.result))) {
    const stars = `${intent.minStars}+ yıldız`;
    return { href: `/live?scope=STAR&decision=STAR_${intent.minStars}_PLUS`, label: `Canlı seçimler · ${stars}`, understood,
      notApplied: pending([stars, ...(intent.scope ? [SCOPE_LABEL[intent.scope]] : [])]) };
  }
  switch (intent.scope) {
    case "LIVE": return { href: "/live?scope=LIVE", label: "Canlı maçlar", understood, notApplied: pending([SCOPE_LABEL.LIVE]) };
    case "ALL": return { href: "/live?scope=FIXTURE", label: "Fikstür", understood, notApplied: pending([SCOPE_LABEL.ALL]) };
    case "SUPER":
    case "REPORT": return { href: "/super", label: "Karar günlüğü", understood, notApplied: pending([SCOPE_LABEL[intent.scope]]) };
    case "COUPONS": return { href: "/super?view=COUPONS", label: "Karar günlüğü · Günlük kupon", understood, notApplied: pending([SCOPE_LABEL.COUPONS]) };
    case "TOTO": return { href: "/toto", label: "Toto", understood, notApplied: pending([SCOPE_LABEL.TOTO]) };
    default: return null;
  }
}
