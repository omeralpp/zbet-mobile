import { Children, isValidElement, useState, type ComponentProps, type ReactNode } from "react";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { SurfaceMaterial } from "./SurfaceMaterial";
import { ChangeEmphasis } from "./ChangeEmphasis";
import { LiveDot } from "./LiveDot";
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions
} from "react-native";
import { isAtLeast, resolveBreakpoint } from "@/src/layout/breakpoints";
import {
  colors,
  iconSizes,
  semantic,
  shadows,
  spacing,
  typeScale
} from "@/src/theme/theme";

type IconName = ComponentProps<typeof MaterialCommunityIcons>["name"];

type MetricTileProps = {
  icon: IconName;
  /** Identity colour of the tile's icon: what kind of figure this is. */
  accent: string;
  label: string;
  value: string;
  /** Colour of the figure itself, only when the figure is a judgement. */
  valueColor?: string | undefined;
  valueCaption?: string | undefined;
  detail?: string | undefined;
  accessibilityLabel?: string | undefined;
  accessibilityHint?: string | undefined;
  onPress?: (() => void) | undefined;
  /** A breathing live dot beside the icon while the figure counts matches in play. */
  live?: boolean | undefined;
  /** The one figure Özet leads with (Gotham, 2026-12-09): a larger figure. */
  lead?: boolean | undefined;
};

/**
 * One figure in the Overview strip. The icon carries the tile's identity and
 * the number stays text-coloured unless it is itself a result, so three tiles
 * side by side never spend three accent colours on the same glance.
 */
export function MetricTile({
  icon,
  accent,
  label,
  value,
  valueColor,
  valueCaption,
  detail,
  accessibilityLabel,
  accessibilityHint,
  onPress,
  live = false,
  lead = false
}: MetricTileProps) {
  const { width } = useWindowDimensions();
  const [focused, setFocused] = useState(false);
  const roomy = Platform.OS === "web" && isAtLeast(resolveBreakpoint(width), "medium");
  // A changed figure announces itself once; the first value stays still.
  const figure = (
    <ChangeEmphasis style={styles.valueRow} token={value}>
      <Text numberOfLines={1} style={[styles.value, roomy ? styles.valueRoomy : styles.valueCompact, lead && (roomy ? styles.valueLeadRoomy : styles.valueLead), valueColor ? { color: valueColor } : null]}>
        {value}
      </Text>
    </ChangeEmphasis>
  );
  const chevron = onPress ? <MaterialCommunityIcons aria-hidden color={colors.textMuted} name="chevron-right" size={iconSizes.inline} /> : null;
  const identity = (
    <>
      <MaterialCommunityIcons color={accent} name={icon} size={roomy ? iconSizes.inline : iconSizes.small} />
      {live ? <LiveDot size={7} /> : null}
    </>
  );
  // Phones read the tile as a sentence (label on top, the figure beside what it
  // counts), which keeps the strip about 40 pt shorter; roomy web keeps the
  // tall figure-first tile.
  const content = roomy ? (
    <>
      <View style={styles.iconRow}>
        <View style={styles.identity}>{identity}</View>
        {chevron}
      </View>
      {figure}
      {valueCaption ? <Text style={styles.detail}>{valueCaption}</Text> : null}
      <Text style={styles.label}>{label}</Text>
      {detail ? <Text style={styles.detail}>{detail}</Text> : null}
    </>
  ) : (
    <>
      <View style={styles.iconRow}>
        <View style={[styles.identity, styles.identityCompact]}>
          {identity}
          <Text style={[styles.label, styles.labelCompact]}>{label}</Text>
        </View>
        {chevron}
      </View>
      <View style={styles.figureRow}>
        {figure}
        <View style={styles.figureText}>
          {valueCaption ? <Text style={styles.detail}>{valueCaption}</Text> : null}
          {detail ? <Text style={styles.detail}>{detail}</Text> : null}
        </View>
      </View>
    </>
  );
  if (!onPress) {
    return <View style={styles.tile}>{content}</View>;
  }
  return (
    <Pressable
      accessibilityHint={accessibilityHint ?? `${label} ekranını açar`}
      accessibilityLabel={accessibilityLabel ?? `${label}: ${value}${valueCaption ? ` ${valueCaption}` : ""}`}
      accessibilityRole="button"
      onBlur={() => setFocused(false)}
      onFocus={() => setFocused(true)}
      onPress={onPress}
      style={({ pressed, hovered }) => [
        styles.tile,
        hovered && styles.hovered,
        Platform.OS === "web" && focused && styles.focused,
        pressed && styles.pressed
      ]}
    >
      {content}
    </Pressable>
  );
}

