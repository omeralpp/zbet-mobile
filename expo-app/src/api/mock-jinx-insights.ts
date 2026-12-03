import type { JinxAiStatus, JinxAsk, JinxInsight, JinxSearch } from "./jinx-insights-schema";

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

export function mockJinxAsk(question: string): JinxAsk {
  const base = { contractVersion: "btb-jinx-ask.v1" as const, question, model: null };
  if (/oyna|yatır|tavsiye|kazandır/i.test(question)) {
    return { ...base, status: "REFUSED", source: "RULES", tools: [], facts: [],
      lines: [{ text: "Jinx bahis tavsiyesi vermez; yalnızca uygulamadaki kayıtları anlatır. Bir maçın kararlarını, kuponların durumunu ya da raporu sorabilirsin.", facts: [] }] };
  }
  return { ...base, status: "ANSWERED", source: "MODEL", model: "önizleme", tools: ["DAILY_COUPONS"],
    facts: [{ id: "DAILY_COUPONS_1", text: "Bugünün Banko kuponu 2 maçlı, toplam oran 1,92; durumu: sonuç bekleniyor.", screen: "coupons" },
      { id: "DAILY_COUPONS_2", text: "Bugünün Dengeli kuponu 3 maçlı, toplam oran 3,41; durumu: sonuç bekleniyor.", screen: "coupons" }],
    lines: [{ text: "Bugün Banko kuponu 2 maçlı ve 1,92 toplam oranla sonuç bekliyor.", facts: ["DAILY_COUPONS_1"] },
      { text: "Dengeli kupon 3 maçlı, toplam oranı 3,41; o da henüz sonuçlanmadı.", facts: ["DAILY_COUPONS_2"] }] };
}

export function mockJinxAiStatus(): JinxAiStatus {
  return { contractVersion: "btb-jinx-ai-status.v1", remainingToday: 118,
    models: [
      { model: "gemini-4-hydrogen", usedToday: 14, dailyLimit: 20, restingUntil: null, lastOutcome: "OK" },
      { model: "gemini-3.8-flash", usedToday: 9, dailyLimit: 20, restingUntil: null, lastOutcome: "OK" },
      { model: "gemini-3.6-flash", usedToday: 0, dailyLimit: 20, restingUntil: null, lastOutcome: null },
      { model: "gemini-3.5-flash-lite", usedToday: 6, dailyLimit: 500, restingUntil: null, lastOutcome: "OK" },
      { model: "gemini-3.1-flash-lite", usedToday: 3, dailyLimit: 500, restingUntil: null, lastOutcome: "OK" },
      { model: "gemma-4-31b-it", usedToday: 0, dailyLimit: 14400, restingUntil: null, lastOutcome: null }
    ],
    features: [
      { id: "RB1_EXPLANATION", name: "Karar açıklaması", enabled: true, telemetry: { generated: 12, fallback: 2 } },
      { id: "NEWS", name: "Maç gündemi", enabled: true, telemetry: { generated: 8 } },
      { id: "NOTES", name: "Jinx notları ve maskot cümleleri", enabled: true, telemetry: { notesGenerated: 5 } },
      { id: "COUPON", name: "Kupon yorumu", enabled: true, telemetry: { model: 3, facts: 1, rejected: 0, refused: 0 } },
      { id: "DAILY", name: "Günün özeti", enabled: true, telemetry: { model: 1, facts: 0, rejected: 0, refused: 0 } },
      { id: "STORY", name: "Maç hikâyesi", enabled: true, telemetry: { model: 2, facts: 0, rejected: 0, refused: 0 } },
      { id: "TOTO", name: "Toto açıklayıcısı", enabled: true, telemetry: { model: 1, facts: 0, rejected: 0, refused: 0 } },
      { id: "SEARCH", name: "Doğal dille arama", enabled: true, telemetry: { model: 2, facts: 7, rejected: 0, refused: 0 } },
      { id: "ASK", name: "Jinx'e sor", enabled: true, telemetry: { model: 4, facts: 1, rejected: 0, refused: 2 } }
    ],
    guardrails: [
      "Yalnızca sunucunun yazdığı olgular kullanılır; model yalnızca yeniden ifade eder.",
      "Her cümle dayandığı olguyu göstermek zorundadır; olgularda olmayan sayı içeren cümle atılır.",
      "Bahis tavsiyesi, kesinlik ya da şans dili içeren cümle atılır; tavsiye soruları modelsiz reddedilir.",
      "Model yoksa, bütçe biterse ya da cevap reddedilirse aynı olgular düz metin olarak gösterilir.",
      "Hiçbir yapay zekâ çıktısı RB1, Super, Toto, Seçim Laboratuvarı ya da Günlük Kuponlar kararına ulaşmaz.",
      "Modeller en güçlüden başlayarak sırayla denenir; ortak günlük sınır tüm özellikler içindir."
    ] };
}
