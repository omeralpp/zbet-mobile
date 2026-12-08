# Jury polish review (2026-12-08)

Local candidate on `main` after `6a3be63` (Toto coupon budget batch kept).
Uncommitted; nothing restarted, built for distribution or published.

## Changes

| File | Change | Why |
|---|---|---|
| `src/components/TotoProgramCard.tsx` | Metrics wrap as whole items; the structure item may shrink, numbers never do | At 320 dp the real card broke `₺17.280` across two lines |
| `src/components/TotoCouponList.tsx` | No status label on rows that have not started (live and resulted rows keep it) | 15 identical `BEKLİYOR` labels hid the 1/X/2 picks |
| `src/web/TotoCouponGrid.tsx` | Same rule on the desktop grid: `—` in subtle text, status kept as `aria-label` | Web parity |
| `src/components/MatchCard.tsx` | A not-started card without a pick, hero or pending publication shows no decision box | 48 `BAŞLAMADI · Şu anda seçim yok` boxes in the Canlı fixture list |
| `src/screens/MatchDetailView.tsx` | Unplayed matches show `–` (label `Skor yok`) instead of `0–0`; the sticky line drops the score | `0–0` before kickoff read as a live score |
| `src/components/JinxInsightCard.tsx`, `JinxInsights.tsx` | `headless` mode for the weekly report: only the source line under the section header | Karne repeated the `Haftanın analizi` header |
| `src/screens/CouponMatchDetailView.tsx` | `Bilyoner'de aç` becomes secondary when `Bilyoner'de doldur` is available | Two equal primary buttons; one primary action per screen |

Unchanged on purpose: Toto model, published coupon, recorded prize, budget
behaviour, Jinx budget and the GET-never-generates contract, Super decision
detail (already separates decision moment, last score and decision result).

## Screen check

Scores: hierarchy / action / consistency / accessibility / smoothness, averaged.
Sample = mock web build or synthetic harness; Pilot = emulator against the live
pilot BFF (`71b00a8`), read only.

| Screen | Before | Fix | After | Evidence |
|---|---|---|---|---|
| Özet | 9 | — | 9 | Web 320/390/1440 both themes; pilot 320 dp; scroll kept on back (678 → 678) |
| Canlı (live + fixture) | 7 | quiet pre-match cards | 9 | Pilot 320 + 1080 before/after; web scroll kept on back (895 → 895); horizontal tabs stay in screen |
| Match detail | 8 | no `0–0` before kickoff | 9 | Pilot pre-match 1080; harness rich/loading/error/pending; timeline drag 2/2 → 1/2 with page scroll unchanged |
| Super decision detail | 9 | — | 9 | Harness `superDetay` 390/1440; moment, last score and result separated |
| Raporlar + subtabs | 8.5 | — | 8.5 | Web all subtabs; pilot 320 — segment labels wrap at 320 dp (open) |
| Karne | 8 | single weekly header | 9 | Web 390/1440 before/after |
| Günlük Kuponlar + coupon detail | 8 | one primary action | 9 | Web 375 (mock); pilot Android 1080 (Dengeli, Wigan – Doncaster) |
| Toto list | 7.5 | metrics never split | 9 | Pilot 320 + 1080 before/after |
| Toto program detail (active) | 7 | pending labels removed | 9 | Pilot 373 and mock 390/1440 before/after |
| Toto program detail (resulted) | 9 | — | 9 | Pilot 367 + 371; hit/coverage legend and prize visible |
| Kupon Bütçesi | 9 | — | 9 | Previous batch: keyboard, mouse, touch; recorded result fixed while sliding. Pilot BFF lacks budget data → shows the absent notice (expected until BFF restart) |
| Jinx (Özet, match, Karne, ask) | 8.5 | — | 8.5 | Harness log GET-only on open; same Super news on two screens; placeholder truncated at 320 (open) |
| Search, sign-in, Daha Fazla | 9 | — | 9 | Web 390/1440 both themes; pilot `Daha Fazla` 320 |

No 10s: the physical phone, live in-play flows and the budget on real data
are not verified.

## Checks

- `npm test` 984/984, `tsc --noEmit`, `eslint src app` clean.
- Verified web exports (edge and mocks) clean; Android x86_64 test APK
  built locally (emulator only, not distribution).
- Captures: `.codex-artifacts/jury-polish-20261208/` (`before-*`, `after-*`,
  `android`, `android-after`, `compare`).

## 90-second jury flow

1. **Özet (0–10 s)**: date, next match, live count, today's Super results.
2. **Canlı maç (10–25 s)**: open a live match. On demo day pick a running
   match; synthetic fallback is the harness `rich` case.
3. **Maçın yolu (25–40 s)**: drag the timeline; show important moments and
   the pool record.
4. **Super karar kanıtı (40–55 s)**: Kasımpaşa – Göztepe (7 Dec), MS 1.5 üst,
   ★3, odds 1.24, decided at 65′ with 1–0, pool 45/58, votes 2/2, result
   WIN +0.24. Its match record is wiped, so open it from the Super list.
5. **Toto sonuçlanan program (55–75 s)**: Program 371, 1,728 columns,
   9/15 main hits, 13/15 coverage, theoretical prize ₺3,735.16.
6. **Kupon Bütçesi (75–90 s)**: move the slider; picks change, the recorded
   prize stays fixed. Needs the BFF restart for real data; until then show the
   sample build.

## Remaining

- Physical phone test (touch, fast scroll stop, gestures).
- BFF restart (with approval, jobs idle) for budget data on the pilot.
- Coordinated APK + web release under its own approvals.
- Open, not changed: Raporlar segment labels wrap at 320 dp; two onboarding
  overlays on first open; Jinx ask placeholder truncated at 320 dp.
