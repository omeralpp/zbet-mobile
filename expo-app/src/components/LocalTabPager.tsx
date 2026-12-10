import { useEffect, useRef, type ReactNode } from "react";
import * as Haptics from "expo-haptics";
import PagerView from "react-native-pager-view";
import { Platform, StyleSheet, View } from "react-native";
import { useReducedMotion } from "@/src/theme/use-reduced-motion";

type LocalTabPagerProps<T extends string> = {
  activeKey: T;
  animateSelection?: boolean;
  tabPanelIdPrefix?: string;
  onSelect: (key: T) => void;
  renderPage: (key: T) => ReactNode;
  /** A pager nested inside another screen-level pager sets this to false, so
   *  one swipe always means one thing: the screen's own views. */
  swipeEnabled?: boolean;
  tabs: readonly T[];
};

/**
 * A page-local native pager used when filter chips represent real sibling
 * views. Both pages stay mounted, so the neighbour is already painted while
 * the finger is between tabs instead of appearing after a release callback.
 */
export function LocalTabPager<T extends string>({
  activeKey,
  animateSelection = true,
  onSelect,
  renderPage,
  swipeEnabled = true,
  tabs
}: LocalTabPagerProps<T>) {
  const pagerRef = useRef<PagerView>(null);
  const reduceMotion = useReducedMotion();
  const activeIndex = Math.max(0, tabs.indexOf(activeKey));
  const settledIndex = useRef(activeIndex);

  useEffect(() => {
    if (settledIndex.current === activeIndex) {
      return;
    }
    settledIndex.current = activeIndex;
    if (reduceMotion || !animateSelection) {
      pagerRef.current?.setPageWithoutAnimation(activeIndex);
    } else {
      pagerRef.current?.setPage(activeIndex);
    }
  }, [activeIndex, animateSelection, reduceMotion]);

  // A pager nobody can swipe must not sit in a parent pager's touch path.
  // react-native-pager-view 9 turns a drag on a non-scrollable nested pager
  // into an immediate animated page change of the parent, so the parent jumped
  // ahead of the finger (Raporlar: Karar günlüğü → Günlük kuponlar was faster
  // than every other swipe). Its pages stay mounted in a plain stack instead;
  // the chips switch them, as before, without animation.
  if (!swipeEnabled) {
    return (
      <View style={styles.pager}>
        {tabs.map((key, index) => (
          <View
            accessibilityElementsHidden={index !== activeIndex}
            importantForAccessibility={index === activeIndex ? "auto" : "no-hide-descendants"}
            key={key}
            style={[styles.page, index !== activeIndex && styles.hidden]}
          >
            {renderPage(key)}
          </View>
        ))}
      </View>
    );
  }

  return (
    <PagerView
      initialPage={activeIndex}
      offscreenPageLimit={Math.max(1, tabs.length - 1)}
      onPageSelected={(event) => {
        const nextIndex = event.nativeEvent.position;
        settledIndex.current = nextIndex;
        const next = tabs[nextIndex];
        if (!next || next === activeKey) {
          return;
        }
        if (Platform.OS !== "web") {
          Haptics.selectionAsync().catch(() => undefined);
        }
        onSelect(next);
      }}
      overScrollMode="never"
      ref={pagerRef}
      scrollEnabled={swipeEnabled && !reduceMotion}
      style={styles.pager}
    >
      {tabs.map((key, index) => (
        <View
          accessibilityElementsHidden={index !== activeIndex}
          collapsable={false}
          importantForAccessibility={index === activeIndex ? "auto" : "no-hide-descendants"}
          key={key}
          style={styles.page}
        >
          {renderPage(key)}
        </View>
      ))}
    </PagerView>
  );
}

const styles = StyleSheet.create({
  pager: {
    flex: 1
  },
  page: {
    flex: 1
  },
  hidden: {
    display: "none"
  }
});
