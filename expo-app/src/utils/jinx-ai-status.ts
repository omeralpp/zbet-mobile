/**
 * The "Özellikler" counters of the Yapay zekâ screen. The BFF reports each
 * feature's counters since its last start under English code names; the
 * screen shows the non-zero ones in Turkish and leaves out any it does not
 * know, so a new BFF counter never shows up as a raw code name.
 */
const LABELS: Readonly<Record<string, string>> = {
  // Jinx insights (COUPON, DAILY, STORY, TOTO, SEARCH, ASK, DOSSIER, WEEKLY, REVIEW, MOMENT)
  model: "model",
  facts: "olgu",
  pending: "yazılıyor",
  rejected: "reddedilen",
  refused: "geri çevrilen",
  // Maç gündemi (NEWS)
  requests: "istek",
  generations: "üretim",
  generationsToday: "bugünkü üretim",
  available: "gösterilen",
  noRecentNews: "haber yok",
  failed: "başarısız",
  limited: "kota sınırı",
  cacheHits: "kayıttan",
  emptySearches: "boş arama",
  skippedFinished: "biten maç",
  unchangedHeadlines: "değişmeyen başlık",
  restored: "geri yüklenen",
  rejectedSummaries: "reddedilen özet",
  feedFailures: "kaynak hatası",
  // Jinx notları ve maskot cümleleri (NOTES)
  notesGenerated: "not",
  notesFailed: "başarısız not",
  linesGenerated: "maskot cümlesi",
  linesFailed: "başarısız cümle",
  skippedForBudget: "bütçe yüzünden atlanan"
};

const number = new Intl.NumberFormat("tr-TR");

/** "model 3 · olgu 1", in the BFF's order; zeros and unknown names are left out. */
export function featureCounters(telemetry: Record<string, unknown> | null | undefined): string {
  if (!telemetry) return "";
  return Object.entries(telemetry)
    .filter(([key, value]) => LABELS[key] && typeof value === "number" && Number.isFinite(value) && value > 0)
    .map(([key, value]) => `${LABELS[key]} ${number.format(value as number)}`)
    .join(" · ");
}

const OUTCOMES: Readonly<Record<string, string>> = {
  OK: "yazdı", REJECTED: "cevabı reddedildi", RATE_LIMITED: "kota doldu", UNAVAILABLE: "ulaşılamadı",
  TIMEOUT: "zaman aşımı", REFUSED: "geri çevirdi", FAILED: "başarısız"
};

/** A model's last cascade outcome in Turkish; an unknown code shows nothing. */
export function modelOutcome(outcome: string | null | undefined): string {
  return outcome ? OUTCOMES[outcome] ?? "" : "";
}
