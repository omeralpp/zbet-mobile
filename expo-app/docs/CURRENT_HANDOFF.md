# BTB Mobile Next — Güncel Devir

Son güncelleme: 2026-12-12
Mod: `PAIRED_RELEASE_COMPLETE / OWNER_ONLY_DEV / baa27ab` (BFF `feb1bc1` + BTB C1 pilot patch).

Owner: BTB Mobile Next - Aktif. Workspace: C:/dev/btb-cdoex.
Earlier handoff history remains in [the historical document](HANDOFF_HISTORY_THROUGH_2026-10-29.md)
and the dated release reports/receipts.

## Accepted pair baa27ab (2026-12-11, COMPLETE)

- Client source `baa27ab30ef6930fda1cb90a5ad1e0d0ea0a66de` on `main` (NXT-OBS-295
  Jinx dock and screen notes from b885035, plus NXT-OBS-296/297). Batch
  `client-baa27ab30ef6930fda1cb90a5ad1e0d0ea0a66de-C72C0C653552-276723BCC6DF`.
- Signed ARM64 APK `btb-mobile-next-baa27ab-jinx-rules-arm64.apk`, SHA-256
  `C72C0C6535527D00BEDE060EAF07AC272DB47E5B152C2A104A607185376C8288`. Private
  Drive readback matched; the owner installed it and reported it works.
- `app.surklase.com` serves `20261211T152856Z-baa27ab`, paired web tree
  `276723BCC6DFE221F283889601A89636A6CB5266CE1A0F54D28E616B9D9B8DBD`. 82 served
  files matched the release on readback and Access returned 302.
- Web smoke: screen notes showed only on Özet until that browser's
  **Jinx ipuçları** switch was turned on. The setting is stored per device;
  screen notes and "Bu ekranda ne var?" follow it, the Özet greeting does not.
  The owner accepted this behaviour with no change.
- The BFF was replaced with the same code from
  `C:/dev/btb-runtime/releases/selection-c1-pressure-20261211/mobile`. Its
  zbet-cap is at `feb1bc1` with BTB's uncommitted C1 pilot patch; a zbet-mobile
  clone at baa27ab sits beside it for the publisher. Both /health endpoints
  passed after the swap.
- Exact-pair verifier returned `COMPLETE`. Receipts: `btb-codex/docs/evidence/jinx-rules-baa27ab-*.json`
  and `jinx-dock-b885035-INCOMPLETE-2026-12-11.json` for the superseded b885035
  pair (installed, web never published). Local APKs a97b99b, b885035 and
  d23c7c2 were removed under the retention rule; only baa27ab remains.
- Previous accepted pair: a97b99b (web release `20261210T123732Z-a97b99b`).

## NXT-OBS-295 · Jinx dock and screen notes (2026-12-11, released in baa27ab)

- Android and web share the 68 pt dock. Signed-in routes, including match,
  Super, Toto and coupon details, reserve the corner. `/design-lab` and the
  existing hidden preference suppress Jinx. Detail tutorials use the same overlay.
- Gotham uses original BTB back-view cape, grapple and a first-arrival
  searchlight. Classic uses an original mint jetpack. Flight starts after the
  launch overlay exits. Dragging is temporary, and release arms a three-second
  return. A fast flick reaches the safe edge first. Five quick taps trigger
  the style's flourish. Idle sleep keeps the existing wake behavior.
- Android emits light haptic feedback when the Gotham hook catches or the
  Classic jetpack lands. Web uses the visual cue. Reduced motion uses a short
  move or fade and omits the searchlight, flutter, flick and full loop.
- The first Özet visit gets the live-count greeting as its only screen line.
  Other routes use existing query-cache data and share the discovery bubble with
  the tutorial. A factual summary displays once per route per launch.
  `Bu ekranda ne var?` repeats the line on screens with a note. QUIET suppresses notes.
  The existing on-demand daily comment remains in the quick menu.
- Source baseline `main b291398`. Local validation and screenshots are under
  `.codex-artifacts/jinx-20261211/`. The accepted pilot pair is listed below.
- Codex first pass: local checks passed for TypeScript, ESLint, 1,014 client tests, 33 tooling
  tests, brand assets, the Android production Hermes JS export and the verified
  edge web export. Expo Doctor returned 19/20 with six SDK version mismatches
  against the existing dependency files.
- Edge export smoke used a read-only local fixture server. The browser found
  the dock and Özet greeting at 320, 390, 1024 and 1440 px in both styles and
  themes. Hit testing and desktop screenshots confirmed the dock corner was
  clear on the exercised routes, including match, Super and Toto details.
  Both styles passed drag, return (about three seconds to launch), flick,
  quick-menu replay, five taps and sleep. The match tutorial and reduced
  motion passed. The browser trace recorded zero passive model-generation
  requests. See `final-web/browser-smoke-results.json`.
- Android ran in the preinstalled emulator dev client with local fixtures.
  At 320 dp, Gotham light showed the Özet count, the Canlı and Toto docks,
  the match-detail score note above the header and the More screen note.
  Classic light showed the Özet count in the same narrow layout and
  docked again after resizing to 411 dp. At 411 dp the Gotham light
  first arrival reached the dock, the emulator recorded a hook haptic,
  and the sleep, countdown and five-tap poses appeared.
  An emulator startup ANR interrupted the first 320 dp run. The client
  recovered after selecting Wait.
- Claude completed the batch after Codex's usage ran out (2026-12-11):
  - Screen-note rules moved to `src/mascot/jinx-screen-info-core.ts` (no React
    Native import, reads only a `ScreenCache`), so `jinx-screen-info.test.ts`
    can test them: Özet has no separate note, each route's copy, and silence
    without cached data. `jinx-screen-info.ts` only binds the query cache.
  - Fix: detail routes showed a second empty strip under the dock lane on
    Android, because the native stack header adds the status-bar inset itself.
    The top lane is now `jinxDock.lane` without the inset; Jinx sits above the
    header and covers neither its title nor its actions (emulator, match detail).
  - Android, Gotham dark at 411 dp, current source on a fresh Metro (mock data):
    one Özet greeting per launch and no follow-up Özet note; drag, three-second
    return, flick with return, five-tap loop, Canlı, Toto and match-detail notes,
    re-entry to Canlı silent, Gotham sleep pose. In the emulator's dev build the
    first arrival can start well after launch and notes follow it; this is
    dev-mode JS speed, the arrival itself is 1,050 ms.
  - Android, Classic dark at 320 dp: dock, Canlı note, flick with return,
    five taps; a sleeping Jinx wakes on the first touch instead of being dragged.
  - Checks after these changes: TypeScript, ESLint, 1,019 client tests,
    33 tooling tests, brand assets, Android production export and the verified
    edge web export passed.
- December 12 local validation on top of a0a6af5 cleared the SDK mismatch
  check. Expo identified seven updates, including Expo itself. Updated the
  manifest, lockfile and status-bar plugin registration. Expo install check
  passed, preview Doctor 20/20, typecheck, lint, 1,020 client tests, 33
  tooling tests, brand checks, Android export and edge web export passed.
  The accepted baa27ab binaries are unchanged. Native dependencies have
  not been rebuilt into a signed APK.
- Android 411 dp development client with mocks, light mode, Gotham and
  Classic. Exercised drag, fast swipe and five taps. Observed cape/grapple
  and jetpack motion and automatic docking. The emulator lagged, so no
  timing or precise flick-distance claim. Opening a development URL over
  the running client caused a React context startup error. Cold launch
  recovered. This smoke used the existing native development client.
- [Closed items 295–297](observation_archive/cutover_2026-12-12.md).

| Screen | Screen note copy (substitutions in braces) |
| --- | --- |
| Özet | {count} maç canlı, takipteyim! / Şu an sakin, maçları bekliyorum. / Buradayım! |
| Canlı | {total} maç canlı, devre arasında {halfTime} maç var. / {count} maç canlı. / {halfTime} maç devre arasında. / Şu an canlı maç yok. |
| Maç detayı | Canlı skor: {score}. / Devre arası skoru: {score}. / Maç sonu skoru: {score}. / Maç henüz başlamadı. / Maç oynanmadı. |
| Raporlar · Karar günlüğü | Karar günlüğünde {pending} karar sonuç bekliyor. |
| Bugün | Bugün {settled} karar sonuçlandı, {pending} karar bekliyor. / Bugünün kararlarından {pending} tanesi sonuç bekliyor. |
| Raporlar · Günlük kuponlar / Kupon geçmişi | Bu bültende {count} kupon yayımlandı. |
| Super kararı | {minute}. dakika · “{market}” · {kazandı / kaybetti / iptal / bekliyor / çözülemedi}. |
| Kupon maç detayı | Maç sonu skoru: {score}. / Bu kupon maçının sonucu bekleniyor. |
| Toto | {program} numaralı program açık. / Şu an açık Toto programı yok. |
| Toto programı | {program} numaralı programda {completed}/{total} resmi sonuç geldi. |
| Toto seçim ayrıntısı | Bu maçın resmi sonucu: {result}. / Bu maçın resmi sonucu bekleniyor. |
| Karne | Bu dönemde {settled} karar sonuçlandı, {pending} karar bekliyor. |
| Uyarlamalar | {active} uyarlama bandı etkin. |
| Yapay zekâ | Bugünkü ortak model kotasında {remaining} hak kaldı. |
| Araştırma, Daha Fazla, Jinx'e sor, Bilyoner, Bulunamadı | Sessiz. |

## Accepted Gotham pair a97b99b (2026-12-10, COMPLETE)

- Client source `a97b99b99a9255630ca07a23273499b265c0271f` on the pushed
  `claude/gotham-cowl` branch matches reviewed B3 tree `844d0c25`. Batch
  `client-a97b99b99a9255630ca07a23273499b265c0271f-F10B3A1F033F-6E5A1D4254C1`.
- Signed ARM64 APK `btb-mobile-next-a97b99b-gotham-arm64.apk`, SHA-256
  `F10B3A1F033F4C3A05CD7463881827F7B6259AF00022F2B9E0537BF192C50202`.
  Private Drive readback matched. The owner installed the exact APK and
  reported all five phone check groups passed. See the acceptance receipt
  for the exercised flows and the granularity of the report.
- `app.surklase.com` serves `20261210T123732Z-a97b99b`, paired web tree
  SHA-256 `6E5A1D4254C1147C4CB4AFF1284B6866D32EEC48161AD84316A8E6BF9618B064`.
  All 81 expected assets matched on readback and Access returned 302.
  Signed-in desktop smoke passed for Özet, Canlı and Maçın yolu, both
  Raporlar tabs, Toto Program 373 and both Gotham replay palettes.
- Gotham is opt-in on both clients under Daha Fazla → Görünüm. Classic is
  the default. The Gotham cowl and English Batman quotes are scoped to the
  owner-only pilot. Android's two widgets follow the style, with size tiers
  for their launcher layouts. Launcher icon, system splash, notification
  icon and favicon use the Classic assets. See the [design record](GOTHAM_REDESIGN_2026-12-09.md)
  and `.codex-artifacts/gotham-20261209/CHECKPOINT_B3_GOTHAM_REREVIEW_2026-12-10.md`.
- Mobile BFF `feb1bc1` serves on `127.0.0.1:4004` from
  `C:/dev/btb-runtime/releases/mobile-functional-895323d-cap-feb1bc1`.
  Previous accepted pair `895323d` has its private Drive delivery evidence
  and web release `20261208T121051Z-895323d`.
- The exact-pair verifier returned `COMPLETE`. Durable receipts are in
  `btb-codex/docs/evidence/gotham-a97b99b-*.json`, including owner acceptance,
  signed-in web smoke and completion.

## Previous accepted pair 895323d (2026-12-08, COMPLETE)

- Carries the Toto coupon budget (d43cd2d), the jury polish (24749e5) and the
  functional review fixes F1–F6 (895323d), with BFF `feb1bc1`.
- Batch `client-895323d9faf8107414da8b36ccae82f7218a972d-E2919C49F6DD-3098CE17C45C`:
  APK `btb-mobile-next-895323d-functional-arm64.apk` (SHA-256
  `E2919C49F6DD383180A1F559C314BE78FB03C73F185E4F80385234BB713F86C0`, arm64,
  private Drive, owner-installed, phone tests P1–P7 passed; B1 did not
  reproduce on the phone), web `20261208T121051Z-895323d` (79/79 served
  assets verified, Access 302), owner web smoke passed. Status COMPLETE.
- BFF runs from `C:/dev/btb-runtime/releases/mobile-functional-895323d-cap-feb1bc1`;
  the BFF task is registered there. Previous pair: `e594777` + BFF `71b00a8`.
- Receipts: `btb-codex/docs/evidence/mobile-functional-895323d-*.json`.

## Functional review of the jury polish (2026-12-08, released in 895323d)

- Report, per-screen release decision, blockers and the phone test list:
  [FUNCTIONAL_REVIEW_2026-12-08.md](FUNCTIONAL_REVIEW_2026-12-08.md).
- Six confirmed bugs fixed in the working tree on top of `24749e5` (F1–F6: two
  dead match links after the day closes, double-tap duplicate requests,
  retries on 404/401/403, Özet coupons lost on one failed refresh, compact
  list taller than normal). Android and web both.
- Tests 991/991, tsc, eslint, Android bundle and verified web export clean.
  Test APK `functional-test2-x86_64` on the emulator only.
- B1 (Android recovery after network loss) was an emulator-only signature: the
  phone check passed. B2 (BFF `feb1bc1`) and B3 (coordinated release) are done
  in the accepted pair above.

## Jury polish batch (2026-12-08, pushed 24749e5, released in 895323d)

- Screen review, fixes, scores, demo flow and open items:
  [JURY_POLISH_REVIEW_2026-12-08.md](JURY_POLISH_REVIEW_2026-12-08.md).
- Seven client files changed (Toto card/list/grid, MatchCard, match detail,
  Jinx weekly header, coupon match detail actions). Android and web both.
- Tests 984/984, tsc and eslint clean, web exports clean, local x86_64 test
  APK (`-v2`) on the emulator only. Commit/push, BFF restart (budget data), signed
  APK distribution and web publication each await separate approval.

## Toto coupon budget batch (2026-12-08, pushed d43cd2d + BFF feb1bc1, released in 895323d)

- Owner request: "Kupon bütçesi" on the Toto program detail, Android and web.
  Status: committed and pushed (owner approval). No BFF restart,
  APK build or web publication yet; each needs its own approval.
- BFF (`zbet-cap`): opt-in `X-BTB-Toto-Budget: btb-toto-budget.v1` on version
  detail (Vary, no-store, 400 `TOTO_BUDGET_UNSUPPORTED`). Adds read-only
  `couponBudget` bound to `final_run_id`: run row (`PredictionRuns`, newly
  allowlisted in `odata.js`), column limit, unit price, currency, published
  picks, raw-trace extras with their recorded pick scores, `payoutVerified`
  and the recorded `theo_prize`/`theo_net`. UNAVAILABLE reasons:
  RUN_MISSING, TRACE_INCOMPLETE, PRICE_MISSING, PUBLISHED_MISMATCH,
  TRACE_ROWS_MISSING, TRACE_MISMATCH, SCORE_MISSING. No request without the header.
- Client: `src/utils/toto-budget.ts` (pure DP over distinct column counts,
  KURA fixed at 1/X/2, model step = published coupon, tie rules, theoretical
  payout by hit distribution × official per-column prize),
  `StepSlider` (touch claims only a horizontal drag, so vertical scroll stays
  the page's; mouse press jumps; arrows/Page/Home/End; adjustable a11y),
  `TotoCouponBudget` panel at the top of the coupon column. `Screen`'s
  sideways-swipe claim skips a touch marked by `innerGesture`.
  Model coupon stays the only coupon in Karne/history/learning.
- Sample note: the owner's 373/3 run with 1,296 model columns was replaced
  by run D6805831 (1,728) before this batch; the structure (50 steps,
  min 1, max 2,304) is unchanged and is what the fixture tests.
- Checks: client 984/984, tsc, lint, verified web export (edge, clean),
  Android JS export (mock profile); BFF 1,226/1,226; live provider read of
  373/3 and 371/2 READY (371/2 model step 3,735.16 TL). Web smoke (mocks):
  keyboard, mouse click/drag, synthetic touch (vertical drag ignored,
  horizontal drag and tap move). Android device touch smoke still open:
  needs an approved APK build.

## Consistency and AI-budget batch (2026-12-07, NXT-OBS-276/279/288)

- Owner request ("btb next cutover start", then: implement 276 and 279, run a
  user consistency test on Android and web, apply the findings and deploy them
  together). Owner popup decision: **Kaydırma = ekran içi**.
- Gestures (288): the main tabs change only by the bottom bar or the desktop
  rail, instantly (`swipeEnabled: false`, `animationEnabled: false`); a
  horizontal swipe changes only the screen's own views (Canlı list views,
  Raporlar report views). The decision log's inner Tümü/star pager no longer
  swipes inside the report pager. Supersedes the NXT-OBS-286 exception.
  A sideways swipe is never a tap: on native, `Screen` claims a horizontal
  move beyond 12 dp in the capture phase so the card under the finger does not
  open (emulator finding: an Özet card swipe opened Raporlar).
