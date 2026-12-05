# BTB Mobile Next — Observation Log

Bu dosya yalnız gerçek kullanımda açık kalan tespitleri tutar. Observation
sırasında kod değiştirilmez. Yeni değişiklik batch’i yalnız kullanıcı
`btb next cutover start` dediğinde başlar.

Closed, resolved and superseded rows and every dated observation entry through
2026-09-16 are kept verbatim in
[observation_archive/observation_log_through_2026-09-16.md](observation_archive/observation_log_through_2026-09-16.md).
Record a new finding as a row below. Add a dated entry above the table only when
a row needs more evidence than fits in it, and move both to `observation_archive/`
when the row closes.

Owner decision 30 October 2026: NXT-OBS-143/144/117 are superseded without
old-scope success credit; NXT-OBS-100 is closed with its unobserved scenario
explicitly accepted. Original rows and exact dispositions remain in
[the dated archive](observation_archive/legacy_observation_dispositions_2026-10-30.md).
The other six DEFERRED observations retain their owners, evidence and gates.

NXT-OBS-220 / TASK-0187 closed after the approved BFF rollout and direct owner
Android/web acceptance on 24 October; see the
[dated closure](observation_archive/task0187_report_availability_2026-10-24.md).

TASK-0124-PHONE-01 and PHONE-03 closed after direct owner exact-A3-APK physical
acceptance on 2026-10-15. Their original rows and closure evidence are preserved
in [the dated acceptance archive](observation_archive/task0124_physical_acceptance_2026-10-15.md).

NXT-OBS-160..162 (Maçın Nabzı and Fiori removal, score/star flow in Maçın Yolu) closed
after the 2026-10-16 coordinated release; they are archived in
[the dated TASK-0144 archive](observation_archive/task0144_client_simplification_2026-10-16.md).

NXT-OBS-163..168 (Maçın Yolu inspector, Jinx clarity, web refresh, Turkish-tolerant search and the web wheel; TASK-0160/0161) closed after the 2026-10-17 coordinated releases `bd43073` and `524f2e7`; they are archived in [the dated TASK-0160/0161 archive](observation_archive/task0160_task0161_ux_corrections_2026-10-17.md).

NXT-OBS-169..179 (TASK-0162 wheel lock, Mobile pressure display, palette, explanatory copy, Jinx motion and daily comment, Baskı grafiği, Jinx v4 confidence/lean and clipped chart labels) closed after the 2026-10-18 coordinated release `ee48ccd`; they are archived in [the dated TASK-0162 archive](observation_archive/task0162_ux_jinx_corrections_2026-10-18.md).

NXT-OBS-248..257 (11 November 2026 UX review of release 49ee2e5) closed after the
coordinated release `821dd74` and both owner smokes on 11 November. Scope,
scores, implemented results, corrected review claims and the withdrawn
NXT-OBS-254 are archived in
[the dated cutover archive](observation_archive/cutover_2026-11-11.md).

Reconciliation 29 November 2026: every closed row (COMPLETE, DELIVERED, RESOLVED,
CLOSED, OWNER_ACCEPTED, VERIFIED) and the stale OPEN rows NXT-OBS-181..188, 213 and
233, proven delivered by the COMPLETE pairs `43d2e7d` and `e4def59` and the owner's
TASK-0185 closeout, moved verbatim to
[the dated reconciliation archive](observation_archive/reconciliation_2026-11-29.md).

NXT-OBS-264 closed after the 2026-11-30 Android and web acceptance. See the
[dated closure](observation_archive/nxt-obs-264_widget_ux_release_2026-11-30.md).

NXT-OBS-086 closed after the PostgreSQL-era Toto delivery was verified on
2026-11-30. See the [dated closure](observation_archive/nxt-obs-086_toto_pg_delivery_2026-11-30.md).

NXT-OBS-073 closed on owner acceptance on 2026-11-30. See the
[dated closure](observation_archive/nxt-obs-073_team_logos_2026-11-30.md).

NXT-OBS-265 closed on owner acceptance on 2026-11-30. See the
[dated closure](observation_archive/nxt-obs-265_toto_history_totals_2026-11-30.md).

