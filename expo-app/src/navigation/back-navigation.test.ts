import assert from "node:assert/strict";
import test from "node:test";
import {
  resolveAndroidBackAction,
  detailFallbackPath
} from "./back-navigation";

test("ana sekmelerden geri dönüş önce özete gider", () => {
  assert.equal(resolveAndroidBackAction("/live", false), "home");
  assert.equal(resolveAndroidBackAction("/super", true), "home");
  assert.equal(resolveAndroidBackAction("/toto", false), "home");
  assert.equal(resolveAndroidBackAction("/more", false), "home");
});

test("detay ekranı mevcut gezinme geçmişini kullanır", () => {
  assert.equal(
    resolveAndroidBackAction("/match/123", true),
    "back"
  );
});

test("kaldırılan Fiori yolu sıradan bir ekran gibi davranır", () => {
  // The Fiori WebView was removed on 2026-10-16; nothing delegates the back
  // key to a web view any more.
  assert.equal(resolveAndroidBackAction("/fiori", true), "back");
  assert.equal(resolveAndroidBackAction("/fiori", false), "home");
});

test("geçmişsiz derin bağlantı güvenli biçimde özete döner", () => {
  assert.equal(
    resolveAndroidBackAction("/match/123", false),
    "home"
  );
});

test("maç detayı geçmişsiz kalırsa geldiği uygulama ekranına döner", () => {
  assert.equal(
    detailFallbackPath("/match/123", "/super"),
    "/super"
  );
  assert.equal(
    detailFallbackPath("/match/123", "/live"),
    "/live"
  );
  assert.equal(
    detailFallbackPath("/match/123", "/unknown"),
    "/"
  );
  assert.equal(
    detailFallbackPath("/toto/350/1", "/"),
    "/toto"
  );
});

test("Daha Fazla ekranından açılan yardımcı sayfalar geçmişsiz de oraya döner", () => {
  assert.equal(detailFallbackPath("/design-lab", ""), "/more");
  assert.equal(detailFallbackPath("/adaptations", ""), "/more");
  assert.equal(detailFallbackPath("/toto/372/3/match/15", ""), "/toto/372/3");
});

test("uygulama yalnızca kök ekranlarda çıkış onayı ister", () => {
  assert.equal(resolveAndroidBackAction("/", false), "confirm-exit");
  assert.equal(
    resolveAndroidBackAction("/sign-in", false),
    "confirm-exit"
  );
});
