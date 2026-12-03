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

Status vocabulary (read by the BTB agent, `btb-codex/config/agent-state.config.json`):
the last cell is exactly `OBSERVED` (evidence or scope still needs triage),
`ACTIONABLE` (confirmed evidence and scoped for the next local batch),
`READY` (validated, waiting for a release) or `DEFERRED` (behind an external gate named
in the row). Use priority `P0` for security, data loss or a complete usage blocker.
Any other status makes `mobile status` report an unrecognized row. A row
that closes moves to `observation_archive/` in the same change.

| ID | Tarih | Alan | Tespit / beklenen kanıt | Öncelik | Durum |
| --- | --- | --- | --- | --- | --- |
| NXT-OBS-270 | 2026-12-03 | Data-quality notices, NXT-OBS-268 (h) (Android + web) | Split from 268 at the 2026-12-03 batch: not built. Plan: deterministic, client-side notices from signals the DTOs already carry (stale odds, missing statistics, unsettled finals), phrased by Jinx only from those facts. Frozen-intake detection waits for NXT-OBS-032 (the app cannot tell today). Display only. | MEDIUM | ACTIONABLE |
| NXT-OBS-269 | 2026-12-03 | AI wave 3 for the competition (Android + web) | Follow-up of NXT-OBS-268; owner 2026-12-03 kept wave 3 out of the next cutover, waiting for owner decisions and the competition's criteria. Wave 3: voice input/read-aloud (Android speech, web Speech API), an on-device model path (Gemini Nano on Android, Chrome built-in AI on web, each a platform exception with a server fallback), a paid or second provider if the free 150-call daily budget blocks the demo (billing and secrets gate). Same boundaries as 268. | MEDIUM | OBSERVED |
| NXT-OBS-268 | 2026-12-03 | AI waves 1–2 for an AI-in-apps competition (Android + web) | Owner wants the app's AI use at its maximum for a competition. Today: Jinx RB1 evidence explanation (`jinx-outlook.js`, validated plan with a deterministic fallback), the cited news brief (`jinx-news.js`, Google/Bing RSS plus article text), Jinx notes and mascot lines (`jinx-notes.js`), all on the free Gemini cascade (`gemini-cascade.js`, six models, 150 calls a day). Wave 1: (a) "Jinx'e sor", a Turkish assistant answering from the app's read-only BFF DTOs through function calls, citing the screen each fact came from and refusing betting advice; (b) "Günün özeti" on Özet, a daily brief of the RB1 report, Daily Coupons and Toto, written from server facts with the number check; (c) a Jinx explanation on the coupon match detail (NXT-OBS-267) comparing archive frequency, the coupon model's estimate and the odds-implied share; (d) natural-language search on Ctrl K / search, turned into existing filters by structured output; (e) a "Yapay zeka nasıl çalışıyor" transparency screen (per feature: model, sources, guardrails, fallback rate, today's budget) and an offline evaluation set measuring citation validity, number fidelity and refusal correctness. Wave 2 (owner 2026-12-03: same cutover as wave 1): (f) a Toto program explainer, per-match prediction, KURA and coverage in plain Turkish from the read-only Toto DTO; (g) a post-match "Maç hikâyesi" narrative from Maçın yolu, pressure history and settled decisions; (h) Jinx data-quality notices, deterministic detection of stale markets or frozen intake with LLM phrasing only. Budget (owner 2026-12-03): keep the existing `gemini-cascade.js` structure, strongest model first and then down the list, with its shared daily cap; no separate per-feature budget allocator. New features use that cascade with per-match/per-day caching like the existing Jinx services. Boundaries: display only, nothing reaches RB1, Super, Toto, Selection Lab or Daily Coupons; no betting advice; every number verified against server facts; deterministic fallback when the budget or provider fails; BFF restart, release and any new provider or billing keep their approvals. Local batch 2026-12-03 (unreleased, BFF not restarted): (a)-(g) built. BFF `/btb/jinx/v1/*` (coupon-reading, daily-brief, story, toto, search, ask, ai-status) behind `BTB_JINX_INSIGHTS_ENABLED`; client Özet Günün özeti, /jinx, /ai, coupon reading, match story (RB1 matches), Toto reading, Ctrl+K sentence search; offline eval 37/37. Existing cascade kept (strongest model first, one shared daily cap; owner 2026-12-03). Platform exception: the Ctrl+K palette is web only; Android reaches the same search through Jinx'e sor (Daha Fazla). Search applies only filters a route carries and lists the rest. (h) moved to NXT-OBS-270. | HIGH | READY |
| NXT-OBS-267 | 2026-12-03 | Coupon match detail redesign (Android + web) | Owner screenshot (web, Banko 03.12 Tottenham–Fulham, Ev Sahibi (1) @1.55, single-leg coupon): the screen is three text columns, a one-sentence rationale and a meta row, far plainer than match detail; the owner wants it at the app's 10/10 level. Findings: no crests, kickoff countdown or live state visual; the latest Bilyoner odd (`daily-coupon-latest-odds.v1`, already on the overview) and the Bilyoner link/fill are missing; the 197/115 archive evidence is text only, because the BFF `projectLeg` drops the published `archiveMatches`/`archiveHits` fields; a single-leg coupon ends the page. Plan: F1 client-only (hero with crests and state, odds strip published vs latest, odds-implied share, Bilyoner link, event timeline, single-leg coupon summary, tier track record from `daily-coupons-window.v2`); F2 read-only `daily-coupons.v3` exposing archive matches/hits and `estimatedProbability`, with an evidence card; F3 compact live preview from match detail. A design-canvas mock in both themes precedes code. Owner decision 2026-12-03: show `estimatedProbability` (leg, and coupon-level for the tier). Label it as the coupon model's estimate beside the archive frequency and the odds-implied share, never as a calibrated probability, an edge or a value claim (probability work stays retired without calibration credit). Display only; no Daily Coupons model, selection or publication change. Local batch 2026-12-03 (unreleased): F1-F3 built (hero, prices, evidence card with BFF `GET /btb/daily-coupons/v2/evidence`, Jinx reading, Seçimin yolu, tier karnesi, two-column wide layout); checked in both themes on mocks. | MEDIUM | READY |
| NXT-OBS-266 | 2026-12-03 | Match detail Bilyoner link without a selection (Android + web) | Owner screenshot (web, Kitchee SC–Kuching FA, AFC Kupası, 38′, 0–0, "MAÇ İZLENİYOR · Şu anda seçim yok"): the detail hero shows no Bilyoner button. Today `MatchDetailView.tsx` renders `BilyonerButton` only when `hero?.playable`, so a watched match with no published selection has no way to open its Bilyoner page. Owner asks for the plain "Bilyoner'de aç" link (`buildBilyonerMatchUrl(match.id)`) on every match detail, also when there is no selection. Scope: the plain link only; the betslip fill (`BetslipFillPanel`) stays limited to a playable selection. Expected evidence: Android and web detail of a no-selection live match show the button and it opens the match page; a playable selection still shows both the link and the fill. Local batch 2026-12-03 (dirty checkpoint, unreleased): link always shown, fill only for a playable selection; unit test added. | MEDIUM | READY |
| NXT-OBS-247 | 2026-11-09 | Selection Lab alternatives (Android + web) | Owner supplied two screenshots and clarified that the missing alternative selections are the concern. Las Palmas–C. Eldense shows an existing BTB decision at52′, 0–0, MsX2/1.29/two stars; comparison cards wait for publication and first-C1 history is empty. The displayed banner maps to PRODUCER_NOT_CONFIGURED in the shared client; the BFF returns that reason without a configured comparison directory. The upper existing BTB decision does not create a synchronized experimental publication. Zero-network checkpoint confirms C1_RUNTIME_NOT_REGISTERED, an empty draft watchlist, and an unvalidated form model. Actual producer/source/model work remains with TASK-0229; TASK-0230 retains that dependency. Require qualified native collection/computation, exact future fixture scope and approved registration/execution, then a real populated decision on both clients. No new rendering defect is established by these screenshots; no code, runtime or release changed. Status before 2026-11-29: OPEN / EXISTING_PRODUCER_MODEL_DEPENDENCY. | HIGH | DEFERRED |
| NXT-OBS-236 | 2026-10-31 | "Karar çıkınca haber ver" per match (Android + web) | Owner-approved follow-up from NXT-OBS-235. Needs a BFF subscription endpoint, a SAP/BFF producer event for a newly published decision and Firebase delivery; web needs its own substitute (no FCM). Blocked by NXT-OBS-074 producer continuity. BFF/Firebase/SAP changes and any release each keep their own explicit approval. Re-checked 31 October when the owner asked to continue backend work: 074 is still unresolved, so this stays deferred (owner chose the Toto facts first). Re-gated 2026-11-29 (SAP retired): the decision event now exists in the scheduler's RB1 outbox (`zbet_t_rb_out`), so the producer side is no longer SAP. Remaining: the NXT-OBS-074 PG delivery review, a BFF per-match subscription endpoint and a web substitute for FCM, each under its own approval. | MEDIUM | DEFERRED |
| NXT-OBS-237 | 2026-10-31 | Gate thresholds and red-card source knowledge in the Jinx DTO | Owner-approved follow-up from NXT-OBS-235. Showing "score 62 / threshold 70" needs the sealed RB1 policy threshold exposed by SAP, not hard-coded in BFF or client. Telling "this league never sends red cards" apart from a temporary gap needs backend league knowledge. Both are BTB - Aktif model/backend work (SAP read/activation gates), then a Mobile contract change. Scoped 31 October (ARC-1 + local source): there is no single score threshold; RB1 admits when zbet_cl_rb_score=>final_stars(...) > 0, a multi-factor rule, so a readout needs producer output and a new seal under the frozen A1–A7 regime. League red-card knowledge needs a new RB1 input model. Owner kept both deferred. Re-gated 2026-11-29 (SAP retired): RB1 runs in `zbet-cap` `core/rb` under the sealed producer identity, so a threshold readout or league red-card knowledge needs a new producer/seal (owner MODEL_LOGIC decision, BTB - Aktif), not SAP activation. | MEDIUM | DEFERRED |
| NXT-OBS-032 | 2026-07-29 | Canlı veri tazeliği | `zbet_t_matches` / canlı ana OData entity’si gerçek kaynak güncelleme zamanı yayınlamıyor. BFF yanıt zamanı SAP veri tazeliği gibi gösterilmedi. Doğru `Son veri ... önce` ve stale uyarısı için kaynakta tutulan timestamp alanı, DDIC/CDS/service aktivasyonu ve ayrı SAP onayı gerekir. Re-gated 2026-11-29 (SAP retired): the gate is now a per-match source update time recorded by the PostgreSQL intake (`zbet-cap` `core/intake`, `zbet_t_matches`) and exposed by the `api_live` views; the PG views carry no such column today. BTB owns the intake change; no SAP activation is involved. The BFF response time still must not be shown as data freshness. | HIGH | DEFERRED |
| NXT-OBS-068 | 2026-08-09 | Uygulama kullanıcı girişi | v12 pilot cold-start’ında özel BTB giriş sayfası gösterilir; metin kullanıcı adı/parola istemediğini ve gerçek kullanıcı kimliği doğrulamadığını açıklar, buton salt okunur pilot erişimine geçirir. Mobile 91/91 test ve release build geçti; fiziksel kurulum kanıtı beklenir. Gerçek kurumsal kullanıcı login’i hâlâ canlı HTTPS OIDC provider/public client, BFF `oauth` runtime ve Android App Link dış cutover’ını gerektirir. | HIGH | DEFERRED |
| NXT-OBS-074 | 2026-08-09 | Notification producer sürekliliği | Mobile/BFF health, registry ve Firebase teslimi sağlıklıydı; boşluk producer endpoint’inden önce SAP notification kuralı, job çağrısı veya SM59 sonucundadır. Kesin alt neden SAP tarafında kalıcı, secretsiz telemetry ve ayrı operasyonel onay gerektirir; Mobile cutover işi değildir. Re-gated 2026-11-29 (SAP retired): the producer is now the scheduler, RB1 decisions through `core/rb/outbox.js` (`zbet_t_rb_out` delivery states) and other notices through `core/notify/sap-sender.js`, both posting to `/v1/notifications`. The SAP job/SM59 explanation no longer applies; the gate is a PG-era delivery review of `zbet_t_rb_out` against published decisions (BTB owner). | HIGH | DEFERRED |
| NXT-OBS-089 | 2026-08-13 | Maç ve Super detay özet kartı görsel parity | Canlı kartın `Seçim / Seçim oranı / Güncel oran` üç kolonu `3396d4b` ile uygulandı ve 2026-08-21 fiziksel Xiaomi görüntüsünde 57′ canlı maçta doğrulandı. Super kartında kârın karar satırından ayrı sonuç bandında tutulması kasıtlı semantiktir; bunu geri almak açık owner tasarım kararı gerektirir ve varsayımla uygulanmaz. | MEDIUM | DEFERRED |