- Buttons (288): `Screen` lays out eyebrow / title + actions / subtitle; on
  desktop web the in-flow Yenile replaces the shell's floating toolbar and keeps
  80 pt clear for the Jinx mascot. Pressable controls use `radii.round`;
  text inputs, the owner-chosen 56 pt Bilyoner button and the v40 module toggle
  keep their shapes. Raporlar's phone brand bar shows refresh like the others.
- AI budget (276): Jinx GETs never call the model (coupon reading, story,
  Toto, dossier, review, moment, notes, news brief, search); POST (or the
  existing `X-BTB-Jinx-News-Refresh: 1`) writes, and a GET joins a running
  generation. News adds status `NOT_SCANNED` (client schema and OpenAPI).
  Clients show a saved text at once, otherwise one turquoise action. Ctrl+K
  uses rule-only search; a submitted Jinx'e sor question may use the model.
  Platform exception: Ctrl+K and the desktop split exist on web only.
- Canlı (279): one page-level Yenile, wrapping section links in the desktop
  detail pane, spacing between the scorecard and the news highlight, short
  search hint on phones up to 440 pt. Source freshness beside the score still
  waits for NXT-OBS-032.
- Checks: `npm run check` 970/970, Expo Doctor 20/20, Android production JS
  export (mock profile), verified web export, 1,224 BFF tests, CAP production
  build. Edge headless captures before/after at 390 and 1440 px, both themes:
  `.codex-artifacts/ux-consistency-20261207/`.
- Emulator (x86_64 smoke APK against BFF f54f3d3): bottom-bar tabs change
  instantly; a swipe over Özet cards stays on Özet while a tap still opens the
  card; Raporlar swipes Karar günlüğü to Günlük kuponlar; Canlı swipes Tümü
  to Seçimler without opening the match under the finger. Jinx POST actions
  need the new BFF, so they are checked in the paired smoke.
- Release COMPLETE 2026-12-07: APK `87649B7A…C520` (arm64, 39,318,196 bytes,
  private Drive, owner-installed), web `20261207T172348Z-e594777` (80/80 served
  files, Access gate 302), BFF PID 49800 from
  `C:/dev/btb-runtime/releases/mobile-ux288-e594777-cap-71b00a8`; the BFF task
  points there. Owner smoke passed on both surfaces, Jinx actions included.
  Receipts: `btb-codex/docs/evidence/mobile-ux-e594777-*.json`. Local APKs:
  only the e594777 one remains.
- Release note: the publisher refuses a BFF running from another release
  folder; after re-registering the task, stop the verified old BFF and publish
  at once with `-ExportRoot` set to the verified workspace export.


- Owner decision: C2 is now a form and league-table filter on the champion's
  decisions (BTB `BTB_C2_FORM_FILTER_V1`, TASK-0268). The single-fixture
  selection shadow card, its query, schema and BFF route are removed.
- Android and desktop web share both views, built from the same code:
  **Karar günlüğü → Araştırma → C2** lists every champion decision of the chosen
  period with its C2 verdict (Onay, Veto, Veri yok), form and average-team
  probabilities, form effect and the champion's own result, and compares
  approved and vetoed picks. The match **Seçim Laboratuvarı** shows the
  match's C2 verdicts in place of the shadow card; the retired C2 model arm is
  no longer listed. No platform exception.
- Contract `c2-verdicts.v1` from BFF routes `/v1/btb/c2/v1/window/:through/:days`
  and `/v1/btb/matches/:key/c2` (`zbet-cap/docs/mobile-bff-c2-verdicts-v1.md`).
  Mock mode shows labelled sample verdicts only.
- Checks: `npm run check` passed (typecheck, lint, 960 tests, tooling,
  brand). Chrome mock smoke passed for both views at phone and desktop widths,
  in dark and light themes, with no console errors.
- Released as one coordinated pair from the clean pushed `d23c7c2`, batch
  `client-d23c7c2d0eb44992acd3a73b4ca9f2c26894c424-B2D34125E51E-20F1850494D5`: APK
  `btb-mobile-next-d23c7c2-c2filter-arm64.apk` (`B2D34125…`, 39 285 696 bytes,
  private Drive readback verified, owner installed it), then web
  `20261205T191428Z-d23c7c2` on `app.surklase.com` (pair tree `20F18504…`, 79/79
  served files verified, Access gate 302). Both owner smoke checks passed;
  `client-release.mjs complete` returned `COMPLETE`. Receipts:
  `btb-codex/docs/evidence/c2-filter-pilot-*-2026-12-05.json`.
- Runtime: scheduler and BFF both run from
  `C:/dev/btb-runtime/releases/c2-form-filter-d23c7c2-cap-998357c` (zbet-cap
  `998357c`). Both `/health` endpoints and RB1/Toto guards passed after the
  switch and after the publication's BFF replacement.
- Only the d23c7c2 APK is kept locally; the 89e2079 APK was retired under the
  2026-10-29 retention rule. Not yet observed: an APPROVE or VETO verdict in the
  app, because capture started at 17:55Z and earlier decisions are `NO_DATA`.

## Notification review and fixes (2026-12-05, closed)

- **Pilot notification platform exception (2026-12-11).** Batch 1C sends Super, Daily Coupons and Toto result pushes via the existing Android FCM general channel (`btb_general_whistle_v1`). The same exception applies to the Batch 2 categories as the owner enables them. Web gets their history and unread state through the `Bugün neler oldu` feed in Batches 3 and 4.

- The Windows task now runs the clean pushed BFF `d4cd359` from
  `C:/dev/btb-runtime/releases/notification-outcomes-89e2079-bff-d4cd359`.
  All 16 scheduler jobs were idle at the stop. Both health endpoints passed,
  the opt-in live report carried timestamps for 14 settled Super records,
  and the installed report contract passed its compatibility check.
- The accepted pair is built from clean pushed Mobile commit `89e2079`.
  The signed ARM64 APK (`EDF08824FAE4…1FF66`, 39,267,412 bytes) was uploaded
  to the existing owner-only `BTB APK` folder. Permissions, signature, ABI
  and authenticated SHA-256 readback passed. The owner confirmed “APK installed
  properly and works.” The matching web release `20261205T132436Z-89e2079`
  (tree `18E1325DE1E2…D20CC`) then passed all 79 served-file checks, the public
  Cloudflare Access probe and both runtime health checks. The owner confirmed
  the published client in Chrome. The paired verifier returned `COMPLETE`.
  The accepted APK is retained locally. The previous `8152859` APK was
  removed locally after verifying its archived delivery and the new APK hash.
  Receipts are under `btb-codex/docs/evidence/notification-outcomes-pilot-*-2026-12-05.json`.

- Android and desktop web share the updated **Bugün neler oldu** feed. It
  uses settlement update time for the last seven publication days, shows
  revisions, and opens the coupon log on the linked publication date. It
  also adds category filters, refresh, and a distinct incomplete-data state.
  The PostgreSQL-backed Mobile BFF returned three results from the December 4
  coupons recorded on December 5. The updated feed included all three.
- The shared feed adds **Tutan** and **Yatan** across Super, Daily Coupons and
  Toto. Coupon and Toto cards expand to named matches. Toto distinguishes a
  main hit, a covered hit and a miss using recorded results. Recent Super
  decisions use the timestamp of the verified settlement capture when it
  falls today. The report date is opt-in through `X-BTB-Report-Settlements`.
- The BFF contract and feed tests cover all three result sources. Chrome
  passed expanding the Daily result list and both outcome filters on live
  PostgreSQL-backed BFF data at phone and desktop widths.
- The local web review used the verified candidate export and a read-only
  PostgreSQL snapshot. Six Super settlements carried today's timestamps.
  Archived Toto program 371 showed nine main hits, four covered hits and two
  misses. The backend source for this notification batch is `d4cd359`.
- Android consumes each notification tap once even if the listener and
  startup lookup both see it. It clears the handled Expo response. Desktop
  web uses the shared activity feed for in-app updates.
- Super push copy contains one star rating. The BFF still supplies the
  numeric rating to Android's threshold and widget. The live BFF reports
  registration and notification delivery configured. Its recent log sample
  recorded a request accepted by Firebase for two devices.
- Full Mobile and BFF gates, BFF production build, Android JS bundle and
  verified web export passed. Chrome mock smoke passed for filters and
  coupon navigation at phone and desktop widths, plus a dated archive link.
  The owner confirmed that tapping a notification works on the installed
  Android APK. The Android tap receipt records the final owner check and closes
  the notification release task.

## Jinx Gemini and Groq routing (2026-12-05, pilot BFF active)

- Local changes based on BFF `f92f3d4` and Mobile `dd80418`. Background
  analysis starts with Gemini 4 Hydrogen, followed by GPT-OSS 120B.
  Jinx'e sor answers start with GPT-OSS 120B. News and short rephrasing use
  task-specific fast models with both providers available. Each response must
  pass the feature's checks before use. Android and web share the BFF.
- Full BFF and production build, Mobile checks and Expo doctor, Android JS
  bundle, verified web export and Chrome mock AI-status smoke passed. The
  unchanged planned-start timestamp test fails on PowerShell 7.6.9 in the
  local timezone. Windows PowerShell 5.1 passed all launcher-process tests.
- The Windows User key `BTB_JINX_GROQ_API_KEY` is set. Direct Groq smoke through
  the local cascade returned HTTP 200 and validated JSON for GPT-OSS 120B,
  Qwen 3.8 27B and GPT-OSS 20B with one synthetic prompt each.
- Owner approved the BFF switch and restart. All 16 scheduler jobs were idle
  at the stop. The Windows `BTB Mobile BFF` task now starts
  `C:/dev/btb-runtime/releases/jinx-groq-bff-f92f3d4-20261205/zbet-cap`
  with Node 24.18.0. Its base is `f92f3d4` plus eight verified local runtime
  files that match BFF commit `564d001` (SHA-256 of the sorted path and file-hash list
  `64741ffe66be45e255452c1c725284b545e5b1a1e5dda8501d03f3d565432223`).
- BFF and scheduler `/health` passed after restart, including both scheduler
  producer guards and the BFF RB1 guard. Authenticated pilot Jinx'e sor replied
  `ANSWERED` with Groq `openai/gpt-oss-120b` and valid fact citations. The
  v2 AI status ledger recorded one accepted GPT-OSS 120B response. Public API
  callback returned HTTP 200, web remained behind Cloudflare Access, and all
  79 served web files matched pair `8152859`. The updated AI-status copy is
  in the local client source for a future paired release.
- Previous BFF runtime retained at
  `C:/dev/btb-runtime/releases/karne-49b9e7e-bff-f92f3d4/zbet-cap` for recovery.

## Accepted pair 8152859 (2026-12-05)

- COMPLETE: the owner replied "Installed, passed" for APK
  `0C888993…C561` (Drive file `1fJjRJXnVcvAawezOa121GAsuoAYFJ_83`) and
  "Web passed" for web release `20261205T092640Z-8152859` (tree
  `28CE0A42…1416`). Receipts:
  `btb-codex/docs/evidence/teamname-pilot-*-2026-12-05.json`.
- It supersedes 52473cd and adds only NXT-OBS-275: coupon match hero names
  shrink (15 to 11 px, `src/utils/team-name-fit.ts`) until their widest
  word fits, up to three lines; the score block floor is 72 px. Archived in
  `observation_archive/nxt-obs-275_team_name_wrap_2026-12-05.md`.
- At client acceptance, the BFF was `f92f3d4` from
  `C:/dev/btb-runtime/releases/karne-49b9e7e-bff-f92f3d4` (its zbet-mobile
  clone now at 8152859); both `/health` endpoints OK after the publish.
- Not tested in this pair: Bilyoner fill. The other hero screens (match
  detail, Super decision) were not changed; no mid-word break was observed
  there.

## Accepted pair 52473cd (2026-12-05)

- COMPLETE: the owner replied "Installed, passed" for APK
  `AF3E94BC…C703` (Drive file `1TQDo45uISdk6tH0lyXDAHldXVzljdlp_`) and
  "Web passed" for web release `20261205T085919Z-52473cd` (tree
  `C8E82047…F628`). Receipts:
  `btb-codex/docs/evidence/swipefix-pilot-*-2026-12-05.json`.
- It supersedes 7cec099 as the accepted pair and carries NXT-OBS-272, 273
  and 274 (archived in
  `observation_archive/nxt-obs-272-274_levelup_swipefix_release_2026-12-05.md`).
- Runtime: the BFF still runs `f92f3d4` from
  `C:/dev/btb-runtime/releases/karne-49b9e7e-bff-f92f3d4` (process replaced
  by the web publish; both `/health` endpoints OK, Karne series AVAILABLE).
- Platform exception kept: Android has no follow-the-finger swipe-back
  (system back gesture and back button instead); web keeps it.
- Open: NXT-OBS-275 (coupon match detail team-name wrap, cosmetic).
  Not tested in this pair: Bilyoner fill.

## Android swipe-back crash, emulator diagnosis (2026-12-05, NXT-OBS-274)

- Pair 49b9e7e (level-up batch + Karne series fix) was released: BFF
  `f92f3d4` from `C:/dev/btb-runtime/releases/karne-49b9e7e-bff-f92f3d4`
  (series built from single verified days; a whole-regime read exceeded the
  32 MiB proof budget), APK `2DF65A78…0B4D` to Drive, web
  `20261205T064827Z-49b9e7e`. The owner then reported an Android crash on
  Karne; the batch is INCOMPLETE (receipts
  `btb-codex/docs/evidence/karne-pilot-*-2026-12-05.json`).
- Diagnosis on the emulator (AVD `BTB_Mobile_API_35`, x86_64 pilot build via
  `build-pilot-apk.ps1 -Architecture x86_64`; the arm64 APK does not load
  under ARM translation): a touch that stops a scroll fling on any
  swipe-back screen throws "Manually handled gesture had not been assigned
  to any detector" (gesture-handler 3.3.0; 3.5.1 has the same code). This
  is also the f7c461d crash; the stable-callback change did not reach it.
- Fix: `Screen` enables its edge pan only off Android. Platform exception:
  Android has no follow-the-finger swipe-back; its system back gesture and
  back button remain. Web is unchanged.
- Emulator pass with the fix: 15 screens, 0 crashes (details in
  NXT-OBS-274). Not tested: Bilyoner fill. Open cosmetic finding: coupon
  match detail breaks team names mid-word.
- Owner approved commit/push and the recovery pair ("Approve both").

## App level-up batch (2026-12-05, pushed, pair pending)

- Scope: NXT-OBS-273. Owner: "uygulamayı bütünsel olarak inceleyip ... nasıl
  seviye atlatabiliriz ... en son commit push ve yayın yaparız". Review:
  [APP_LEVEL_UP_REVIEW_2026-12-05.md](APP_LEVEL_UP_REVIEW_2026-12-05.md).
  The owner picked P1, P2, P3 and D1-D3.
- Owner approved the whole chain ("Evet, hepsini yap"): commit/push, BFF
  restart, coordinated APK + web pair. Pushed on `claude/daily-coupons-flow`:
  `zbet-cap` `85b4d26`, `zbet-mobile` in the commit carrying this entry.
- BFF (`zbet-cap` `85b4d26`):
  - new `GET /btb/rebuild/v2/report/series` (`btb-rebuild-series.v1`):
    every Istanbul day since the regime's first decision with zero days
    kept, `byStar` with the mean implied probability (1/quote) of settled
    decisions, `byMarket`, the overall aggregate with its interval, and the
    cohorts;
  - `buildSeries` in `rebuild-report.js`; the provider's
    `getCohortsReport` answers it under `{ series: true }` from the same
    full read as the default report;
  - read-only, display only; `test/rebuild-report-series.test.js`.
