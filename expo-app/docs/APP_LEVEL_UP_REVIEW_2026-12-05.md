# App level-up review (2026-12-05)

The owner asked (2026-12-05): "uygulamayı bütünsel olarak inceleyip web ve
app'e değer katabilecek yeni ekran veya tasarım iyileştirmesi var mı, ekranda
neleri gösterebiliriz, uygulamaya nasıl seviye atlatabiliriz".

Method:
- inventory of routes, screens, components, client API methods and BFF
  routes;
- a walk of every tab in the mock web build, on phone (420 px) and desktop
  (1440 px), in both themes;
- the open and deferred observation items;
- the data limits of the BFF report and coupon routes.

Production data was not read. The live site sits behind Cloudflare Access.

## 1. Where the app stands

The client is mature and wide. Five tabs:
- **Özet:** reorderable modules, Jinx day and week, coupons, live
  highlights, recent Super decisions, Toto.
- **Canlı:** filters, search, pins, and a desktop list-and-detail split.
- **Super:** the Karar günlüğü in three cohorts, with periods.
- **Toto:** program list and detail.
- **Daha Fazla:** settings, Jinx, adaptations.

Beyond the tabs:
- match detail with Maçın yolu, pressure, statistics, standings, form, news,
  Selection Lab and the Jinx readings;
- coupon match detail, Bilyoner fill, Jinx'e sor and `/ai`;
- desktop extras: Ctrl+K command palette, sidebar and shortcuts;
- Android home-screen widgets.

The BFF and client match: every BFF route has a client method, so no
served data sits unused. The gains are in two places:
- **Horizon:** every screen answers "today", "7 days" or "30 days". None
  answers "since the model started" or "is it getting better?".
- **Connections:** data lives per match and per day. Nothing ties a team, a
  star level or a day's events together.

## 2. Proposals, ranked by value for effort

| # | Proposal | Value | Data | Gates |
| --- | --- | --- | --- | --- |
| P1 | **Karne** screen: performance since RB1 started (2026-10-18) | Highest | One small read-only BFF route | `zbet-cap` commit/push and BFF restart; new pair |
| P2 | **Bugün neler oldu** event feed | High; web's substitute for push | Existing client queries | New pair only |
| P3 | **Jinx'e sor from match detail**, with the match already chosen | Medium, cheap | Existing Ask v2 tools | New pair only |
| P4 | **Takım sayfası**: form, table, BTB history on that team, next fixture | High, larger | New BFF route by team | `zbet-cap` and restart; new pair |
| P5 | **App shortcuts**: Android launcher long-press and web install manifest | Medium | None | New APK (native config) |
| D1 | Web icons: `accessible={false}` → `aria-hidden` (52 places) | Hygiene, a11y | None | New pair only |
| D2 | Mock RB1 report so Super and Karar incelemesi can be previewed | Dev quality | Mock only | None |
| D3 | Özet on phones: the week card becomes a one-line teaser opening Karne | Medium | P1 | Follows P1 |

### P1 Karne: "is BTB working, and is it getting better?"

What it shows. Every figure exists in RB1 records today.
1. **Since the start:**
   - settled decisions, hit rate and net units, at one unit per
     recommendation;
   - the match-clustered 95 % interval the report already computes;
   - a pilot caveat: "Pilot dönemi; kalibrasyon kanıtı değil".
2. **Cumulative net units per day:** a line, with daily bars beneath.
   Weekly gridlines show the trend at a glance.
3. **Star calibration**, "Yıldız sözünü tutuyor mu?": for 1★ to 5★, the
   hit rate next to the average implied probability of the odds taken.
   - This is the honest test of the star scale.
   - It needs one added BFF field, `avgImpliedProbability` per star bucket.
4. **Markets:** hit rate and net per market, from the report's existing
   `byMarket`, sorted by settled count. Small samples are greyed.
5. **Günlük kupon karnesi:** Banko, Dengeli and Riskli won/lost counts and
   net, from the daily coupon window.
6. **Toto karnesi:** main hits and coverage hits per resulted program, as a
   small multiple.

Where it opens from:
- Özet (the "Jinx · BTB Bugün" tile and Haftanın analizi);
- the Karar günlüğü toolbar;
- Daha Fazla;
- the desktop sidebar.

Its Android widget tap target can follow later.

Layout:
- phone: one column, in the order above;
- wide web: curve and calibration side by side, tables below.

BFF:
- one route, `GET /btb/rebuild/v2/report/series`;
- returns Istanbul days since the regime start, with
  `{ day, settled, wins, losses, net }` per day;
- adds `byStar` with `avgImpliedProbability`;
- read-only, from the same records as the report;
- the coupon window keeps its 30-day limit, and Karne requests it once per
  30 days of history.

Rules kept:
- display only;
- no tuning, no auto-promotion;
- A5 floors are untouched;
- the interval and the caveat are always shown.

### P2 Bugün neler oldu

One timeline of today, newest first:
- BTB decisions published (time, match, selection, stars);
- each decision's result when it settles;
- coupon legs and tiers settling;
- Toto results.

It comes from queries the app already runs: the report's decisions, coupon
match states and Toto programs. No new BFF route is needed.

Placement:
- Android and web: a bell in the header;
- desktop: also a sidebar entry.

Web has no FCM, so this is the web's notification substitute. A real
server event feed from the RB1 outbox stays with NXT-OBS-236 and 074.

### P3 Jinx'e sor from match detail

A "Bu maçı Jinx'e sor" action under the match's Jinx block. It opens
`/jinx` with the match as context and two match questions as chips. The
Ask v2 tools already cover match facts. The client sends the question
text only, and no new data leaves the device.

### P4 Takım sayfası

A tap on a team name opens:
- the team's last ten results (team form);
- its table row (standings);
- every BTB decision on its matches, with hit rate and net;
- its next fixture.

This needs a BFF route that reads RB1 records by team name, matched the way
`rebuild-match-names.js` already matches names. It is a separate batch.

### P5 App shortcuts

Long-press shortcuts to Canlı, Kuponlar, Jinx'e sor and Karne:
- Android: an Expo config plugin adds the launcher shortcuts;
- web: the same four go in the web manifest's `shortcuts`, which apply only
  when the site is installed.

This changes native config and needs a new APK.

## Status (2026-12-05)

The owner picked P1, P2, P3 and D1-D3; all are built locally (NXT-OBS-273).
D2 was narrowed: mock mode keeps the RB1 report unavailable by design, so
only Karne's series got sample data. P4 and P5 remain proposals.

## 3. Recommended batch

One batch:
- P1 Karne;
- P3, cheap and self-contained;
- D1, D2 and D3;
- then one coordinated release.

P2 is the next batch. P4 and P5 follow when the owner wants them.

Gates for the recommended batch:
1. `zbet-cap` commit/push for the series route.
2. A BFF restart from a new release folder, with the scheduler idle and
   both `/health` endpoints checked.
3. `zbet-mobile` commit/push.
4. A coordinated APK + web pair. It also carries the f7c461d crash fix
   (NXT-OBS-272).

Each step keeps its own approval.
