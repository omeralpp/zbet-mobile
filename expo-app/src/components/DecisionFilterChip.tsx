import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useEffect, useRef, useState } from "react";
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  colors,
  iconSizes,
  interaction,
  radii,
  shadows,
  spacing,
  typeScale
} from "@/src/theme/theme";
import {
  decisionFilterLabel,
  starMetricLabel,
  superStarSortOptions,
  starFilterOptions,
  type StarDecisionFilter,
  type SuperStarSort
} from "@/src/utils/decision-filters";
import { BtbIcon } from "./BtbIcon";
import { decisionFilterMenuLayout } from "./decision-filter-menu";
import { controlHeight, controlHitSlop, controlRadius, useFilterMenuKeyboard } from "./FilterControls";

export function DecisionFilterChip({
  value,
  plainLabels = false,
  count,
  countUnit = "kayıt",
  active,
  open,
  onActivate,
  onOpenChange,
  onChange,
  sortValue,
  onSortChange,
  compact = false
}: {
  value: StarDecisionFilter;
  plainLabels?: boolean;
  count?: number;
  countUnit?: string;
  active: boolean;
  open: boolean;
  onActivate: () => void;
  onOpenChange: (open: boolean) => void;
  onChange: (value: StarDecisionFilter) => void;
  sortValue?: SuperStarSort | null;
  onSortChange?: (value: SuperStarSort) => void;
  /** The 36-point Karar günlüğü size (touch target kept by hit slop). */
  compact?: boolean;
}) {
  const triggerRef = useRef<View>(null);
  const { menuRef, onShow: focusMenu, menuProps, optionProps, focusedOption } = useFilterMenuKeyboard<StarDecisionFilter | SuperStarSort>();
  const [focused, setFocused] = useState(false);
  const [anchor, setAnchor] = useState({ x: 0, y: 0, width: 0, height: 0 });
  const window = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const hasSort = sortValue !== undefined && Boolean(onSortChange);
  const label = plainLabels ? starMetricLabel(value) : decisionFilterLabel(value);
  const [contentHeight, setContentHeight] = useState(0);
  const menuLayout = decisionFilterMenuLayout({ anchor, window, insets,
    contentHeight: contentHeight || (hasSort ? 387 : 186) });

  useEffect(() => {
    if (!open) return;
    // Dimensions update before the trigger's new layout is measured on rotation.
    const frame = requestAnimationFrame(() => {
      triggerRef.current?.measureInWindow((x, y, width, height) => setAnchor({ x, y, width, height }));
    });
    return () => cancelAnimationFrame(frame);
  }, [open, window.width, window.height, window.fontScale, insets.top, insets.right, insets.bottom, insets.left]);

  const openMenu = () => {
    triggerRef.current?.measureInWindow((x, y, width, height) => {
      setAnchor({ x, y, width, height });
      onOpenChange(true);
    });
  };

  return (
    <View style={styles.wrapper}>
      <Pressable
        accessibilityLabel={`${plainLabels ? label : `${label} yıldız filtresi`}${
          count === undefined ? "" : `, ${count} ${countUnit}`
        }${
          active ? ", seçenekleri aç" : ", filtreyi etkinleştir"
        }`}
        accessibilityRole="button"
        accessibilityState={{ expanded: open, selected: active }}
        aria-expanded={open}
        hitSlop={compact ? controlHitSlop : undefined}
        onBlur={() => setFocused(false)}
        onFocus={() => setFocused(true)}
        onPress={() => {
          if (!active) {
            onActivate();
            onOpenChange(false);
            return;
          }
          if (open) {
            onOpenChange(false);
            return;
          }
          openMenu();
        }}
        ref={triggerRef}
        style={({ pressed }) => [
          styles.chip,
          compact && styles.compact,
          active && styles.chipSelected,
          Platform.OS === "web" && focused && styles.focused,
          pressed && styles.pressed
        ]}
      >
        <Text style={[styles.chipText, styles.chipStars, active && styles.chipTextSelected]}>
          {label}
        </Text>
        {count === undefined ? null : (
          <Text style={[styles.chipCount, active && styles.chipTextSelected]}>{count}</Text>
        )}
        {sortValue && sortValue !== "DEFAULT" ? (
          <MaterialCommunityIcons
            accessibilityLabel={
              sortValue === "RATING_DESC"
                ? "Yıldız azalan sıralı"
                : "Yıldız artan sıralı"
            }
            color={active ? colors.onAction : colors.gold}
            name={sortValue === "RATING_DESC" ? "arrow-down" : "arrow-up"}
            size={iconSizes.small}
          />
        ) : null}
        <MaterialCommunityIcons
          accessible={false}
          color={active ? colors.onAction : colors.textMuted}
          name={open ? "chevron-up" : "chevron-down"}
          size={iconSizes.inline}
        />
      </Pressable>

      <Modal
        animationType="none"
        onRequestClose={() => onOpenChange(false)}
        onShow={focusMenu}
        statusBarTranslucent
        transparent
        visible={open}
      >
        <View style={styles.modalLayer}>
          <Pressable
            accessibilityLabel="Filtre menüsünü kapat"
            onPress={() => onOpenChange(false)}
            style={StyleSheet.absoluteFill}
          />
          <View
            accessibilityLabel={hasSort ? "Yıldız filtresi ve sıralama" : "Yıldız filtresi"}
            role="group"
            ref={menuRef}
            {...menuProps}
            style={[
              styles.menu,
              menuLayout
            ]}
          >
          <ScrollView bounces={false} keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.menuContent}
            onContentSizeChange={(_, height) => setContentHeight(height + 2)}>
          {sortValue !== undefined && onSortChange ? (
            <View style={styles.sectionHeading}>
              <BtbIcon color={colors.textMuted} name="star" size={iconSizes.inline} />
              <Text style={styles.sectionLabel}>Yıldız filtresi</Text>
            </View>
          ) : null}
          <View accessibilityLabel="Yıldız filtresi" accessibilityRole="radiogroup">
            {starFilterOptions.map((option) => (
              <Pressable
                accessibilityLabel={option.accessibilityLabel}
                accessibilityRole="radio"
                accessibilityState={{ checked: value === option.value }}
                aria-checked={value === option.value}
                key={option.value}
                {...optionProps(option.value)}
                onPress={() => {
                  onChange(option.value);
                  onOpenChange(false);
                }}
                style={({ pressed }) => [
                  styles.option,
                  styles.sortOption,
                  value === option.value && styles.optionSelected,
                  focusedOption === option.value && styles.focused,
                  pressed && styles.pressed
                ]}
              >
                <Text
                  style={[
                    styles.optionText,
                    value === option.value && styles.optionTextSelected
                  ]}
                >
                  {plainLabels ? option.accessibilityLabel : option.label}
                </Text>
                {value === option.value ? <MaterialCommunityIcons accessible={false} color={colors.onAction} name="check" size={iconSizes.small} /> : null}
              </Pressable>
            ))}
          </View>
          {sortValue !== undefined && onSortChange ? (
            <>
              <View style={styles.divider} />
              <View style={styles.sectionHeading}>
                <BtbIcon color={colors.textMuted} name="sort" size={iconSizes.inline} />
                <Text style={styles.sectionLabel}>Sıralama</Text>
              </View>
              <View accessibilityLabel="Sıralama" accessibilityRole="radiogroup">
                {superStarSortOptions.map((option) => (
                  <Pressable
                    accessibilityRole="radio"
                    accessibilityState={{ checked: sortValue === option.value }}
                    aria-checked={sortValue === option.value}
                    key={option.value}
                    {...optionProps(option.value)}
                    onPress={() => {
                      onSortChange(option.value);
                      onOpenChange(false);
                    }}
                    style={({ pressed }) => [
                      styles.option,
                      sortValue === option.value && styles.optionSelected,
                      focusedOption === option.value && styles.focused,
                      pressed && styles.pressed
                    ]}
                  >
                    <View style={styles.sortOption}>
                      <Text
                        style={[
                          styles.optionText,
                          sortValue === option.value && styles.optionTextSelected
                        ]}
                      >
                        {option.label}
                      </Text>
                      {sortValue === option.value ? (
                        <MaterialCommunityIcons
                          color={colors.onAction}
                          name="check"
                          size={iconSizes.small}
                        />
                      ) : null}
                    </View>
                  </Pressable>
                ))}
              </View>
            </>
          ) : null}
          </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: "relative"
  },
  chip: {
    minHeight: interaction.minTouchTarget,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    borderRadius: radii.round,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: "transparent"
  },
  compact: { minHeight: controlHeight, height: controlHeight, paddingHorizontal: 12, borderRadius: controlRadius },
  chipSelected: {
    borderColor: colors.actionFill,
    backgroundColor: colors.actionFill
  },
  chipText: {
    color: colors.text,
    ...typeScale.bodyCompact,
    fontWeight: "700"
  },
  chipStars: {
    color: colors.gold,
    letterSpacing: 1
  },
  chipCount: {
    color: colors.text,
    ...typeScale.metricCompact
  },
  chipTextSelected: {
    color: colors.onAction
  },
  menu: {
    position: "absolute",
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceStrong,
    ...shadows.card
  },
  menuContent: {
    padding: spacing.xs
  },
  modalLayer: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0
  },
  sectionLabel: {
    color: colors.textSubtle,
    ...typeScale.eyebrow,
    flexShrink: 1
  },
  sectionHeading: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm
  },
  divider: {
    height: 1,
    backgroundColor: colors.borderSoft,
    marginVertical: spacing.xs
  },
  sortOption: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.md
  },
  option: {
    minHeight: interaction.minTouchTarget,
    justifyContent: "center",
    paddingHorizontal: spacing.md,
    borderRadius: radii.md
  },
  optionSelected: {
    backgroundColor: colors.actionFill
  },
  optionText: {
    flexShrink: 1,
    color: colors.text,
    ...typeScale.bodyCompact,
    fontWeight: "700"
  },
  optionTextSelected: {
    color: colors.onAction
  },
  focused: { outlineColor: colors.blue, outlineOffset: 1, outlineStyle: "solid", outlineWidth: 2 },
  pressed: {
    opacity: 0.7
  }
});
