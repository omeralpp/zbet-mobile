# Gotham redesign — local design candidate (2026-12-09)

Base: `main` at `92bac22` (accepted pair `895323d` + BFF `feb1bc1`).
State: uncommitted working tree in `zbet-mobile`. Nothing committed, pushed,
restarted, signed for distribution or published. Commit/push, the coordinated
APK + web release and web publication each wait for separate owner approval.

Owner brief (2026-12-09): one original language, "calm, cinematic Gotham" —
Art Deco architecture, film-noir light, city geometry — for the Android app,
the desktop web client, the app icon, widgets, splash/launch and Jinx.

## Style switch (owner, 2026-12-10)

Gotham is an **alternative style behind a switch**, not a replacement: "keep
the old theme for now". Daha Fazla → Görünüm → **Gotham teması** (both
surfaces). The accepted look (`895323d`) stays the default and is restored
byte-for-byte wherever it was replaced.

- Resolution: `src/theme/theme-style.ts` reads `btb-mobile-next-style-v1`
  (SecureStore on Android, localStorage on web; `EXPO_PUBLIC_THEME_STYLE`
  preview override) at load, like the print. Anything but `gotham` is
  `classic`. `applyThemeStyle()` stores the choice, tells the widgets and
  reloads the app into it.
- Pattern: where Gotham redrew a component, the accepted one is kept as
  `*Classic` (`AppLaunchScreenClassic`, `JinxAvatarClassic`, `BtbIconClassic`)
  and the export dispatches on `gotham`; smaller differences are inline
  `gotham ? … : …` with the classic value equal to `92bac22`.
- Palettes: `palettesByStyle`, `accessibleColorsByStyle`, `statusTextByStyle`,
  `surfaceGradientsFor()`; tests cover both styles in both prints.
- Widgets: `BtbWidgetModule.setStyle` stores the style; `BtbWidgetTheme`
  resolves classic or Gotham palettes. Classic uses the accepted layout and
  drawables; Gotham uses `btb_notification_widget_gotham.xml` and the
  `*_gotham` drawables. Both fit the three height tiers (the classic widget
  drops shortcuts at COMPACT and goes to one line at SLIM).
- Web: `public/theme-ground.js` adds `btb-gotham` to `<html>` before the
  bundle, so the page ground matches the style from the first paint.
- Kept in both styles (they are fixes, not style): the team-name clip fix on
  match detail and the widget height tiers.

**Logo (owner, 2026-12-10): "I am happy with my logo; don't touch it, only
recolour it for Gotham and the bat emblem."** The Gotham shield is now the
accepted shield's exact geometry (every path, verified by test and by a 0
alpha difference against the classic mark) in Gotham colours, owner choice
C: an animated-series cape-blue rim (`capeLight #8EA8DE` → `cape #3A4F82`)
around a night field, an emblem-yellow (`signal #F2C230`) rising line at its
centre, as the yellow sits on the chest of the suit, and a bone ball. Jinx's
forehead badge takes the same colours. The earlier slit/dash shield
is withdrawn. The Gotham launch now lights the ball with a signal-yellow
searchlight and draws the horizon from the ball's height (`crestBall`).
Variants drawn (C chosen; A yellow rim + blue line, B yellow rim + turquoise
line):
`.codex-artifacts/gotham-20261209/brand/recolor.png`.

**Jinx mask (owner, 2026-12-10):** in the Gotham style Jinx wears a night-blue
vigilante mask whose wings rise to the brow (option 2 of two drawn; option 1
was a plain eye mask). It sits under the eyes with eye openings, so every
blink frame stays readable; the classic Jinx has no mask. No bat ears, no
emblem: the mask is BTB's own. The logo gets no mask (owner kept the logo).
The switch copy names no third-party character ("Gece şehri"). Sheet:
`.codex-artifacts/gotham-20261209/jinx/mask.png`.

## Design language

Palette revision after the Codex review (owner, 2026-12-09): the night print
takes the deep blues of the classic animated Gotham, and the 1989 emblem
yellow becomes the signal colour. Turquoise stays BTB's action colour.

