import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

function source(path: string): string {
  return readFileSync(join(process.cwd(), path), "utf8");
}

test("main tabs use a fixed bottom bar and change only by tap, instantly (NXT-OBS-288)", () => {
  const layout = source("app/(tabs)/_layout.tsx");

  assert.match(layout, /from "expo-router\/js-top-tabs"/);
  assert.match(layout, /tabBarPosition="bottom"/);
  assert.match(layout, /lazy: false/);
  assert.match(layout, /tabBar=\{\(props\) => <BottomTabBar \{\.\.\.props\} \/>\}/);
  // Owner 2026-12-07: a horizontal swipe changes only the current screen's own views.
  assert.match(layout, /swipeEnabled: false/);
  assert.match(layout, /animationEnabled: false/);
});

test("pager scene and stack share the BTB background token", () => {
  const stack = source("app/_layout.tsx");
  const tabs = source("app/(tabs)/_layout.tsx");

  assert.match(
    stack,
    /contentStyle:\s*\{\s*backgroundColor:\s*colors\.background\s*\}/
  );
  assert.match(tabs, /scene:\s*\{\s*backgroundColor:\s*colors\.background\s*\}/);
  assert.equal(/scene:\s*\{\s*backgroundColor:\s*["'#]/.test(tabs), false);
});

test("no screen hands a swipe to the main tabs; nested report pages change by their own control", () => {
  const nativeTabs = source("app/(tabs)/_layout.tsx");
  const reports = source("app/(tabs)/super.tsx");
  const webTabs = source("app/(tabs)/_layout.web.tsx");
  const decisionLog = source("src/components/RebuildDecisionLog.tsx");

  assert.match(nativeTabs, /name="super" options=\{\{ title: "Raporlar" \}\}/);
  assert.equal(nativeTabs.match(/swipeEnabled: false/g)?.length, 1);
  assert.match(reports, /<LocalTabPager\s+activeKey=\{current\}\s+onSelect=\{setView\}/);
  // A pager inside a pager would fight over the same gesture.
  assert.match(decisionLog, /swipeEnabled=\{false\}/);
  // A non-swipeable nested pager is a plain stack, never a native pager: the
  // native nested pager hands the parent an instant animated page change, so
  // that one Raporlar swipe outran the finger.
  const localPager = readFileSync(new URL("../components/LocalTabPager.tsx", import.meta.url), "utf8");
  const branchStart = localPager.indexOf("if (!swipeEnabled)");
  const staticBranch = branchStart < 0 ? "" : localPager.slice(branchStart, localPager.indexOf("<PagerView", branchStart));
  assert.ok(staticBranch.length > 0, "static branch precedes the native pager");
  assert.doesNotMatch(staticBranch, /PagerView/);
  assert.match(webTabs, /swipeEnabled: false/);
});

test("the web pager keeps inactive scenes mounted outside keyboard navigation", () => {
  const layout = source("app/(tabs)/_layout.web.tsx");
  assert.match(layout, /lazy: false/);
  assert.match(layout, /const focused = useIsFocused\(\)/);
  assert.match(layout, /inert=\{!focused\}/);
  assert.match(layout, /screenLayout=\{.*<TabScene>/);
});

test("live uses one switch, pins, and keeps the native star-filter page", () => {
  const live = source("app/(tabs)/live.tsx");
  const matchCard = source("src/components/MatchCard.tsx");
  // The RB1 Karar günlüğü (2026-10-21) owns the Super tab's pager.
  const superLog = source("src/components/RebuildDecisionLog.tsx");

  assert.match(live, /\["LIVE", "FIXTURE", "STAR"\]/);
  assert.match(live, /<SegmentedControl<LiveMatchTab>/);
  assert.match(live, /onSelect=\{changeTab\}/);
  assert.match(live, /title: "Sabitlenenler"/);
  assert.match(matchCard, /name=\{pinned \? "pin" : "pin-outline"\}/);
  assert.doesNotMatch(live, /SCOUT|Scout|binoculars/);
  assert.doesNotMatch(matchCard, /Scout|binoculars/);
  assert.match(superLog, /\["ALL", "STAR"\]/);
  assert.match(live, /<LocalTabPager/);
  assert.match(superLog, /<LocalTabPager/);
});

test("the shared screen no longer installs a competing main-tab pan", () => {
  const screen = source("src/components/Screen.tsx");
  assert.doesNotMatch(screen, /tabSwipe/);
  // Android uses its own back gesture; an enabled pan there crashed when a
  // touch stopped a scroll fling (NXT-OBS-274), so only web enables it.
  assert.match(screen, /\.enabled\(edgeSwipeBack && Platform\.OS !== "android"\)/);
});

test("no screen opens the retired Fiori web view", () => {
  // Owner decision 2026-10-16: Fiori entry points are removed from Android
  // and the web client alike.
  for (const path of [
    "app/_layout.tsx",
    "app/(tabs)/more.tsx",
    "app/super/[key].tsx",
    "app/toto/[gcNo]/[version].tsx",
    "src/screens/MatchDetailView.tsx",
    "src/mascot/BtbMascotOverlay.tsx"
  ]) {
    const screen = source(path);
    assert.doesNotMatch(screen, /\/fiori|fioriEntryAvailable|BTB Web/, path);
  }
  assert.throws(() => source("app/fiori.tsx"));
});

test("Super outcome band owns current-match navigation without a second button", () => {
  // Super kararı on RB1 (2026-10-21) lives in RebuildDecisionView.
  const detail = source("src/screens/RebuildDecisionView.tsx");

  assert.match(
    detail,
    /<Pressable\s+accessibilityHint="Bu karşılaşmanın güncel maç detayını açar"/
  );
  assert.equal(detail.match(/onPress=\{openMatch\}/g)?.length, 1);
  // The link shows only while the match record exists; a cleared record says so instead.
  assert.match(detail, /matchOpenable \? \(/);
  assert.match(detail, /matchGone \? \(/);
  assert.match(detail, /name="chevron-right"/);
  assert.doesNotMatch(
    detail,
    /<Text[^>]*>\s*Güncel maç görünümünü aç\s*<\/Text>/s
  );
});

test("past coupon legs link to match statistics only while the match record exists", () => {
  const detail = source("src/screens/CouponMatchDetailView.tsx");

  assert.match(detail, /leg\.matchKey && match\.data \? <Action icon="chevron-right" title="Maçın tüm istatistikleri"/);
  assert.match(detail, /classifyUiError\(match\.error\) === "NOT_FOUND"/);
  assert.match(detail, /testID="coupon-match-record-closed"/);
});

test("the phone compact list skips the empty pre-match decision line like the full card", () => {
  const card = source("src/components/MatchCard.tsx");

  assert.match(card, /\) : compact && \(dense \|\| !quietPreMatch\) \? \(/);
  assert.match(card, /\) : quietPreMatch \? null : \(/);
});
