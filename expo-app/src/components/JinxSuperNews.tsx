import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Linking, Pressable, StyleSheet, Text, View } from "react-native";
import type { JinxNewsBrief } from "@/src/api/jinx-news-schema";
import { colors, iconSizes, radii, semantic, spacing, typeScale } from "@/src/theme/theme";
import { newsDay } from "@/src/utils/jinx-news-view";

export function JinxSuperNews({ brief, matchName, limit = 1 }: { brief: JinxNewsBrief; matchName?: string; limit?: number }) {
  if (brief.status !== "AVAILABLE") return null;
  return (
    <View style={styles.card}>
      <View style={styles.heading}>
        <MaterialCommunityIcons aria-hidden color={semantic.intelligence} name="newspaper-variant-outline" size={iconSizes.small} />
        <Text accessibilityRole="header" aria-level={3} style={styles.title}>{matchName ?? "Jinx · Öne çıkan haberler"}</Text>
      </View>
      {brief.bullets.slice(0, limit).map((bullet, index) => (
        <View key={`${bullet.date}-${index}`} style={styles.item}>
          <Text style={styles.body}>{bullet.text}</Text>
          <View style={styles.sources}>
            {bullet.sources.map((id) => {
              const source = brief.sources[id];
              if (!source) return null;
              return <Pressable key={id} accessibilityRole="link" accessibilityLabel={`${source.title} · ${newsDay(bullet.date)}`}
                onPress={() => { void Linking.openURL(source.url).catch(() => undefined); }}
                style={({ hovered, pressed }) => [styles.source, (hovered || pressed) && styles.active]}>
                <Text style={styles.sourceText}>{source.title}</Text>
                <MaterialCommunityIcons aria-hidden color={semantic.intelligence} name="open-in-new" size={iconSizes.inline} />
              </Pressable>;
            })}
            <Text style={styles.date}>{newsDay(bullet.date)}</Text>
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { minWidth: 0, gap: spacing.sm, padding: spacing.md, backgroundColor: colors.backgroundElevated,
    borderWidth: 1, borderColor: colors.borderSoft, borderRadius: radii.lg },
  heading: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  title: { flex: 1, ...typeScale.identityCompact, color: colors.text },
  item: { gap: spacing.xs },
  body: { ...typeScale.bodyCompact, color: colors.text },
  sources: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: spacing.xs },
  source: { minHeight: 36, flexShrink: 1, flexDirection: "row", alignItems: "center", gap: spacing.xs,
    paddingHorizontal: spacing.sm, borderRadius: radii.md, backgroundColor: colors.surface },
  sourceText: { ...typeScale.label, color: semantic.intelligence, flexShrink: 1 },
  date: { ...typeScale.label, color: colors.textMuted },
  active: { backgroundColor: colors.surfaceStrong }
});
