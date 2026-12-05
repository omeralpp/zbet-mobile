import type { JinxAiStatusV2, JinxAsk, JinxAskPrevious, JinxInsight, JinxLedger, JinxSearch } from "./jinx-insights-schema";

/**
 * Preview data for the Jinx insights (web `--mocks` and the synthetic
 * harness). Sample wording only: nothing here is a real reading.
 */
const at = () => new Date().toISOString();

function insight(kind: JinxInsight["kind"], subject: string, facts: [string, string][], lines: [string, string[]][]): JinxInsight {
  return { contractVersion: "btb-jinx-insight.v1", kind, subject, status: "AVAILABLE", source: "MODEL", model: "önizleme",
    generatedAt: at(), lines: lines.map(([text, cited]) => ({ text, facts: cited })), facts: facts.map(([id, text]) => ({ id, text })) };
}

export function mockJinxCouponReading(date: string, tier: string, fixtureId: string): JinxInsight {
  return insight("COUPON", `${date}:${tier}:${fixtureId}`, [
    ["ARCHIVE", "Arşivde benzer oranlı 197 maçın 115 tanesinde bu sonuç çıktı; bu %58,4 eder."],
    ["PRICE", "Yayınlanan oran 1,55; bu oranın karşılığı %64,5 ve bahis şirketinin marjını içerir."],
    ["COMPARE", "Arşiv sıklığı oranın karşılığının 6,1 puan altında."],
    ["ESTIMATE", "Kupon modelinin bu seçim için tahmini %58,9; kalibre edilmiş bir olasılık değildir."]
  ], [
    ["Arşivde benzer oranlı 197 maçın 115'inde bu sonuç çıkmış; bu %58,4 eder.", ["ARCHIVE"]],
    ["Yayınlanan 1,55 oranın karşılığı %64,5; arşiv sıklığı bunun 6,1 puan altında kalıyor.", ["PRICE", "COMPARE"]],
    ["Kupon modelinin tahmini %58,9; bu modelin kendi ölçüsü, kalibre edilmiş bir olasılık değil.", ["ESTIMATE"]]
  ]);
}

export function mockJinxDailyBrief(): JinxInsight {
  return insight("DAILY", new Date().toISOString().slice(0, 10), [
    ["TODAY", "Bugün 6 BTB kararı yayımlandı; 3 tanesi tuttu, 1 tanesi tutmadı, 2 tanesi bekliyor."],
    ["DC_BANKO", "Bugünün Banko kuponu 2 maçlı, toplam oran 1,92; durumu: sonuç bekleniyor."],
    ["TOTO", "Güncel Toto programı 04.12 - 07.12 Programı; durumu: oynanıyor."]
  ], [
    ["Bugün yayımlanan 6 BTB kararından 3'ü tuttu, 1'i tutmadı; 2 karar hâlâ sonuç bekliyor.", ["TODAY"]],
    ["Banko kuponu 2 maçlı ve 1,92 toplam oranla sonucunu bekliyor.", ["DC_BANKO"]],
    ["04.12 - 07.12 Toto programı oynanıyor.", ["TOTO"]]
  ]);
}

export function mockJinxMatchStory(key: string): JinxInsight {
  return insight("STORY", key, [
    ["FINAL", "Maç 2-1 bitti."], ["D1", "52. dakikada skor 1-1 iken Alt 3,5 kararı verildi; tuttu."], ["TOTAL", "Toplam 1 karardan 1 tanesi tuttu, 0 tanesi tutmadı."]
  ], [
    ["Maç 2-1 sona erdi.", ["FINAL"]],
    ["BTB, 52. dakikada skor 1-1 iken Alt 3,5 kararını verdi ve bu karar tuttu.", ["D1"]]
  ]);
}

export function mockJinxTotoReading(gcNo: number, version: number): JinxInsight {
  return insight("TOTO", `${gcNo}:${version}`, [
    ["PROGRAM", "Programda 15 maç var; 9 tek, 4 çift, 2 üçlü seçim."], ["COLUMNS", "Kupon 1458 kolon; sınır 1728 kolon."],
    ["TOP1", "3. maç örnek maç: ana tahmin 1, kapsam 1, model güveni %71,2."], ["NOTE", "Model güveni Toto modelinin kendi ölçüsüdür; kalibre edilmiş olasılık değildir."]
  ], [
    ["Programın 15 maçında 9 tek, 4 çift ve 2 üçlü seçim var; kupon 1458 kolon.", ["PROGRAM", "COLUMNS"]],
    ["En güvenli görünen seçim 3. maçtaki 1; model güveni %71,2, bu modelin kendi ölçüsü.", ["TOP1", "NOTE"]]
  ]);
}

