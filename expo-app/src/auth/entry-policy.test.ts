import assert from "node:assert/strict";
import test from "node:test";
import {
  resolveAuthEntryPresentation,
  resolveImmediateAuthStatus
} from "./entry-policy";

test("opens the pilot app directly while retaining the separate OAuth bootstrap", () => {
  assert.equal(resolveImmediateAuthStatus("pilot"), "authenticated");
  assert.equal(resolveImmediateAuthStatus("oauth"), null);
  assert.equal(
    resolveAuthEntryPresentation("pilot").buttonText,
    "Pilot uygulamasına gir"
  );
  assert.match(
    resolveAuthEntryPresentation("pilot").description,
    /kullanıcı adı veya parola istemez/
  );
});

test("keeps preview direct and OAuth dependent on its session bootstrap", () => {
  assert.equal(resolveImmediateAuthStatus("preview"), "preview");
  assert.equal(resolveImmediateAuthStatus("oauth"), null);
  assert.equal(resolveImmediateAuthStatus("edge"), "authenticated");
  assert.match(
    resolveAuthEntryPresentation("oauth").description,
    /tarayıcıda açılır.*BTB’ye dönersin/
  );
});

test("keeps implementation terminology out of pilot-facing entry copy", () => {
  for (const mode of ["pilot", "oauth"] as const) {
    const presentation = resolveAuthEntryPresentation(mode);
    const copy = Object.values(presentation).join(" ");
    assert.doesNotMatch(copy, /\b(?:BFF|OAuth|PKCE|Fiori|Livescore)\b/i);
  }
});