/**
 * The tiles as one surface, divided by hairlines rather than gaps. With
 * `lead`, the first tile is the strip's single focus: on top across the full
 * width on phones (`stackLast`), twice as wide in the desktop row.
 */
export function MetricStrip({ children, stackLast = false, lead = false }: { children: ReactNode; stackLast?: boolean; lead?: boolean }) {
  const tiles = Children.toArray(children).filter(isValidElement);
  if (lead && tiles.length > 1) {
    const [first, ...rest] = tiles;
    const others = rest.map((tile, index) => (
      <View key={tile.key ?? index} style={[styles.cell, (index > 0 || !stackLast) && styles.cellDivided]}>
        {tile}
      </View>
    ));
    return (
      <View style={[styles.strip, styles.stripStacked]}>
        <SurfaceMaterial radius={18} />
        {stackLast ? (
          <>
            <View>{first}</View>
            <View style={[styles.stripRow, styles.leadRest]}>{others}</View>
          </>
        ) : (
          <View style={styles.stripRow}>
            <View style={[styles.cell, styles.leadWide]}>{first}</View>
            {others}
          </View>
        )}
      </View>
    );
  }
  return (
    <View style={[styles.strip, stackLast && styles.stripStacked]}>
      <SurfaceMaterial radius={18} />
      <View style={styles.stripRow}>
        {(stackLast ? tiles.slice(0, -1) : tiles).map((tile, index) => (
          <View key={tile.key ?? index} style={[styles.cell, index > 0 && styles.cellDivided]}>
            {tile}
          </View>
        ))}
      </View>
      {stackLast ? <View style={styles.stackedCell}>{tiles.at(-1)}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  strip: {
    borderColor: colors.borderSoft,
    borderRadius: 18,
    borderWidth: 1,
    width: "100%",
    ...shadows.card
  },
  stripStacked: { overflow: "hidden" },
  stripRow: { flexDirection: "row" },
  stackedCell: { borderTopWidth: 1, borderTopColor: colors.border },
  leadRest: { borderTopWidth: 1, borderTopColor: colors.border },
  leadWide: { flex: 2 },
  cell: {
    flex: 1,
    minWidth: 0
  },
  cellDivided: {
    borderLeftColor: colors.border,
    borderLeftWidth: 1
  },
  tile: {
    flex: 1,
    gap: 2,
    paddingHorizontal: spacing.md,
    paddingVertical: 14,
    borderRadius: 18
  },
  iconRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between"
  },
  identity: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6
  },
  identityCompact: {
    flex: 1,
    minWidth: 0,
    gap: 5
  },
  labelCompact: {
    flexShrink: 1,
    fontWeight: "700"
  },
  figureRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 6
  },
  figureText: {
    flex: 1,
    minWidth: 0
  },
  valueRow: {
    alignSelf: "flex-start"
  },
  hovered: {
    backgroundColor: colors.surfaceStrong
  },
  focused: {
    outlineColor: semantic.intelligence,
    outlineOffset: -2,
    outlineStyle: "solid",
    outlineWidth: 2
  },
  pressed: {
    opacity: 0.9,
    transform: [{ scale: 0.97 }]
  },
  value: {
    color: colors.text,
    ...typeScale.metric,
    fontSize: 32,
    lineHeight: 36,
    fontWeight: "800",
    marginTop: spacing.xs
  },
  valueRoomy: {
    fontSize: 40,
    lineHeight: 44
  },
  valueCompact: {
    marginTop: 0
  },
  valueLead: {
    fontSize: 46,
    lineHeight: 50
  },
  valueLeadRoomy: {
    fontSize: 56,
    lineHeight: 60
  },
  label: {
    color: colors.text,
    ...typeScale.label,
    letterSpacing: 0,
    lineHeight: 16
  },
  detail: {
    color: colors.textMuted,
    ...typeScale.label,
    letterSpacing: 0,
    lineHeight: 16
  }
});
