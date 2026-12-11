import assert from "node:assert/strict";
import test from "node:test";
import { screenInfoLine, type ScreenCache } from "./jinx-screen-info-core";

// Fixtures carry only the fields the screen notes read.
const cache = (data: Partial<Record<keyof ScreenCache, unknown>> = {}): ScreenCache => {
  const value = (name: keyof ScreenCache) => () => data[name] as never;
  return {
    matches: value("matches"), matchDetail: value("matchDetail"), cohortsReport: value("cohortsReport"),
    rebuildMatch: value("rebuildMatch"), dailyCoupons: value("dailyCoupons"), totoPrograms: value("totoPrograms"),
    totoProgram: value("totoProgram"), series: value("series"), adaptationBands: value("adaptationBands"), aiStatus: value("aiStatus")
  };
};

test("Özet has no separate note: the greeting is its only line (NXT-OBS-295)", () => {
  assert.equal(screenInfoLine(cache({ matches: [{ status: "LIVE" }] }), "/", {}), null);
});

test("Canlı counts playing and half-time matches", () => {
  assert.equal(screenInfoLine(cache({ matches: [] }), "/live", {}), "Şu an canlı maç yok.");
  assert.equal(screenInfoLine(cache({ matches: [{ status: "HALF_TIME" }, { status: "FINISHED" }] }), "/live", {}), "1 maç devre arasında.");
  assert.equal(screenInfoLine(cache({ matches: [{ status: "LIVE" }, { status: "LIVE" }, { status: "HALF_TIME" }] }), "/live", {}),
    "3 maç canlı, devre arasında 1 maç var.");
  assert.equal(screenInfoLine(cache({ matches: [{ status: "LIVE" }] }), "/live", {}), "1 maç canlı.");
});

test("Toto, Karne, Uyarlamalar and AI notes summarize cached facts", () => {
  assert.equal(screenInfoLine(cache({ totoPrograms: [{ gcNo: 373, status: "ACTIVE" }] }), "/toto", {}), "373 numaralı program açık.");
  assert.equal(screenInfoLine(cache({ totoPrograms: [] }), "/toto", {}), "Şu an açık Toto programı yok.");
  const program = { gcNo: 373, fixtures: [{ matchNo: 1, actualResult: "1" }, { matchNo: 2, actualResult: null }] };
  assert.equal(screenInfoLine(cache({ totoProgram: program }), "/toto/373/3", {}), "373 numaralı programda 1/2 resmi sonuç geldi.");
  assert.equal(screenInfoLine(cache({ totoProgram: program }), "/toto/373/3/match/2", {}), "Bu maçın resmi sonucu bekleniyor.");
  assert.equal(screenInfoLine(cache({ series: { availability: "AVAILABLE", overall: { settled: 12, pending: 3 } } }), "/karne", {}),
    "Bu dönemde 12 karar sonuçlandı, 3 karar bekliyor.");
  assert.equal(screenInfoLine(cache({ adaptationBands: { bands: [{ active: true }, { active: false }] } }), "/adaptations", {}),
    "1 uyarlama bandı etkin.");
  assert.equal(screenInfoLine(cache({ aiStatus: { remainingToday: 0 } }), "/ai", {}), "Bugünkü ortak model kotasında 0 hak kaldı.");
});

test("a match note reports the score state, never a verdict", () => {
  assert.equal(screenInfoLine(cache({ matchDetail: { status: "LIVE", homeScore: 2, awayScore: 1 } }), "/match/k", {}), "Canlı skor: 2–1.");
  assert.equal(screenInfoLine(cache({ matchDetail: { status: "NOT_STARTED", homeScore: 0, awayScore: 0 } }), "/match/k", {}), "Maç henüz başlamadı.");
});

test("no cached data or no meaningful fact means silence, never a filler line", () => {
  for (const path of ["/live", "/toto", "/toto/1/1", "/karne", "/adaptations", "/ai", "/super", "/super/d1", "/match/x",
    "/daily-coupons", "/more", "/jinx", "/bilyoner-fill", "/today"]) {
    assert.equal(screenInfoLine(cache(), path, {}), null, path);
  }
  assert.equal(screenInfoLine(cache({ cohortsReport: { availability: "AVAILABLE", recommendations: [] } }), "/super", { view: "C1" }), null);
});
