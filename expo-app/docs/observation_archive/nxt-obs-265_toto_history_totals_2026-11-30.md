# NXT-OBS-265 — Toto history totals, 2026-11-30

Closed by owner acceptance on 30 November 2026. The Mobile BFF picked up commit `c5e78d9` at 16:22 Istanbul through the registered Windows task. Both the scheduler and BFF answered healthy after the restart.

The live Toto list and detail responses returned 8/15 main hits and 12/15 coverage for Program 369, version 3, with all 15 results settled. The owner confirmed the fix works. A direct Chrome check showed both corrected values on the Program 369 history card at app.surklase.com.

The owner's confirmation did not specify a platform. Direct screen verification covered the desktop web history card. The detail values were verified through the API. No Android device was attached for a separate screen check.

The canonical result evidence is in `BTB Logs/toto_model_lab/reports/toto_cutover_gc369_v3.md`.

| ID | Tarih | Alan | Tespit / beklenen kanıt | Öncelik | Durum |
| --- | --- | --- | --- | --- | --- |
| NXT-OBS-265 | 2026-11-30 | Toto history and program detail (Android + web) | Owner screenshots show dashes for Ana isabet and Toplam kapsama on settled Program 369 v3. Direct PostgreSQL read confirms 15 valid OFFICIAL results and program official_status VERIFIED. Production-shaped BFF provider checks using the api_prod PostgreSQL views returned null for both totals in list and detail: mapTotoFixture only accepts RESULTED rows. The web match table tallies its finished LiveScores fallback separately. Canonical evidence and an in-memory mapper check agree on 8/15 main hits and 12/15 total coverage. Validate both surfaces against verified official fallback results, keep ordinary RESULTED programs working, and exclude unresolved and OFFICIAL_NOTARY evidence from final counts. The shared BFF fix passed all 1,143 backend tests and 13 targeted client tests. Local list and detail checks against PostgreSQL returned 8/15 and 12/15 for gc369; gc368 returned 8/15 and 10/15. Pending approved BFF rollout and Android/web smoke checks. | MEDIUM | READY |
