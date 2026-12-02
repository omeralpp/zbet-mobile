import assert from "node:assert/strict";
import test from "node:test";
import { buildBilyonerFillScript, isBilyonerPage } from "./bilyoner-fill-script";

const legs = [{ bilyonerOddId: "3437092:90755957:1", odds: 1.85 }, { bilyonerOddId: "3422789:90642807:2", odds: 1.54 }];

test("the script carries exactly the legs and parses", () => {
  const script = buildBilyonerFillScript(legs);
  assert.doesNotMatch(script, /__BTB_LEGS__/);
  assert.match(script, /var legs = \[\{"bilyonerOddId":"3437092:90755957:1","odds":1\.85,"live":false\},\{"bilyonerOddId":"3422789:90642807:2","odds":1\.54,"live":false\}\];/);
  assert.match(buildBilyonerFillScript([{ bilyonerOddId: "1:2:3", odds: 2, live: true }]), /"live":true/);
  assert.doesNotThrow(() => new Function(script));
});

test("the script can never play, stake or click anything but its allow-list", () => {
  const script = buildBilyonerFillScript(legs);
  const code = script.replace(/\/\/.*$/gm, "");
  assert.equal([...code.matchAll(/\.click\(/g)].length, 1, "only safeClick clicks");
  assert.match(code, /function safeClick[\s\S]*?play-button[\s\S]*?REFUSED_PLAY_CONTROL[\s\S]*?REFUSED_CONTROL[\s\S]*?element\.click\(\)/);
  const kinds = [...code.matchAll(/safeClick\([^,()]+(?:\.[a-z]+)?,\s*"([a-zA-Z]+)"\)/g)].map((match) => match[1]).sort();
  assert.deepEqual([...new Set(kinds)], ["bar", "bin", "confirmClear", "dismissTheme", "odd"]);
  assert.doesNotMatch(code, /hemen\s*oyna|betslip__input|misli|stake|fetch\(|XMLHttpRequest|document\.cookie|localStorage|password|sifre|şifre/i);
});

test("a leg id cannot break out of the script", () => {
  const script = buildBilyonerFillScript([{ bilyonerOddId: "</script><b>", odds: 2 }]);
  assert.doesNotMatch(script, /<\/script>/);
});

test("only Bilyoner's own https pages stay inside the app", () => {
  assert.equal(isBilyonerPage("https://www.bilyoner.com/iddaa"), true);
  assert.equal(isBilyonerPage("https://yardim.bilyoner.com/hc/tr"), true);
  assert.equal(isBilyonerPage("http://www.bilyoner.com/"), false);
  assert.equal(isBilyonerPage("https://bilyoner.com.evil.example/"), false);
  assert.equal(isBilyonerPage("https://pay.example.com/"), false);
  assert.equal(isBilyonerPage("not a url"), false);
});