- Client (`expo-app`), the same components on Android and web:
  - **Karne** (`/karne`): overall summary with the 95 % interval and the
    pilot caveat; the full Haftanın analizi; cumulative net curve with daily
    bars (`KarneCurve`); "Yıldız sözünü tutuyor mu?" (hit rate beside the
    odds' implied probability, no verdict under 20 settled); markets;
    30-day coupon tiers; resulted Toto programs. Figures in
    `src/utils/karne.ts` (tested).
  - **Bugün neler oldu** (`/today`): today's decisions, coupon
    publications and results, and Toto changes, newest first, from the
    queries Özet already runs (`src/utils/today-feed.ts`, tested). A bell
    in the brand bar opens it; on the web it stands in for push.
  - **Bu maçı Jinx'e sor**: match detail opens `/jinx?home=&away=` with
    five questions naming the teams (`matchQuestions`, tested).
  - Entry points: Karne beside the Karar günlüğü title, the Özet week
    card, Daha Fazla → Performans, and both pages in the Ctrl+K palette.
  - D1: every icon's `accessible={false}` became `aria-hidden` (also the
    two `Svg` roots); the web "non-boolean attribute" warning is gone.
  - D2 narrowed: mock mode deliberately keeps the RB1 report unavailable,
    so only the Karne series got sample data (`src/api/mock-karne.ts`).
  - D3: on phones Özet shows the first line of Haftanın analizi and
    "Haftanın tamamı ve Karne".
- Checks:
  - BFF `npm test` 1182/1182; a fixture series response parses with the
    client `rebuildSeriesSchema`;
  - client `npm run check` passed (typecheck, lint, 946 tests, 33 tooling,
    brand);
  - Android JS bundle (preview profile, pilot key unset): one Hermes bundle;
  - verified web export: clean, 29 files, edge mode;
  - mock web smoke: Karne (phone dark, desktop light), the feed, the bell,
    the Karar günlüğü link, the Özet teaser and the match Ask flow.
- Not covered: Karne with real data (the mock series is generated), and
  the feed's decision rows (the mock report is unavailable; covered by
  tests). The OpenAPI file does not list the window or series routes.
- Next, each behind its own approval: commit/push `zbet-cap`, `zbet-mobile`
  and the `btb-codex` receipts; a BFF restart from a new release folder
  (the series route needs it; the f7c461d web client and older APKs keep
  working); a coordinated pair carrying both this batch and the
  NXT-OBS-272 crash fix.

## Android gesture crash and Jinx design pass (2026-12-05, pushed with NXT-OBS-273)

- Pair f7c461d (owner "Evet, ikisini de yayınla"):
  - APK `87C99A92…A484` was delivered privately (Drive) and the owner
    installed it.
  - Web release `20261204T205534Z-f7c461d` is live on `app.surklase.com`.
  - The Android smoke then failed. The owner sent four screenshots of a
    crash in `react-native-gesture-handler` 3.3.0 (NXT-OBS-272).
  - The batch stays `AWAITING_BOTH_CLIENT_SMOKE` with
    `releaseComplete=false`. Receipt:
    `btb-codex/docs/evidence/jinx-analyst-pilot-SMOKE-FAILED-2026-12-04.json`.
  - Recovery is a new coordinated pair. Pair 7cec099 stays the rollback:
    APK `81A641A3…`, web `20261203T161217Z-7cec099`.
- Cause (confirmed from the RNGH 3.3.0 sources):
  1. When a ScrollView claims a touch, RNGH calls
     `cancelAllLegacyHandlers()` from `requestDisallowInterceptTouchEvent`.
  2. That cancels a handler that was `reset()` (its orchestrator is null)
     while it is still UNDETERMINED.
  3. `moveToState` then throws on
     `check(hostDetectorView != null || orchestrator != null)`.
  4. Handlers get reset when a memoized gesture is rebuilt. `Screen`'s
     edge-swipe gesture depended on the screen's new `onEdgeSwipeBack` each
     render, and `MatchPathCard`'s depended on `pickAt`, which changes with
     the data.
  5. The new Jinx polling (8 s pending reads, 60 s Canlı an) re-renders
     those screens more often, which made the crash likely.
  - Expo SDK 58 pins `~3.3.0`, and no 3.3.x patch exists, so the fix is in
    the app.
- Fix:
  - New `src/utils/use-latest-callback.ts`: a stable callback that calls the
    latest function.
  - `Screen` reads `onEdgeSwipeBack` through it, and the width through a
    shared value.
  - `MatchPathCard` reads `pickAt` through it.
  - Both gestures now keep one identity while data refreshes.
  - Guard: `src/components/gesture-identity.test.ts` fails when a memoized
    gesture depends on a `useCallback` result or an `on…` prop. It would
    have flagged both old patterns.
  - Not proven on a device. Proof needs the new APK and the owner's
    Android smoke.
- Design pass on the Jinx surfaces. Each change rests on the app's own
  rules, and each was rendered in both themes on phone and desktop web.
  - `/ai`:
    - The stacked phone layout let "Özellikler" draw over the last ledger
      row, because each column had `flex: 1` inside the scroll content.
      The columns now flex only when wide.
    - Feature counters showed raw BFF code names ("generated 8") and model
      rows showed raw outcomes ("son: TIMEOUT"). They now read in Turkish
      through `src/utils/jinx-ai-status.ts` (tested). Zeros and unknown
      names are left out.
  - Touch targets now meet the app's 44 pt `interaction.minTouchTarget`:
    - "Dayanakları gör" was 26 pt tall; hit slop fixes it.
    - "Jinx'e sor" was 40 pt.
    - The Ask chips were 36 pt.
    - The fact links were 36 pt.
  - Match detail: while live, Canlı an now sits under the coupon card,
    next to the score, instead of below the pre-match news. Maç dosyası
    stays under the news it sums up.
  - Özet on wide web: Günün özeti and Haftanın analizi are paired side by
    side, as the counts above them are, instead of two full-width cards
    with short lines.
  - Mock `NEWS` telemetry now uses the BFF's real counter names.
- Client parity: the same components run on both surfaces, with no platform
  exception.
- Checks:
  - typecheck and lint clean;
  - 936/936 tests;
  - Android JS bundle in the preview profile, with the pilot key unset for
    that process: exported, one Hermes bundle;
  - verified web export: clean, 27 files scanned, edge mode. It rewrote
    the workspace `dist-web`; the published f7c461d release is unaffected.
- Next, each behind its own approval:
  1. commit and push `zbet-mobile`, plus the uncommitted `btb-codex`
     receipts;
  2. a new coordinated APK + web pair from that commit, run from
     `jinx-analyst-bff-fb12cb0`. Its Android smoke must cover match detail
     scrolling and Maçın yolu scrubbing while Jinx cards are polling.
  - Until then, pair 7cec099 is the rollback. The f7c461d APK on the phone
    crashes.

## Jinx AI review items 1–9 (2026-12-04, BFF live, client pair pending)

- Scope: NXT-OBS-271. The owner said "ilk 9 maddeyi en iyi şekilde tamamla"
  about `JINX_AI_CAPABILITY_REVIEW_2026-12-04.md`. On the owner's "Yes,
  commit and push", both repos were committed and pushed on
  `claude/daily-coupons-flow`: `zbet-cap` `fb12cb0` (from `7f1e708`), and
  `zbet-mobile` in the commit that carries this entry (from `0946cf4`).
  Not merged to main; no pair is released.
- BFF restart (owner "restart the BFF", 2026-12-04 ~20:25Z):
  - Release folder `C:/dev/btb-runtime/releases/jinx-analyst-bff-fb12cb0`
    holds `zbet-cap` detached at `fb12cb0` (`npm ci --omit=dev`, 0
    vulnerabilities) and `zbet-mobile` on `claude/daily-coupons-flow`
    `f75564b`.
  - Sequence: scheduler idle checked; the "BTB Mobile BFF" task was
    re-registered there (`register-mobile-bff-startup.ps1 -Apply -AuthMode
    pilot`); the old node was stopped and the task started. Healthy after
    6 s, started by the task from the User env.
  - After the restart:
    - scheduler `/health` ok, with `RB1_PRODUCER_OK` and `TOTO_PRODUCER_OK`;
    - BFF `/health` ok, with `BFF_RB1_PRODUCER_OK`, `jinxModels` and
      `jinxLedgerToday`;
    - the web bundle served is unchanged (`index-6755190a…`, release
      `20261203T161217Z-7cec099`);
    - v2 ai-status returns 200 with the ledger;
    - the retired `jinx-outlook` route returns 404;
    - the weekly memo answered `pending` from facts, then
      `gemini-4-hydrogen` wrote it;
    - the ledger file `jinx-ledger.json` was written beside
      `BTB_JINX_NOTES_PATH`.
  - The in-memory per-model counters restarted at 0; Google's own daily
    quota did not. Expect some RATE_LIMITED outcomes until the Pacific
    day resets.
  - Rollback: run `register-mobile-bff-startup.ps1 -Apply -AuthMode pilot`
    from `data-quality-7cec099-bff-7f1e708`, stop the node and start the
    task.
  - The installed 7cec099 APK and web client keep working against this
    BFF. They will not show the new cards until a pair from `f75564b` is
    released.
- BFF (`zbet-cap`):
  - `gemini-cascade.js`: per-feature model orders. REPHRASE goes lite-first;
    ANALYST runs the strong models in the background. A TIMEOUT outcome
    rests a model for 10 minutes, and a model is skipped when its slice no
    longer fits in the remaining time.
  - New `jinx-validate.js`: the one shared line check.
  - New `jinx-ledger.js`: persisted Istanbul-day counts and flags. It stores
    no text.
  - `jinx-news.js`: number and name check on news bullets. Only checked
    briefs feed the PRE note and the dossier.
  - `jinx-insights.js`: Maç dosyası, Haftanın analizi, Karar incelemesi,
    Canlı an, Ask v2 tools with one previous turn, and ai-status v2.
  - `router.js`: the new routes, plus `POST /btb/jinx/v1/flags`.
  - Retired: the RB1 explainer route, `jinx-outlook.js`,
    `jinx-rb1-evidence.js`, and their tests and scripts.
- Compatibility: every BFF addition is opt-in, so the installed 7cec099 pair
  keeps parsing.

  | Addition | How a client opts in |
  | --- | --- |
  | `pending` | `X-BTB-Jinx-Pending: 1` |
  | Ask v2 | `X-BTB-Jinx-Ask: v2` |
  | ai-status v2 | `/btb/jinx/v2/ai-status` |

  Insight facts stay `{ id, text }`.
- New env vars, all optional:
  - `BTB_JINX_LEDGER_PATH`, which defaults to `jinx-ledger.json` beside
    `BTB_JINX_NOTES_PATH`;
  - `BTB_JINX_REPHRASE_MODELS` and `BTB_JINX_ANALYST_MODELS`, comma-separated
    overrides of the two orders.
  - The ledger file needs the same restart as any BFF change.
- Client (`expo-app`). The same components run on Android and web; there is
  no platform exception.
  - Schemas and API methods for the four analyst kinds, `pending` polling
    (8 s, at most 12 reads), Ask v2, ai-status v2 and flags.
  - New `JinxFlagButton` ("Bu cümle yanlış"). It sends counts only.
  - Placement:
    - Maç dosyası on match detail before kickoff;
    - Canlı an on match detail while live, read every 60 s;
    - Haftanın analizi on Özet;
    - Karar incelemesi in the KARAR section of a settled decision;
    - the 7-day ledger and the quota time-zone note on `/ai`;
    - the previous turn, "Yeni konu" and fact links that now resolve to
      real routes (`src/utils/jinx-ask.ts`) on `/jinx`.
  - Removed: the RB1 explainer client method, schema, tests,
    `rebuild-jinx.ts`, `verify-jinx-contract.ts` and the OpenAPI path. The
    deterministic `jinx-outlook.ts` stays.
- Checks:
  - BFF: `npm test` 1178/1178; `node scripts/jinx-eval.cjs` 57/57 across 9
    guardrail groups.
  - Client: `npm run check` passed (typecheck, lint, 932 tests, 33 tooling,
    brand).
  - Contract: 7 BFF responses recorded from the route test parse with the
    client schemas.
  - Mock web smoke in both themes covered Özet (weekly memo and flag), Maç
    dosyası, Canlı an, `/ai` and the Jinx'e sor follow-up.
  - Karar incelemesi was not seen in the browser: mock mode has no RB1
    decision. It is covered by typecheck and the BFF route test.
  - Verified web export (`node scripts/web.mjs export --out <scratch>`):
    clean, 27 files scanned, edge mode. `dist-web` was not touched.
  - Doctor (preview): 20/20.
  - Android JS bundle: run in the preview (mock) profile with the pilot key
    unset for that process. The User env's pilot key is refused outside the
    pilot profile, by design. Result: exported, one Hermes bundle (7 MB).
- Next, behind its own approval: a coordinated APK + web pair from
  `f75564b`. Its publisher must run from the `jinx-analyst-bff-fb12cb0`
  folder, which now hosts the BFF. After the restart, the ledger
  answers "is Jinx getting better?" (`/ai`, `jinxLedgerToday` in `/health`).

## Data-quality notices and dependency release (2026-12-03, complete)