| Element | Night print | Day print | Rule |
|---|---|---|---|
| Ground / surface / soft | night `#0A0F1A` / `#131B2B` / `#1C2639` | `#EFEAE0` / `#FBF9F4` / `#E7E1D5` | animated-series night blue; paper + warm grey |
| Text / muted | bone `#EDE7DB` / `#A7B1C6` | navy ink `#121A2B` / `#4E5568` | |
| Border | steel `#2D3A55` | `#CBC2B2` | |
| Cape blue | `#3A4F82` | (artwork only) | Jinx shell, widget accents |
| Analytic blue | `#8EA8DE` | `#2F4C85` | links, info |
| Action + selected | turquoise `#33D1C1` (ink `#05211E` on it) | `#00707A` (white on it) | primary action and selected items only |
| Signal / review | 1989 yellow `#F2C230` | `#7A5C00` text, `#F8EAB0` fill | city windows, searchlights, stars, waiting/review — always with a word (BEKLİYOR, Tahmini, …) |
| Model / record | brass `#C7A36A` | `#7A5B30` | published model coupon, decision eyebrows |

Night-print contrast on the surface: text 13.99, muted 7.99, analytic blue
7.22, signal yellow 10.28, turquoise 9.05. Day print: text 16.52, muted 7.07,
blue 8.0, warning 5.94.

- Live shares turquoise with action (recorded as an owner-decided collision in
  `semantic.ts`); live always carries the pulse dot and the minute as text.
- Every screen header ends in the **file rule**: a short light slit plus a
  steel hairline; it lights (turquoise trace) only while the screen is live.
- Özet carries the **night city** cover (Art Deco skyline, stadium masts);
  the launch scene ends on the same city, so launch → Özet is one scene.
- Shape: chamfered corners, square caps, miter joins in icons; ink scoreboard
  plates; dashed edges mean "theoretical" (Toto scenario only), solid edges
  mean "of record" (Toto model coupon, settled Super verdict).
- One focus per screen: Özet leads with today's Super result as the large
  figure (full width on phones, double width on desktop); live count and
  active selection sit beneath it.

## What changed

| Area | Files | Change |
|---|---|---|
| Palette / tokens | `src/theme/experience-palette.ts`, `theme.ts`, `brand.ts`, `accessible-colors.ts`, `semantic.ts` (+ tests) | Gotham night and day prints; brand colours night/charcoal/steel/cape/bone/paper/turquoise/signal/brass |
| Brand mark | `assets/brand/gotham/btb-compact.svg` + `btb-compact-mark.png` | The accepted shield recoloured (2026-12-10, choice C): cape-blue rim, night field, signal-yellow rising line, bone ball. `assets/brand/*` (classic) is unchanged |
| Özet lead | `MetricCard.tsx` (`lead`), `TodayResultCard.tsx`, `app/(tabs)/index.tsx` | Today's Super result is the single large figure; other tiles below |
| Launch status bar | `app/_layout.tsx` | Status-bar icons follow the selected print (dark icons on the day paper; were white, 1.2:1) |
| Icon family | `src/components/BtbIcon.tsx`, `src/navigation/TabGlyph.tsx`, `BottomTabBar.tsx`, `DesktopSidebar.tsx` | Özet (shield), Canlı (score line + pulse), Raporlar (layered file), Toto (punched 1/X/2 ticket), Daha Fazla, Maçın yolu (marked time axis), Karar kanıtı (file + lens), Jinx; selected = filled body + solid signature part + turquoise slit over the tab |
| Jinx | `src/mascot/JinxAvatar.tsx` (dispatcher + Gotham), `JinxAvatarClassic.tsx`, `JinxAnimator.tsx` | Same face, lids, smirk and blink frames; steel shell, bone rim, Art Deco facets, forehead tactic arrow, one turquoise antenna light, night-blue vigilante mask with brow wings. Automatic Super news and on-demand analysis rules unchanged |
| City + header | `src/components/CitySkyline.tsx` (new), `Screen.tsx`, `app/(tabs)/index.tsx` | Özet cover; file rule under every header |
| Launch | `AppLaunchScreen.tsx` (dispatcher + Gotham scene), `AppLaunchScreenClassic.tsx`, `launch-policy.ts`, `public/index.html`, `public/theme-ground.js` (new) | Gotham: a signal-yellow searchlight finds the shield's ball, a horizon leaves the shield at the ball's height, the city rises, Özet opens on the same city. Classic: the accepted ball landing, unchanged. Web ground follows the saved theme and style before the bundle loads (CSP-safe same-origin script) |
| Match detail | `src/screens/MatchDetailView.tsx`, `src/components/MatchPathCard.tsx` | Ink scoreboard plate with bone digits and the turquoise slit between scores (both prints); team names span their column (fixes an Android clip, "AL Faisaly" → "AL"); Maçın yolu selection marks in turquoise |
| Super decision | `src/screens/RebuildDecisionView.tsx` | Read as a file in reading order: SUPER DOSYASI tab, 01 Karar (market, stars, quote), 02 Dayanaklar (consistency · pool · pressure; jumps to the evidence), 03 Karar anı, 04 Son/Sonuç skoru, 05 Sonuç (solid cell with a result-coloured left rule: a settled verdict is of record) |
| Toto | `TotoCouponBudget.tsx`, `StepSlider.tsx` | Slider fill/thumb turquoise (selection), model mark brass with a page-coloured halo so it reads over the fill; prize columns: brass solid edge = recorded model coupon, turquoise dashed = selected theoretical scenario |
| Accents | `ReorderableModuleList.tsx`, `TutorialTarget.tsx`, `BtbMascotOverlay.tsx`, refresh controls | action colour = turquoise |
| Android widgets | `modules/btb-widget/android/**` | Match file: file tab (mark · MAÇ/SUPER/TOTO DOSYASI · freshness), minute on an ink plate, match name, decision line, rating. Three tiers chosen by real size: FULL (≥156 dp, the declared `minHeight`: tab, title, two-line body, shortcuts), COMPACT (≥92 dp: tab, title, one line), SLIM (≥40 dp, the declared `minResizeHeight`: one line "title · body", 6 dp padding). Android 12+ uses size-mapped `RemoteViews`; older versions use the landscape/portrait pair from the host's min/max height; Gotham palettes and the recoloured shield in the Gotham style, the accepted widget (fitted to the same tiers) in the classic style; system splash follows the app theme on Android 12+ (`setApplicationNightMode`) |

