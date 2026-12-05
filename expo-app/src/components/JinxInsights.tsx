import { useQuery } from "@tanstack/react-query";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, type StyleProp, type ViewStyle } from "react-native";
import { iconSizes, interaction, radii, semantic, spacing, typeScale } from "@/src/theme/theme";
import { jinxCouponReadingQuery, jinxDailyBriefQuery, jinxDecisionReviewQuery, jinxLiveMomentQuery, jinxMatchDossierQuery, jinxMatchStoryQuery,
  jinxTotoReadingQuery, jinxWeeklyMemoQuery } from "@/src/api/queries";
import { JinxInsightCard } from "./JinxInsightCard";
import { KarneLink } from "./KarneLink";

/*
 * The four Jinx readings (NXT-OBS-268). Each hides itself while loading, on
 * an error or when the BFF has no facts, so a screen never waits for Jinx.
 */

/** (c) Coupon match detail: the archive, the model's estimate and the price, compared. */
export function JinxCouponReading({ day, tier, fixtureId }: { day: string; tier: "BANKO" | "DENGELI" | "RISKLI"; fixtureId: string }) {
  const query = useQuery(jinxCouponReadingQuery(day, tier, fixtureId));
  return <JinxInsightCard insight={query.isError ? undefined : query.data} standalone={false} title="Jinx'in okuması" />;
}

/**
 * The way into Jinx'e sor, in Jinx's colour. Match detail (owner 2026-12-05,
 * P3) passes the teams so the screen offers that match's questions.
 */
export function JinxAskLink({ label = "Jinx'e sor", match }: { label?: string; match?: { home: string; away: string } }) {
  const router = useRouter();
  return (
    <Pressable accessibilityRole="link" accessibilityLabel={label}
      onPress={() => router.push((match ? { pathname: "/jinx", params: match } : "/jinx") as never)}
      style={({ hovered, pressed }) => [styles.ask, (hovered || pressed) && styles.pressed]}>
      <Text style={styles.askText}>{label}</Text>
      <MaterialCommunityIcons aria-hidden color={semantic.intelligence} name="arrow-right" size={iconSizes.inline} />
    </Pressable>
  );
}

/** (b) Özet: "Günün özeti" across BTB decisions, Daily Coupons and Toto. */
export function JinxDailyBrief({ style }: { style?: StyleProp<ViewStyle> }) {
  const query = useQuery(jinxDailyBriefQuery);
  return <JinxInsightCard footer={<JinxAskLink />} insight={query.isError ? undefined : query.data} style={style} title="Günün özeti" />;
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

/* Owner 2026-12-04 (Jinx review items 4-8): analyst readings. Each shows its
   facts at once while the model writes in the background (`pending`). */

/** Maç dosyası: form, table and the checked news brief, before kickoff. */
export function JinxMatchDossier({ matchKey, notStarted }: { matchKey: string; notStarted: boolean }) {
  const query = useQuery(jinxMatchDossierQuery(matchKey, notStarted));
  return <JinxInsightCard insight={query.isError ? undefined : query.data} title="Maç dosyası" />;
}

/**
 * Haftanın analizi: the last full week against the one before it. Owner
 * 2026-12-05 (D3): on Özet's phone layout it is a one-line teaser, and the
 * whole week opens with Karne; Karne itself shows it in full.
 */
export function JinxWeeklyMemo({ style, teaser = false, karneLink = true }: { style?: StyleProp<ViewStyle>; teaser?: boolean; karneLink?: boolean }) {
  const query = useQuery(jinxWeeklyMemoQuery);
  return <JinxInsightCard footer={karneLink ? <KarneLink label={teaser ? "Haftanın tamamı ve Karne" : "Karne"} /> : undefined}
    insight={query.isError ? undefined : query.data} lineLimit={teaser ? 1 : undefined} style={style} title="Haftanın analizi" />;
}

/** Karar incelemesi: what happened after one settled decision; it never grades the decision. */
export function JinxDecisionReview({ matchKey, decisionId, settled }: { matchKey: string; decisionId: string; settled: boolean }) {
  const query = useQuery(jinxDecisionReviewQuery(matchKey, decisionId, settled));
  return <JinxInsightCard insight={query.isError ? undefined : query.data} standalone={false} title="Karar incelemesi" />;
}

/** Canlı an: the latest goal or red card of a live match, in one or two calm sentences. */
export function JinxLiveMoment({ matchKey, live }: { matchKey: string; live: boolean }) {
  const query = useQuery(jinxLiveMomentQuery(matchKey, live));
  return <JinxInsightCard insight={query.isError || !live ? undefined : query.data} title="Canlı an" />;
}

const styles = StyleSheet.create({
  ask: { flexDirection: "row", alignItems: "center", alignSelf: "flex-start", gap: spacing.xs, minHeight: interaction.minTouchTarget, paddingHorizontal: spacing.md,
    borderRadius: radii.round, borderWidth: 1, borderColor: semantic.intelligence },
  pressed: { opacity: 0.8 },
  askText: { ...typeScale.bodyCompact, color: semantic.intelligence, fontWeight: "700" }
});
