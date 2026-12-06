import { useIsFocused, useLocalSearchParams, useRouter } from "expo-router";
import { Platform, StyleSheet, View } from "react-native";
import type { SelectionRule } from "@/src/api/selection-decisions-schema";
import { dailyCouponDateSchema } from "@/src/api/daily-coupons-schema";
import { C2VerdictLog } from "@/src/components/C2VerdictLog";
import { DailyCouponLog } from "@/src/components/DailyCouponLog";
import { SegmentedControl, ViewTabs } from "@/src/components/FilterControls";
import { LocalTabPager } from "@/src/components/LocalTabPager";
import { RebuildDecisionLog } from "@/src/components/RebuildDecisionLog";
import { Screen } from "@/src/components/Screen";
import { KarneLink } from "@/src/components/KarneLink";
import { SelectionRuleLog } from "@/src/components/SelectionRuleLog";
import { spacing } from "@/src/theme/theme";
import { isAtLeast } from "@/src/layout/breakpoints";
import { useBreakpoint } from "@/src/layout/use-breakpoint";
import { RefreshDataButton } from "@/src/web/RefreshDataButton";

type LogView = "CHAMPION" | "COUPONS" | "LAB";
const views = [
  { id: "CHAMPION", label: "Karar günlüğü", icon: "format-list-bulleted" },
  { id: "COUPONS", label: "Günlük kuponlar", icon: "ticket-confirmation-outline" },
  { id: "LAB", label: "Araştırma", icon: "flask-outline" }
] as const satisfies readonly { id: LogView; label: string; icon: string }[];
const viewIds: readonly LogView[] = views.map((item) => item.id);
const viewPanelPrefix = "karar-gunlugu";
const labRules: readonly { id: SelectionRule; label: string }[] = [
  { id: "C1", label: "C1" },
  { id: "C2", label: "C2" },
  { id: "C3", label: "C3" }
];

/**
 * Raporlar groups published decisions, Daily Coupons and Selection Lab.
 * Each log owns its scrolling (native pages on the phone, a table on desktop).
 * Three views (owner direction 2026-11-17): the champion, Daily Coupons and
 * Lab, where C1, C2 and C3 are a filter of one Selection Lab view. On a phone
 * the views are swipeable sibling pages; past the last one the swipe carries
 * on to the neighbouring app tab, as the native pager hands it upwards.
 * Özet opens `view=COUPONS`; an older `view=C1` link opens Lab on C1.
 */
export default function SuperScreen() {
  // The chosen view lives in the route, so Özet and a reload open the same one.
  const { view, rule, couponDate } = useLocalSearchParams<{ view?: string; rule?: string; couponDate?: string }>();
  const router = useRouter();
  const focused = useIsFocused();
  const breakpoint = useBreakpoint();
  const desktop = Platform.OS === "web" && isAtLeast(breakpoint, "medium");
  const legacyRule = labRules.find((item) => item.id === view)?.id;
  const current: LogView = legacyRule ? "LAB" : views.find((item) => item.id === view)?.id ?? "CHAMPION";
  const couponDay = dailyCouponDateSchema.safeParse(couponDate);
  const linkedCouponDay = couponDay.success ? couponDay.data : undefined;
  const labRule: SelectionRule = labRules.find((item) => item.id === rule)?.id ?? legacyRule ?? "C1";
  const setView = (next: LogView) => router.setParams({ view: next === "CHAMPION" ? "" : next });
  const setLabRule = (next: SelectionRule) => router.setParams({ view: "LAB", rule: next });
  return (
    <Screen action={<View style={styles.actions}><RefreshDataButton variant={desktop ? "button" : "icon"} /><KarneLink compact={!desktop} /></View>}
      brand brandMascotDock={false} brandRefresh={false} contentStyle={styles.screen} scroll={false} title="Raporlar" wide>
      <View style={styles.body}>
        <ViewTabs label="Rapor görünümleri" onChange={setView} options={views} panelIdPrefix={viewPanelPrefix} value={current} />
        <LocalTabPager
          activeKey={current}
          onSelect={setView}
          renderPage={(page) => (
            <View style={styles.page}>
              {page === "CHAMPION" ? <RebuildDecisionLog /> : page === "COUPONS" ? (
                <DailyCouponLog active={focused && current === "COUPONS"} initialDay={linkedCouponDay} key={linkedCouponDay ?? "current"} />
              ) : labRule === "C2" ? (
                // C2 is the form filter on champion decisions (owner decision 2026-12-05).
                <C2VerdictLog ruleControl={<SegmentedControl label="Araştırma kuralı" onChange={setLabRule} options={labRules} value={labRule} />} />
              ) : (
                <SelectionRuleLog
                  rule={labRule}
                  ruleControl={<SegmentedControl label="Araştırma kuralı" onChange={setLabRule} options={labRules} value={labRule} />}
                />
              )}
            </View>
          )}
          tabPanelIdPrefix={viewPanelPrefix}
          tabs={viewIds}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  actions: { flexDirection: "row", alignItems: "center", justifyContent: "flex-end", gap: spacing.sm },
  screen: {
    paddingBottom: 0
  },
  body: { flex: 1, gap: spacing.md },
  page: { flex: 1, gap: spacing.md }
});
