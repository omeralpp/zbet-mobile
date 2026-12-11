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

**Jinx cowl (owner, 2026-12-10, owner-only pilot, Gotham only):** the earlier
vigilante eye mask is replaced by a full night-blue Batman cowl
(`cowlPath`). It covers the top and sides of the head, the brow and the
bridge of the nose, and rises to two tall pointed ears with an angular brow,
so the silhouette reads at 24 px. Jinx's own eyes, blink frames, smirk and
lower face show through. The ear cups are smaller and lower so the cowl's
sides stay clear. The antenna light moves onto the right ear, and the cowl
carries BTB's rising line, not a bat emblem. The classic Jinx is unchanged
and the logo gets no cowl. The switch copy still names no third-party
character ("Gece şehri"). Sheet, every frame at 24/32/48 px in both prints:
`.codex-artifacts/gotham-20261209/jinx/cowl.png`.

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
| Jinx | `src/mascot/JinxAvatar.tsx` (dispatcher + Gotham), `JinxAvatarClassic.tsx`, `JinxAnimator.tsx` | Same face, lids, smirk and blink frames; steel shell, bone rim, Art Deco facets, one turquoise antenna light on the right ear, full night-blue cowl with pointed ears, angular brow and nose bridge, BTB rising line on the cowl. Automatic Super news and on-demand analysis rules unchanged |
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

## Case-file opening, quote card and Jinx's stamp (2026-12-10)

Owner direction: "Jinx is opening the night's match file."

- **Daily launch** (`AppLaunchScreen`, Gotham only): the shield now sits in a
  folder tabbed GECE DOSYASI. At night a searchlight rises from the skyline,
  crosses it and lands on the football (`beamGeometry`, `SearchBeam`); on the
  paper print a desk lamp above the right edge swings onto the same dossier.
  The beam rides the existing `sweep`/`sweepOpacity` values, so the accepted
  launch window (800 ms intro, 500 ms reduced-motion hold, 900 ms brand cap,
  readiness-bound completion) is unchanged. Reduced motion shows the static
  composition without the beam. The horizon and skyline hand-off into Özet
  stay as accepted. The cowled Jinx sits at the file's corner and arrives
  with the wordmark (static under reduced motion). Classic launch is
  untouched.
- **Replay** ("Gotham açılışını izle", Daha Fazla → Görünüm, Gotham only):
  `GothamOpeningReplay`, a full-screen modal of about 3 s
  (`gothamReplayTimeline`). Order: the file comes out of the dark, Jinx
  arrives and lifts the cover, the light crosses the skyline and finds the
  ball, the ball answers, the horizon leaves for the city, and Jinx reads one
  quote. Silent. Closed by "Kapat", the system back or Escape; on the web,
  Escape works from the first frame, not only after the fade-in. Under reduced
  motion it shows the finished composition at once. It waits for the
  motion preference before playing: an unknown preference would have
  settled the scene before the first frame. Layout (`replayLayout`): a short
  landscape window places the artwork left and the quote right; a short
  portrait window scales the artwork down. The quote panel is bounded and
  scrolls with larger text, and Kapat stays above it. Checked in Chromium at
  680 × 320, 844 × 390, 130 % zoom and a 300 × 138 stress case.
- **Quote bank** (`gothamQuotes`): original English, shown as-is in every app
  language (`lang="en"`), introduced by Jinx ("Jinx dosyadan okuyor") and
  credited to Batman with the work, episode and year. The replay never
  repeats the quote it just showed while another exists (`pickGothamQuote`).
  Only lines that an official DC page prints verbatim and ties to a named
  work enter the bank. Both entries are **EXACT**:
  - "I am vengeance. I am the night. I am BATMAN!": Batman: The Animated
    Series, "Nothing to Fear" (1992).
    [DC press release, DC Publicity, 2022-12-12](https://www.dc.com/blog/2022/12/12/dc-shop-releases-exclusive-batman-the-animated-series-30th-anniversary-merchandise-and-apparel).
    It replaces the PARTIAL record from the Conroy tribute, which cut the
    line at "I am...".
  - "Criminals are a superstitious cowardly lot…": Detective Comics #33
    (1939), Batman's origin, spoken by Bruce Wayne.
    [DC editorial, 2023-09-15](https://www.dc.com/blog/2023/09/15/lighting-up-the-night-twelve-moments-that-defined-batman).
    The sentence continues in the comic, so the card ends with an ellipsis.

  With two lines the replay always avoids an immediate repeat (in-memory, per
  app run). Selection stays local.
  The automatic Super news and the on-demand Jinx paths are unchanged, and
  the quote is never generated.
- **Easter egg**: a pinned match whose status is FINISHED carries Jinx's
  "TAMAMLANDI" stamp on its Canlı card, in its own row under the card body
  (`showsCaseClosedStamp`). The stamp opens `/match/<key>?moment=last-event`.
  The detail screen scrolls to Maçın yolu once, and the timeline starts on the
  last goal or red card (`lastEventKey`), or on its usual default when there
  is none. "Last" follows the real chronology: the minute first, then the
  provider's stoppage time from the minute label (a red card at 90+3 and a
  goal at 90+5 both carry minute 90, so the goal wins), then the provider's
  timeline order. The rail and Önceki/Sonraki an use the same order
  (`compareMoments`), so from the stamp's goal the next moment never steps
  back to the earlier red card. Finished matches are listed under Tümü with "Tahminsizler dahil",
  so the stamp appears there.
- **Licensing**: the quotes, the Batman name and the recognisable cowl
  silhouette are DC property. They are fine only in the owner-only pilot with
  Gotham enabled, and need a licensing decision before any public release.
  The shield, skyline and Jinx himself are original BTB art, and there is no
  bat emblem.
  The owner approved the original BTB back-view cape and grappling motion on
  2026-12-11 for this owner-only Gotham pilot. Include both in the licensing
  decision before any public release.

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
- Case-file opening on the phone: the beam frames and the cowled Jinx in the
  800 ms window on a cold start, the static reduced-motion composition, the
  replay's back gesture, landscape and Android font scale, and TalkBack
  reading of the quote card and the stamp.
- The cowled Jinx on the device: the corner mascot and its scenes, the blink
  frames at real density, and the light and dark prints.
