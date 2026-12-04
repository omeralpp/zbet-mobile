import assert from "node:assert/strict";
import test from "node:test";
import type { JinxAsk } from "../api/jinx-insights-schema";
import { factHref, previousTurn, PREVIOUS_ANSWER_CHARS } from "./jinx-ask";

const answered: JinxAsk = { contractVersion: "btb-jinx-ask.v1", question: "Bugün kaç karar tuttu?", status: "ANSWERED", source: "MODEL",
  model: "m", tools: ["TODAY_REPORT"], facts: [], lines: [{ text: "Bugün 3 karar tuttu.", facts: ["A"] }, { text: "2 karar bekliyor.", facts: ["B"] }] };

test("fact screens map to app routes and unknown names get no link", () => {
  assert.equal(factHref("report"), "/super");
  assert.equal(factHref("coupons"), "/super?view=COUPONS");
  assert.equal(factHref("toto"), "/toto");
  assert.equal(factHref("match:2026-12-05:3405261:20:30"), "/match/2026-12-05%3A3405261%3A20%3A30");
  assert.equal(factHref("match:"), null);
  assert.equal(factHref("settings"), null);
});

test("only an answered turn becomes the follow-up's context, bounded", () => {
  assert.deepEqual(previousTurn(" Bugün kaç karar tuttu? ", answered), { question: "Bugün kaç karar tuttu?", answer: "Bugün 3 karar tuttu. 2 karar bekliyor." });
  assert.equal(previousTurn("", answered), null);
  assert.equal(previousTurn("Soru", undefined), null);
  assert.equal(previousTurn("Soru", { ...answered, status: "REFUSED" }), null);
  assert.equal(previousTurn("Soru", { ...answered, lines: [{ text: "x".repeat(900), facts: ["A"] }] })?.answer.length, PREVIOUS_ANSWER_CHARS);
});
