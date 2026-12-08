import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useState, type ReactNode } from "react";
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";
import type { JinxInsight } from "@/src/api/jinx-insights-schema";
import { JinxAvatar } from "@/src/mascot/JinxAvatar";
import { colors, iconSizes, interaction, radii, semantic, spacing, typeScale } from "@/src/theme/theme";
import { JinxFlagButton } from "./JinxFlagButton";
import { SurfaceMaterial } from "./SurfaceMaterial";

/**
 * One Jinx insight (NXT-OBS-268): Jinx's sentences, each resting on numbered
 * server facts the reader can open, and an honest source line: the model that
 * wrote them, or "olgu modu" when the facts are shown as they are.
 * Owner 2026-12-04: a `pending` reading says Jinx is still writing (the query
 * asks again), and an opened model reading can be flagged as wrong.
 */
export function JinxInsightCard({ insight, title, standalone = true, style, footer, lineLimit, headless = false }: {
  insight: JinxInsight | undefined;
  title: string;
  standalone?: boolean;
  style?: StyleProp<ViewStyle>;
  footer?: ReactNode | undefined;
  /** A teaser shows its first lines only; the footer leads to the rest. */
  lineLimit?: number | undefined;
  /** Inside a section that already shows Jinx and the title: keep only the source line. */
  headless?: boolean;
}) {
  const [open, setOpen] = useState(false);
  if (!insight || insight.status !== "AVAILABLE" || !insight.lines.length) return null;
  const teaser = lineLimit !== undefined && insight.lines.length > lineLimit;
  const lines = teaser ? insight.lines.slice(0, lineLimit) : insight.lines;
  const cited = new Set(lines.flatMap((line) => line.facts));
  const facts = insight.facts.filter((fact) => cited.has(fact.id));
  return (
    <View style={[styles.card, standalone && styles.standalone, style]}>
      {standalone ? <SurfaceMaterial accent={semantic.intelligence} radius={radii.lg} /> : null}
      {headless ? <Text style={styles.source}>{sourceLine(insight)}</Text> : (
        <View style={styles.head}>
          <JinxAvatar size={36} />
          <View style={styles.headCopy}>
            <Text accessibilityRole="header" aria-level={3} style={styles.title}>{title}</Text>
            <Text style={styles.source}>{sourceLine(insight)}</Text>
          </View>
        </View>
      )}
      <View style={styles.lines}>
        {lines.map((line) => (
          <View key={line.text} style={styles.line}>
            <View style={styles.bullet} />
            <Text style={styles.text}>{line.text}</Text>
          </View>
        ))}
      </View>
      {insight.source === "MODEL" && facts.length && !teaser ? (
        <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} aria-expanded={open}
          accessibilityLabel={open ? "Dayanakları gizle" : "Dayanakları gör"} hitSlop={TOGGLE_SLOP} onPress={() => setOpen(!open)}
          style={({ hovered, pressed }) => [styles.toggle, (hovered || pressed) && styles.togglePressed]}>
          <Text style={styles.toggleText}>{open ? "Dayanakları gizle" : `Dayanakları gör · ${facts.length}`}</Text>
          <MaterialCommunityIcons aria-hidden color={semantic.intelligence} name={open ? "chevron-up" : "chevron-down"} size={iconSizes.inline} />
        </Pressable>
      ) : null}
      {open ? (
        <View style={styles.facts}>
          {facts.map((fact) => <Text key={fact.id} style={styles.fact}>{fact.text}</Text>)}
          <JinxFlagButton feature={insight.kind} label="Yanlış bir cümle var" />
        </View>
      ) : null}
      {footer}
    </View>
  );
}

function sourceLine(insight: JinxInsight): string {
  return insight.source === "MODEL" ? `Yapay zekâ · ${insight.model ?? "model"}`
    : insight.pending ? "Olgular · Jinx yorumunu yazıyor…" : "Olgu modu · model kullanılmadı";
}

// The toggle stays a compact text link; its slop reaches the app's 44 pt touch target.
const TOGGLE_HEIGHT = 26;
const TOGGLE_SLOP = { top: (interaction.minTouchTarget - TOGGLE_HEIGHT) / 2, bottom: (interaction.minTouchTarget - TOGGLE_HEIGHT) / 2, left: 8, right: 8 };

const styles = StyleSheet.create({
  card: { gap: spacing.sm },
  standalone: { padding: spacing.lg, borderRadius: radii.lg, borderWidth: 1, borderColor: colors.borderSoft, overflow: "hidden" },
  head: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  headCopy: { flex: 1, minWidth: 0, gap: 2 },
  title: { ...typeScale.identity, color: colors.text, fontWeight: "800" },
  source: { ...typeScale.label, color: semantic.intelligence, fontWeight: "700" },
  lines: { gap: spacing.xs },
  line: { flexDirection: "row", gap: spacing.sm, alignItems: "flex-start" },
  bullet: { width: 6, height: 6, borderRadius: 3, marginTop: 8, backgroundColor: semantic.intelligence },
  text: { flex: 1, ...typeScale.body, color: colors.text },
  toggle: { flexDirection: "row", alignItems: "center", alignSelf: "flex-start", gap: 4, minHeight: TOGGLE_HEIGHT },
  togglePressed: { opacity: 0.75 },
  toggleText: { ...typeScale.label, color: semantic.intelligence, fontWeight: "700" },
  facts: { gap: 4, paddingVertical: spacing.sm, paddingHorizontal: spacing.md, borderRadius: radii.sm, borderLeftWidth: 3,
    borderLeftColor: semantic.intelligence, backgroundColor: colors.surfaceStrong },
  fact: { ...typeScale.bodyCompact, color: colors.textMuted }
});
