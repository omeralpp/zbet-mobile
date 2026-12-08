# Functional review of the jury polish, 2026-12-08

Owner request: test Android and web end to end with real user flows, record
the findings, fix the confirmed bugs locally, rerun the same scenarios, and
deliver a verified release candidate with a release decision per screen.
Commit/push, BFF restart, signed APK distribution and web publication each
wait for their own approval. None of them happened in this review.

**Release outcome (added 2026-12-08):** the fixes were committed as `895323d`
and released as the coordinated pair
`client-895323d9faf8107414da8b36ccae82f7218a972d-E2919C49F6DD-3098CE17C45C`
with BFF `feb1bc1` after the owner approved all four gates. The owner passed
phone tests P1–P7 (B1 did not reproduce on the phone) and the web smoke; the
batch is COMPLETE. Receipts: `btb-codex/docs/evidence/mobile-functional-895323d-*.json`.

## Versions (kept separate)

| Version | What it is | State |
| --- | --- | --- |
| Live pair `e594777` + BFF `71b00a8` | Accepted pilot pair | Running, untouched |
| Delivered `24749e5` + BFF `feb1bc1` | Jury polish, pushed | APK `btb-mobile-next-24749e5-jury-arm64.apk`, SHA-256 `C86873F1F7CD87C69B54DCA6BA2F52F79F11BBC56CEE829E2CFDFD02799B4569`, private Drive delivery, not installed; BFF `feb1bc1` not running live; web not published |
| **New local candidate** = `24749e5` + this review's working-tree changes | Functional fixes F1–F6 | Uncommitted. Test APK `btb-mobile-next-functional-test2-x86_64.apk` (SHA-256 `841ceef2…fb8bc7c`), emulator only, never for distribution. Verified web export in `.codex-artifacts/functional-20261208/web-fix` |

A release needs a new commit, a new signed APK and a matching web export
built from that commit. Neither `C86873F1…` nor the test APK is the candidate
binary.

## Evidence types

- **Real pilot data, emulator**: the test APK on `emulator-5554` (1080×2400)
  against the live BFF `71b00a8` through `api.surklase.com`.
- **Real data, isolated BFF**: `feb1bc1` started read-only from
  `C:/dev/btb-runtime/releases/mobile-jury-24749e5-cap-feb1bc1` on
  127.0.0.1:4104, without the news/collector services, notifications,
  betslip agent or web host. Used for Toto budget DTOs, then stopped.
- **Controlled data, web**: the verified edge export served by the functional
  harness (`preview-fn.ts`) with latency, failure, 404/401/503, offline and
  runId controls. Labelled "YEREL ÖRNEK · GERÇEK VERİ DEĞİL".
- **Physical phone**: none in this review. See the test list at the end.

## Release decision per screen

Score = functionality out of 10 after the fixes; target ≥ 9.

