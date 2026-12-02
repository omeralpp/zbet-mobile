import { betslipFillLegStatusSchema, type BetslipFill, type BetslipFillLeg, type BetslipLegs } from "@/src/api/betslip-fill-schema";
import type { DailyCouponTier } from "@/src/api/daily-coupons-schema";

export type FillTone = "pending" | "positive" | "warning" | "negative";
export const betslipReplaceNotice = "Bilyoner’deki mevcut kupon seçimleri değiştirilecek.";

/** Only today's open coupon, before its first match starts, can be filled. */
export function canFillOnBilyoner(tier: DailyCouponTier, day: string, today: string, now: number): boolean {
  if (tier.status !== "AVAILABLE" || tier.settlement !== "PENDING" || day !== today) return false;
  const firstKickoff = Math.min(...tier.legs.map((leg) => Date.parse(leg.kickoffAt)));
  const closes = tier.expiresAt ? Math.min(Date.parse(tier.expiresAt), firstKickoff) : firstKickoff;
  return now < closes;
}

const IN_APP_STATES = new Set(["FILLING", "READY", "PARTIAL", "FAILED"]);
const IN_APP_REASONS = new Set(["NOT_SIGNED_IN", "PAGE_NOT_READY", "BETSLIP_NOT_CLEARED", "AGENT_ERROR"]);
const ODDS_TEXT = /^\d{1,4}(?:\.\d{1,2})?$/;

/**
 * Reads one message of the in-app fill script. Anything malformed or naming a
 * leg the coupon does not have is ignored rather than shown.
 */
export function parseInAppFillMessage(raw: string, legs: BetslipLegs): { done: boolean; state: BetslipFill["state"]; reason: BetslipFill["reason"]; results: Map<string, { status: BetslipFillLeg["status"]; observedOdds: number | null }> } | null {
  let message: unknown;
  try {
    message = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!message || typeof message !== "object") return null;
  const { type, state, reason, legs: rows } = message as { type?: unknown; state?: unknown; reason?: unknown; legs?: unknown };
  if ((type !== "progress" && type !== "done") || !Array.isArray(rows)) return null;
  const nextState = type === "progress" ? "FILLING" : state;
  if (typeof nextState !== "string" || !IN_APP_STATES.has(nextState)) return null;
  if (reason !== undefined && reason !== "" && (typeof reason !== "string" || !IN_APP_REASONS.has(reason))) return null;
  const known = new Set(legs.legs.map((leg) => leg.bilyonerOddId));
  const results = new Map<string, { status: BetslipFillLeg["status"]; observedOdds: number | null }>();
  for (const row of rows) {
    const { bilyonerOddId, status, observedOdds } = (row ?? {}) as { bilyonerOddId?: unknown; status?: unknown; observedOdds?: unknown };
    const parsedStatus = betslipFillLegStatusSchema.safeParse(status);
    if (typeof bilyonerOddId !== "string" || !known.has(bilyonerOddId) || !parsedStatus.success) return null;
    if (observedOdds !== null && observedOdds !== undefined && (typeof observedOdds !== "string" || !ODDS_TEXT.test(observedOdds))) return null;
    results.set(bilyonerOddId, { status: parsedStatus.data, observedOdds: typeof observedOdds === "string" ? Number(observedOdds) : null });
  }
  return { done: type === "done", state: nextState as BetslipFill["state"], reason: (reason || null) as BetslipFill["reason"], results };
}

/** The in-app fill drawn with the same panel the desktop fill uses. */
export function inAppFill(legs: BetslipLegs, state: BetslipFill["state"], reason: BetslipFill["reason"],
  results: ReadonlyMap<string, { status: BetslipFillLeg["status"]; observedOdds: number | null }>, startedAt: number): BetslipFill {
  return {
    contractVersion: "betslip-fill.v1",
    id: "00000000-0000-4000-8000-000000000000",
    state,
    reason,
    bettingDate: legs.bettingDate,
    tier: legs.tier,
    totalOdds: legs.totalOdds,
    createdAt: new Date(startedAt).toISOString(),
    expiresAt: legs.expiresAt,
    agentOnline: true,
    legs: legs.legs.map((leg) => ({
      fixtureId: leg.fixtureId, home: leg.home, away: leg.away, market: leg.market, selection: leg.selection, odds: leg.odds,
      status: results.get(leg.bilyonerOddId)?.status ?? "PENDING",
      observedOdds: results.get(leg.bilyonerOddId)?.observedOdds ?? null
    }))
  };
}

