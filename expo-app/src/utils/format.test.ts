import assert from "node:assert/strict";
import test from "node:test";
import {
  formatAbsolute,
  formatCurrencyAmount,
  formatCurrentMarketRate,
  formatFixtureDateTime,
  formatMatchKeyDateTime,
  formatSelection,
  matchDateFromKey
} from "./format";

test("pazar kodunu bilinen parçalarıyla açıklar ve eksik alt/üst yönünü gösterir", () => {
  assert.equal(formatSelection("Ms2/AltÜst25"), "Deplasman galibiyeti · 2,5 gol (alt/üst belirtilmemiş)");
  assert.equal(formatSelection("Ms25a"), "Toplam gol 2,5 altı");
  assert.equal(formatSelection("Ms25u"), "Toplam gol 2,5 üstü");
  assert.equal(formatSelection("MsX2"), "Beraberlik / deplasman");
  assert.equal(formatSelection("BilinmeyenKod"), "BilinmeyenKod");
});

test("tutarı kaynağın taşıdığı para birimiyle biçimler; birim yoksa TRY kalır", () => {
  const tryAmount = formatCurrencyAmount(125000.5, "TRY");
  assert.match(tryAmount, /125\.000,50/);
  assert.match(tryAmount, /₺|TRY/);
  assert.equal(formatCurrencyAmount(125000.5, null), tryAmount);
  assert.match(formatCurrencyAmount(10, "EUR"), /€|EUR/);
  assert.doesNotMatch(formatCurrencyAmount(10, "EUR"), /₺/);
});

test("güncel market oranını seçim oranından ayrı tutar", () => {
  assert.deepEqual(formatCurrentMarketRate(1.38, "Ms1X", "canlı oran"), {
    value: "1,38",
    label: "canlı oran"
  });
  assert.deepEqual(formatCurrentMarketRate(null, "Ms1X", "canlı oran"), {
    value: "—",
    label: "oran yok"
  });
  assert.deepEqual(formatCurrentMarketRate(null, "", "güncel oran"), {
    value: "—",
    label: "oran bekleniyor"
  });
});

test("maç tarih ve saatini İstanbul saat diliminde gösterir", () => {
  assert.equal(
    formatFixtureDateTime("2026-07-29", "21:00"),
    "29 Tem · 21:00"
  );
  assert.equal(formatFixtureDateTime("", ""), "Tarih ve saat bekleniyor");
});

test("Super maç anahtarından tarih ve gerçek başlangıç saatini çıkarır", () => {
  assert.equal(
    formatMatchKeyDateTime("2026-07-29:472910:20:45:00"),
    "29 Tem · 20:45"
  );
  assert.equal(
    formatMatchKeyDateTime("2026-07-29:472910:00:00:00"),
    "29 Tem · saat bilgisi yok"
  );
  assert.equal(
    matchDateFromKey("2026-07-29:472910:20:45:00"),
    "2026-07-29"
  );
});

test("baskı farkını yön işareti olmadan mutlak değer olarak biçimler", () => {
  assert.equal(formatAbsolute(8.25, 1), "8,3");
  assert.equal(formatAbsolute(-8.25, 1), "8,3");
  assert.equal(formatAbsolute(0, 1), "0,0");
});
