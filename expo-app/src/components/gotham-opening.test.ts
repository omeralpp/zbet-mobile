import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import {
  beamGeometry,
  gothamQuotes,
  gothamReplayMs,
  gothamReplayTimeline,
  lastEventKey,
  pickGothamQuote,
  quoteAttribution,
  replayArtSize,
  replayLayout,
  requestedMoment,
  showsCaseClosedStamp,
  type GothamQuote
} from "./gotham-opening";
import { addedMinutes } from "./match-path-model";
import { launchBrandHoldMs, launchIntroDurationMs, launchIntroWindowMs, launchStaticHoldMs } from "./launch-policy";

const source = (path: string) => readFileSync(join(process.cwd(), path), "utf8");

/** Where the upward cone's tip lands after the rotation. */
function tip(geometry: ReturnType<typeof beamGeometry>, deg = geometry.aimDeg) {
  const rad = (deg * Math.PI) / 180;
  return { x: geometry.pivotX + Math.sin(rad) * geometry.length, y: geometry.pivotY - Math.cos(rad) * geometry.length };
}

test("the night searchlight rises inside the skyline, crosses it and lands on the ball", () => {
  const ball = { ballX: 200, ballY: 380 };
  const night = beamGeometry({ width: 390, height: 844, cityHeight: 169, print: "dark", ...ball });
  assert.ok(night.pivotY > 844 - 169 && night.pivotY < 844, "the source sits inside the skyline band");
  const landed = tip(night);
  assert.ok(Math.abs(landed.x - ball.ballX) < 0.5 && Math.abs(landed.y - ball.ballY) < 0.5);
  assert.ok(night.fromDeg < night.aimDeg - 30, "the sweep starts far across the skyline");
  assert.ok(tip(night, night.fromDeg).x < ball.ballX, "and travels toward the ball from the left");
  const paper = beamGeometry({ width: 390, height: 844, cityHeight: 169, print: "light", ...ball });
  assert.ok(paper.pivotY < 0 && paper.pivotX > 390 / 2, "the desk lamp hangs above the right edge");
  const lit = tip(paper);
  assert.ok(Math.abs(lit.x - ball.ballX) < 0.5 && Math.abs(lit.y - ball.ballY) < 0.5);
  assert.ok(paper.spread / paper.length > night.spread / night.length, "a lamp pool is wider than a searchlight");
});

