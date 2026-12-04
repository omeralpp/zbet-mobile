# Jinx AI capability review and expert-analyst proposals (2026-12-04)

Owner: BTB Mobile Next - Aktif. Analysis only: this report changes no code,
model, configuration, deployment or Git state. Every proposal below still
needs its own owner decision and the gates in `AGENTS.md` (BFF restart,
commit/push, paired release, any new provider or billing key).

Evidence used:

- Source: `zbet-cap` at `7f1e708` (the running BFF's code; local checkout on
  `claude/daily-coupons-flow`), `zbet-mobile/expo-app` at the `7cec099` pair.
- Live telemetry: `GET http://localhost:4004/health`, read 2026-12-04 19:25Z.
  The BFF process started 2026-12-03 16:13Z (19:13 Istanbul), so the
  counters cover about 27 hours. The cascade's `usedToday` figures cover the
  current Pacific day only (since 08:00Z). Read channel: the BFF's own `/health`.
- Scope history: NXT-OBS-268 (waves 1–2) in
  `docs/observation_archive/cutover_2026-12-03.md`, NXT-OBS-269 (wave 3,
  DEFERRED) in `docs/OBSERVATION_LOG.md`, TASK-0189/0190 in
  `btb-codex/state/task-registry.json`.

## 1. Summary

- Jinx is a **fact-rephrasing layer**, not an analyst that reasons. The server
  writes numbered Turkish facts from data the app already shows. The model may
  only reorder or rephrase them, and every line must cite facts and use only
  their numbers. The one exception is the news brief, which summarizes
  third-party article text and has **no number check** (see 4.2).
- No LLM code exists in the model cores. `zbet-cap/core/{rb,toto,dc}` hold no
  Gemini call or `BTB_JINX_*` reference; every LLM call sits in
  `srv/mobile-bff/jinx-*.js` and `gemini-cascade.js`. The separation is clean
  and holds in practice.
- Reliability is the main weakness, not features. Over the last ~27 hours:
  9 of 13 mascot-line generations failed, 11 of 24 news responses were
  `FAILED`, and "Jinx'e sor" fell back to plain facts 3 out of 3 times. All four
  strong models were retired for the rest of the Pacific day after 3–7 calls
  each, mostly through the `UNAVAILABLE` outcome (a timeout or a 5xx).
- One route is dormant. The RB1 evidence-ordering explainer
  (`/btb/matches/:key/jinx-outlook`) had 0 requests, because no client
  component calls `getRebuildJinxExplanation`. The match screen now uses the
  deterministic `jinxMatchReading` text.
- The highest-value next step is a reliability batch: per-feature model order,
  a separate timeout outcome, a number check on news, and a persisted AI ledger.
  After it come three expert surfaces built on the same fact-and-validator
  pattern: a pre-match dossier, a weekly analyst memo and a per-decision
  post-mortem.

## 2. Current AI inventory

### 2.1 Shared engine: free Gemini cascade

File: `zbet-cap/srv/mobile-bff/gemini-cascade.js`. One instance serves every
feature (`standalone-server.js:162-167`), because Google counts quota per
model and project.

| Item | Value (code) |
|---|---|
| Model order (strongest first) | `gemini-4-hydrogen`, `gemini-3.8-flash`, `gemini-3.6-flash`, `gemini-3-flash-preview` (each 5 rpm / 20 rpd, 15 s slice); `gemini-3.5-flash-lite`, `gemini-3.1-flash-lite` (15 rpm / 500 rpd); `gemini-2.5-flash-lite` (10 / 20); `gemma-4-31b-it`, `gemma-4-26b-a4b-it` (30 / 14,400, unstructured only) — lines 17-30 |
| Shared daily cap | 500 calls per Pacific day (`DEFAULT_DAILY_CALLS`, line 37; `BTB_JINX_DAILY_CALLS` overrides) |
| Free structured room | about 1,100 calls a day (4×20 + 2×500 + 20) |
| Back-off | 429: 2 min, then the rest of the day after a second 429; `UNAVAILABLE` (5xx **or** timeout/network, line 169): 30 min, then the rest of the day; 400/403/404: 6 h — lines 96-112 |
| Generation config | temperature 0.2, max 4,096 output tokens, `thinkingLevel: LOW`, JSON response with optional schema — lines 150-153 |
| Override | `BTB_JINX_MODELS` reorders or narrows the list (line 48) |