Unchanged on purpose: navigation, routes, data meaning, calculations,
published results, Toto model/coupon/prize logic, Super/RB1 behaviour, Jinx
generation rules, BFF contract.

## Screen inventory (router)

Tabs: Özet, Canlı, Raporlar (Karar günlüğü / Günlük kuponlar / Araştırma),
Toto, Daha Fazla. Stack: `match/[key]`, `super/[key]`, `toto/[gcNo]/[version]`,
`toto/[gcNo]/[version]/match/[matchNo]`, `coupon-match/[fixture]`, `karne`,
`daily-coupons`, `today`, `jinx`, `ai`, `adaptations` (web only),
`bilyoner-fill`, `sign-in`, `auth`, `design-lab`, `+not-found`.

## Checks

- `npm run check` on the final tree (with the style switch): tsc clean,
  eslint clean, tests and tooling 995/995 + 33/33, brand assets contract
  passed; secret scan of the diff and new files clean.
- Verified web export (`node scripts/web.mjs export`): clean, 31 files scanned.
  Web: classic by default; the switch reloads into Gotham (night and day) and
  back.
- Android: x86_64 local test APK `btb-mobile-next-gotham-test-x86_64.apk`
  (emulator only, not for distribution), SHA-256 prefix `d147e7b20bc09165`,
  installed on `BTB_Mobile_API_35`. Verified: classic by default (app, launch
  and both widgets); the switch reloads into Gotham (recoloured shield,
  searchlight launch, Gotham widgets); switching off returns everything to
  classic. Captures: `device/switch/`, `deliver/10-style-switch.jpg`,
  `deliver/11-logo-recolor.png`. Note: right after an install the notification
  widget briefly shows its initial layout before the provider's first update.
- Captures (synthetic harness, sample data, 320/390/1440, both themes):
  `.codex-artifacts/gotham-20261209/after2..after7` (after7 = current palette).
- Device (emulator, live pilot BFF, read only): `.codex-artifacts/gotham-20261209/device`.
- Deliverables: `.codex-artifacts/gotham-20261209/deliver/01..09`.