export function mockJinxMatchDossier(key: string): JinxInsight {
  return insight("DOSSIER", key, [
    ["FIXTURE", "Örnek Ev - Örnek Deplasman, Örnek Lig, başlama 20:30."],
    ["FORM_HOME", "Örnek Ev son 5 maçta 3 galibiyet, 1 beraberlik, 1 yenilgi aldı; 9 gol attı, 4 gol yedi."],
    ["FORM_AWAY", "Örnek Deplasman son 5 maçta 1 galibiyet, 2 beraberlik, 2 yenilgi aldı; 5 gol attı, 7 gol yedi."],
    ["TABLE_HOME", "Örnek Ev ligde 3. sırada, 28 puan."], ["TABLE_AWAY", "Örnek Deplasman ligde 11. sırada, 19 puan."],
    ["TABLE_GAP", "İki takım arasında 9 puan fark var."], ["NEWS_1", "Örnek Ev'de sakat oyuncunun bu maçta oynamayacağı açıklandı."]
  ], [
    ["Örnek Ev son 5 maçta 3 galibiyet aldı ve 9 gol attı; Örnek Deplasman aynı sürede 1 kez kazandı.", ["FORM_HOME", "FORM_AWAY"]],
    ["Tabloda 3. sıradaki Örnek Ev ile 11. sıradaki Örnek Deplasman arasında 9 puan var.", ["TABLE_HOME", "TABLE_AWAY", "TABLE_GAP"]],
    ["Haberlere göre Örnek Ev'de bir sakat oyuncu bu maçta yok.", ["NEWS_1"]]
  ]);
}

export function mockJinxWeeklyMemo(): JinxInsight {
  return insight("WEEKLY", new Date().toISOString().slice(0, 10), [
    ["WEEK", "23.11 - 29.11 haftasında 31 BTB kararı yayımlandı: 18 tuttu, 11 tutmadı, 2 sonuç bekliyor."],
    ["PREVIOUS", "Bir önceki hafta 27 karar yayımlandı: 14 tuttu, 12 tutmadı."],
    ["SHARE", "Bu hafta sonuçlanan kararların %62,1 kadarı tuttu; önceki hafta bu pay %53,8 idi."],
    ["DC_BANKO", "Bu hafta Banko kuponu 4 kez tuttu, 3 kez tutmadı."],
    ["TOTO", "Son sonuçlanan Toto programı 27.11 - 30.11 Programı: ana tahmin 9, kapsam 12 maç tuttu."],
    ["NOTE", "Bu sayılar gözlemdir; tek bir hafta model ayarı için yeterli değildir."]
  ], [
    ["Bu hafta yayımlanan 31 kararın 18'i tuttu, 11'i tutmadı; 2 karar hâlâ bekliyor.", ["WEEK"]],
    ["Sonuçlanan kararlarda tutma payı %62,1; önceki hafta bu pay %53,8 idi.", ["SHARE"]],
    ["Banko kuponu 4 kez tuttu, 3 kez tutmadı; Toto'da ana tahmin 9, kapsam 12 maç tuttu.", ["DC_BANKO", "TOTO"]],
    ["Bunlar bir haftalık gözlem; model ayarı için tek başına yeterli değil.", ["NOTE"]]
  ]);
}

export function mockJinxDecisionReview(key: string, decisionId: string): JinxInsight {
  return insight("REVIEW", decisionId || key, [
    ["DECISION", "52. dakikada skor 1-1 iken Alt 3,5 kararı verildi; 4 yıldız."],
    ["POOL", "Karar anındaki havuz desteği 41/63 maçtı."],
    ["AFTER1", "71. dakikada Örnek Ev golü."], ["FINAL", "Maç 2-1 bitti."], ["RESULT", "Karar tuttu."]
  ], [
    ["Karar 52. dakikada, skor 1-1 iken verildi; havuzda 41/63 maç destek veriyordu.", ["DECISION", "POOL"]],
    ["71. dakikada Örnek Ev golünü buldu ve maç 2-1 bitti.", ["AFTER1", "FINAL"]],
    ["Karar tuttu.", ["RESULT"]]
  ]);
}

export function mockJinxLiveMoment(key: string): JinxInsight {
  return insight("MOMENT", `${key}:GOAL:61`, [
    ["EVENT", "61. dakikada Örnek Deplasman golü."], ["SCORE", "Skor 1-1; 64. dakika."],
    ["COUNT", "Maçta şu ana kadar 2 gol ve 0 kırmızı kart var."]
  ], [
    ["61. dakikadaki Örnek Deplasman golüyle skor 1-1 oldu; maçta şu ana kadar 2 gol var.", ["EVENT", "SCORE", "COUNT"]]
  ]);
}