Live state (2026-12-04 19:25Z): `jinxRemainingToday` 470 (30 calls used
today). `gemini-4-hydrogen` 5/20, `3.8-flash` 3/20, `3.6-flash` 7/20 and
`3-flash-preview` 5/20 were all resting until about 08:00Z, last outcome
`UNAVAILABLE`. `3.5-flash-lite` 6/500 was resting until 19:29Z. Only
`3.1-flash-lite` (4/500, last `OK`) was usable. `2.5-flash-lite` last
`REFUSED`; both Gemma models had last `UNAVAILABLE` (from an earlier day,
0 used today).

### 2.2 Feature table

| Feature (Turkish name) | What it does | Inputs | Guards | Failure evidence (BFF since 12-03 16:13Z) | Where it shows: Android / web |
|---|---|---|---|---|---|
| **News brief** "Maç gündemi" — `jinx-news.js` | Up to 5 Turkish lines (1–2 sentences each) on injuries, coach, form, standings and schedule before a match, with source links | Google News RSS + Bing News RSS (en-US, tr-TR; last 7 days); article text (≤1,800 chars, `jinx-article.js`) for up to 5 Bing items that carry a publisher URL | Noise, listing, betting-title and bookmaker-source filters (lines 31-46); a line needs a known item citation and no betting word (`composeBrief`); SSRF-safe article fetch (https, public host, ≤3 redirects, 1.5 MB); one generation per match, kept on disk; a refresh calls the model only on a new headline; 30 min refresh spacing; 40 generations per Istanbul day (`BTB_JINX_NEWS_DAILY_CAP`); lite models first (`NEWS_MODELS`); **no number or name check** | 24 responses: 12 `AVAILABLE`, 11 `FAILED`, 0 `NO_RECENT_NEWS`; 15 generations, 3 rejected summaries, 0 feed failures, 2 cache hits; 7 generations today | Match detail on both. Inside `RebuildJinxCard` for RB1 matches (`RebuildEvidencePanel.tsx:336,393`), standalone otherwise (`MatchDetailView.tsx:979`) |
| **Match notes** — `jinx-notes.js` | One stored sentence per match moment: PRE (from the cached news brief), DECISION (one frozen RB1 decision), POST (final score and settled decisions) | Cached news brief bullets; RB1 decision history; match status | Cites facts, only their numbers, ≤160 chars, `BANNED` word list (betting, odds, prediction, mood, money); at most one generation per request; stored for 14 days; stops at ≤30 remaining calls | 3 generated, 0 failed | `JinxNote` in `RebuildJinxCard` (RB1 matches only), both surfaces |
| **Mascot lines** — `jinx-notes.js` `dailyLines` | 8 neutral lines about today's RB1 counts and Daily Coupons for the mascot bubble (no net, no mood, owner rule 2026-10-21) | Today/yesterday RB1 report counts, Daily Coupons tiers | Same validator, ≤110 chars, at least 3 valid lines; regenerate at most 6×/day, 2 h apart | **4 generated, 9 failed (69 %)** | `BtbMascotOverlay` daily quip (`use-jinx-daily-quip.ts`), shared root overlay (`app/_layout.tsx:156`), both surfaces |
| **COUPON** "Kupon yorumu" — `jinx-insights.js` | 3 lines comparing archive frequency, the coupon model's estimate and the odds-implied share for one Daily Coupons leg | Daily Coupons leg, `/btb/daily-coupons/v2/evidence` (archive matches/hits, `estimatedProbability`) | `validInsightLine`: cited facts, only their numbers, `ADVICE` regex (advice, certainty, luck, "value"); estimate labelled "not a calibrated probability"; ≤2 runs per leg | 0 model, 0 facts (not opened since restart) | `CouponMatchDetailView.tsx:201`, both |
| **DAILY** "Günün özeti" | 3 lines summarizing the day across RB1 decisions, Daily Coupons and the Toto program | RB1 report periods, Daily Coupons, newest Toto program | Same validator; ≤6 runs a day, 2 h apart; background reserve 30 | 7 model, 4 facts-only (36 % fallback) | Özet tab under the counts (`app/(tabs)/index.tsx:210`), both |
| **STORY** "Maç hikâyesi" | 3 lines on how a finished match went for BTB's decisions, in time order | Final score, up to 5 settled RB1 decisions | Same validator; one generation per match | 2 model, 0 facts | `MatchDetailView.tsx:982`, finished RB1 matches, both |
| **TOTO** "Toto açıklayıcısı" | 3 lines on a program's coupon shape and its most and least confident picks | Toto program DTO (singles/doubles/triples, columns, confidence, hits) | Same validator; "model confidence is not a calibrated probability" fact | 1 model, 1 facts | `app/toto/[gcNo]/[version].tsx:302`, both |
| **SEARCH** natural-language search | Turns a typed Turkish query into existing filters (scope, team, stars, result, day) | Query text | Rules first (`ruleIntent`); model fills only what rules cannot; team must be words the owner typed; per-query cache | 3 model, 2 rules | `/jinx` screen on both; Ctrl+K palette on web only (recorded platform exception: Android reaches it through Jinx'e sor) |
| **ASK** "Jinx'e sor" | Answers a question from 6 read-only tools (today's report, Daily Coupons, live matches, Toto program, a team's match, 30-day coupon record) | Question ≤280 chars; tool facts (≤24) | Betting questions refused by regex before any model call, and by the model's `refuse`; tools whitelisted; answer lines must cite facts; reserve 5 | **0 model, 3 facts-only (100 % fallback)**, 0 refused | `/jinx` (`app/jinx.tsx`), from Daha Fazla (`more.tsx:552`) and the Günün özeti link, both |
| **AI status** "Yapay zekâ nasıl çalışıyor" | Per-model usage, per-feature counters, guardrail list | Cascade snapshot, feature telemetry | Read only, no model call | — | `/ai` (`app/ai.tsx`, `more.tsx:555`), both |
| **RB1 evidence explainer** — `jinx-outlook.js` + `jinx-rb1-evidence.js` | The model only orders 5 server-written evidence sentences about one frozen RB1 decision (schema enum of fact IDs; no prose crosses the boundary) | `btb-rebuild.v1` reading ≤60 s old, regime `BTB_RB1_20261018` | Strictest design: ID-only schema, 60 s staleness, 1 s spacing, 60/h, deterministic fallback | **0 requests**. No client caller (`getRebuildJinxExplanation` is defined in `http-mobile-api.ts:311` but unused) | None. Match detail uses the deterministic `jinxMatchReading` instead |
| **Value assessment** — `jinx-assessment.js` | EV-style verdict | — | Retained without a runtime route; TASK-0150/0153 need an explicit owner decision | — | None |

Offline evaluation: `zbet-cap/scripts/jinx-eval.cjs` (37/37 at the 268
release) covers citation validity, number fidelity, the advice filter, refusal
correctness and search accuracy for the insights validator only. It does not
cover the news brief or the notes validator.

### 2.3 `/health` telemetry fields

| Field | Source | Notes |
|---|---|---|
| `jinxNewsTelemetry` | `jinx-news.js` `telemetry()` | Counts responses by status, generations, rejections, feed failures; `generationsToday` per Istanbul day |
| `jinxNotesTelemetry` | `jinx-notes.js` | Notes and lines generated/failed, `skippedForBudget` |
| `jinxInsightsTelemetry` | `jinx-insights.js` | Per kind: `model`, `facts`, `rejected`, `refused`. `rejected` is never incremented in code; a rejected answer is counted as `facts` |
| `jinxOutlookTelemetry` | `jinx-outlook.js` | Rich provider counters plus the cascade `models` snapshot (the only place the per-model state is exposed) |
| `jinxRemainingToday` | cascade | Calls left under the shared cap (Pacific day) |

All counters are in memory and reset on every BFF restart. Nothing records a
daily history, a rejection reason per feature, or which model wrote a stored
line (insights store `model`; notes and news do not).

## 3. Where the LLM explains and where it must never decide

| Layer | Decides | Code | Guard that keeps AI out |
|---|---|---|---|
| RB1 live selection (Super) | Market, stars, publish/clear/void, settlement | `zbet-cap/core/rb/*` (sealed producer identity, `rb1Guard` in scheduler `/health`) | Producer SHA identity; no Jinx import in `core` |
| Toto prediction | Main pick, coverage, KURA, columns, cost | `zbet-cap/core/toto/model.js` | `BTB_TOTO_PRODUCER` guard; Toto learning gates in `TOTO_LEARNING_LOOP.md` |
| Daily Coupons | Banko/Dengeli/Riskli legs, `estimatedProbability`, publication, settlement | `zbet-cap/core/dc/{model,decision-rule,publisher,settlement}.js`, `decision-rule.v1.json` | Own policy and shadow registration; Jinx reads `v2/evidence` only |
| Selection Lab, Model Lab, A5 floors | Research and promotion | `BTB Logs/model_lab`, `SELECTION_LAB_DEVELOPMENT_2026-11-08.md` | Owner gates; A1–A7 frozen |
| **Jinx (LLM)** | **Nothing.** It orders, rephrases or summarizes text, routes a question to whitelisted read-only tools, and maps search text to existing filters | `srv/mobile-bff/jinx-*.js`, `gemini-cascade.js` | Display-only DTOs; outputs stored in Jinx's own JSON files (`BTB_JINX_NOTES_PATH`, `BTB_JINX_INSIGHTS_PATH`, news briefs), never read by `core` |

The LLM may:

- restate numbers the server computed;
- order or rephrase evidence;
- summarize public news with citations;
- say which screen holds an answer;
- label a model estimate as uncalibrated.

The LLM must never:

- pick, rank or filter a selection, star, Toto pick, KURA or coupon leg;
- compute or adjust a probability, edge, expected value or "value";
- trigger, word-select or suppress a notification;
- settle or correct a result;
- judge calibration or recommend a weight or threshold change;
- create agent tasks;
- answer "what should I play".

A pattern it notices may be shown to the owner as an observation. Only the
owner records it, in the owning profile's cutover. TASK-0190 (calibrated
probability layer) stays SUPERSEDED, and no proposal below reopens it.