- Scope: NXT-OBS-270 (archived in `observation_archive/cutover_2026-12-03.md`)
  and TASK-0265/0266/0267 (DONE), from `mobile cutover start` ("Approved,
  start"). NXT-OBS-269 and the DEFERRED rows stay out.
- Client: `src/utils/data-quality.ts` (+ tests) and
  `src/components/DataQualityNotice.tsx` under the hero of
  `MatchDetailView.tsx` and `CouponMatchDetailView.tsx`. Same component on
  Android and web; no platform exception. Display only, no model call.
- Dependencies: `package.json` overrides cross-spawn ^7.1.2, ws@^7 ^7.5.14,
  @expo/fingerprint > minimatch ^11.0.10. `npm audit --omit=dev` 0 (was 5);
  the 7 remaining full-audit entries are pre-existing dev-only ESLint findings.
- Pair COMPLETE: source `7cec099`, APK
  `btb-mobile-next-7cec099-data-quality-arm64.apk` SHA-256
  `81A641A3EB14A0CB1F9200C238B9F336B3B848054C38AD8A37A9585EDE136A21`
  (Drive `1CC-GVudVMeOzu22sUdMmQb8LT1mQ8TFK`), web release
  `20261203T161217Z-7cec099` (tree `2F8DFE0C…`), owner "Both passed"
  (exercised: not stated).
- Runtime: BFF `7f1e708` unchanged in code, now served from
  `C:devtb-runtime
eleasesdata-quality-7cec099-bff-7f1e708`; the
  `BTB Mobile BFF` task points there. The publisher refuses a BFF from
  another release folder, so each pair gets its own isolated checkout.
- Local APK retention: the 57266ea APK was removed; only the 7cec099 APK stays.
- Receipts: `btb-codex/docs/evidence/data-quality-pilot-*-2026-12-03.json`.

## Jinx AI and coupon detail release (2026-12-03, superseded by 7cec099)

- Scope: NXT-OBS-266 (Bilyoner link without a selection), 267 (coupon match
  detail redesign) and 268 a–g (AI waves 1–2), from `mobile cutover start`
  ("Onaylı, başla"), closed with `mobile cutover start sonlandı`. Rows
  archived in `observation_archive/cutover_2026-12-03.md`. Open: NXT-OBS-269
  (wave 3) and NXT-OBS-270 (268 h, data-quality notices).
- Owner approved every remaining gate ("ayrı onay bekleyen işlerin hepsini
  tamamlayalım"), installed the APK ("Installed") and passed both smokes
  ("Both passed"; exercised: not stated). Batch
  `client-57266ea…-DA5F66C35421-FB173C0DE8DA` COMPLETE.
- Source: zbet-mobile `57266ea`, zbet-cap `7f1e708`; both `main` branches
  fast-forwarded or merged (zbet-cap merge `e5e3eff` keeps the branch tree:
  main's 55 commits since 07af46b were cherry-picks). The BOM-titled zbet-cap
  commit was rewritten as `5d832b6` (same tree, force-with-lease).
- APK `btb-mobile-next-57266ea-jinx-ai-arm64.apk` is the sole local APK
  (39,199,976 bytes, SHA-256 `DA5F66C35421EA09DB76B34DECAF8D7C8E78F9B6FD193721B01A79234C602EDE`,
  private Drive `1ei1O_fyqD_3APlHbMS98vaaUMlRDJVvc`); the 0cb454e and the
  leftover 7ea1ee8 local APKs were removed. Web `20261203T141202Z-57266ea`
  (77 files served, Access redirects).
- BFF `7f1e708` from `C:\dev\btb-runtime\releases\jinx-ai-57266ea-bff-7f1e708`;
  the `BTB Mobile BFF` watchdog task now points there. The publisher refuses a
  BFF from another release folder, so the task was re-registered
  (`register-mobile-bff-startup.ps1 -Apply -AuthMode pilot`), the old BFF
  stopped and the task started before `PUBLISH-WEB`. RB1 OK, scheduler PID
  unchanged.
- Jinx: `BTB_JINX_INSIGHTS_ENABLED=true` and `BTB_JINX_INSIGHTS_PATH` (beside
  the notes) in User env. The cascade adds gemini-3-flash-preview,
  gemini-2.5-flash-lite and gemma-4-26b-a4b-it, strongest first; the shared
  daily cap is 500.
- Tooling fixes in this batch: `scripts/web.mjs` verifies the entry bundle
  `index.html` loads (not the first `index-*.js`); `build-pilot-apk.ps1`
  stages in `C:\btbp-<pid>` because `C:\btb-mobile-pilot-<5-digit pid>` made a
  reanimated CMake path exactly 260 characters.
- Platform exception: the Ctrl+K palette is web only; Android reaches the same
  search through Jinx'e sor (Daha Fazla). Not observed by me: the match story
  card on a finished RB1 match with a real model line.
- Receipts: `btb-codex/docs/evidence/jinx-ai-pilot-*-2026-12-03.json`.
## Super fill current-odd rule release (2026-12-02, superseded by 57266ea)

- Owner request: "güncel oran varsa doldurması lazım yoksa doldurmaması
  lazım", plus "2 tane bilyonerde aç butonu var aşağıdaki silinsin".
- Root cause: `betslip-super.js` compared the RB1 reading with
  `availability === "AVAILABLE"`, a value `getRebuildMatch` never returns
  (`ACTIVE`/`WAITING_DATA`/...), so every Super fill failed with "Bu maçta
  şu an aktif Super seçimi yok" while match detail showed SEÇİM AKTİF with a
  current odd. The unit fixture used the same invented value.
- Fix: zbet-cap `7625423` fills the latest published decision while its
  result is PENDING, only when Bilyoner's live card has that market open with
  a valid odd id and price, at that current price (new 409
  `SUPER_SELECTION_SETTLED`). zbet-mobile `7ea1ee8`: a live pending
  selection without a current open odd shows "Güncel oran yok; seçim Bilyoner
  kuponuna doldurulmaz." instead of the buttons; the duplicate bottom
  "Bilyoner'de aç" on match detail is removed. Extension unchanged.
- Owner approved commit, push, BFF restart and both deliveries ("Approve
  both"); smoke "Both passed" (exercised: not stated). Batch
  `client-7ea1ee8…-902B022AFC16-951C3FB1F326` COMPLETE.
- APK `btb-mobile-next-7ea1ee8-super-fill-odd-arm64.apk` is the sole local
  APK (49,910,102 bytes, SHA-256 `902B022AFC16425D8D32050F542F8E570FB2C8E2FA1E2AEA7DF24951EDDFEC71`,
  private Drive `1SrHbuKKdFNkqv1gJuRLgQqlbmMfSUbpA`); the d90300d local APK
  was removed. Web `20261202T134045Z-7ea1ee8` (53/53 served, Access
  redirects). BFF `7625423` from `C:\dev\btb-runtime\releases\super-fill-odd-7625423`
  (zbet-cap and zbet-mobile side by side, as the publisher requires), RB1 OK.
  Receipts: `btb-codex/docs/evidence/super-fill-odd-pilot-*-2026-12-02.json`.

## Fill, odds trend and Super fill release (2026-12-02, superseded by 7ea1ee8)

- Owner approved ("Evet, hemen yayınla", then "hepsini tamamla öyle yayına
  geç") and confirmed both smokes on the Dengeli coupon ("İkisinde de
  çalıştı"). `client-release.mjs complete` recorded `COMPLETE` for client
  `d90300d`; Super fill and the latest-odds display were not named in the
  smoke.
- APK `btb-mobile-next-d90300d-fill-odds-super-arm64.apk` is the sole local
  APK (49,910,334 bytes, SHA-256 `2E4567AFFF66210B861ACA0401842CDB3493CAEC3263D5BDCCDBB81DBB62D1FE`,
  private Drive `1QD3hqt77g1wlSSStEJ-ccF91cvhfdCtK`). The `0f7a9ea` and the
  never-accepted `cf2cea2` local APKs were removed.
- Web `20261202T095939Z-d90300d` (54 files verified, Access redirects). BFF
  `4c1c027` from `C:\dev\btb-runtime\releases\fill-odds-super-d90300d`,
  RB1 OK, extension 1.1.0 online. TASK-0264 closed. Receipts:
  `btb-codex/docs/evidence/fill-odds-super-pilot-*-2026-12-02.json`.

## Bilyoner fill follow-up batch (2026-12-02, build notes)

- The cf2cea2 Android smoke failed (receipt
  `bilyoner-inapp-pilot-SMOKE-FAILED-2026-12-02.json`): cookie notice under
  the navigation bar, one leg not added, no signed-out warning. Fixed in
  `19eccb3` (bottom inset, settle + single guarded retry, end-of-fill sign-in
  check).
- Owner requests 2026-12-02, same batch:
  - Every open Daily Coupon card offers the fill (Özet, Karar günlüğü,
    coupon match detail).
  - A coupon match in play shows the live mark instead of the waiting clock.
  - Shared Bilyoner button in the theme turquoise (`colors.teal`).
  - Daily Coupons latest odds: until a coupon's first kickoff each leg shows
    its published price and, once Bilyoner's price moved, the latest price
    with an up/down arrow; the total too. BFF
    `GET /v1/btb/daily-coupons/v2/latest-odds` (`daily-coupon-latest-odds.v1`)
    reads Bilyoner's pre-match match card through the shared helper, matched
    by the leg's odd id, cached two minutes per match; display only.
  - Super fill: match detail shows "Bilyoner'de doldur" beside "Bilyoner'de
    aç" while the Super selection is playable. BFF
    `GET /v1/btb/betslip-legs/super/:key` and `POST /btb/betslip-fills
    {matchKey}` take the current RB1 decision's market and its odd id from
    Bilyoner's own live match card, parsed by RB1's quote parser (verified on
    two live matches 2026-12-02: ids equal the live page's). Android fills in
    the app; web through the extension (v1.1.0 opens the live card).

## Android in-app Bilyoner fill release (2026-12-01, awaiting both smokes)

- Owner approved commit/push and the coordinated release ("Hepsini yap").
  Batch `client-cf2cea262973427f26b85aff36fd3af9c9254fc8-B1A6C9D1FF3E-4C880EDC17F2`:
  APK `btb-mobile-next-cf2cea2-bilyoner-inapp-arm64.apk` (49,899,986 bytes,
  SHA-256 `B1A6C9D1FF3EA97CEF8EE97BCBE4B364A8D3577BA3E391211A9ACA11E36E5061`,
  private Drive `1zoOKLH8xYEsgsfeXfhukMy0RKjk6iaCS`) installed by the owner;
  web `20261201T201150Z-cf2cea2` published (54 files verified, Access
  redirects); BFF `e9a0e55` from `C:\dev\btb-runtime\releases\bilyoner-inapp-cf2cea2`,
  RB1 OK, extension online. Status `AWAITING_BOTH_CLIENT_SMOKE`.
- Not smoked: every coupon of 2026-12-01 had already started. TASK-0264 holds
  the smokes for 2026-12-02 after the 11:00 bulletin (in-app sign-in and fill
  on Android, fill on web). The `0f7a9ea` local APK stays until then.
- Receipts so far: `btb-codex/docs/evidence/bilyoner-inapp-pilot-*-2026-12-01.json`.

## Android in-app Bilyoner fill (2026-12-01, build notes)

- Owner asked whether Android can fill without the computer ("Evet, dene").
  Bilyoner's own Android app has no public betslip link (its App Links only
  open pages), so Android gets an in-app Bilyoner screen instead:
  `app/bilyoner-fill.tsx` opens bilyoner.com in `react-native-webview` (new
  native dependency), the owner signs in there once, and
  `src/external/bilyoner-fill-script.ts` fills the mobile betslip by odd id.
  Platform exception: Android's main "Bilyoner'de doldur" opens this screen
  and "Bilgisayardaki Chrome'a doldur" keeps the extension path; web keeps
  the extension only. Only `*.bilyoner.com` https pages stay inside the
  screen; other links open in the system browser. Nothing plays.
- BFF: `GET /v1/btb/betslip-legs/:tier` (`betslip-legs.v1`, scope
  `mobile.betslip.fill`) serves the open coupon's odd ids to the app.
- Verified: script run on bilyoner.com's mobile site signed out (cleared two
  old selections, added a leg, flagged a moved price, reported a missing odd,
  refused the play button); unit/static tests. Unknown until a device build:
  whether Bilyoner accepts sign-in inside an Android WebView.

## Bilyoner'de doldur release (2026-12-01, complete)

- Owner approved the coordinated release ("Yayına onay ver") and confirmed
  both smokes ("her ikisindende denedim ve doldurdu"): today's Banko coupon
  filled the signed-in Bilyoner betslip from Android and from web, with both
  moved prices shown. `client-release.mjs complete` recorded `COMPLETE` for
  client `0f7a9ea`.
- APK `btb-mobile-next-0f7a9ea-betslip-fill-arm64.apk` is the sole local APK:
  49,596,145 bytes, SHA-256
  `119B70DCB63D72E10520B43901943671AA6E9C75041A14FDA279E513F625D45D`, private
  Drive file `1zxuW-PQw8MxkwEM4rW08pPpaz69H-7IS` (readback verified). The
  `e922765` local APK was removed after both smokes.
- Web `20261201T190355Z-0f7a9ea` served 54 verified files, zero mismatches;
  paired tree `FF9FAD424AE838F3BD7948D836D95A6BAB76FD2EC97E2D392CF0B0095F900858`.
  Access still redirects unauthenticated requests.
- BFF `b8144eb` runs from `C:\dev\btb-runtime\releases\betslip-fill-0f7a9ea`
  (task "BTB Mobile BFF" repointed there), `BFF_RB1_PRODUCER_OK`, scheduler
  PID unchanged. `BTB_BETSLIP_AGENT_TOKEN_SHA256` is set in User scope; the
  owner's unpacked extension is installed and online. Receipts:
  `btb-codex/docs/evidence/betslip-fill-pilot-*-2026-12-01.json` (the STATUS
  receipt corrects the rollout receipt's idle count).
- Previous pair: `e922765` (web `20261201T183219Z-e922765`, BFF `ec8ce78`).

## Bilyoner'de doldur, phase 1 build notes (2026-12-01)

- Owner decision 2026-12-01: fill the owner's Bilyoner betslip from the app
  first; playing ("Oyna") is phase 2 with its own approval, limits and
  confirmation. Nothing in this batch plays a coupon.
- Client: Özet · Günlük kuponlar shows "Bilyoner'de doldur" on today's open
  coupon until its first kickoff (`BetslipFillPanel`, `betslip-fill-view`,
  contract `betslip-fill.v1`). Same code on Android and web. Platform note:
  on Android the betslip is filled in desktop Chrome on the BFF computer, not
  in the Bilyoner Android app.
- BFF (`zbet-cap`): `srv/mobile-bff/betslip-fill.js`, `fillTier` in
  `daily-coupons.js`, scope `mobile.betslip.fill`; on only when
  `BTB_BETSLIP_AGENT_TOKEN_SHA256` is set. Extension and setup:
  `btb-codex/tools/bilyoner-fill/README.md`.
- Verified locally: BFF and app tests, lint, type check, extension guard,
  mock web preview end to end, and the page script on bilyoner.com signed out
  (clear, add three odds, odds change, not found, play button refused).
  Not done: token creation, extension install, BFF restart, signed-in owner
  smoke, web publication and APK pair; each keeps its own gate. Pushed with
  owner approval on `claude/daily-coupons-flow` (BFF `b8144eb`).

## Daily Coupon match detail release (2026-12-01, complete)

- Client e922765 is live on the owner-only web pilot as
  `20261201T183219Z-e922765`. BFF ec8ce78 is serving from the verified
  isolated release checkout at
  `C:/dev/btb-runtime/releases/coupon-detail-e922765/zbet-cap`.
- Today’s and archived coupon picks open the new match detail. Full match
  stats chart first-half, second-half and overall pressure. Match agenda
  accepts summary bullets up to the BFF’s 320-character limit and gives
  distinct empty and failed scan states.
- The signed ARM64 APK has 49,581,861 bytes and SHA-256
  `73DCB61F5E5285D63E24197421EC3F108A93C6791D004F85440A2400F5FE3446`.
  Private Drive file `1uk-7_0Pm8mK8Ubkj9PhO8gu6mRTLn1Nx` passed SHA-256
  readback. The owner confirmed Android with “apk sorunsuz çalıştı”.
  Exercised screens were not stated.
- Paired web tree SHA-256 is
  `EEF2B8CA7A2896CDB5A44677C63CD0B1C1D49D191A940E981BB95619BB76F39D`.
  The running BFF served all 54 checked files with zero mismatches.
  Cloudflare Access redirected unauthenticated requests. The scheduler
  reported all 16 jobs idle immediately before the BFF restart. Scheduler
  and local and public BFF health checks passed afterward.
- The owner confirmed desktop web with “web sürümü sorunsuz”. Exercised
  screens were not stated. The coordinated release verifier recorded
  `COMPLETE` after checking the matching APK and live web release. A
  final readback checked 54 served files with zero mismatches.
- The e922765 APK is the retained local version in the release checkout
  under `zbet-mobile/expo-app/.codex-artifacts`. The superseded 37ecfdb
  local APK was removed after acceptance. Its previous web release, private
  Drive copy and receipts are retained.
- Receipts are under
  `btb-codex/docs/evidence/coupon-match-pilot-*-2026-12-01.json`.

## Selection Lab release (2026-12-01, complete)

- The owner confirmed the Android app and published web app worked. The
  release verifier recorded `COMPLETE` for client `37ecfdb`.
- On Android and desktop web, the match page opens Selection Lab collapsed.
  The same panel expands to show the comparison and, when available, the
  owner-only experimental forecast. The cards stack on narrower screens.
- `btb-mobile-next-37ecfdb-selection-lab-arm64.apk` was the accepted APK for that release.
  The signed ARM64 file is 49,571,593 bytes with SHA-256
  `B1331EA88C8B5A1B014A1AC35730A5C4C23AC41A27A5AF26A117CFA5F9AA8D13`.
  Private Drive file `1HlI7D2c2dO813jap7RDJhEIJUc8T6sts` passed SHA-256 readback.
- Web `20261201T133155Z-37ecfdb` served 54 verified files with zero mismatches.
  The paired web tree SHA-256 is
  `34C4CECB49C3BF6B10E251BFD1E8CA168BAFC0649B7FB2FA7A531D72B81D9E6D`.
  Cloudflare Access redirected unauthenticated requests.
- The BFF serves `a21efd4` with the Windows launcher fix now pushed as
  `d6df945`. The launcher reloads the shadow directory from User scope.
  The publication restarted only the BFF. Both health checks passed and the
  BFF reported `BFF_RB1_PRODUCER_OK`.
  The shadow route returned 401 without credentials and 200 with
  `NO_SHADOW_CAPTURE` for the owner. TASK-0262 tracks the first eligible
  C2 forecast. C3 awaits reviewed uncertainty bounds.
- The previous pair is `81d603e`. Its web release, private Drive copy and
  receipts remain available. Its local APK was removed after both checks
  passed. `btb-codex` commit `cc545fd` contains the new batch receipts under
  `docs/evidence/selection-lab-pilot-*-2026-12-01.json`.

## Current state (2026-11-26, after the PostgreSQL switch)

- Backend: the Mobile BFF reads PostgreSQL since 12:12 Istanbul on 2026-11-26
  (`BTB_MOBILE_DATA_SOURCE=postgres`, schema `prod`); SAP is frozen with its
  writer jobs held and stays a rollback until 2026-12-04
  (`btb-codex/docs/PG_CUTOVER_RUNBOOK.md`).
- The 2026-11-30 10:49Z publication replaced the Mobile BFF (PID 27212 to
  37720) through its task. It served zbet-cap `3046bae` (= `main` `bd34e07`), with
  `/v1/client-errors`, the `/health` `clientErrors` counters and the
  `rb1Producer` check (`BFF_RB1_PRODUCER_OK`, F94E060C). Ports 4004 and 4011
  answered 200, and both RB1 guards were healthy.
- The 2026-11-30 accepted pair was `81d603e`: client error reporting on Android
  and web (unhandled errors, promise rejections and render errors, all
  redacted; a root error screen with retry), on top of `6e30ff0`. Both owner
  checks passed ("Both work") and the verifier recorded `COMPLETE`. No
  platform exception: each surface reports the same three kinds through its own
  hooks.
  - `btb-mobile-next-81d603e-telemetry-arm64.apk` was 49,562,209 bytes with
    SHA-256 `5E8C6DB3E69C…A1C7`. The owner-only Drive
    file `1tSPbJ-PAtq-y3P22YnYSDoA8ruD8JKA0` passed SHA-256 readback.
  - Web release `20261130T104800Z-81d603e` served 54 verified files with zero
    mismatches. Cloudflare Access redirected unauthenticated requests.
  - The durable receipts for batch `client-81d603e…-5E8C6DB3E69C-A8264CAE8E2C`
    are in `btb-codex/docs/evidence/client-error-telemetry-*-2026-11-30.json`,
    from APPROVAL to LOCAL-APK-RETENTION. The owner did not name individual
    flows.
  - Resolved 2026-11-30: three planned BFF restarts (2026-11-29 20:51Z,
    2026-11-30 10:49Z and 11:49Z) each sent a false watchdog alert. The agent
    shell wrote its planned-start marker under `BTB Backend\runtime`, where the
    Windows task never saw it. Markers now live under `BTB Mobile Next\runtime`
    (zbet-cap `26f3d46`; lesson KB-TOOL-011). The watchdog trace confirmed the
    task sees them.
  - `6e30ff0` is the previous accepted pair (decision log, splash and Android
    widgets). Its web release, receipts and Drive copy
    `19mqKz1DmftqmGz6Wcni-6_bH8pZ5DApj` are retained. Its local APK
    (`B2EC7F6C…01A83`) was removed after `81d603e` passed.
  - `a848861` is the pair before that. Its web release and private Drive
    copy are retained. Its local APK was removed after `6e30ff0` passed.
  - Previous pair `4d6d757` completed on 2026-11-27. Its web release,
    receipts and private Drive copy are retained. Its local APK was removed
    after `a848861` passed acceptance.
  - Previous: `02859c1` (Toto settled from live finals), COMPLETE, receipts
    btb-codex `47cf86d`; its local APK was deleted under the retention rule,
    its web release folder remains.
  - Pair `1c42954` ("Bitti · geçici" wording) was published but failed the
    owner smoke; it is superseded and its APK deleted.
  - Before that: `03ceb65` (Lig sıralaması, Jinx article summaries, Expo
    57.0.34), COMPLETE, receipts btb-codex `5ee9ea5`. Its local APK was
    deleted under the retention rule.
  - Earlier: `215f880`. Its local APK was deleted under the retention
    rule; its receipts and Drive copy remain.
- Earlier the same day: `215f880` (Jinx notes), `d085f5d` (PostgreSQL switch
  pair) and `65712c4` (shared Rapor ayrıntısı and the Jinx Maç gündemi news
  brief), all COMPLETE.
- Jinx features, display only, on a free-tier Gemini cascade shared by every
  Jinx feature (daily cap `BTB_JINX_DAILY_CALLS`, default 150; the local count
  restarts with the BFF, while Google's own count does not):
  - Maç gündemi: Google News plus Bing title matching, with article text.
    Generated once per match (see the section below).
  - Jinx notu in the Jinx card: PRE / DECISION / POST, stored, at most one
    generated per read.
  - Mascot Günlük yorum: the body comes from a neutral line pool
    (`/btb/jinx/daily-lines`), never the net; the report wording is the fallback.
- Not yet observed live: the first generated Jinx note or mascot line. Google
  returned 503 (overload) at 17:00 on 11-26. Tracked in TASK-0224's
  first-night gate.
- Branches: the release commits are on `claude/daily-coupons-flow` in
  zbet-mobile and zbet-cap. zbet-cap `main` matches that branch (2026-11-29);
  zbet-mobile `master` was at `d701bce` when the owner confirmed `6e30ff0`.

## Android home-screen widgets (2026-11-30, released in `6e30ff0`)

Owner screenshots showed the launcher icon's navy rectangle in both widgets.
Both now draw the transparent compact shield directly in the RemoteViews
layout, including launcher previews. BTB Performans aligns both metrics,
shows Toto coverage as a fraction and keeps the period readable at shorter
sizes. The outcome bar includes pending decisions in the neutral track.
BTB Bildirimleri labels the three destinations Canlı, Super and Toto and
highlights the destination of the displayed notification. The links retain
48 dp targets. The widget theme still follows the app palette.

Android 15 RemoteViews rendering covered 220 and 300 dp in both palettes,
including negative and positive net outcomes, pending, empty data, a Toto
notification and a rated Super notification. This is an Android home-screen
surface. The changes shipped in the same batch as their web companion and
the splash changes from `30bd144`.

## Launch branding follow-up (2026-11-30, `30bd144`)

Owner review found that the opening still showed the illustrated crest and its
original football landing. The Android system splash and the shared in-app
launch now centre the compact BTB shield in a 144 dp frame on the brand navy. The ball
and its landing coordinates come from that shield, and the mint ripple follows
the landing. The BTB wordmark sits underneath and the app fades in from the same
background. The native splash hands off after the app shield can paint. The
normal animation starts at that hand-off, with the existing bounded hold and
a static fallback if the shield stalls. The web shell paints the navy before
JavaScript loads. Reduced motion shows a still lockup, and the web intro plays
once per tab.

The full check passed (893 app tests and 33 tooling tests). The mock and edge
web exports passed. Chromium verified the centred shield,
ball alignment, slow-start message, reduced motion and no replay on reload
across four desktop and compact cases. An Android 15 emulator at 320 dp ran
the local x86_64 preview APK through cold starts in both motion modes. The
normal-motion recording shows the Android shield, the falling ball and the
settled wordmark in order. The reduced-motion recording shows the still
shield and wordmark. The example-data preview used port 4214. The `63bd2b1`
delivery was superseded by `6e30ff0`, which includes this correction. The
earlier web export remained unpublished; its private delivery receipt and
Drive copy are retained.

## Decision log report follow-up (2026-11-29, local candidate)

The report now opens from a collapsed card between the summary and the records
in Araştırma, Şampiyon and Günlük kupon. Net etki draws signed bars around zero.
Sonuç sayısı draws blue bars proportional to settled results. Open records are
shown separately. Market order follows the selected measure and the natural order
of stars and coupon tiers is preserved. The compact controls wrap within their
container and the report sections stack on narrow screens.

The full check passed (893 app tests and 33 tooling tests). Chromium verified
the two distinct charts, keyboard activation and report placement at 1440 and
320 px. It also verified that a refresh with 120 decisions retained the open
report and selected measure, and checked report placement in Günlük kupon and
Şampiyon. In the Android development client at 320 dp and normal text size,
the C1 report appeared ahead of the first card and tapping Sonuç sayısı changed
the legend and bars. The example-data web and Android preview exports passed.

This follow-up builds on `1ccd8f9`. The example-data web preview used port
4213. These changes shipped in the accepted `6e30ff0` pair.

## Final UX review (2026-11-29, released in `6e30ff0`)

The latest candidate scores 9.1/10 using the six weighted dimensions in
[the principal UX review](PRINCIPAL_UX_REVIEW_2026-10-28.md). The component
scores are 9.5 for hierarchy, 9.2 for navigation, 8.9 for data context,
8.8 for recovery, 8.9 for accessibility and 9.0 for personalisation.
These are expert scores based on the reviewed scenarios. First-use task
completion with new users remains to be measured.

The short opening Jinx bubble covered Super, Toto and Settings headings on
compact web. The greeting is now confined to Overview on compact screens
with enough effective width, and remains available across wide screens.
The mascot and its quick menu retain their original routes. Chromium found
no heading overlap across five tabs at 320, 390, 768 and 1440 px. At 320 px
Space opened the Jinx menu and the Toto coverage disclosure opened. The
120-decision fixture still narrowed with Super search, preserved the query
after returning from detail and retained the chosen sort. Android 15 at
320 dp and 200% text showed the Super heading and the Jinx control without
the greeting. The full check passed with 892 app and 33 tooling tests.
Mock web, verified edge web and Android preview exports all passed.

The reviewed candidate was included in the accepted `6e30ff0` pair.

## Palette across client screens (2026-11-29, released in `6e30ff0`)

Chromium checked Canlı, match detail, Super with a populated fixture, Toto
programs and Toto program detail at 390 and 1440 px in both themes. The 20
first viewports had no horizontal overflow and no text contrast flags among
the sampled visible labels with a solid computed background. This is a
sample-data screen review. The local edge-mode web export passed build and
readback checks alongside the existing verified mock and Android bundles.
Android 15 at 320 dp rendered all five routes in the light theme. After
changing the theme through Görünüm, match detail and Toto program detail
rendered against the exact navy background.

## Shield palette and Jinx (2026-11-29, released in `6e30ff0`)

The compact shield supplies the navy, sky blue, mint and ice tones used by
the shared web and Android palette. Dark mode uses navy surfaces and light
mode uses cool white cards over a pale blue page. Primary actions use mint
or its deeper light-mode shade. Blue identifies analytical controls and Jinx
comments. Warning, loss and live retain their semantic colour and label.
Android widget colours follow the app palette and were compiled with AAPT2.

The football, headphones and smile are drawn by the same Jinx avatar in the
floating guide, match comments, Overview, settings and empty states. Its
open, half and closed eyes share a silhouette. Motion preferences, sleep
and reduced-motion policy stay with the existing animator. The motion choices
stack at very large text sizes so their labels can stay whole. Chromium
checked both app themes at 390 and 1440 px, unique gradients when static and
moving portraits appear together, and all three frames in the running blink.
The Android 15 emulator rendered the shared portrait and changed from navy
to the exact light-blue background using the Görünüm switch. The lowest
tested body and secondary text ratios were 11.12:1 and 7.13:1 in dark mode,
and 14.14:1 and 6.39:1 in light mode. All 924 tests, the verified mock web
export and the Android preview bundle passed.

## Section and filter icons (2026-11-29, released in `6e30ff0`)

The navigation linework now also identifies match detail shortcuts, the
main Özet sections, and Canlı filter and reset controls. Super uses the
same star and sorting icons in the filter menu headings. The shortcut icons
appear both in the section list and in the pinned row. The text labels and
44 px shortcut targets still carry the action. In Özet the heading and its
action stack when large system text leaves too little room side by side.

Chromium checked the 320 px dark and 1440 px light layouts, seven visible
match shortcuts, a jump to Saha, the Overview section icons, and Canlı
reset returning focus to Filtreler. Super's sort selection remained checked
when its menu reopened. The Android 15 emulator at 320 dp and 200% text
showed the stacked Özet heading and history action. It also expanded the
match shortcuts and opened Maçın yolu. At standard text size it opened Canlı
filters, applied Tahminsizler dahil and cleared it with Sıfırla. All 921 tests,
the verified mock web export and the Android preview bundle passed.

## Compact brand and navigation icons (2026-11-29, released in `6e30ff0`)

The compact shield in `assets/brand/btb-compact.svg` keeps the rise line and
football. Web and Android use its raster export in the header and sign-in.
Web uses it for the favicon, and Android has padded colour and monochrome
launcher layers. That batch retained the illustrated crest at launch. The
Android notification vector uses the compact shield outline and rise line.

Özet, Canlı, Super, Toto and Daha Fazla use the same 24 px or dp linework.
The live icon uses a broadcast signal. The controls retain their accessible
names, selected states and hit areas. Chromium checked navigation in both
themes at 320 and 1440 px. The Android 15 emulator verified the five labels
and selected states at 320 dp and 200% text. The logo comparison used 16,
24, 32 and 40 px in both themes, plus circular and rounded launcher masks.
The web export includes 16, 32 and 48 px favicon entries. Android prebuild
generated both adaptive layers at all five densities, and AAPT2 compiled the
notification vector. The launcher resources shipped in `6e30ff0`.

## Super decision search (2026-11-29, released in `6e30ff0`)

Şampiyon now searches the loaded decisions in the selected period by team
or league on web and Android. Turkish letter variants and punctuation between
team names match the same record. Team names marked unverified are excluded
from the index. Search combines with the star and pending filters and keeps
the chosen sort. Clearing it preserves those filters and returns focus to
the search field. The report totals still describe the selected period and
star scope. A partial report identifies days it could not load.

Chromium at 320 and 1440 px used a local fixture with 120 decisions. It checked
two team results, one with Bekliyor, the empty result, clear by button and
Escape, and retaining a league query on return from a decision detail.
On the Android 15 emulator at 320 dp and 200% text, the fixed toolbar originally
pushed search out of reach. At large font scales the controls now scroll with
the list. The same fixture confirmed two team results, one after tapping
Bekliyor, and one for a league query after clearing the input. `npm run check` passed
with 888 app and 33 tooling tests, along with a verified mock web export and
an Android preview bundle.

## Özet UX review (2026-11-28, local candidate)

The owner-supplied desktop screen scored 7.2/10 in a visual review. The shared
client names the active selection count separately from the star filter,
labels the coupon history destination and shows live coupon progress using
match observations and confirmed results. Wide web reuses the measured column
layout and shows a focus ring on the count tiles and section actions. Android
keeps the single-column order and coupon selector.

Typecheck, lint and 881 tests passed. The verified sample-data web export
was checked at 320, 390, 768, 1536 and 2560 px in Chromium. Keyboard activation
opened coupon history and filtered live selections. Selecting another coupon
exposed its rows while hiding the previous card from focus. The Android
sample-data bundle exported. On the Android 15 development emulator, tapping
Dengeli showed its match rows, and Kupon geçmişi opened Karar günlüğü. The main
labels and actions remained legible at 130% system text size.

The second pass labels the Jinx figure as a hypothetical net and explains the
first-quote, one-unit-per-recommendation calculation in the card and its
accessible label. The populated card was checked with a synthetic report in
local Chromium, and the regular Android mock still covers the unavailable
report state. The shared web radio control has one Tab stop and supports
arrow keys, Home, End and Space. Selecting a coupon switches its checked state,
card and accessibility visibility together. On the Android 15 emulator,
TalkBack touch exploration focused Dengeli, double-tap opened it, and focus
reached its Lech Poznan match row. Typecheck, lint, all 881 tests, mock web
export and Android bundle passed again.

Review the previews with a first-time user. Observe how quickly they can open
active selections, identify an in-progress coupon and find past coupon results.
The candidate is local and the accepted pair above remains the release baseline.

## Canlı UX review (2026-11-28, local candidate)

The sample-data desktop and Android layouts scored 7.3/10 in the first review.
Canlı, Tümü and Seçimler now share one control. The star threshold is a
separate control in Seçimler, and Tahminsizler dahil identifies which matches
the extra toggle adds. The search field takes the full row on narrower or
large-text layouts. An empty search offers a matching view while preserving
the query, and inactive native pages stay out of accessibility navigation.
The split desktop detail and the Android match route still use the same match.
On Android 15, tapping Seçimler directly opened its list and selecting 4+
updated its count. With the keyboard open, an Inter Turku search in Tümü
reached the live result in one tap and opened the correct match detail.
Chromium verified the same search path, keyboard scope changes, and five
widths from 320 to 2560 px. The mock web export, Android bundle and 882 tests
passed. The candidate remains local.
The card review added natural wrapping for full club and league names and
market text. It decodes the sample `Ms2/AltÜst25` into the
away-win and 2.5-goal terms and explicitly marks the unspecified side of the
total. The stored market identifier still drives the quote and selection.
At small effective widths the selected view's count moves below the controls.
Chromium checked five widths from 320 to 2560 px with aligned 4–3 scores,
separate prices and no clipping of the sample club, league or market. Android
15 showed the same example at 320 dp with 130% text, including the full
Seçimler label. The card pass scored 8.6/10.

The compact-toolbar pass kept search in place and moved secondary controls
behind an accessible disclosure. The selected star threshold remains in the
result count, and an indicator reports when score-only matches are included.
The ambient Live greeting is suppressed on narrow screens; Jinx's menu
remains accessible. In the same sample, the first card began 60 px higher in
Chromium at 320 px and 64 dp higher on Android at 320 dp with 130% text.
Chromium verified keyboard disclosure and both filter options. Android
verified applying the score-only option and closing the panel. Typecheck,
lint, 883 tests, mock web export and Android bundle passed. The local
design score is 9.0/10 pending user testing with a real match list.

## Super UX and shared visual review (2026-11-28, local candidate)

Super scored 7.5/10 in the sample-data review and 8.5/10 after the changes.
The three views use Şampiyon, Günlük kupon and Araştırma. The old C1–C3 links
still open the right rule. Each web tab is linked to its panel and the group
uses one Tab stop with arrow-key and Home/End navigation. The tabs and the
result filters in the two secondary views wrap on narrow or large-text
screens. Getiri oranı labels the same metric across all three views. On
Şampiyon, an unpublished report explains the state and the user can scroll
to Yenile. Overview counter labels wrap at large text sizes.

Retain Manrope for labels and body copy and Barlow Condensed for figures.
The measured minimum body text contrast is 11.73:1 in dark and 12.72:1 in
light. Secondary text measured 7.56:1 and 6.03:1. Empty rating stars now use
an outline and reach 3.12:1 and 3.16:1 across the tested card surfaces.
The brand check passed for the original mark and Android adaptive foreground.
The mark is recognizable next to the BTB wordmark. Its ornament is harder
to distinguish at app-header sizes. Keep the mark for this pass.

Chromium checked 260 and 320 px layouts, the old C2 link at 390 px, the
populated report in the light theme at 1536 px and the retry action in a
short window. Android 15 at 320 dp and 130% system text showed intact tab
and C1 result labels, and scrolling reached the retry action. The web and
Android mock exports passed, along with typecheck, lint, 883 app tests, 33
tooling tests and the brand check. The score is a design review. First-use
tasks with real, densely populated lists still need user testing.

## Spor Toto UX review (2026-11-28, local candidate)

The program list scored 7.1/10 in the sample review and 8.6/10 after the
changes. Program detail moved from 7.4/10 to 8.7/10. History cards give Ana
isabet and Toplam kapsama their own values, and Teorik ikramiye has a row
below both. The detail explains the payout assumption and provides a
disclosure that defines both hit counts. If an older record lacks prize
currency, the UI preserves the amount and labels the missing unit.

The program summary keeps the stored counts. The match list displays the
distribution for the listed matches. The preview program shows 8 main hits
and 10 total coverage for the program, and 1 main hit and 2 extra coverage
hits in the three match rows. List status filters wrap. On narrow layouts
and at larger text sizes, the match rows give the club names room and show
the status alongside the existing 1/X/2 cells.

Chromium checked 280, 320, 390, 1200 and 1536 px across both themes. Enter
opened a focused history card and toggled the definitions. The coverage
filter, match rows, desktop grid and missing-program state worked. Local
synthetic fixtures exercised the five status choices at 280 px and the
active and waiting pages. Android 15 at 320 dp and 130% system text showed
the complete history card and match names. Touch opened the program, the
definitions and a match row. Mock web and Android exports, typecheck, lint,
884 app tests, 33 tooling tests and the brand check passed. The scores are
design reviews with example data. Real use with full program lists remains
to be tested. The changes are local.

## Daha Fazla UX review (2026-11-28, local candidate)

The settings screen moved from 7.0/10 to 8.7/10 in the sample review. Theme
and list density are under Görünüm. Android notifications and system
permissions have their own section. Jinx has separate switches for the
character and unsolicited tips, plus a keyboard-operable movement selector.
Wide web shows everyday preferences and screen layouts side by side.
On Android at 320 dp and 130% system text, decorative row icons yield space
to the settings labels.

The entire switch row is interactive. At 320 px in Chromium the theme row
starts at 187 px, compared with 297 px before this change, and the switch
target is 85 px high compared with 20 px. A layout reset explains what it
restored and offers an undo for that surface. Undo restores both the saved
order and the open or closed panel states. Resetting another surface keeps
the first undo available. The Jinx tip now distinguishes a reset from undo.

Chromium checked 280, 320 and 1536 px, theme reload, list density, Jinx
settings, and independent reset and undo for two seeded layouts. The Sapma
bantları action opened /adaptations with Enter. Android touch verified
the settings layout and selecting a 4-star notification threshold in the
development emulator. Mock web and Android exports, typecheck, lint, 884
app tests, 33 tooling tests and the brand check passed. The score reflects
local review. Live notification registration and user testing remain
outside the verified scenarios.

## Uyarlamalar UX review (2026-11-28, local candidate)

Sapma bantları moved from 6.8/10 to 8.8/10 in the local review. The list
shows saved counters and activity badges together. Each editable band opens
its own form. Invalid pasted values stay visible for correction. The form
explains when an activity change takes effect, prevents disabling the last
active band, and keeps draft values on failure for a retry. Saving one band
keeps the other open drafts. After save, focus returns to that band's edit
action, and the history shows both the old and new values. On desktop the
history sits beside the list. Android shows the same saved values and a
short message that editing is available on web.

Chromium verified 280, 320 and 1536 px, activity choices in the form,
invalid input, save, cancel, keyboard focus, and another row's draft after
save. Isolated mock responses covered read-only data, a missing counter,
the last active band and a failed request followed by a successful retry.
Android 15 at 320 dp and 130% system text showed the read-only screen, all
five bands and the empty history state. Web and Android mock exports,
typecheck, lint, 884 app tests, 33 tooling tests and the brand check passed.
The score comes from design review with sample data. All checks ran locally.

## Canlı match detail and filter review (2026-11-28, local candidate)

Match detail moved from 7.6/10 to 8.9/10 in the sample UX review. Bölümlere git
now sits immediately below the score and selection. At 320 px in Chromium,
the entrance starts at y=448. The previous shortcut row started at y=2036.
The expanded list wraps all shortcuts with 44 px targets. Selecting a
shortcut scrolls to the module and transfers web keyboard focus. The pinned
shortcuts remain available while scrolling. Selection and rate content
stack when the effective width is small. Android 15 at 320 dp and 130%
text showed both full club names and the full market selection. A few words
still break inside long club names at that scale.

The Canlı toolbar labels the filter button and counts settings that differ
from the defaults. Sıfırla clears the extras while keeping search and scope.
The result count also identifies when matches without predictions are
included. Shared filter chips show a check on the selected value and a web
focus outline. The star and coupon-type menus open with focus on the selected
choice and support arrow keys, Home, End and Space on web. Super names the
star threshold in words. Toto announces program and match counts by name.

Chromium checked match detail at 320 and 1536 px, the long-name sample at
320 px, Canlı filter reset with an active search, Super star and period
selection, the daily coupon type menu, and Toto at 280 px. On Android the
section list opened at large text size, and tapping its pinned shortcut
reached Maçın yolu. Web and Android mock exports, typecheck, lint, 884 app
tests, 33 tooling tests and the brand check passed. The changes are local.

## Super decision detail review (2026-11-29, local candidate)

The sample UX review moved from 7.5/10 to 9.0/10. The decision ticket now gives
the frozen score and quote their own labeled fields. The decision result and
match status have separate headings. The result shows hypothetical units when
the report provides them. When the match feed has no record, a final score in
the report is shown with its provenance if the decision revision and result
agree. The archived decision remains visible in Maç boyunca öneriler even when
the match history is empty, and the selected row is labeled Bu karar.

The ticket has one match detail action. The section shortcuts appear directly
under the ticket, with a disclosure on narrow screens. They follow the user's
module order, open the target if collapsed, and move web keyboard focus to it.
An unavailable report offers a retry and a return to Karar günlüğü.

Chromium checked 320, 390 and 1536 px across both themes using local fixtures,
including a pending decision, a live match link and an unavailable report.
Android 15 at 320 dp and 130% text showed the score and quote side by side and
the result on separate lines. Tapping the history shortcut reached Bu karar.
Web and Android mock exports, typecheck, lint, 884 app tests, 33 tooling tests
and the brand check passed. This batch is local. TalkBack and real-user task
completion have yet to be measured.

## Sign-in and session recovery review (2026-11-29, local candidate)

The sample UX review moved from 6.2/10 to 8.8/10. The Android sign-in card says
when the browser opens and where the user returns. It keeps a visible status
during verification, restores the action after the browser closes, and offers
an explicit connection retry after a failed discovery request. A session that
needs verification opens the same card with Oturumu yenile. The layout uses
the BTB mark and the shared typography and action colors.

In the web client, the first lost edge session can trigger one automatic
reload. When another reload is guarded or the browser cannot store the guard,
the shell presents Yeniden giriş yap. The button reloads the same URL,
including the detail path and query. The credential step belongs to the web
access provider.

Chromium checked the web action by keyboard at 320 and 1536 px across both
themes, the unchanged URL, the single automatic retry, and blocked session
storage. Android 15 at 320 dp and 130% text checked a failed discovery, a
successful retry, and a return from the browser without completing sign-in.
Verified edge web export and Android mock export, typecheck, lint, 885 app
tests, 33 tooling tests and the brand check passed. This batch is local.
Live identity-provider sign-in and TalkBack remain unverified.

## Design lab and navigation review (2026-11-29, local candidate)

The sample UX review moved from 6.7/10 to 9.0/10. The lab has a fixed header
with an exit, a preview theme switch and the three main sections. At 320 px in
Chromium, the first task heading moved from y=708 to y=263. Both tab groups
have one Tab stop and support arrows, Home and End. The compact scene picker
wraps all 12 options and closes after a selection. The wide version shows the
12 options together. Android at 320 dp and 130% text showed the complete labels,
played the Goal scene and returned to Daha Fazla from the exit control.

The lab match opens with focus on its summary. Returning restores the source
screen, search, pinned match and the original control's keyboard focus.
Chromium verified the saved daily coupons URL and a history-free match link
from Super at compact width. A lab or adaptation link with no navigation
history returns to Daha Fazla. The lab remains available in sample-data mode.

Both client exports, browser checks at 320 and 1536 px, typecheck, lint, 886
app tests, 33 tooling tests and the brand check passed. The changes are local.
All customer-facing routes have a local review. The next acceptance gate is a
paired end-to-end smoke run on physical Android and an authenticated browser,
including TalkBack and recovery states.

## Integrated UX acceptance precheck (2026-11-29, local candidate)

The web top-tab pager kept inactive screens mounted and keyboard-focusable.
On the prior mock export the first seven Tab presses on Canlı landed in the
hidden Özet page. The web scene now makes inactive content inert while keeping
its view state. Chromium exercised 24 consecutive Tab presses at each of
320, 640 and 1536 px with zero hidden targets. Returning from a live match
retained the search. The integrated pass also checked coupon history, a Toto
program and recovery from an invalid notification link.

The shared bottom navigation now grows with system text. Its icons stay
aligned and the live match count fits the badge. The Android 15 emulator at
320 dp and 200% text kept the selected Super label on one line and Daha Fazla
fully visible on two lines. Both mock exports, typecheck, lint, 887 app tests,
33 tooling tests and the brand check passed. The verified edge export also
passed the local session-loss and return-to-page checks. The temporary local
web preview was served on loopback port 4189 with sample data.

Only the emulator was available during the local precheck. The owner reviewed
the web preview, then approved committing, building and delivering the paired
candidate. The clean source was pushed as `a848861` to
`claude/daily-coupons-flow`. The owner later confirmed installation and launch
on the phone, followed by working web and Android flows. The final verification
read back the active web files and closed the pair as `COMPLETE` on 2026-11-29.

## Maçın yolu gaps batch (2026-11-27, pair 4d6d757, COMPLETE)

Owner screenshots (Brno–Slovacko, Feirense–Portimonense). Root causes,
evidence and checks: [MATCH_PATH_GAPS_BATCH_2026-11-27.md](MATCH_PATH_GAPS_BATCH_2026-11-27.md),
NXT-OBS-260..263.
- zbet-cap `3dc553e` (`claude/daily-coupons-flow`, pushed; serving since the 19:32Z restart):
  `srv/mobile-bff/rebuild-pressure-activity.js` (v2 omitted counters, quiet
  proof), `rebuild-statistics.js` + `router.js` + `provider.js` (opt-in
  `X-BTB-Statistics-Fallback: recorded-provider.v1`), tests. 1076/1076.
- zbet-mobile (`claude/daily-coupons-flow`, this commit, pushed): statistics
  schema union + header + panel wording, pool-line dashed bridges, goal pool
  effect, tests. 880/880, tsc, lint, edge web export, Android bundle.
- Released as pair `4d6d757` (see Current state). Owner decision open (BTB - Aktif, MODEL_LOGIC): admit a bare
  45+/90+ clock as RB1 model input.

## Toto settles finished matches from the live feed (2026-11-26/27, pair 02859c1, COMPLETE)

Owner decision, 2026-11-26: a finished match must be settled at once
("sonuçlandıysa kazandı kaybetti direk işlesin"), with no "geçici" wording.
This supersedes the btb-toto-live.v1 rule that hit and coverage stay
official-only, for display.

- **What changes:** `settleTotoFromLive` (in `src/utils/toto-live-settle.ts`,
  applied in the HTTP client to the list, detail and widget) handles open rows
  whose live reading has a proven regulation 1/X/2. Each such row takes that
  result, its score and its coupon outcome (ANA İSABET, KAPSAMADA or KAPSAM
  DIŞI).
- **Counts:** a WAITING_RESULT program's `sonuçlandı`, `kapsama`, `ana isabet`
  and `en fazla kapsama` follow those rows.
- **What wins:** an official result always wins, and a RESULTED program keeps
  its official counts. Display only; nothing is stored or reaches
  prediction or learning.
- **Programs tab:** the list now requests `X-BTB-Toto-Live`. It previously
  had no live data, which is why it still showed "Bekliyor 15". The list
  refreshes every minute while a match is in play.
- **Live and waiting rows:** a match in play reads `CANLI`, and the progress
  bar separates `Canlı` from `Bekliyor`. The next-match line skips finished
  rows (`Canlı: …`, `Sonuç bekleniyor: …`, `Sıradaki: …`).
- **Superseded pair:** 1c42954, with the "Bitti · geçici" wording, was
  published but its smoke failed on the owner's review. It stays incomplete
  and is replaced by this pair.
- **Checks:** 875 client tests.
- **Data repair the same evening (owner-approved):** the 13 proven gc369
  finals from 24–25 Nov were copied from `live.zbet_t_toto_live` to
  `prod.zbet_t_toto_live`. They had not been copied at the PostgreSQL
  cutover.

## Lig sıralaması from the Bilyoner table (2026-11-26, pair 03ceb65, COMPLETE)

The owner asked for Bilyoner's Puan Durumu (Genel) on every match. Android and
web share the change; no platform exception.

- **BFF (zbet-cap `cb1b821`):**
  - `srv/mobile-bff/match-standings.js` serves `btb-match-standings.v1` inside
    analysis-context, opt-in through `X-BTB-Analysis-Features: standings`.
  - The helper client gains `fetchMatchStandings`, which reads
    `/mobile/match-card/{id}/standing`. The SAP bridge is reported as not
    configured.
  - Sides are mapped by the provider team id common to each side's form list
    in the match statistics (the same id space as the table). The name is the
    fallback; anything ambiguous returns UNAVAILABLE.
  - Results are cached for 10 minutes.
  - Live sample, 26 Nov: 12 of 16 matches resolved. The other 4 (cups and
    play-offs) have no provider table.
- **Client (zbet-mobile):**
  - The Lig sıralaması module shows sıra, attığı, yediği and puan.
  - Under the team name: `EV · 13 maç · 8G 3B 2M · zone`.
  - The team higher in the table is shown on top.
  - The latest Super decision record remains the fallback.
- **Checks:**
  - BFF: 1058 tests.
  - Client: 870 tests, typecheck and full lint.
  - The verified web export is clean (edge).
  - The Android JS bundle compiles in the isolated preview environment.
  - The mock web was checked on phone and desktop, in both themes.
- **Expo patch drift:** Expo published patch releases for 7 SDK 57 packages
  (`expo` 57.0.33 → 57.0.34, among others), so Doctor failed. They were bumped
  in the preview-only environment as part of this pair. After the bump,
  `invoke-mobile-check.ps1 -BundleOnly -WebExport` passes in full.
- **Owner, 2026-11-26:** approved commit/push and the paired Android and web
  release together with the Jinx change.

## Jinx Maç gündemi from article text (2026-11-26, BFF 5ff6376, live)

The owner wants one or two sentences of each article's key point, not its
headline. This is a BFF-only change in zbet-cap (`jinx-news.js`, new
`jinx-article.js`); it does not touch the client.

- **Why Google links are not resolved:** Google News hides the publisher URL.
  Resolving it would need Google's undocumented `batchexecute` service, which
  the permission check refused.
- **Google Search grounding is unavailable:** it returned 429 on the free tier
  for two models, while plain calls on the same models worked. Owner choice:
  Bing title matching.
- **Flow:**
  1. Google News headlines, plus a Bing News search per locale. Bing items
     are kept only when they name a team.
  2. The first five non-direct headlines are searched on Bing by title. A
     matching headline supplies the publisher URL.
  3. Up to five articles are read: public https only, at most three checked
     redirects, a 1.5 MB cap, the paragraphs only.
  4. The text goes into the prompt under its headline. The model writes 1–2
     sentences per bullet (300 characters at most), still citing the
     numbered items.
- **Filters:** prediction, tipster and Misli headlines are dropped, and so are
  score, statistics, line-up and fixture-list pages.
- **Live dry runs, no Gemini call:**
  - Olympiakos – AC Milan: 5 article texts read.
  - Hajduk Split – St. Truidense: none. Bing does not index those articles,
    so the brief falls back to headlines there.
- **Quota optimization (owner, same day):**
  - **One generation per match:** a written brief is kept for the match's
    lifetime and never regenerated by time.
  - **Persistence:** briefs are saved in `jinx-news-briefs.json`, next to
    `BTB_JINX_NOTES_PATH` (or at `BTB_JINX_NEWS_PATH`), so a BFF restart
    costs nothing.
  - **Refresh:** "Yeniden tara" (still spaced 30 minutes) re-reads only the
    free feeds. The model is called only when a headline appears that the
    stored brief was not written from.
  - **No-news matches:** looked up again on the kickoff lifetime, feeds only.
  - **Cheaper preparation:** the Bing title lookups and article reads run only
    right before a generation.
  - **Model order for news:** `gemini-3.5-flash-lite`, `3.1-flash-lite`,
    `gemma`, with the reasoning models as the last fallback. Override with
    `BTB_JINX_NEWS_MODELS`.
  - **Reasoning models** (4-hydrogen, 3.8, 3.6) get a 15 s slice instead of
    9 s, and Jinx notes a 25 s budget. On 2026-11-26 all three timed out
    twice at 9 s, which wasted 6 of 32 calls.
  - **New telemetry:** `unchangedHeadlines` and `restored`.
- **Checks:** BFF 1069 tests.
- **Deployment:** committed and pushed. The BFF restart that serves it comes
  with the web publication of this pair. The client needs no change for this
  part.

## Screen review batch (2026-11-25, committed with the owner's approval)

The owner reviewed every screen with Claude before the PostgreSQL switch. These
changes ship in the paired Android/web release on 2026-11-26 together with the
Toto live client below. Every change is backed by the app's own rules: a
pattern already used elsewhere, repeated or stale text, or a wrong value.

- Özet:
  - Desktop counters use one divided strip, as on the phone.
  - The empty state is a single row on desktop.
  - Before kickoff, a coupon leg shows its start time where the score will appear, so the row has two lines.
- Canlı (phone): `Tüm maçlar` sits beside search. The count line is hidden when the selected control already shows the number.
- Super:
  - Günlük kupon and Lab use the Şampiyon tab's four summary tiles on desktop.
  - Lab cards move `canlı kayıt` / `sonradan kayıt` to the meta line; the green CANLI pill read as a match in play.
- Text that would be wrong after the switch: `SAP sonuç kaydı` becomes BTB, `SAP referans kayıtları` becomes arşiv, `SAP ikramiye dağılımı` becomes resmî.
- Toto: no `ana —` before any result. Daha Fazla and Uyarlamalar: `Sapma bantları`.
- Jinx: the quick-menu labels stay on one line (`Günlük yorum` wrapped).
- Maç detayı:
  - A finished match's score reads `MS`, not the provider's reset `0′`.
  - Finished matches say the live balance is over instead of calling it stale.
  - Lab cards no longer repeat the panel's status sentence.
- Checks: typecheck, ESLint and 857 tests.
- Not seen on screen, because the mock has no such data:
  - the Şampiyon tab;
  - a program waiting for results;
  - a finished match with a decision.

## Toto live scores, btb-toto-live.v1 (2026-11-24, committed 247e224)

Android and desktop web, same batch, no platform exception. The Toto detail
request adds `X-BTB-Toto-Live: btb-toto-live.v1`; fixtures accept an optional
`live` (absent from an older BFF, null on SAP). One shared label
(`totoLiveLabel`): "Canlı 63' · 1-2", "Devre arası · 1-0", "Bitti 1-0 · geçici 1",
"Normal süre 1-1 · geçici X", "Durduruldu". The provisional 1/X/2 gets the
result ring, dashed, plus a "Geçici sonuç" legend; hit/coverage/result stay
official only. The detail screen refetches every 60 s only while a match is in
play or awaiting its first reading (6 h window). Backend: zbet-cap `9d53eb4`
(`ZBET_TOTO_LIVE`, PostgreSQL only; the shadow runs it). Checks: 855 tests,
typecheck, lint, verified web export (edge, clean), Android bundle export
(mock profile). Browser smoke against real shadow data for program 369
(desktop grid + phone list, dark and light) on a local harness. Not done: device
smoke, commit, release. The feature goes live with the PostgreSQL cutover pair.

## Daily Coupon live scores and settlement (2026-11-22)

Android and desktop web use the same Daily Coupon score and result logic.
The active view refreshes live match states every 10 seconds. SAP's `RECENT`
job runs every two minutes to settle eligible results from the match source,
including fixtures without a Super decision. Final coupon outcomes use SAP
settlement.

- The owner-approved pair is `COMPLETE` at client commit
  `bd497081a404323f7a052c296821ff34d4f12680`. Batch
  `client-bd497081a404323f7a052c296821ff34d4f12680-E0A44008A713-FF2F95F85D2F`.
- Android artifact `btb-mobile-next-bd49708-live-coupons-arm64.apk` has SHA-256
  `E0A44008A713DEF0CE4032F83BAAFB303013D2602FB84D280FF793C1A24ABF38`.
  Private delivery and matching installation were verified before web publication.
  The installed app successfully called the coupon window and live score routes.
- Web publication `20261122T202551Z-bd49708` has export tree SHA-256
  `FF2F95F85D2FA022EDEF4A79BDDD79757E7C7E575E9C59084696B6E04C539ABE`.
  All 57 served assets matched. The owner confirmed the published browser smoke.
  [Günlük Kuponlar](https://app.surklase.com/super?view=COUPONS)
- Local evidence is under `expo-app/.codex-artifacts/daily-coupon-live-bd49708/`.
  `client-release.json` identifies the approved pair. `android-delivery.json`,
  `android-install-smoke.json`, `publish-receipt.json`, `owner-smoke.json` and
  `completed-batch.json` record delivery, publication, smoke and completion.
- The running BFF is `8ed72b70737a6354da5863c4c02c4d063c534a38`.
  All 981 BFF tests passed. The three active SAP DEV class implementations
  match `1ad46831f6621033cf7ffde004df26e1e8f93e73`
  under unreleased transport `A4HK900110`. The added kickoff regression case
  passed SAP syntax validation and remains in Git pending a separate SAP change.
- Previous pair `308748f138bd7a62d281cd81444c5fabab6a686a` used web publication
  `20261122T185116Z-308748f`, web tree SHA-256
  `C97483ED6D63DEADE86F87BA4BC1F548E0BB8627D21EB234A6418311F16B0F71`,
  and APK SHA-256 `522035A154E55177872B507D020241D6798F8453F4A79A9779911F3A5F6929C9`.
  Its web publication and receipts were retained. `apk-retention.json` records
  recycling the two superseded local installers after acceptance.
- Daily Coupons owns `TASK-0239` for the missing SAP result evidence for
  Östersunds–Varbergs (`3405261`) and Sønderjyske–Odense (`3405033`).
  Both legs were still pending at the 23 November 11:20 Istanbul BFF check.

## Released batch: Daily Coupons and Selection Lab in the flow (2026-11-17, COMPLETE)

Owner direction with two screenshots (NXT-OBS-259), then two follow-ups the
same day: compact filters, and Karar günlüğü regrouped into three views. Each
follow-up superseded the previous candidate before its web release, so only
`b95feec` was published. Branch `claude/daily-coupons-flow` in zbet-mobile
(from `master` `1c5c2f2`) and zbet-cap (BFF `6042bd7`, from `main` `d6a1a23`);
both `master`/`main` fast-forwarded after acceptance.

- **Client:**
  - Özet gains the `dailyCoupons` module (anchored after `metrics`). It shows
    today's Banko, Dengeli and Riskli tickets, each match with its live or
    final score and a tap to match detail. Phones get a sideways pager,
    desktop a row of three. The separate pill link is gone.
  - Karar günlüğü has three oval tabs with icons, like Canlı's switch:
    Şampiyon (trophy), Günlük kupon (ticket) and Lab (flask). Lab holds C1,
    C2 and C3 as a segmented rule filter. On a phone the views are swipeable
    pages; past the first or last one the swipe moves to the neighbouring app
    tab. Web has no swipe (platform exception: tabs are clicked). Route:
    `/super?view=COUPONS|LAB&rule=C1`; an old `view=C1` link opens Lab on C1.
  - Every log opens on Bugün. Günlük kupon has period, tier and result
    filters with counts, a summary at one unit per coupon, and the losing
    match marked with its score. Lab has the same period and result filters.
  - Compact filter language (`FilterControls.tsx`): 36-point controls with a
    44-point touch target (segmented control, select menu), also used by the
    champion's period and Tümü/★/Bekliyor chips.
  - Match detail shows a `Günlük kupon` card when the match is in a coupon:
    the pick, its own result and score, and the coupon's state.
  - `/daily-coupons` redirects to the log view.
- **BFF (zbet-cap):** new `daily-coupons.v2` (`/v1/btb/daily-coupons/v2`) and
  `daily-coupons-window.v2` (`/v1/btb/daily-coupons/v2/window/:through/:days`).
  The v1 route is unchanged, so the installed APK keeps working. Leg results
  come from the SAP settlement's `outcomes`; a result that contradicts its
  tier is withheld. 745 BFF tests pass.
- **SAP (done 17 November, owner approved):** `ZBET_C_DC_DOC` and
  `ZBET_C_DC_PART` now also return kind `F`, the frozen pre-wipe rows that
  carry final scores. zbet-abap `546ee3b` passed preflight and is deployed to
  DEV (`deployedCommit` = `headAfter` = `546ee3b`); no inactive objects.
  Getting there needed three Git-only repairs on zbet-abap `main` that change
  no SAP object: `bbd6dfc` (missing UTF-8 BOM on 16 Daily Coupons XML files),
  `b8e72fc` (SAP-native files for objects that were only in SAP) and
  `d1f1d14` (removed a table file restored by mistake). A local read with the
  new BFF code against DEV returned real results and scores, for example the
  16 November Dengeli and Riskli losses: İtalya U21–Belçika U21 2–2 and
  Sorrento–Monopoli 2–1. 15 November has no settlement yet (Daily Coupons
  thread). Evidence: workspace `.codex-artifacts/daily-coupons-sap-20261117/`.
- **BFF:** restarted on `6042bd7` (owner approved); the publisher replaced it
  again on the same build (PID 32892 to 6616). Health passes.
- **Checks:** `invoke-mobile-check.ps1 -BundleOnly` passed on `b95feec`; 845
  client unit tests. Browser review on a static mock export at 360/390/820/
  1440 px in both themes (`expo-app/.codex-artifacts/coupons-20261117`).
- **Coordinated release COMPLETE (2026-11-17):**
  - Batch `client-b95feec81e7034f0b4c49c54eb697c011f79c045-D976EA3990C7-78AAAF1EE4E8`.
  - APK `btb-mobile-next-b95feec-lab-tabs-arm64.apk`, 50,703,593 bytes,
    SHA-256 `D976EA3990C77307904D9C9D36444EDEFA22A2216FE1978C7F18F3C26A9CC141`,
    private Drive file `1qA0E82MUaFD2cUz0tYJpMHNxYlKeP38Y`, readback verified.
  - Web `20261117T175839Z-b95feec`: 57 served files, 0 mismatches, Access
    protected.
  - Owner smokes: "Installed, it works" and "Web works" (owner-attested, no
    device hash; the swipe was named in the Android check request).
  - Receipts: workspace `.codex-artifacts/lab-tabs-release-20261117/`.
  - Retention: the f6d3a8b APK and the superseded 37083e0 and 644b70d
    candidates went to the Recycle Bin; hashes in
    `superseded-local-apk-hashes.json`. b95feec is the sole local APK.

## Earlier batch: Selection Lab rules on Super (released 2026-11-15)

Owner direction 2026-11-14: show every Selection Lab rule beside the champion,
with each rule's hits and odds. C1 now runs inside SAP (job `ZBET_SEL_C1`) and
publishes through `ZBET_UI_SELECTION_SB` (TASK-0229/0230).

- **BFF** (zbet-cap, detached worktree off `b8ff007`, not merged):
  - New file `selection-decisions.js`; route
    `GET /v1/btb/selection/v1/rules/:rule/window/:through/:days`.
  - Contract `selection-decisions.v1`. C2/C3 return `RULE_NOT_PUBLISHED`
    without a SAP call.
  - Tests: 741/741. A live read-only smoke against DEV passed (7 days: 6
    decisions, 3 won, 3 lost, net −2.45).
- **Client** (this repo, uncommitted):
  - The Super screen gets the rule chips Şampiyon · C1 · C2/C3 hazırlanıyor.
  - New `SelectionRuleLog` with Bugün/7/30 gün, a coverage line, a
    hits/odds/ROI summary and CANLI/SONRADAN cards.
  - The champion log is unchanged. Mock mode shows labelled sample decisions.
  - Checks:
    - `npm run check` passes; tests are 838/838 plus 3 new contract tests.
    - The verified web export passes.
    - An Android JS bundle with the pilot profile, set per process, passes.
    - A browser mock review passed at 375 px, 800 px and 1440 px, dark and
      light, with no console errors.
- **Committed and live BFF:**
  - zbet-cap `03ef1a9` and zbet-mobile `90ea742` were pushed.
  - After Daily Coupons committed `adee815`, the supervised BFF was replaced
    once on `adee815` (PID 48412 to 53052).
  - The selection route answers 401 without a key and 200 with the pilot
    key, no-store, 6 decisions. Selection history, Daily Coupons, web asset
    bytes and the public callback all pass.
  - Receipt: `.codex-artifacts/selection-bff-20261115/BFF_RESTART.json`.
- **Coordinated release COMPLETE (2026-11-15):**
  - Batch `client-f6d3a8bf7e2a01fdeec96ca43a413ac9538c9c67-7E936CB3306A-79116CC31300`.
  - Source `f6d3a8b` (client code as `90ea742` plus this note).
  - APK `btb-mobile-next-f6d3a8b-selection-rules-arm64.apk`, SHA-256
    `7E936CB3306A97A4AC6D26C6B2EB081AF716C9DDDE48CE1FBE572361B3BD66BA`,
    delivered to the private Drive folder with readback verified.
  - Web `20261115T134011Z-f6d3a8b`: 57 served files, 0 mismatches, BFF
    54124 to 17600.
  - Owner smokes: "Kurdum, çalışıyor" and "Web çalışıyor" (owner-attested,
    no device hash).
  - Receipts are in `.codex-artifacts/selection-release-20261115/`.
  - The superseded local 7695422 APK was removed and its hash recorded.
  - Platform exception: the wide web layout uses a card grid; phones use a
    list.

## Son checkpoint

Günlük Kuponlar is complete on both owner-only clients from
`76954220b1f8c963070fe6586a8bc733fbf05281`. The owner installed the verified
private APK and confirmed the Banko, Dengeli and Riskli demo cards on the phone
and the published web client. Installation evidence is owner-attested.

- Android SHA-256 `E3F9BFC8BD7CA82AC8D1EADF1F89FA7F1A3C89995A027EE3CB3D9390B9A706E9`.
- Paired web tree `1868C889EB24A0A1D4EA84B0DDA71C1D9132DA0C3B0088B2B49CDB80BC7A63E2`.
- Web `20261114T185523Z-7695422` served 57 files with zero mismatches behind
  Cloudflare Access. BFF `b8ff00738c8f15c610ae43ea611182c4efb11c3d` returned
  three DEMO tiers over the authenticated Android route. The completion
  receipt is `.codex-artifacts/daily-coupon-preview-20261114/completed-batch.json`.
- The accepted `btb-mobile-next-7695422-daily-coupons-arm64.apk` is the sole APK
  in the local artifact directory. Hashes of removed superseded APKs are in
  `.codex-artifacts/daily-coupon-preview-20261114/superseded-local-apk-hashes.json`.
- TASK-0234 tracks the missing verified pre-match input. The 15 November 11:00
  Istanbul run requires the authorized timestamped bulletin. The SAP DEV
  bridge rollback passed. The restored source has no full bulletin endpoint.

### Previous accepted pair: BFF2359

Piyasa (NXT-OBS-258) is complete on Android and owner-only web from
`bff2359b867cff62c2201b8272ed543147af7054`. It shows match total 4.5 and home
and away 0.5, 1.5 and 2.5 under/over. The chart ranks by the latest measured
phase and keeps the BTB selection pinned. Browser checks used the actual
historical rows from Mozambique–Ethiopia and Qatar–Australia at desktop and
phone widths. The owner confirmed Android and published web sorting. APK
installation is owner-attested. No device-side hash was measured.

- Android SHA-256 `CE505FC632602817525BC068AB1102BBE36EB6CB73C9D42880550823091EF4DA`.
- Web tree `5CD3086E0C81556ACD539C9307BF827C0A727FAC8CF7044901A76806AD94DA02`.
- Web release `20261113T120512Z-bff2359` served 57 verified files with zero
  mismatches behind Cloudflare Access. BFF `87d5d60d7c283bcaf55509c5aa51fab21361614e`
  returned all 14 new outcomes after SAP DEV activated `66879371e03978c05a1e35e0d3fd9a0e38186886`.
- Completion and smoke receipts are in workspace `.codex-artifacts` under
  `piyasa-sort-*-bff2359.json`. The prior published `e351f64` batch exposed the
  markets and had the owner-reported sorting defect. `821dd74` was the prior
  fully accepted pair. Automatic approval review blocked the attempted removal
  of the two superseded local APKs. Private Drive copies and receipts are retained.
- TASK-0233 tracks the team-total candidate and expanded-market trial. TASK-0229
  tracks Selection Lab. The latest native discovery found a fresh cycle with no
  recorded kickoff binding. The producer remains unregistered.

### Previous accepted pair: 821DD74

The 11 November UX review batch (NXT-OBS-248..257) is delivered on Android and
desktop web from clean pushed source
**821dd749f460b670f0e5d8912c91bdb9fb2797b8**. Batch:
`client-821dd749f460b670f0e5d8912c91bdb9fb2797b8-7ED70F2D1CD7-FD96337B8C57`.
The owner installed the exact private APK and replied “Kurdum, çalışıyor”, then
accepted the published web with “Web çalışıyor”. Canonical paired completion
passed on 11 November. These are owner smoke attestations, without a
device-side hash measurement; which screens were exercised was not reported.

Delivered: Selection Lab folds while nothing is published and a failed read no
longer says `Yayın bekleniyor` (248); section shortcuts stay in the pinned bar
on match detail (250); `Sıkı liste görünümü` switch for the phone Canlı and
Super lists, default off (251); small type roles one point larger on web at
1200 px and wider (252); timeline count badge clears its label (253); web hint
wording (249); `sen` voice (255); light theme positive text at 4.63:1 and a
header back control without history (256); unearned stars at 3.2:1, Toto
filter, Super detail spacing, not-found wording and sign-in crest (257).
Detail, corrected review claims and what was left unchanged:
[cutover archive](observation_archive/cutover_2026-11-11.md).

Platform exceptions: the back control shows on Android at every width and on
web only below 768 px; the text step applies to desktop web only; hint wording
differs per surface. No BFF, SAP or model change: BFF source stays
**8f519232add09d3114682b1d833e700ec2726596**, and the publication replaced its
process once (PID 19168 to 31328). The publisher verified 57 served files with
zero mismatches; shell, deep link, API refusal and the public Cloudflare
Access redirect pass. Receipts in `btb-codex/docs/evidence/`:
`ux-review-*-2026-11-11.json`, committed there as `1612fe8`.

Web review before the APK was nine synthetic-data screenshots in chat, not a
live preview opened by the owner; the owner approved both deliveries on that
basis (APPROVAL receipt). Not verified: TalkBack, haptics and the pinned bar's
step on a phone; the sign-in crest is bundled but not rendered, because
sign-in is unreachable in pilot mode.

Working convention: keep unreleased work on a `claude/<topic>` branch that
tracks a remote. `btb status` fails on a local branch with no upstream
(`BtbAgent.Core.psm1`, ahead/behind check; owner: BTB Codex Tool).

### Previous pair: 49EE2E5 Selection Lab

Selection Lab is delivered on Android and desktop web from clean pushed source
**49ee2e5f864eb11d89c1b7ceb995e6f5febbd17f**. Batch:
`client-49ee2e5f864eb11d89c1b7ceb995e6f5febbd17f-40F6490FEA4A-CC6653A39FE6`.
The owner accepted the exact private APK with “APK sorunsuz calisti”, then the
published web with “Web works properly”. Canonical paired completion passed on
9 November. These are owner smoke attestations, without a device-side hash
measurement. No USB/ADB connection was required, as directed by the owner.

The shared panel and read-only BFF expose comparison and first-C1 history.
Historical quotes have `currentOffer=false`; live comparison retains its
15-second expiry. BFF **8f519232add09d3114682b1d833e700ec2726596** is published;
the final supervised replacement was PID14504 to41016. The publisher verified
57 served files, zero mismatches; shell/deep-link/API-refusal and public
Cloudflare Access checks pass. Receipts in `btb-codex/docs/evidence/`:
`selection-lab-*-2026-11-09.json`. COMPLETE and STATUS establish the final state;
preparation/delivery/publication receipts retain their original interim states.

Actual C1 registration and production remain **inactive** (TASK-0229; TASK-0230
retains that dependency). The10 November bounded probe at18:22:19Z returned
a9 November22:06:12.737Z cycle, about20h16m old; no complete frame/computation
was admitted. TASK-0229's next review is11 November. This is dated evidence,
not present SAP state or proof that all feeds stopped.
The owner requested activation/publication, but the source gate is not waived.
The bounded C1 runner is implemented and tested locally with a frozen watchlist
and cumulative budgets; no daemon, trial or collector is enabled. Its current
draft watchlist is empty. Client delivery does not activate it; fresh native
collection/computation and protocol/runtime approvals remain required.
C2/C3 remain unvalidated/unavailable. The10 November offline evaluation adds
paired diagnostics on388 of427 training fixtures;39 fail the unchanged team
sample guard and zero qualify as historical validation. Model coefficients and
client artifacts are unchanged. Its prospective protocol is a non-executable
draft; no forecast ledger or validated alternative is delivered. The populated component QA
was explicitly synthetic; screenshot capture failed and no populated real C1
decision was accepted. See [the implementation checkpoint](C1_HISTORY_AND_ADAPTER_2026-11-08.md)
and BTB Logs `selection_programme_20261108/activation_release_20261109/`.

### Previous pair: 5F26C70 Super report

Accepted source: **5f26c706e5ecadccc79da81bce02b4108ac0284a** (master
fast-forwarded from 26780bc). Batch:
`client-5f26c706e5ecadccc79da81bce02b4108ac0284a-DE08B3613F0D-06513353370C`.
Canonical paired completion passed on 8 November 2026.

NXT-OBS-246: the Super log keeps the last verified report, with a "Yenilenemedi"
note, when a refresh fails or answers UNAVAILABLE. It shipped with BFF d8d652f,
which reuses verified proofs between reports (each re-verified within 10-15
minutes), shares simultaneous identical reads and allows 12 s for v2 reports.
Real SAP, 40 decisions: about 1 s after a 9.6 s cold read, 0.38 MB instead of
10.12 MB. A restart empties the proof cache, so the next report is a cold read.
No platform exception. The owner replied "Installed, works" after installing the
exact APK and "Web works" after publication. Live-hour conflicts are not yet
measured. Receipts in `btb-codex/docs/evidence/`:
`super-report-{APPROVAL,PREPARED,DRIVE,ANDROID-INSTALLED,PUBLICATION,OWNER-ACCEPTANCE,COMPLETE,LOCAL-APK-RETENTION,STATUS}-2026-11-08.json`.

### Previous pair: 6A416A1 Expo patch

Accepted source: **6a416a1af9851ae2488f669049ceb1a4b731c852** (master
fast-forwarded from 5286655). Batch:
`client-6a416a1af9851ae2488f669049ceb1a4b731c852-7A512C0C9A9C-3850448F2B14`.
Canonical paired completion passed on 7 November 2026.

This dependency-only batch brings expo, expo-constants, expo-dev-client,
expo-notifications, expo-router, expo-splash-screen and expo-task-manager to
SDK 57's current patch versions, closing the Expo Doctor exception recorded for
ED30743. The lockfile moves 37 versions inside Expo's tree and tooling; app code
is unchanged; npm audit findings drop from 22 to 16. The expo-modules-core patch
keeps the headless task loader in R8-minified release builds (the app's
background notification task; minification is not configured here). The owner
replied “Looks good” after installing the exact APK and “Web looks good” after
publication. Receipts: `expo-patch-{APPROVAL,PREPARED,DRIVE,ANDROID-INSTALLED,POST-INSTALL-VERIFIED,PUBLICATION,OWNER-ACCEPTANCE,COMPLETE,LOCAL-APK-RETENTION,STATUS}-2026-11-07.json`.
Background-notification delivery while the app is closed was not measured
separately.

### Previous pair: ED30743 splash and Özet

The splash and Özet redesign was delivered and accepted on Android and desktop
web earlier the same day (source ed30743, master fast-forwarded from 183aed9).
Batch: `client-ed30743b5a3b5a45841aab2bd8d229839fc7ad0c-D303F543EC50-2B5A8F2E9D20`.

The launch keeps the owner's bounded brand hold (800 ms normal, 500 ms reduced
motion, lower-bound tests retained) with a code-drawn ball landing in the crest
on the night pitch in both themes. Özet gains the greeting header, Jinx's
opening line, a merged Jinx Bugün card, compact match cards, named quiet/empty
states, press feedback and the "Yenilendi" refresh confirmation. The five owner
decisions listed in the redesign doc shipped with it.
[Design, scores and validation](SPLASH_OZET_EXPERIENCE_2026-11-07.md).

The owner installed the exact private APK and replied “Looks good”, then
accepted the published web: “Web looks good”. These are owner smoke
attestations, not device-side hash measurements or exhaustive
accessibility/performance tests (haptics, TalkBack and native-driver smoothness
were not measured separately).

Canonical receipts in `btb-codex/docs/evidence/`:
`splash-ozet-{APPROVAL,PREPARED,DRIVE,ANDROID-INSTALLED,POST-INSTALL-VERIFIED,PUBLICATION,OWNER-ACCEPTANCE,COMPLETE,LOCAL-APK-RETENTION,STATUS}-2026-11-07.json`.
Preparation and publication receipts preserve their original intermediate
states; COMPLETE and current STATUS establish final completion.

The previous accepted E549 pair (TASK-0222 pressure activity v2,
[evidence](PRESSURE_ACTIVITY_REPAIR_2026-11-04.md)) and the E3 pair
(NXT-OBS-242/243/244) keep their historical receipts:
`pressure-activity-v2-*-2026-11-04.json` and
`super-menu-release-e3ae5df-*-2026-11-03.json`.
Intermediate6141e2f and1fcf5cf batches remain incomplete/superseded, without
retrospective release credit. Their reports and receipts are preserved.

## Repo durumu

The current client and BFF checkpoint is in "Accepted Gotham pair a97b99b"
above. The table below records the 2026-11-30 repository inventory.

| Repository | Branch and head | Meaning |
| --- | --- | --- |
| zbet-mobile | `claude/daily-coupons-flow` (accepted pair `6e30ff0`); `master` `d701bce` | `claude/client-error-telemetry` `a1f1515` holds the client error reporter, unreleased. |
| zbet-cap | `claude/daily-coupons-flow` = `main` (same tree, 2026-11-29) | Serving BFF and scheduler run from the branch checkout. It now holds the watchdog start hand-off, owner alerts and the `/health` `rb1Producer` check (`b7fb075`). `claude/client-error-telemetry` `b04eac5` adds `POST /v1/client-errors`, unreleased. |
| btb-codex | `main` | Agent status vocabulary for the observation log, KB-TOOL-007..010, TASK-0244 and the durable `6e30ff0` release receipts. |
| zbet-abap | `main` | SAP source kept for rollback and history only (SAP retired 2026-11-27). |

Android and desktop use `api.surklase.com` and `app.surklase.com` through the
Cloudflare tunnel to `127.0.0.1:4004`. Runtime, watchdogs and alerts:
[ARCHITECTURE.md](ARCHITECTURE.md), "Runtime since the PostgreSQL cutover".

## Doğrulama

Each pair's checks are in its own section above and in its receipts. The
canonical gate is `btb-codex/scripts/invoke-mobile-check.ps1 -BundleOnly`:
TypeScript, ESLint, unit tests, Expo Doctor, the Android production JS bundle
and the verified edge web export with its secret scan. The receipt set a batch
keeps is listed in [COORDINATED_CLIENT_RELEASE.md](COORDINATED_CLIENT_RELEASE.md),
"Durable receipt set".

Technical delivery is not proof of calibrated probability, profitability,
complete live-feed availability or universal defect absence.

## Final yerel pilot APK

The accepted `a97b99b` APK and its SHA-256 are recorded in the current pair
above. The `LOCAL-APK-RETENTION` receipt records removal of the superseded
`895323d` local APK. Its private Drive delivery and previous web release
remain available for recovery.

The APK history before `a848861` is in the dated pair sections above and in
[the historical handoff](HANDOFF_HISTORY_THROUGH_2026-10-29.md).

## Açık observation / blokajlar

[OBSERVATION_LOG.md](OBSERVATION_LOG.md) is the register, and the BTB agent
reads its last column (OBSERVED / READY / DEFERRED).

The 2026-11-30 PostgreSQL Toto delivery check closed `NXT-OBS-086`. The exact
program 371 version 2 event matched the BFF ledger with one delivery and zero
failures. [Closure evidence](observation_archive/nxt-obs-086_toto_pg_delivery_2026-11-30.md).

The owner confirmed that team logos load, closing `NXT-OBS-073`. Both IDs
returned on 25 fixtures, three detail reads matched and six Bilyoner crests
loaded. The follow-up BFF sample contained no in-play fixtures.
[Closure evidence](observation_archive/nxt-obs-073_team_logos_2026-11-30.md).

| Observation | Status | Remaining scope |
| --- | --- | --- |
| TASK-0124-PHONE-02 | OBSERVED | Same-frame header/event score mismatch; needs a same-frame capture |
| NXT-OBS-216 | OBSERVED | The owner later saw five-minute activity. A recurrence needs the affected window, source timing and counter coverage. |
| NXT-OBS-032 | DEFERRED | Per-match source update time in the PostgreSQL intake (BTB) |
| NXT-OBS-074 | DEFERRED | PG-era delivery review of the scheduler's RB1 outbox (BTB) |
| NXT-OBS-236 | DEFERRED | Per-match decision notification after 074 |
| NXT-OBS-237 | DEFERRED | Threshold readout needs a new RB1 producer/seal (owner MODEL_LOGIC) |
| NXT-OBS-247 | DEFERRED | Selection Lab alternatives wait on TASK-0229 |
| NXT-OBS-068 | DEFERRED | Future corporate login; not a pilot prerequisite |
| NXT-OBS-089 | DEFERRED | Owner design decision on the result/decision presentation |

Probability work TASK-0150/0153/0190 remains retired without success credit.

## Exact next steps

- The Gotham pair is closed. Route any new Mobile work through
  `mobile status` and the current observation register.
- Future releases still require one clean pushed source, a verified pair,
  private APK installation before the matching web publication, both owner
  smokes and the durable receipt set, under explicit release approval.

## Documents

[Architecture](ARCHITECTURE.md), [next cutover procedure](NEXT_CUTOVER_PROCEDURE.md),
[coordinated release](COORDINATED_CLIENT_RELEASE.md), OpenAPI, rebuild schemas
and historical handoffs retain their roles. Mobile/BFF expose read-only DTOs;
BTB/Toto model and learning decisions stay with their owners.