## Codex review (2026-12-09) and how each point was handled

| Point | Handling | Evidence |
| --- | --- | --- |
| Day launch used white status-bar icons on paper (1.20:1) | Status bar follows the selected print | `device/cold-day5/statusbar.png`, `deliver/07` |
| Compact widget could not fit at the declared 40 dp | Third SLIM tier (one line, 6 dp padding, 34 dp content); size-mapped `RemoteViews` on Android 12+, landscape/portrait pair before; layout test asserts the fit | `deliver/08` (SLIM shown with a verification-only build that raised the COMPACT threshold; that build was deleted) |
| Toto model marker on the fill read 1.24:1 / 1.07:1 | Page-coloured halo around the brass mark | `device/slider-marker-zoom.jpg`, `deliver/05` |
| Dashed edge used for both theoretical and settled | Settled Super verdict is now solid with a result-coloured left rule; dashed stays Toto-scenario only | `deliver/01` |
| Özet had no single lead | Today's Super result leads as the large figure | `deliver/01`, `deliver/02`, device `ozet6-dark.png` |
| Performance widget inherits the palette | Checked on device in both prints; reads correctly | `deliver/08` |
| Browser cookie stores in the artifact folder | Headless render profiles removed; no cookie store remains under `gotham-20261209` | — |
| Raporlar/Karne/Kuponlar scored as a group | Scored per screen below, on device with real data | device `six-s.jpg` |

Device results (emulator `BTB_Mobile_API_35`, 1080×2400, live pilot BFF, read
only; final local APK SHA-256 prefix `a6b16c0071c1dbcb`):

| Scenario | Result |
| --- | --- |
| Cold start, night print | Icon → night system splash → light runs down the slit, horizon, city → Özet on the same city; continuous |
| Cold start, day print | Paper system splash → same scene in day print → Özet; continuous |
| First launch after install on a light OS | Paper system splash, then night app (platform exception below) |
| Theme switch | App and widget change together; the app reloads into the chosen print |
| Return from background (20 s) | Resumes in place on Maç detayı, refresh only, no launch replay |
| Session-required start | Pilot session present: sign-in route redirects to Özet; no signed-out phone path in pilot mode |
| Widget 4×2, day and night | File tab, title, body, three shortcuts; route shortcut turquoise |
| Widget one row (~100 dp), day and night | COMPACT: file tab, title, one line; shortcuts hidden (single focus) |
| Widget at 40 dp | SLIM: one line "BTB Toto · …", no tab, no shortcuts (verification build; Pixel launcher rows never go below ~100 dp) |
| Performance widget, day and night | Toto kapsamı 3/6 (Program 373) on real data, Super neti waiting; new palette |
| Raporlar / Karne / Kuponlar on real data | Karar günlüğü −0,57 (2 won · 1 lost); Karne −88,94 net, 379 won · 167 lost, weekly Jinx analysis; Günlük kuponlar 3 pending |
| Widget taps | Body → Toto (route of the stored Toto alert); Canlı → Canlı; Super → Raporlar (Karar günlüğü) |
| Super dosyası on real data | West Ham – Middlesbrough H2, 01–05 read in order, KAZANDI stamp |
| Match detail on real data | Ink plate 1‖2, full team names ("AL Faisaly" clip fixed in this batch) |
| Jinx on real data | Ready sourced note (KARAR GELEBİLİR), expanded supports, on-demand buttons; no new generation triggered |
| Keyboard (web) | 02 Dayanaklar is a focusable button with a full label; Enter/click jumps to the evidence |

Contrast (WCAG), current palette: night text 13.99, muted 7.99, analytic blue
7.22, signal yellow 10.28, turquoise 9.05 on the surface; day text 16.52,
muted 7.07, blue 8.0, warning 5.94; on-accent on turquoise 8.88. The dark card
gradient keeps at least the flat surface's separation from the page (surface
test).

## Platform exceptions

- Style switch, build-time assets: the launcher/adaptive icon, the Android
  system splash, the status-bar notification icon and the web favicon/manifest
  are compiled into the APK or web build and cannot follow a runtime switch.
  They stay classic in both styles. With Gotham chosen, the classic system
  splash shows for a moment before the Gotham launch scene; the shield has the
  same geometry in both, only its colours change. Widgets and everything
  drawn by the app follow the switch.