## 4. Findings behind the proposals

1. **Strongest-first wastes the strong models.** Notes, lines and insights
   use the default order (`createCascadeGenerator`), so each background job
   first tries reasoning models with a 15 s slice. A timeout is booked as
   `UNAVAILABLE` (line 169), and two of them retire the model for the day.
   One 25 s request can spend 15 s on one strong model and have only ~10 s
   left for a lite one. This matches the 69 % mascot-line failure, the
   36 % DAILY fallback and ASK's 3/3 fallback. The news brief already
   proves the fix: it puts lite models first (`NEWS_MODELS`).
2. **The news brief has no number or name check.** `composeBrief` checks
   citation, length and betting words only. A misread "3 points" or a wrong
   player name passes. Those bullets then become `NEWS1..4` "facts" for the
   PRE note (`preFacts`). The note validator then trusts numbers that no code
   ever checked.
3. **The telemetry cannot answer "is Jinx getting better?"** Counters reset on
   restart, `rejected` is never counted, and failure causes are merged.
4. **Dead surface.** The RB1 explainer route and its client method are unused.
   `jinx-assessment.js` is retained without a route.
5. **Stale budget text in the docs.** NXT-OBS-268/269 still say "six models,
   150 calls a day". The code says nine models and 500 (`7f1e708`).
   *Fixed 2026-12-04 in the NXT-OBS-269 row; 268 is archived as written.*