export function mockJinxSearch(query: string): JinxSearch {
  const q = query.toLocaleLowerCase("tr-TR");
  const intent = {
    scope: /canlı/.test(q) ? "LIVE" as const : /super|karar/.test(q) ? "SUPER" as const : /kupon|banko/.test(q) ? "COUPONS" as const : /toto/.test(q) ? "TOTO" as const : null,
    team: null,
    minStars: /([1-5])\s*(\+|yıldız)/.test(q) ? Number(/([1-5])/.exec(q)![1]) : null,
    result: /kazan|tuttu/.test(q) ? "WON" as const : /kaybe|yattı/.test(q) ? "LOST" as const : null,
    day: /dün/.test(q) ? "YESTERDAY" as const : /bugün/.test(q) ? "TODAY" as const : null
  };
  const plain = !intent.scope && !intent.minStars && !intent.result && !intent.day;
  return { contractVersion: "btb-jinx-search.v1", status: "AVAILABLE", source: "RULES", intent: plain ? { ...intent, team: query.trim() } : intent };
}

export function mockJinxAsk(question: string, previous: JinxAskPrevious | null = null): JinxAsk {
  const base = { contractVersion: "btb-jinx-ask.v1" as const, question, model: null };
  if (/oyna|yatır|tavsiye|kazandır/i.test(question)) {
    return { ...base, status: "REFUSED", source: "RULES", tools: [], facts: [],
      lines: [{ text: "Jinx bahis tavsiyesi vermez; yalnızca uygulamadaki kayıtları anlatır. Bir maçın kararlarını, kuponların durumunu ya da raporu sorabilirsin.", facts: [] }] };
  }
  if (previous && /form|son maç/i.test(question)) {
    return { ...base, status: "ANSWERED", source: "MODEL", model: "önizleme", tools: ["TEAM_FORM"],
      facts: [{ id: "TEAM_FORM_1", text: "Örnek Ev son 5 maçta 3 galibiyet, 1 beraberlik, 1 yenilgi aldı; 9 gol attı, 4 gol yedi.", screen: "match:önizleme" }],
      lines: [{ text: "Örnek Ev son 5 maçta 3 kez kazandı, 1 berabere kaldı ve 1 kez kaybetti.", facts: ["TEAM_FORM_1"] }] };
  }
  return { ...base, status: "ANSWERED", source: "MODEL", model: "önizleme", tools: ["DAILY_COUPONS"],
    facts: [{ id: "DAILY_COUPONS_1", text: "Bugünün Banko kuponu 2 maçlı, toplam oran 1,92; durumu: sonuç bekleniyor.", screen: "coupons" },
      { id: "DAILY_COUPONS_2", text: "Bugünün Dengeli kuponu 3 maçlı, toplam oran 3,41; durumu: sonuç bekleniyor.", screen: "coupons" }],
    lines: [{ text: "Bugün Banko kuponu 2 maçlı ve 1,92 toplam oranla sonuç bekliyor.", facts: ["DAILY_COUPONS_1"] },
      { text: "Dengeli kupon 3 maçlı, toplam oranı 3,41; o da henüz sonuçlanmadı.", facts: ["DAILY_COUPONS_2"] }] };
}

function mockLedger(): JinxLedger {
  const feature = (MODEL: number, FACTS: number, TIMEOUT = 0, flags = 0) => ({
    REQUEST: MODEL + FACTS, MODEL, FACTS, CACHED: MODEL * 3, PENDING: Math.round(MODEL / 2), NO_BUDGET: 0, PROVIDER_FAIL: 0, TIMEOUT,
    ALL_REJECTED: FACTS ? 1 : 0, REFUSED: 0, rejected: { PARSE: 0, CITATION: 1, NUMBER: FACTS, NAME: 0, ADVICE: 0, BLAME: 0, LENGTH: 0, FORMAT: 0, TOO_FEW: 0 },
    flags: { WRONG: flags, UNCLEAR: 0 }, modelRate: MODEL + FACTS + TIMEOUT ? Math.round((MODEL / (MODEL + (FACTS ? 1 : 0) + TIMEOUT)) * 1000) / 1000 : null });
  const through = new Date().toISOString().slice(0, 10);
  return { contractVersion: "btb-jinx-ledger.v1", days: 7, from: new Date(Date.now() - 6 * 86_400_000).toISOString().slice(0, 10), through,
    timeZone: "Europe/Istanbul",
    features: { NEWS: feature(22, 3, 0, 1), NOTES: feature(40, 2), LINES: feature(14, 0), COUPON: feature(18, 2), DAILY: feature(7, 0),
      STORY: feature(9, 1, 2), TOTO: feature(3, 0), SEARCH: feature(11, 6), ASK: feature(15, 2), DOSSIER: feature(12, 2, 1),
      WEEKLY: feature(1, 0), REVIEW: feature(6, 1, 1), MOMENT: feature(19, 3) },
    models: {
      "gemini-3.5-flash-lite": { OK: 142, REJECTED: 6, RATE_LIMITED: 0, UNAVAILABLE: 1, TIMEOUT: 0, REFUSED: 0, FAILED: 0 },
      "gemini-3.8-flash": { OK: 48, REJECTED: 3, RATE_LIMITED: 2, UNAVAILABLE: 0, TIMEOUT: 4, REFUSED: 0, FAILED: 0 }
    } };
}

