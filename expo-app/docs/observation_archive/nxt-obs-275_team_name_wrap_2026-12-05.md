# NXT-OBS-275 coupon match team-name wrap, 2026-12-05

Closed after pair `8152859` completed: the owner replied "Installed, passed" for the APK and "Web passed" for web release `20261205T092640Z-8152859`. The release verifier recorded `COMPLETE`. Durable receipts: `btb-codex/docs/evidence/teamname-pilot-*-2026-12-05.json`.

| ID | Tarih | Alan | Tespit / beklenen kanıt | Öncelik | Durum |
| --- | --- | --- | --- | --- | --- |
| NXT-OBS-275 | 2026-12-05 | Coupon match detail breaks team names mid-word (Android + web) | Found in the 2026-12-05 emulator pass (NXT-OBS-274): coupon match detail wrapped long team names inside a word ("Grenobl/e", "Guinga/mp") because a ~64 dp hero column was narrower than one word at 15 px. Fixed locally (owner 2026-12-05 "fix NXT-OBS-275"): the hero name shrinks until its widest word fits the measured column (Manrope 800 glyph table, 15 to 11 px, `src/utils/team-name-fit.ts`), up to three lines, and the score block minimum is 72 instead of 96 with the small gap. Web smoke with mocks: 320 px column 75, "Fatih / Karagümrük / Spor Kulübü" at 11 px and "Yukatel / Adana / Demirspor" at 13 px without a mid-word break or clipping; 360 px "Midtjylland" at 13 px on one line; desktop unchanged at 15 px. Checks: typecheck, lint, 954 tests, Android bundle. Not checked: a device or emulator render. Uncommitted; needs commit/push and a new pair. | LOW | DONE |