6. **Two day boundaries.** The cascade resets on the Pacific day (08:00Z); the
   news cap and DAILY/lines keys use the Istanbul day. The "today" on the `/ai`
   screen is therefore Google's day, not the owner's.
7. **Thin analytical depth.** Rich read-only sources already exist in the
   analysis context (`analysis-context.js`: `matchDetail`, `insight`,
   `periodScore`, `leagueContext`, `superLogs`, `liveContext`, `teamForm`,
   `matchPath`, `matchJourney`, `standings`), but no Jinx feature uses team
   form, standings, pressure history or the match journey. Jinx narrates
   counts; it does not yet explain the football.

## 5. Proposals, ranked

Ranking weighs owner value against risk and cost. Ranks 1–3 are reliability
work that makes everything after them trustworthy. Ranks 4–8 are the
"expert analyst" features. Every item is Android + web in one batch unless it
states a platform exception.

| # | Proposal | Value | Data source | Cost / quota | Risks and mitigations | Owner |
|---|---|---|---|---|---|---|
| 1 | **Per-feature model order and a separate timeout outcome** (cascade v2) | Higher | Existing cascade | Saves quota; no new calls | Risk: lite models phrase less well → validators unchanged, eval set re-run | Mobile Next (BFF) |
| 2 | **News number/name check and eval coverage** | Higher | Existing article text | Zero quota | Risk: more rejected briefs → fall back to the headline list with sources | Mobile Next (BFF) |
| 3 | **Persisted AI ledger and quality loop** | Higher | Jinx telemetry | Zero quota; small disk | Risk: logging content → counts and codes only, never text or prompts | Mobile Next; ledger tooling with Codex Tool |
| 4 | **Pre-match dossier** "Maç dosyası" | Highest of the new features | `teamForm`, `standings`, `leagueContext`, `matchJourney` (similar-match pool), cached news brief | 1 call per opened match, stored for the match's lifetime; ≈10–30/day | Stale standings or a wrong team mapping → facts carry `asOf`, the dossier hides a source older than its limit; no forecast vocabulary | Mobile Next (surface); source DTOs read-only from BTB |
| 5 | **Weekly analyst memo** "Haftanın analizi" | High | RB1 report window, weekly market scorecard, Daily Coupons window, Toto results | 1–3 calls/week | Over-interpreting a small sample → server facts carry sample size; text says "observation", never "tune" | Mobile Next (surface); scorecard numbers stay owned by BTB - Aktif / Toto |
| 6 | **Per-decision post-mortem** "Karar incelemesi" | High | Frozen decision, pressure history after the decision, event timeline, settlement | 1 call per settled decision the owner opens; stored | Implies a model fault → lists what happened after the decision, never "the model should have"; no task auto-creation | Mobile Next; any calibration candidate stays with BTB - Aktif |
| 7 | **"Jinx'e sor" v2**: more tools, follow-up turns, comparisons | Medium-high | Add tools: match detail, team form, standings, team decision history, report window, Toto history | 2 calls per question (route + answer), as today | Tool misuse → whitelist; a betting question is still refused before the model | Mobile Next (BFF + client) |
| 8 | **Live moment line** "Canlı an" | Medium | `liveContext` events, RB1 pressure history | Only on an event for a match the owner has open; ≈1 per goal/red card; cap per match | Stale or late text → 60 s freshness rule as in `jinx-rb1-evidence.js`; must never hint that a decision is coming | Mobile Next |
| 9 | **Retire or revive the RB1 evidence explainer** | Low (hygiene) | — | — | Reviving duplicates `jinxMatchReading`; recommend retiring the route and the client method | Mobile Next |
| 10 | **Paid or second provider** (already in NXT-OBS-269) | Depends on 1 | — | Small at current volume: ~30–150 calls × ~2–4 k tokens ≈ 0.1–0.6 M tokens/day; price to be confirmed at decision time | Secrets and billing gate; vendor lock-in → keep the cascade interface | Owner decision; Mobile Next |
| 11 | **Voice and on-device model** (NXT-OBS-269 wave 3) | Competition-dependent | — | — | Already DEFERRED until the owner supplies the competition criteria | Mobile Next |