| Screen | Flows checked | Bugs found → fix | Retest | Score | Decision |
| --- | --- | --- | --- | --- | --- |
| Özet | Load, refresh, metric tiles, coupon list, return from detail, 50 s offline, background 70 s | F5: one failed background refresh removed today's published coupons → keep the last verified list; the error card shows only when nothing has loaded | Web: 3 failed attempts keep the list; cold failure shows the card; retry recovers. Android: coupons kept through 50 s offline | 9 | Ready (Android tied to B1) |
| Canlı | Canlı/Tümü/Seçimler, search, pin, refresh keeps filters, compact setting | F6: compact list added an empty "Şu anda seçim yok" line to every pre-match card, making it taller than normal → phone compact skips it like the full card (desktop dense rows unchanged) | Web: 0 empty lines, same height as normal. Android: 3.2 vs 3 cards, no empty lines | 9 | Ready |
| Maç detayı | Timeline drag, fast fling ×3, edge back ×3, 70 s background, today's coupon match | — | No FATAL/ANR, same PID, same screen | 9 | Ready; a running live match was not available (0 live at test time) → check one on the phone (P6) |
| Super kararı | Opened from Raporlar → Dün → search "Kas" | F1: "Maç detayını aç" led to "Kayıt bulunamadı" after the day's match rows were cleared → link only while the record exists, otherwise a note | Correct record: 65′ 1–0, 1.24, final 1–1, WIN +0.24, pool 45/58, 2/2. Web 404 → note in 0.8 s; Android new build shows the note | 9 | Ready |
| Raporlar · Karar günlüğü | Date arrows, search, filters, counters, back keeps date/search/scroll | — | Summary covers the whole period and says so | 9 | Ready |
| Raporlar · Günlük kuponlar | Today/yesterday counters, past leg → record, Bilyoner open vs fill | F2: past leg "Maçın tüm istatistikleri" led to "Kayıt bulunamadı" → same rule as F1 | Today 3/3 pending; yesterday 2 won 1 lost, +1.83; Riskli 1.34×1.36×1.93 = 3.52. Web both states. Android: today's leg link opens the real match; yesterday's leg shows the note | 9 | Ready |
| Bilyoner open vs fill | Open today coupon vs settled coupon | — | Open coupon: fill is primary, "Bilyoner'de aç" secondary, overwrite warning, computer fill. Settled: only "Bilyoner'de aç". Fill not pressed (no real fill); rule `canFillOnBilyoner` is unit-tested | 9 | Ready |
| Karne | Header, curve, star table | — | 375 + 166 = 541, 69.3 %; chart label is the low point by design | 9 | Ready |
| Toto list/detail | Real 20 programs, 373 detail, pull-to-refresh | — | 373: 1,728 = 2⁶·3³ columns, ₺17,280, limit 2,500. 371: 9/15, 13/15, ₺3,735.16. 369: ₺533.40. Pull-to-refresh: no crash | 9 | Ready |
| Kupon bütçesi | Real DTOs from isolated `feb1bc1`: 6 programs; slider min/model/max; runId change; retry, double tap, offline, slow | — | 50 steps each; cost = columns × unit; product of picks = columns; none above the limit; model step = published coupon; 371/2 model scenario ₺3,735.16 / net −₺13,544.84 exact; at Maksimum the scenario moves (₺864.24) while the recorded prize and 9/15, 13/15 stay fixed; new runId moves the slider to the new model step with a notice. Android with BFF `71b00a8`: card degrades with "server does not send budget data yet" | 9 web · Android pending | Ready on web data; Android needs B2 |
| Jinx | Passive opens, explicit request, double tap, error/retry, ask screen, daily bubble | F3: double tap sent two AI/ask/fill requests → single-flight gate | Triple tap = 1 POST; retry after error = 1 more; passive opens GET only; daily bubble matches Özet ("Bugün öneri yok") | 8 | Ready with note: the suggested question "Şu an canlı kaç maç var?" answers "kayıt bulamadım" when 0 matches are live (BFF `NO_FACTS`; O1) |
| Arama, giriş, Daha Fazla | Settings toggles persist, compact, session 401 | F4: 404/401/403 were retried twice before the UI reacted → no retry for those categories | 401: banner "Oturumu yenile", 12 requests, no retries | 9 | Ready |

## Bugs fixed in this review

| ID | Where | Fix |
| --- | --- | --- |
| F1 | `src/screens/RebuildDecisionView.tsx` | Match link only while the match record exists; NOT_FOUND → "Maç kaydı gün sonunda kapandı; karar ve sonuç bu sayfada." |
| F2 | `src/screens/CouponMatchDetailView.tsx` | Same rule for the coupon leg's statistics link (it already loads the match with `retry: false`) |
| F3 | `src/api/single-flight.ts` (new) in `JinxInsights`, `JinxNote`, `BetslipFillPanel`, `app/jinx.tsx` | One request per press until the previous one settles |
| F4 | `src/api/query-retry.ts` (new) in `AppProviders` | No retry for NOT_FOUND, SESSION, FORBIDDEN; others keep two retries |
| F5 | `src/components/DailyCouponsOverview.tsx` | Keep the day's last verified list after a failed refresh |
| F6 | `src/components/MatchCard.tsx` | Phone compact card skips the empty pre-match decision line |

