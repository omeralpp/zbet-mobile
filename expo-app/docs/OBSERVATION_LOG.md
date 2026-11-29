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

Status vocabulary (read by the BTB agent, `btb-codex/config/agent-state.config.json`):
the last cell is exactly `OBSERVED` (actionable in the next `btb next cutover start`),
`READY` (validated, waiting for a release) or `DEFERRED` (behind an external gate named
in the row). Any other value makes `mobile status` report an unrecognized row. A row
that closes moves to `observation_archive/` in the same change.

| ID | Tarih | Alan | Tespit / beklenen kanıt | Öncelik | Durum |
| --- | --- | --- | --- | --- | --- |
| NXT-OBS-264 | 2026-11-29 | Post-a848861 UX candidates (Android + web) | Agent-led UX work after the accepted `a848861` pair, committed as `1ccd8f9` (unified BTB branding, navigation, palette, section icons, Super decision search) and `63bd2b1` (decision log report placement, distinct charts, compact filter wrapping). Each is described with its checks in the 2026-11-29 "local candidate" sections of CURRENT_HANDOFF.md. Validated locally on both surfaces; not released. Recorded so the next `btb next cutover start` freezes it as one batch before any coordinated release, which keeps its own approvals. | MEDIUM | READY |
| NXT-OBS-247 | 2026-11-09 | Selection Lab alternatives (Android + web) | Owner supplied two screenshots and clarified that the missing alternative selections are the concern. Las Palmas–C. Eldense shows an existing BTB decision at52′, 0–0, MsX2/1.29/two stars; comparison cards wait for publication and first-C1 history is empty. The displayed banner maps to PRODUCER_NOT_CONFIGURED in the shared client; the BFF returns that reason without a configured comparison directory. The upper existing BTB decision does not create a synchronized experimental publication. Zero-network checkpoint confirms C1_RUNTIME_NOT_REGISTERED, an empty draft watchlist, and an unvalidated form model. Actual producer/source/model work remains with TASK-0229; TASK-0230 retains that dependency. Require qualified native collection/computation, exact future fixture scope and approved registration/execution, then a real populated decision on both clients. No new rendering defect is established by these screenshots; no code, runtime or release changed. Status before 2026-11-29: OPEN / EXISTING_PRODUCER_MODEL_DEPENDENCY. | HIGH | DEFERRED |
| NXT-OBS-236 | 2026-10-31 | "Karar çıkınca haber ver" per match (Android + web) | Owner-approved follow-up from NXT-OBS-235. Needs a BFF subscription endpoint, a SAP/BFF producer event for a newly published decision and Firebase delivery; web needs its own substitute (no FCM). Blocked by NXT-OBS-074 producer continuity. BFF/Firebase/SAP changes and any release each keep their own explicit approval. Re-checked 31 October when the owner asked to continue backend work: 074 is still unresolved, so this stays deferred (owner chose the Toto facts first). Re-gated 2026-11-29 (SAP retired): the decision event now exists in the scheduler's RB1 outbox (`zbet_t_rb_out`), so the producer side is no longer SAP. Remaining: the NXT-OBS-074 PG delivery review, a BFF per-match subscription endpoint and a web substitute for FCM, each under its own approval. | MEDIUM | DEFERRED |
| NXT-OBS-237 | 2026-10-31 | Gate thresholds and red-card source knowledge in the Jinx DTO | Owner-approved follow-up from NXT-OBS-235. Showing "score 62 / threshold 70" needs the sealed RB1 policy threshold exposed by SAP, not hard-coded in BFF or client. Telling "this league never sends red cards" apart from a temporary gap needs backend league knowledge. Both are BTB - Aktif model/backend work (SAP read/activation gates), then a Mobile contract change. Scoped 31 October (ARC-1 + local source): there is no single score threshold; RB1 admits when zbet_cl_rb_score=>final_stars(...) > 0, a multi-factor rule, so a readout needs producer output and a new seal under the frozen A1–A7 regime. League red-card knowledge needs a new RB1 input model. Owner kept both deferred. Re-gated 2026-11-29 (SAP retired): RB1 runs in `zbet-cap` `core/rb` under the sealed producer identity, so a threshold readout or league red-card knowledge needs a new producer/seal (owner MODEL_LOGIC decision, BTB - Aktif), not SAP activation. | MEDIUM | DEFERRED |
| TASK-0124-PHONE-02 | 2026-10-13 | Current/event score observation | Giugliano header 0–2 and a later frame's 0–3 event require a same-frame capture to establish a mismatch. Later bounded read is final 0–4 and retains all four authentic goals; it cannot explain the earlier screen. Header/model score is unchanged. The owner accepted physical dragging/release, individual events and TalkBack on the exact latest A3 APK on 2026-10-15, closing TASK-0124. This earlier same-frame score observation remains unresolved. Status before 2026-11-29: OPEN. | MEDIUM | OBSERVED |
| NXT-OBS-032 | 2026-07-29 | Canlı veri tazeliği | `zbet_t_matches` / canlı ana OData entity’si gerçek kaynak güncelleme zamanı yayınlamıyor. BFF yanıt zamanı SAP veri tazeliği gibi gösterilmedi. Doğru `Son veri ... önce` ve stale uyarısı için kaynakta tutulan timestamp alanı, DDIC/CDS/service aktivasyonu ve ayrı SAP onayı gerekir. Re-gated 2026-11-29 (SAP retired): the gate is now a per-match source update time recorded by the PostgreSQL intake (`zbet-cap` `core/intake`, `zbet_t_matches`) and exposed by the `api_live` views; the PG views carry no such column today. BTB owns the intake change; no SAP activation is involved. The BFF response time still must not be shown as data freshness. | HIGH | DEFERRED |
| NXT-OBS-068 | 2026-08-09 | Uygulama kullanıcı girişi | v12 pilot cold-start’ında özel BTB giriş sayfası gösterilir; metin kullanıcı adı/parola istemediğini ve gerçek kullanıcı kimliği doğrulamadığını açıklar, buton salt okunur pilot erişimine geçirir. Mobile 91/91 test ve release build geçti; fiziksel kurulum kanıtı beklenir. Gerçek kurumsal kullanıcı login’i hâlâ canlı HTTPS OIDC provider/public client, BFF `oauth` runtime ve Android App Link dış cutover’ını gerektirir. | HIGH | DEFERRED |
| NXT-OBS-073 | 2026-08-09 | Bilyoner takım logoları / görsel kimlik | Mobile resolver/fallback hazır; fakat güvenilir `htpi/atpi` participant ID zinciri SAP DDIC/CDS/OData ve BFF sözleşmesinde yok. Takım adından tahmin, runtime scraping ve component içi CDN hard-code yapılmaz. İlgili operasyonel task gerçek alanları ayrı SAP yazma/aktivasyon onayıyla yayınlayana kadar Mobile yerel değişikliği yoktur. Re-gated 2026-11-29 (SAP retired): the backend prerequisite now exists. The PostgreSQL intake stores Bilyoner `HTPI`/`ATPI` as `home_part_id`/`away_part_id` (`core/intake/daily-fixtures.js`), `views-main.sql` exposes them and the BFF maps `homeParticipantId`/`awayParticipantId`. Next batch: confirm the field is populated on live matches, then wire the existing client resolver; the logo source (no name guessing, no component CDN hard-code) stays an owner decision. Status before 2026-11-29: DEFERRED. | HIGH | OBSERVED |
| NXT-OBS-074 | 2026-08-09 | Notification producer sürekliliği | Mobile/BFF health, registry ve Firebase teslimi sağlıklıydı; boşluk producer endpoint’inden önce SAP notification kuralı, job çağrısı veya SM59 sonucundadır. Kesin alt neden SAP tarafında kalıcı, secretsiz telemetry ve ayrı operasyonel onay gerektirir; Mobile cutover işi değildir. Re-gated 2026-11-29 (SAP retired): the producer is now the scheduler, RB1 decisions through `core/rb/outbox.js` (`zbet_t_rb_out` delivery states) and other notices through `core/notify/sap-sender.js`, both posting to `/v1/notifications`. The SAP job/SM59 explanation no longer applies; the gate is a PG-era delivery review of `zbet_t_rb_out` against published decisions (BTB owner). | HIGH | DEFERRED |
| NXT-OBS-086 | 2026-08-12 | Toto notification idempotency çakışması | Kök neden Toto producer kimliğindedir: aynı gün aynı başlık/gövde stabil Toto olay kimliği taşımadığı için duplicate anahtarına düşebilir. Düzeltme ve SAP aktivasyonu yalnız `BTB Toto - Aktif` sahipliğindedir; Mobile bu iş kararını ilerletmez. Re-gated 2026-11-29 (SAP retired): the PostgreSQL Toto port sends Toto notices with a stable event id `toto:<gc>:<version>:<hash>` (`core/toto/update.js`), which the idempotency key includes, so the original cause (no stable Toto event identity) is addressed in code. Next: confirm one PG-era Toto notice and close, or reopen with a duplicate; Toto ownership of the producer is unchanged. Status before 2026-11-29: DEFERRED. | HIGH | OBSERVED |
| NXT-OBS-089 | 2026-08-13 | Maç ve Super detay özet kartı görsel parity | Canlı kartın `Seçim / Seçim oranı / Güncel oran` üç kolonu `3396d4b` ile uygulandı ve 2026-08-21 fiziksel Xiaomi görüntüsünde 57′ canlı maçta doğrulandı. Super kartında kârın karar satırından ayrı sonuç bandında tutulması kasıtlı semantiktir; bunu geri almak açık owner tasarım kararı gerektirir ve varsayımla uygulanmaz. | MEDIUM | DEFERRED |
| NXT-OBS-216 | 2026-10-24 | Activity | Later data seen; unconfirmed. Status before 2026-11-29: UNCONFIRMED. | LOW | OBSERVED |