test("the daily launch keeps the accepted brand window and reduced-motion hold", () => {
  assert.equal(launchIntroWindowMs, 800);
  assert.equal(launchIntroDurationMs, 640);
  assert.equal(launchStaticHoldMs, 500);
  assert.equal(launchBrandHoldMs({ ready: true, reduceMotion: true }), 500);
  const launch = source("src/components/AppLaunchScreen.tsx");
  // The beam rides the existing sweep values and appears only in the intro.
  assert.match(launch, /\{reveal === "INTRO" \? \(\s*<Animated\.View[\s\S]{0,900}testID="launch-beam"/);
  assert.match(launch, /opacity: v\.sweepOpacity,\s*transform: \[\{ rotate: v\.sweep\.interpolate/);
  assert.doesNotMatch(launch, /launchIntroWindowMs\s*=|setTimeout\([^)]*3000/);
  // Classic keeps its own landing.
  assert.doesNotMatch(source("src/components/AppLaunchScreenClassic.tsx"), /SearchBeam|CaseFolder|gotham-opening/);
});

test("the replay runs about three seconds in story order and stays static with reduced motion", () => {
  const marks = Object.values(gothamReplayTimeline);
  for (const [start, end] of marks) assert.ok(start >= 0 && end > start && end <= gothamReplayMs);
  assert.equal(Math.max(...marks.map(([, end]) => end)), gothamReplayMs);
  const t = gothamReplayTimeline;
  assert.ok(t.jinx[0] < t.cover[0], "Jinx arrives, then opens the file");
  assert.ok(t.cover[1] <= t.beam[1], "the file is open before the light lands on the ball");
  assert.ok(t.glow[0] >= t.beam[0] && t.horizon[0] >= t.glow[0], "the ball answers, then the horizon leaves");
  assert.ok(t.quote[0] >= t.horizon[0] && t.attribution[0] > t.quote[0]);
  const replay = source("src/components/GothamOpeningReplay.tsx");
  assert.match(replay, /onRequestClose=\{close\}/);
  assert.match(replay, /accessibilityLabel="Gotham açılışını kapat"/);
  assert.match(replay, /if \(reduceMotion\) \{[\s\S]{0,300}setValue\(1\)/);
  // An unknown preference (still loading) neither plays nor settles the scene.
  assert.match(replay, /if \(!ready\) return;\s*if \(reduceMotion\)/);
  assert.doesNotMatch(replay, /expo-av|expo-audio|Audio\./, "silent: no sound at all");
  assert.match(replay, /<Text lang="en" style=\{styles\.quote\}>\{quote\.text\}<\/Text>/);
});

test("Görünüm offers the replay only in the Gotham style", () => {
  const more = source("app/(tabs)/more.tsx");
  assert.match(more, /\{gotham \? \(\s*<SettingsRow[\s\S]{0,300}title="Gotham açılışını izle"/);
  assert.match(more, /<GothamOpeningReplay onClose=\{\(\) => setReplayOpen\(false\)\} visible=\{replayOpen\} \/>/);
});

test("bundled quotes keep their English wording and an official source record", () => {
  assert.ok(gothamQuotes.length >= 1);
  for (const quote of gothamQuotes) {
    assert.match(quote.sourceUrl, /^https:\/\/(www\.)?dc\.com\//);
    assert.ok(quote.text.length > 0 && quote.text.split(/\s+/).length < 15, "short lines only");
    assert.doesNotMatch(quote.text, /[çğıöşüÇĞİÖŞÜ]/, "never translated");
    assert.ok(quote.work && quote.year && quote.sourceNote);
  }
  const first = gothamQuotes[0]!;
  assert.equal(first.text, "I am vengeance. I am the night. I am BATMAN!");
  assert.equal(first.episode, "Nothing to Fear");
  // DC's 2022-12-12 press release prints the whole line.
  assert.equal(first.verification, "EXACT");
  assert.match(first.sourceUrl, /2022\/12\/12\/dc-shop-releases-exclusive-batman-the-animated-series/);
  assert.equal(quoteAttribution(first), "— Batman · Batman: The Animated Series, “Nothing to Fear” (1992)");
  assert.equal(quoteAttribution(gothamQuotes[1]!), "— Batman · Detective Comics #33 (1939)");
  // Two independently verified lines, so the replay can always avoid a repeat.
  assert.equal(new Set(gothamQuotes.map((quote) => quote.id)).size, gothamQuotes.length);
  assert.ok(gothamQuotes.length >= 2);
  assert.ok(gothamQuotes.every((quote) => quote.verification === "EXACT"));
  for (let i = 0; i < 20; i++) {
    assert.notEqual(pickGothamQuote(first.id, () => i / 20)?.id, first.id);
  }
});

test("a replay never repeats the quote it just showed while another exists", () => {
  const bank: GothamQuote[] = ["a", "b", "c"].map((id) => ({ ...gothamQuotes[0]!, id }));
  for (const random of [0, 0.4, 0.99]) {
    assert.notEqual(pickGothamQuote("b", () => random, bank)?.id, "b");
  }
  assert.equal(pickGothamQuote("only", () => 0.5, [{ ...gothamQuotes[0]!, id: "only" }])?.id, "only");
  assert.equal(pickGothamQuote(null, () => 0.5, []), null);
});

test("Jinx stamps only a pinned, finished match in the Gotham style", () => {
  assert.equal(showsCaseClosedStamp({ gothamStyle: true, pinned: true, status: "FINISHED" }), true);
  assert.equal(showsCaseClosedStamp({ gothamStyle: false, pinned: true, status: "FINISHED" }), false);
  assert.equal(showsCaseClosedStamp({ gothamStyle: true, pinned: false, status: "FINISHED" }), false);
  for (const status of ["LIVE", "HALF_TIME", "EXTRA_TIME", "SUSPENDED", "NOT_STARTED", "UNKNOWN"]) {
    assert.equal(showsCaseClosedStamp({ gothamStyle: true, pinned: true, status }), false, status);
  }
  const card = source("src/components/MatchCard.tsx");
  assert.match(card, /params: \{ key: match\.key, from: pathname, moment: lastEventMoment \}/);
  assert.match(source("app/(tabs)/live.tsx"), /caseClosed=\{showsCaseClosedStamp\(\{ gothamStyle: gotham, pinned: pinnedKeys\.has\(match\.key\), status: match\.status \}\)\}/);
});

test("the stamp opens Maçın yolu at the last goal or red card, otherwise as usual", () => {
  assert.equal(requestedMoment("last-event"), "last-event");
  assert.equal(requestedMoment("LATEST"), null);
  assert.equal(requestedMoment(undefined), null);
  const moments: Parameters<typeof lastEventKey>[0] = [
    { key: "goal:1", kind: "GOAL", minute: 12 },
    { key: "btb:x", kind: "BTB", minute: 70 },
    { key: "red:1", kind: "RED_CARD", minute: 81 },
    { key: "latest", kind: "LATEST", minute: 90 }
  ];
  assert.equal(lastEventKey(moments), "red:1");
  assert.equal(lastEventKey(moments.filter((moment) => moment.kind !== "RED_CARD")), "goal:1");
  assert.equal(lastEventKey([{ key: "btb:x", kind: "BTB", minute: 70 }]), null);
  // Codex regression: red card at 90+3 and goal at 90+5 both carry minute 90.
  // The timeline sorts a goal before a red card at the same minute, so the
  // old pick returned the earlier red card.
  const stoppage: Parameters<typeof lastEventKey>[0] = [
    { key: "event:goal-905", kind: "GOAL", minute: 90, added: 5, sequence: 1 },
    { key: "event:red-903", kind: "RED_CARD", minute: 90, added: 3, sequence: 0 }
  ];
  assert.equal(lastEventKey(stoppage), "event:goal-905");
  assert.equal(lastEventKey([...stoppage].reverse()), "event:goal-905");
  // Without stoppage labels, the provider's timeline order decides.
  assert.equal(lastEventKey([
    { key: "event:goal", kind: "GOAL", minute: 90, added: null, sequence: 4 },
    { key: "event:red", kind: "RED_CARD", minute: 90, added: null, sequence: 3 }
  ]), "event:goal");
  assert.equal(addedMinutes("90+5'"), 5);
  assert.equal(addedMinutes("90 + 3′"), 3);
  assert.equal(addedMinutes("67'"), null);
  assert.equal(addedMinutes(null), null);
  const path = source("src/components/MatchPathCard.tsx");
  assert.match(path, /\(focusLastEvent \? lastEventKey\(model\.moments\) : null\) \?\? model\.defaultKey/);
  assert.match(source("app/match/[key].tsx"), /focusMoment=\{requestedMoment\(firstParam\(params\.moment\)\)\}/);
});

test("the replay keeps the line, its credit and Kapat on screen in short windows", () => {
  const none = { top: 0, bottom: 0, left: 0, right: 0 };
  // Codex review: 680 × 320 in Chromium pushed the credit below the window.
  const short = replayLayout({ width: 680, height: 320, insets: none });
  assert.equal(short.mode, "side");
  assert.ok(short.scale <= 1 && short.scale >= 0.3);
  // The artwork fits its column; the panel sits beside it, under the close button.
  assert.ok(short.centerY - (replayArtSize.height * short.scale) / 2 >= 0);
  assert.ok(short.centerY + (replayArtSize.height * short.scale) / 2 <= 320);
  assert.ok(short.centerX + (replayArtSize.width * short.scale) / 2 <= short.panel.left + 1);
  assert.ok(short.panel.top >= 16 + 44, "below Kapat");
  assert.ok(320 - short.panel.top - short.panel.bottom >= 120, "room for eyebrow, line and credit");
  // Phone landscape with notch insets.
  const landscape = replayLayout({ width: 844, height: 390, insets: { top: 0, bottom: 21, left: 47, right: 47 } });
  assert.equal(landscape.mode, "side");
  assert.ok(landscape.panel.left > 47 && landscape.panel.right >= 47);
  // Portrait phone keeps the stacked composition at full size.
  const phone = replayLayout({ width: 390, height: 844, insets: { top: 47, bottom: 34, left: 0, right: 0 } });
  assert.equal(phone.mode, "stack");
  assert.equal(phone.scale, 1);
  assert.ok(phone.panel.top > phone.centerY + replayArtSize.height / 2 - 1);
  // A short portrait window scales the artwork instead of clipping the panel.
  const squat = replayLayout({ width: 360, height: 480, insets: none });
  assert.ok(squat.scale < 1 && 480 - squat.panel.top - squat.panel.bottom >= 150);
  // Larger fonts scroll inside the bounded panel; Kapat stays outside it.
  const replay = source("src/components/GothamOpeningReplay.tsx");
  assert.match(replay, /<ScrollView[^>]*testID="gotham-replay-scroll"/);
  assert.ok(replay.indexOf('testID="gotham-replay-close"') > replay.indexOf('testID="gotham-replay-scroll"'), "Kapat is drawn above the panel");
});

test("the daily Gotham launch shows the cowled Jinx inside the accepted timing", () => {
  const launch = source("src/components/AppLaunchScreen.tsx");
  assert.match(launch, /style=\{\[styles\.launchJinx, lift\(v\.wordmark, 6\)\]\} testID="launch-jinx"/);
  // The wordmark value is set to its end under reduced motion, so Jinx is static there.
  assert.match(launch, /v\.wordmark\.setValue\(1\)/);
});

test("Escape closes the replay from the moment it opens, once", () => {
  const source = readFileSync(new URL("./GothamOpeningReplay.tsx", import.meta.url), "utf8");
  // Own listener from opening (react-native-web arms its Escape only after the fade-in).
  assert.match(source, /document\.addEventListener\("keydown", onKey\)/);
  assert.match(source, /if \(!visible \|\| Platform\.OS !== "web"/);
  // Every path goes through one guarded close.
  assert.match(source, /onRequestClose=\{close\}/);
  assert.match(source, /<ReplayScene onClose=\{close\} \/>/);
  assert.match(source, /if \(closed\.current\) return;/);
});