Regression tests: `query-retry.test.ts`, `single-flight.test.ts`,
`daily-coupons-overview-source.test.ts`, and three source assertions in
`pager-navigation.test.ts`.

## Release blockers

- **B1 — Android recovery after network loss (unconfirmed on a phone).** On the
  emulator, after Wi-Fi and mobile data were off for 50 s, the running app
  never loaded the match list again ("Maç listesi doğrulanamıyor", manual
  refresh and "Tekrar dene" failed for 4 minutes). The BFF answered 200, the
  live payload passed the client schema (48 matches), and a restarted app
  loaded at once. Likely a pooled connection that died silently (the app has
  no OkHttp ping interval) or an emulator NAT artefact. Android normally
  resets sockets when a network is lost, so a phone may not reproduce it. If
  P1 reproduces it, it blocks the Android release and needs a native client
  fix. Web is not affected.
- **B2 — Budget data needs the BFF.** Kupon bütçesi shows real data only after
  `feb1bc1` runs live (BFF restart, approval, idle jobs). Until then Android
  and web degrade to the read-only notice, and jury demo step 6 uses the
  sample build.
- **B3 — Coordinated release.** Commit/push of this review, a new signed APK
  and the matching web export from the same clean pushed commit, delivery,
  installation and both smoke checks. Each step has its own approval.

## Open, not blockers

- O1 — Jinx: with 0 live matches the suggested question gets `NO_FACTS`.
  Better: answer "Şu an canlı maç yok". BFF change, separate batch.
- O2 — A resulted program with zero prize shows "Teorik ikramiye —" on the
  card and header, while the budget shows ₺0,00. The BFF maps 0 to `null` on
  purpose (TASK-0109).
- O3 — From the jury review: Raporlar segment labels wrap at 320 dp; two
  onboarding overlays on first open; Jinx ask placeholder truncated at 320 dp.

## 90-second jury demo, played

1. Özet: real data, next match, tiles, today's results. Passed.
2–3. Canlı maç and Maçın yolu: no match was live during the test. Timeline
   drag, fling and back were verified on today's match and on the harness
   `rich` case. On demo day, pick a running match.
4. Super karar: Kasımpaşa – Göztepe from Raporlar. The former dead end is now a
   note, so this step no longer breaks the story.
5. Toto 371: 9/15, 13/15, ₺3,735.16 on real data. Passed.
6. Kupon bütçesi: real DTOs on the web harness. Real-data Android after B2.

## Checks on the final source

- `npm test`: 991/991. `npx tsc --noEmit`: clean. eslint on every changed
  file: clean. `git diff --check`: clean. No secrets in the diff.
- Android production bundle: `expo export --platform android`, 2,435 modules,
  `index-442f13c7….hbc`.
- Verified web export (`node scripts/web.mjs export`): clean, 30 files, edge
  mode.
- Test APK x86_64 with all fixes: built and installed on the emulator, same
  scenarios rerun.

## Physical phone test list

1. Özet → airplane mode 60 s → off → within 30 s the tiles and Canlı load
   without restarting the app (B1).
2. Raporlar → Günlük kuponlar → Dün → a leg → note in place of the link;
   today's leg → link opens the match.
3. Raporlar → Dün → search "Kas" → Kasımpaşa – Göztepe → note; back keeps the
   date and search.
4. Daha Fazla → Kompakt liste on → Canlı → Tümü: no "Şu anda seçim yok" rows,
   then turn it off.
5. "Jinx yorumlasın" double tap → one reading.
6. A running live match: timeline drag, fast fling, edge back.
7. After the BFF restart: Toto 373 budget min/model/max; 371 model step
   ₺3.735,16 with the recorded prize unchanged.
