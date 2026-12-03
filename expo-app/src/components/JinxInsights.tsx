import { useQuery } from "@tanstack/react-query";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, type StyleProp, type ViewStyle } from "react-native";
import { iconSizes, radii, semantic, spacing, typeScale } from "@/src/theme/theme";
import { jinxCouponReadingQuery, jinxDailyBriefQuery, jinxMatchStoryQuery, jinxTotoReadingQuery } from "@/src/api/queries";
import { JinxInsightCard } from "./JinxInsightCard";

/*
 * The four Jinx readings (NXT-OBS-268). Each hides itself while loading, on
 * an error or when the BFF has no facts, so a screen never waits for Jinx.
 */

/** (c) Coupon match detail: the archive, the model's estimate and the price, compared. */
export function JinxCouponReading({ day, tier, fixtureId }: { day: string; tier: "BANKO" | "DENGELI" | "RISKLI"; fixtureId: string }) {
  const query = useQuery(jinxCouponReadingQuery(day, tier, fixtureId));
  return <JinxInsightCard insight={query.isError ? undefined : query.data} standalone={false} title="Jinx'in okuması" />;
}

/** (b) Özet: "Günün özeti" across BTB decisions, Daily Coupons and Toto. */
export function JinxDailyBrief({ style }: { style?: StyleProp<ViewStyle> }) {
  const query = useQuery(jinxDailyBriefQuery);
  const router = useRouter();
  const ask = (
    <Pressable accessibilityRole="link" onPress={() => router.push("/jinx" as never)}
      style={({ hovered, pressed }) => [styles.ask, (hovered || pressed) && styles.pressed]}>
      <Text style={styles.askText}>{"Jinx'e sor"}</Text>
      <MaterialCommunityIcons accessible={false} color={semantic.intelligence} name="arrow-right" size={iconSizes.inline} />
    </Pressable>
  );
  return <JinxInsightCard footer={ask} insight={query.isError ? undefined : query.data} style={style} title="Günün özeti" />;
}

/** (g) Match detail after the final whistle: the match's story for BTB's decisions. */
export function JinxMatchStory({ matchKey, finished }: { matchKey: string; finished: boolean }) {
  const query = useQuery(jinxMatchStoryQuery(matchKey, finished));
  return <JinxInsightCard insight={query.isError ? undefined : query.data} title="Maç hikâyesi" />;
}

/** (f) Toto program: its coupon shape, strongest and most uncertain picks. */
export function JinxTotoReading({ gcNo, version }: { gcNo: number; version: number }) {
  const query = useQuery(jinxTotoReadingQuery(gcNo, version));
  return <JinxInsightCard insight={query.isError ? undefined : query.data} title="Jinx programı anlatıyor" />;
}

const styles = StyleSheet.create({
  ask: { flexDirection: "row", alignItems: "center", alignSelf: "flex-start", gap: spacing.xs, minHeight: 40, paddingHorizontal: spacing.md,
    borderRadius: radii.round, borderWidth: 1, borderColor: semantic.intelligence },
  pressed: { opacity: 0.8 },
  askText: { ...typeScale.bodyCompact, color: semantic.intelligence, fontWeight: "700" }
});