export function mockJinxAiStatus(): JinxAiStatusV2 {
  return { contractVersion: "btb-jinx-ai-status.v2", remainingToday: 418, quotaTimeZone: "America/Los_Angeles",
    models: [
      { model: "gemini-4-hydrogen", usedToday: 3, dailyLimit: 20, restingUntil: null, lastOutcome: "OK", timeoutsToday: 0 },
      { model: "gemini-3.8-flash", usedToday: 9, dailyLimit: 20, restingUntil: null, lastOutcome: "TIMEOUT", timeoutsToday: 1 },
      { model: "gemini-3.5-flash-lite", usedToday: 46, dailyLimit: 500, restingUntil: null, lastOutcome: "OK", timeoutsToday: 0 },
      { model: "gemini-3.1-flash-lite", usedToday: 3, dailyLimit: 500, restingUntil: null, lastOutcome: "OK", timeoutsToday: 0 }
    ],
    ledger: mockLedger(),
    features: [
      { id: "NEWS", name: "Maç gündemi", enabled: true, telemetry: { requests: 12, generations: 8, cacheHits: 3 } },
      { id: "NOTES", name: "Jinx notları ve maskot cümleleri", enabled: true, telemetry: { notesGenerated: 5 } },
      { id: "COUPON", name: "Kupon yorumu", enabled: true, telemetry: { model: 3, facts: 1, rejected: 0, refused: 0 } },
      { id: "DAILY", name: "Günün özeti", enabled: true, telemetry: { model: 1, facts: 0, rejected: 0, refused: 0 } },
      { id: "STORY", name: "Maç hikâyesi", enabled: true, telemetry: { model: 2, facts: 0, rejected: 0, refused: 0 } },
      { id: "TOTO", name: "Toto açıklayıcısı", enabled: true, telemetry: { model: 1, facts: 0, rejected: 0, refused: 0 } },
      { id: "SEARCH", name: "Doğal dille arama", enabled: true, telemetry: { model: 2, facts: 7, rejected: 0, refused: 0 } },
      { id: "ASK", name: "Jinx'e sor", enabled: true, telemetry: { model: 4, facts: 1, rejected: 0, refused: 2 } },
      { id: "DOSSIER", name: "Maç dosyası", enabled: true, telemetry: { model: 2, facts: 0, rejected: 0, refused: 0, pending: 1 } },
      { id: "WEEKLY", name: "Haftanın analizi", enabled: true, telemetry: { model: 1, facts: 0, rejected: 0, refused: 0, pending: 0 } },
      { id: "REVIEW", name: "Karar incelemesi", enabled: true, telemetry: { model: 1, facts: 0, rejected: 0, refused: 0, pending: 1 } },
      { id: "MOMENT", name: "Canlı an", enabled: true, telemetry: { model: 3, facts: 0, rejected: 0, refused: 0, pending: 0 } }
    ],
    guardrails: [
      "Yalnızca sunucunun yazdığı olgular kullanılır; model yalnızca yeniden ifade eder.",
      "Her cümle dayandığı olguyu göstermek zorundadır; olgularda olmayan sayı içeren cümle atılır.",
      "Haber özetinde sayı ve isimler alıntılanan haberde geçmek zorundadır; geçmeyen madde atılır.",
      "Bahis tavsiyesi, kesinlik ya da şans dili içeren cümle atılır; tavsiye soruları modelsiz reddedilir.",
      "Karar incelemesi kararı yargılamaz; canlı an karar ya da gelecek hakkında konuşmaz.",
      "Model yoksa, bütçe biterse ya da cevap reddedilirse aynı olgular düz metin olarak gösterilir.",
      "Hiçbir yapay zekâ çıktısı RB1, Super, Toto, Seçim Laboratuvarı ya da Günlük Kuponlar kararına ulaşmaz.",
      "Yeniden ifade işleri önce hızlı modelleri, analiz işleri arka planda güçlü modelleri kullanır; ortak günlük sınır tüm özellikler içindir."
    ] };
}
