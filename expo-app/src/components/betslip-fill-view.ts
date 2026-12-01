import type { BetslipFill, BetslipFillLeg } from "@/src/api/betslip-fill-schema";
import type { DailyCouponTier } from "@/src/api/daily-coupons-schema";

export type FillTone = "pending" | "positive" | "warning" | "negative";

/** Only today's open coupon, before its first match starts, can be filled. */
export function canFillOnBilyoner(tier: DailyCouponTier, day: string, today: string, now: number): boolean {
  if (tier.status !== "AVAILABLE" || tier.settlement !== "PENDING" || day !== today) return false;
  const firstKickoff = Math.min(...tier.legs.map((leg) => Date.parse(leg.kickoffAt)));
  const closes = tier.expiresAt ? Math.min(Date.parse(tier.expiresAt), firstKickoff) : firstKickoff;
  return now < closes;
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