### 5.1 Details

**1. Cascade v2 (reliability).** Give each feature an ordered model list, as
`NEWS_MODELS` already does for news:

- lite models first for rephrasing (lines, notes, DAILY, STORY, TOTO, search,
  ask routing);
- strong models first only for the ASK answer and the new analytical features
  (4–6).

Book an aborted request as `TIMEOUT`, apart from a 5xx `UNAVAILABLE`, and
give it a short rest instead of a day-long retirement after two hits. Raise a
strong model's slice only where the feature's total budget allows it. Before
it ships: success rate per feature over 3 days against today's baseline
(lines 4/13, ASK 0/3, DAILY 7/11).

**2. News validator.** A bullet's numbers must occur in its cited items'
title or excerpt, and any capitalized name must occur in those items.
`preFacts` should take only validated bullets. Add news and notes cases to
`jinx-eval.cjs`: invented score, invented player, misattributed injury, an
uncited bullet, and a betting headline that slipped the filters.

**3. AI ledger and quality loop.** Append one line a day per feature to a
JSON-lines file next to `BTB_JINX_NOTES_PATH`, so restarts no longer erase
history. Each line holds: requests, model answers, fact fallbacks, rejections
by reason (citation, number, advice, parse), timeouts, and the model used.
Count `rejected` correctly. Show 7-day rates on `/ai`. Add an optional "this
sentence is wrong" flag beside each model line. It stores only the feature,
the key and the reason code, and it gives a real human accuracy rate for the
competition demo.