- First launch after a fresh install: the Android system splash follows the
  OS theme (no stored app theme yet); the app's default is night. From the
  second launch the system splash follows the app theme. Android 11 and older
  always follow the OS theme.
- Widget score: the FCM payload carries no score (RB1 outbox is BTB-owned and
  sealed), so the widget shows the minute, the decision line and the rating,
  not the score. Changing that needs a BTB/BFF contract change.
- Widget Jinx mark: the widget payload carries no sourced Jinx note, so no
  Jinx mark on the widget.
- Web: no widgets, no system splash; the HTML ground follows the saved theme.

## Scores (target ≥ 9)

Visual quality / readability / function, my assessment against the brief after
the Codex fixes, not owner acceptance.

| Screen | Visual | Readability | Function | Evidence |
| --- | --- | --- | --- | --- |
| Launch → Özet | 9.5 | 9.5 | 9.5 | `deliver/07` (both prints, dark status icons on paper) |
| Özet | 9.5 | 9 | 9.5 | `deliver/01`, `02`, device `ozet6-dark.png` (one lead figure) |
| Maç detayı + Maçın yolu | 9.5 | 9 | 9.5 | `deliver/01`, device `demo-match3` |
| Super dosyası | 9.5 | 9.5 | 9.5 | `deliver/01`, `02` (solid settled verdict) |
| Toto (1/X/2 + bütçe) | 9 | 9.5 | 9.5 | `deliver/05` (marker over the fill) |
| Raporlar (Karar günlüğü) | 9 | 9 | 9 | device `rapor6.png` |
| Karne | 9 | 9 | 9 | device `karne6.png` (real data, weekly analysis) |
| Günlük kuponlar | 9 | 9 | 9 | device `kupon6.png` |
| Jinx | 9 | 9 | 9 | `deliver/04` |
| Widget (match file + performance) | 9 | 9 | 9.5 | `deliver/08` (three tiers fit every declared size) |
| Icon family / launcher | 9.5 | 9 | 9.5 | `deliver/03`, `06` |

The widget's visual score stays at 9: the push payload carries no score, so
the widget cannot show one (platform exception above).

## Jury demo (≈ 3 minutes)

0. Daha Fazla → Görünüm → **Gotham teması** on: the app reloads into Gotham
   (off returns to the accepted look).
1. Cold start: a signal-yellow light finds the shield's ball, the horizon
   leaves the shield and the city rises; Özet opens on the same city.
2. Özet: today's Super result leads as the large figure, with the live count and active BTB selection beneath it in one
   card; tap the Super result → Raporlar (Karar günlüğü).
3. Open a decision → **Super dosyası**: 01 the decision (market, stars,
   quote), 02 supports (consistency, pool, pressure — tap jumps to the
   evidence), 03 decision moment (minute, score then), 04 latest/final score,
   05 result stamp.
4. "Maç detayını aç" → ink scoreboard; open **Maçın yolu**: drag along the
   timeline, the selected moment lights turquoise; the BTB decision mark sits
   on the minute it was published.
5. Toto → resulted program: 1/X/2 table (main pick filled, extra option
   outlined, actual result marked), **Kupon bütçesi** slider (turquoise),
   jump Minimum / Model kuponu / Maksimum, and compare the brass "Model kuponu
   · Kayıtlı" with the dashed turquoise "Seçili senaryo · Teorik".

## Remaining physical-phone checks

- Launcher icon on the owner's phone launcher (mask shape, themed icon on
  Android 13+ with "Themed icons" enabled).
- Cold start, return from background and widget deep link on the phone
  (emulator verified; timing differs on a physical device).
- Widget tiers on other hosts: landscape, launchers that allow rows under
  92 dp (SLIM on a real host), Android 11 and older (landscape/portrait pair).
  The Pixel launcher home screen does not rotate and its rows stay ~100 dp.
- The minute plate on a real live-match notification and the widget body deep
  link to a match (`btbmobile:///match/<key>`); no live match push reached the
  emulator, covered by layout tests only.
- Status-bar notification icon on a real FCM notification.
- Night blue, signal yellow and the recoloured shield in bright daylight.