export function isFillActive(fill: BetslipFill | undefined): boolean {
  return fill?.state === "QUEUED" || fill?.state === "FILLING";
}

const legDone = new Set(["ADDED", "ALREADY_ADDED", "ODDS_CHANGED"]);

export function filledCount(fill: BetslipFill): number {
  return fill.legs.filter((leg) => legDone.has(leg.status)).length;
}

/** The coupon's total at the prices Bilyoner showed, once every leg is on. */
export function observedTotalOdds(fill: BetslipFill): number | null {
  if (filledCount(fill) !== fill.legs.length) return null;
  const total = fill.legs.reduce((product, leg) => product * (leg.observedOdds ?? leg.odds), 1);
  return Math.round(total * 100) / 100;
}

export function legFillLabel(leg: BetslipFillLeg): { label: string; tone: FillTone } {
  switch (leg.status) {
    case "PENDING": return { label: "Sırada", tone: "pending" };
    case "ADDED": return { label: "Eklendi", tone: "positive" };
    case "ALREADY_ADDED": return { label: "Zaten kuponda", tone: "positive" };
    case "ODDS_CHANGED": return { label: "Oran değişti", tone: "warning" };
    case "SUSPENDED": return { label: "Bahis kapalı", tone: "negative" };
    case "NOT_FOUND": return { label: "Bilyoner'de yok", tone: "negative" };
    case "FAILED": return { label: "Eklenemedi", tone: "negative" };
  }
}

const reasonText: Record<NonNullable<BetslipFill["reason"]>, string> = {
  NOT_SIGNED_IN: "Chrome'da Bilyoner oturumu kapalı görünüyor; oynamadan önce giriş yap.",
  PAGE_NOT_READY: "Bilyoner sayfası açılamadı.",
  BETSLIP_NOT_CLEARED: "Bilyoner kuponundaki eski maçlar silinemedi; hiçbir maç eklenmedi.",
  TAB_CLOSED: "Bilyoner sekmesi doldurma sırasında kapandı.",
  AGENT_ERROR: "Chrome eklentisi beklenmedik bir hatayla durdu."
};

/** The headline, its tone and the one next step the owner can take. */
export function fillSummary(fill: BetslipFill): { title: string; message: string; tone: FillTone } {
  const done = filledCount(fill);
  const total = fill.legs.length;
  const reason = fill.reason ? reasonText[fill.reason] : null;
  const changed = fill.legs.some((leg) => leg.status === "ODDS_CHANGED");
  switch (fill.state) {
    case "QUEUED":
      return fill.agentOnline
        ? { title: "Bilgisayara gönderildi", message: "Chrome eklentisi isteği alıyor.", tone: "pending" }
        : { title: "Bilgisayar bekleniyor", message: "Chrome ve BTB Bilyoner Doldur eklentisi açık olmalı.", tone: "warning" };
    case "FILLING":
      return { title: `Dolduruluyor · ${done}/${total}`, message: "Maçlar Bilyoner kuponuna ekleniyor.", tone: "pending" };
    case "READY":
      return {
        title: `Kupon hazır · ${total}/${total}`,
        message: [reason, changed ? "Bazı oranlar değişti; Bilyoner'deki toplam oranı kontrol et." : null,
          "Tutarı Bilyoner'de gir ve oynamayı sen onayla."].filter(Boolean).join(" "),
        tone: reason || changed ? "warning" : "positive"
      };
    case "PARTIAL":
      return { title: `Kısmen dolduruldu · ${done}/${total}`,
        message: [reason, "Eksik maçlar Bilyoner kuponunda yok; oynamadan önce kuponu kontrol et."].filter(Boolean).join(" "), tone: "warning" };
    case "FAILED":
      return { title: "Doldurulamadı", message: reason ?? "Hiçbir maç Bilyoner kuponuna eklenemedi.", tone: "negative" };
    case "EXPIRED":
      return fill.agentOnline
        ? { title: "Süre doldu", message: "Doldurma tamamlanmadı; tekrar dene.", tone: "negative" }
        : { title: "Bilgisayar çevrimdışı", message: "İstek 2 dakika içinde alınmadı. Bilgisayarı ve Chrome'u açıp tekrar dene.", tone: "negative" };
    case "SUPERSEDED":
      return { title: "Yeni istek gönderildi", message: "Bu isteğin yerine daha yeni bir doldurma isteği geçti.", tone: "pending" };
  }
}