**4. Pre-match dossier "Maç dosyası" (the core of the "AI football expert").**
A card on match detail before kickoff, on both surfaces. The server writes
facts from sources the analysis context already exposes:

- last-5 form and goals for/against per team (`teamForm`, see
  `TEAM_FORM_INTEGRATION.md`);
- table position and points gap (`standings`, opt-in feature header);
- competition context (`leagueContext`);
- how similar matches developed in BTB's own pool (`matchJourney`), stated as
  counts;
- the validated news bullets.

The model writes 4–5 lines in the shape a football analyst would use (form,
table, availability, how matches like this usually go), each line citing its
facts. It writes no forecast, no "favourite" and no market word. The card
replaces the standalone news brief for non-RB1 matches and sits above it for
RB1 matches.

**5. Weekly analyst memo "Haftanın analizi".** A Monday memo on Özet (and
`/jinx`), built from server-computed weekly facts:

- RB1 decisions by market and star band with hit counts;
- Daily Coupons tier record;
- Toto main/coverage hits;
- week-over-week changes, each with its sample size.

The model narrates them. The server labels small samples ("8 decisions — too
few to judge"). This puts the owner's weekly read of the business in one
place without opening reports. It recommends nothing: a pattern the owner
wants to act on goes to the owning profile's cutover by hand.

**6. Per-decision post-mortem "Karar incelemesi".** On a settled RB1 decision
(the decision log and match detail), the facts are:

- the state at decision time (the existing frozen facts);
- what changed afterwards: goals and minutes, red cards, the pressure trend
  from `pressure history`, a market closure;
- the settlement.

The model writes 3 lines saying what happened after the decision, never what
the model should have done. It complements STORY, which covers the whole
match.

**7. "Jinx'e sor" v2.** Add whitelisted tools:

- match detail;
- team form;
- standings;
- a team's BTB decision history;
- the report for a date window;
- Toto program history.

Keep one previous turn as context. Answers keep the cite-or-drop validator
and link to the screen each fact came from (`screen` field). This feature
depends on 1: today it never reaches a model answer.

**8. Live moment line "Canlı an".** For an open live match only: when the
event feed shows a goal, a red card or a pressure swing, one sentence
restates the new state (score, minute, pressure balance). It is cached per
event and capped per match. It is not sent as a push: notifications stay
maintenance-driven (`AGENTS.md`, Betting Model). A push digest is therefore
**not** proposed.

## 6. Suggested sequence

1. A reliability batch (1–3, plus the doc text fix in finding 5 and a
   decision on 9) in one `mobile cutover start`. It needs a BFF restart and a
   paired release, each with approval.
2. Pre-match dossier (4) and post-mortem (6), each with a design-canvas mock
   in both themes first (memory: design changes only when certain).
3. Weekly memo (5) and Jinx'e sor v2 (7).
4. Live moment line (8), then the NXT-OBS-269 items once the owner provides
   the competition criteria.

Before each step, its success measure comes from the ledger (3): model-answer
rate, rejection rate by reason and owner-flagged error rate, per feature, on
both surfaces.

## 7. Implementation status (2026-12-04)

The owner then asked for items 1–9 ("ilk 9 maddeyi en iyi şekilde
tamamla"). They are built and tracked as NXT-OBS-271, committed and pushed
on `claude/daily-coupons-flow` (`zbet-cap` `fb12cb0`). Nothing is
restarted or released; those steps keep their own approvals.
Items 10–11 stay as in section 5.

| # | Built | Where |
|---|---|---|
| 1 | REPHRASE (lite-first) and ANALYST (strong, background) orders; TIMEOUT outcome with a 10-minute rest; models whose slice no longer fits are skipped; `BTB_JINX_<ORDER>_MODELS` overrides | `gemini-cascade.js` |
| 2 | Number and name check on every news bullet; only checked briefs feed the PRE note and the dossier; eval grows to 57 cases in 9 groups (news, notes, review, live added) | `jinx-news.js`, `scripts/jinx-eval.cjs` |
| 3 | Persisted Istanbul-day ledger (counts and reason codes only), "Bu cümle yanlış" flags, ai-status v2 and a 7-day view on `/ai` with the quota's Pacific-day note | `jinx-ledger.js`, `jinx-validate.js`, `app/ai.tsx` |
| 4 | Maç dosyası from team form, standings and the checked news brief; written before kickoff only | match detail |
| 5 | Haftanın analizi for the last full Istanbul week against the one before, with its sample size | Özet |
| 6 | Karar incelemesi: events after a settled decision; a BLAME check drops any line that grades it | decision view |
| 7 | Jinx'e sor v2: six more tools (team form, standings, team decisions, 7/30-day reports, Toto history), one previous turn, fact links to real routes | `/jinx` |
| 8 | Canlı an: the latest goal or red card, capped per match and day; a LIVE_ONLY check drops decision or forecast talk | match detail (live) |
| 9 | RB1 explainer route, module, client method, schema, tests and OpenAPI path retired | both repos |

Analyst readings answer from their facts at once and set `pending` while the
model writes in the background; the client asks again. Every addition is
opt-in by header or a v2 path, so the installed 7cec099 pair is unaffected.
The new cards reuse the existing Jinx card, so no new visual design was
introduced. The design-canvas step in section 6 was therefore not needed for
this batch. The checks are in `CURRENT_HANDOFF.md`.