TASK-0124-PHONE-02 and NXT-OBS-216 closed on owner acceptance on 2026-12-02,
with their unobserved scenarios listed. See the
[dated closure](observation_archive/task0124-phone-02_nxt-obs-216_acceptance_2026-12-02.md).

NXT-OBS-266..268 (Bilyoner link without a selection, coupon match detail redesign, AI waves 1–2) closed after the coordinated release `57266ea` and the owner's "Both passed" on 2026-12-03. See the [dated closure](observation_archive/cutover_2026-12-03.md).

Status vocabulary (read by the BTB agent, `btb-codex/config/agent-state.config.json`):
the last cell is exactly `OBSERVED` (evidence or scope still needs triage),
`ACTIONABLE` (confirmed evidence and scoped for the next local batch),
`READY` (validated, waiting for a release) or `DEFERRED` (behind an external gate named
in the row). Use priority `P0` for security, data loss or a complete usage blocker.
Any other status makes `mobile status` report an unrecognized row. A row
that closes moves to `observation_archive/` in the same change.

| ID | Tarih | Alan | Tespit / beklenen kanıt | Öncelik | Durum |
| --- | --- | --- | --- | --- | --- |
| NXT-OBS-274 | 2026-12-05 | Android crash on swipe-back screens after a scroll fling (Android; web unchanged) | Owner: the 49b9e7e APK crashed on Karne ("Karne ekranında aldım"); the smoke failed after web 20261205T064827Z-49b9e7e was published. Reproduced on the emulator (BTB_Mobile_API_35, x86_64 pilot build of 49b9e7e, live API): a touch that stops a scroll fling on any swipe-back screen (Karne, Bugün, match detail) throws `IllegalStateException: Manually handled gesture had not been assigned to any detector` from gesture-handler 3.3.0 (`cancelAllLegacyHandlers` via `requestDisallowInterceptTouchEvent`); 3.5.1 has the same code, and this is the f7c461d crash too. Tab screens, whose `Screen` pan is disabled, never crashed. A `hitSlop` edge strip only narrowed it (a touch at the edge still crashed). Fix: `Screen` enables its edge pan only off Android; Android keeps its own system back gesture and back button (platform exception: no follow-the-finger swipe-back on Android). Emulator pass with the fix: the 5 tabs, Karne, Bugün, Jinx'e sor, Yapay zekâ, Uyarlamalar, Günlük kupon, match detail (incl. Maçın yolu flings, scrubs and taps), Super decision, Toto program and coupon match, 0 crashes; Bilyoner fill not opened. Seen in passing: coupon match detail breaks team names mid-word ("Grenobl/e"). `npm run check` passed (947 + 33). Local, not committed. | P0 | ACTIONABLE |
| NXT-OBS-273 | 2026-12-05 | App level-up batch: Karne, Bugün neler oldu, match Ask (Android + web) | Owner asked for a holistic review for new screens and design improvements; review in `APP_LEVEL_UP_REVIEW_2026-12-05.md`; owner picked P1, P2, P3 and D1-D3. Built: BFF `GET /btb/rebuild/v2/report/series` (read-only, display only); Karne (`/karne`); Bugün neler oldu (`/today`) with a brand-bar bell; "Bu maçı Jinx'e sor"; `aria-hidden` icons; Özet week teaser on phones. D2 narrowed to Karne sample data because mock mode keeps the RB1 report unavailable by design. Same components on both surfaces, no platform exception. Local only. Next: commit/push, BFF restart and a coordinated pair with NXT-OBS-272, each behind its own approval. | MEDIUM | READY |
| NXT-OBS-272 | 2026-12-05 | Android crash in pair f7c461d, and a Jinx design pass (Android + web) | The owner sent four Android crash screenshots after installing the f7c461d APK, and asked for a deep 10/10 design review of the Jinx work. Cause: RNGH 3.3.0 cancels a reset, still-UNDETERMINED handler from `requestDisallowInterceptTouchEvent` and throws in `moveToState`. Handlers were reset because memoized gestures in `Screen` (`onEdgeSwipeBack`) and `MatchPathCard` (`pickAt`) were rebuilt on re-renders, which the new Jinx polling made frequent. Fix: `useLatestCallback` keeps one gesture identity, guarded by `gesture-identity.test.ts`. Design pass: `/ai` column overlap fixed, Turkish counters and outcomes, 44 pt touch targets on the Jinx controls, Canlı an moved next to the score, day and week paired on wide web. Pair f7c461d stays INCOMPLETE and 7cec099 remains the rollback. Local only. Next: commit/push and a new coordinated pair, each behind its own approval. | HIGH | READY |
| NXT-OBS-271 | 2026-12-04 | Jinx AI review items 1–9 (Android + web) | Owner "ilk 9 maddeyi en iyi şekilde tamamla" on `JINX_AI_CAPABILITY_REVIEW_2026-12-04.md`. Pushed on `claude/daily-coupons-flow` (`zbet-cap` `fb12cb0` and the matching `zbet-mobile` commit), not deployed: (1) cascade v2 with per-feature orders (REPHRASE lite-first, ANALYST strong in the background) and a TIMEOUT outcome; (2) news number and name check plus 57 eval cases; (3) a persisted Istanbul-day ledger with "Bu cümle yanlış" flags and ai-status v2; (4) Maç dosyası; (5) Haftanın analizi; (6) Karar incelemesi; (7) Jinx'e sor v2 with six more tools and one previous turn; (8) Canlı an; (9) retirement of the RB1 explainer route and client. Same component on both surfaces, no platform exception. Display only. Every BFF addition is opt-in by header or v2 path, so the installed 7cec099 pair keeps working. Next: BFF restart and a coordinated pair, each behind its own approval. | MEDIUM | READY |
| NXT-OBS-269 | 2026-12-03 | AI wave 3 for the competition (Android + web) | Follow-up of NXT-OBS-268; owner 2026-12-03 kept wave 3 out of the next cutover, waiting for owner decisions and the competition's criteria. Wave 3: voice input/read-aloud (Android speech, web Speech API), an on-device model path (Gemini Nano on Android, Chrome built-in AI on web, each a platform exception with a server fallback), a paid or second provider if the free daily budget (nine models, 500 shared calls per Pacific day since BFF `7f1e708`) blocks the demo (billing and secrets gate). Same boundaries as 268. Gate (owner 2026-12-03, after the 7cec099 pair): waits until the owner supplies the competition's criteria; no scope triage or build before then. | MEDIUM | DEFERRED |
| NXT-OBS-247 | 2026-11-09 | Selection Lab alternatives (Android + web) | Owner supplied two screenshots and clarified that the missing alternative selections are the concern. Las Palmas–C. Eldense shows an existing BTB decision at52′, 0–0, MsX2/1.29/two stars; comparison cards wait for publication and first-C1 history is empty. The displayed banner maps to PRODUCER_NOT_CONFIGURED in the shared client; the BFF returns that reason without a configured comparison directory. The upper existing BTB decision does not create a synchronized experimental publication. Zero-network checkpoint confirms C1_RUNTIME_NOT_REGISTERED, an empty draft watchlist, and an unvalidated form model. Actual producer/source/model work remains with TASK-0229; TASK-0230 retains that dependency. Require qualified native collection/computation, exact future fixture scope and approved registration/execution, then a real populated decision on both clients. No new rendering defect is established by these screenshots; no code, runtime or release changed. Status before 2026-11-29: OPEN / EXISTING_PRODUCER_MODEL_DEPENDENCY. | HIGH | DEFERRED |
| NXT-OBS-236 | 2026-10-31 | "Karar çıkınca haber ver" per match (Android + web) | Owner-approved follow-up from NXT-OBS-235. Needs a BFF subscription endpoint, a SAP/BFF producer event for a newly published decision and Firebase delivery; web needs its own substitute (no FCM). Blocked by NXT-OBS-074 producer continuity. BFF/Firebase/SAP changes and any release each keep their own explicit approval. Re-checked 31 October when the owner asked to continue backend work: 074 is still unresolved, so this stays deferred (owner chose the Toto facts first). Re-gated 2026-11-29 (SAP retired): the decision event now exists in the scheduler's RB1 outbox (`zbet_t_rb_out`), so the producer side is no longer SAP. Remaining: the NXT-OBS-074 PG delivery review, a BFF per-match subscription endpoint and a web substitute for FCM, each under its own approval. | MEDIUM | DEFERRED |
| NXT-OBS-237 | 2026-10-31 | Gate thresholds and red-card source knowledge in the Jinx DTO | Owner-approved follow-up from NXT-OBS-235. Showing "score 62 / threshold 70" needs the sealed RB1 policy threshold exposed by SAP, not hard-coded in BFF or client. Telling "this league never sends red cards" apart from a temporary gap needs backend league knowledge. Both are BTB - Aktif model/backend work (SAP read/activation gates), then a Mobile contract change. Scoped 31 October (ARC-1 + local source): there is no single score threshold; RB1 admits when zbet_cl_rb_score=>final_stars(...) > 0, a multi-factor rule, so a readout needs producer output and a new seal under the frozen A1–A7 regime. League red-card knowledge needs a new RB1 input model. Owner kept both deferred. Re-gated 2026-11-29 (SAP retired): RB1 runs in `zbet-cap` `core/rb` under the sealed producer identity, so a threshold readout or league red-card knowledge needs a new producer/seal (owner MODEL_LOGIC decision, BTB - Aktif), not SAP activation. | MEDIUM | DEFERRED |
| NXT-OBS-032 | 2026-07-29 | Canlı veri tazeliği | `zbet_t_matches` / canlı ana OData entity’si gerçek kaynak güncelleme zamanı yayınlamıyor. BFF yanıt zamanı SAP veri tazeliği gibi gösterilmedi. Doğru `Son veri ... önce` ve stale uyarısı için kaynakta tutulan timestamp alanı, DDIC/CDS/service aktivasyonu ve ayrı SAP onayı gerekir. Re-gated 2026-11-29 (SAP retired): the gate is now a per-match source update time recorded by the PostgreSQL intake (`zbet-cap` `core/intake`, `zbet_t_matches`) and exposed by the `api_live` views; the PG views carry no such column today. BTB owns the intake change; no SAP activation is involved. The BFF response time still must not be shown as data freshness. | HIGH | DEFERRED |
| NXT-OBS-068 | 2026-08-09 | Uygulama kullanıcı girişi | v12 pilot cold-start’ında özel BTB giriş sayfası gösterilir; metin kullanıcı adı/parola istemediğini ve gerçek kullanıcı kimliği doğrulamadığını açıklar, buton salt okunur pilot erişimine geçirir. Mobile 91/91 test ve release build geçti; fiziksel kurulum kanıtı beklenir. Gerçek kurumsal kullanıcı login’i hâlâ canlı HTTPS OIDC provider/public client, BFF `oauth` runtime ve Android App Link dış cutover’ını gerektirir. | HIGH | DEFERRED |
| NXT-OBS-074 | 2026-08-09 | Notification producer sürekliliği | Mobile/BFF health, registry ve Firebase teslimi sağlıklıydı; boşluk producer endpoint’inden önce SAP notification kuralı, job çağrısı veya SM59 sonucundadır. Kesin alt neden SAP tarafında kalıcı, secretsiz telemetry ve ayrı operasyonel onay gerektirir; Mobile cutover işi değildir. Re-gated 2026-11-29 (SAP retired): the producer is now the scheduler, RB1 decisions through `core/rb/outbox.js` (`zbet_t_rb_out` delivery states) and other notices through `core/notify/sap-sender.js`, both posting to `/v1/notifications`. The SAP job/SM59 explanation no longer applies; the gate is a PG-era delivery review of `zbet_t_rb_out` against published decisions (BTB owner). | HIGH | DEFERRED |
| NXT-OBS-089 | 2026-08-13 | Maç ve Super detay özet kartı görsel parity | Canlı kartın `Seçim / Seçim oranı / Güncel oran` üç kolonu `3396d4b` ile uygulandı ve 2026-08-21 fiziksel Xiaomi görüntüsünde 57′ canlı maçta doğrulandı. Super kartında kârın karar satırından ayrı sonuç bandında tutulması kasıtlı semantiktir; bunu geri almak açık owner tasarım kararı gerektirir ve varsayımla uygulanmaz. | MEDIUM | DEFERRED |
