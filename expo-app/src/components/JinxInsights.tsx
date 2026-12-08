import { useMutation, useQuery, useQueryClient, type QueryKey, type UseQueryOptions } from "@tanstack/react-query";
import { useSingleFlight } from "@/src/api/single-flight";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { mobileApi } from "@/src/api";
import { JinxAvatar } from "@/src/mascot/JinxAvatar";
import { colors, iconSizes, interaction, radii, semantic, spacing, typeScale } from "@/src/theme/theme";
import { jinxCouponReadingQuery, jinxDailyBriefQuery, jinxDecisionReviewQuery, jinxLiveMomentQuery, jinxMatchDossierQuery, jinxMatchStoryQuery,
  jinxTotoReadingQuery, jinxWeeklyMemoQuery } from "@/src/api/queries";
import { JinxInsightCard } from "./JinxInsightCard";
import { KarneLink } from "./KarneLink";
import type { JinxInsight } from "@/src/api/jinx-insights-schema";

/*
 * The Jinx readings (NXT-OBS-268). Each hides itself while loading, on an
 * error or when the BFF has no facts, so a screen never waits for Jinx.
 * NXT-OBS-276 (AI budget): opening a screen only reads. A text written
 * earlier shows at once; otherwise one tap asks the BFF to write it (POST),
 * and the same facts reuse that text on every later read.
 */

/** (c) Coupon match detail: the archive, the model's estimate and the price, compared. */
export function JinxCouponReading({ day, tier, fixtureId }: { day: string; tier: "BANKO" | "DENGELI" | "RISKLI"; fixtureId: string }) {
  const config = jinxCouponReadingQuery(day, tier, fixtureId);
  return <OnDemandReading action="Jinx yorumlasın" title="Jinx'in okuması" config={config} showFacts
    generate={() => mobileApi.getJinxCouponReading(day, tier, fixtureId, undefined, true)} />;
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
export function JinxDailyBrief() {
  return <JinxReport period="daily" />;
}

/** (f) Toto program: its coupon shape, strongest and most uncertain picks. */
export function JinxTotoReading({ gcNo, version }: { gcNo: number; version: number }) {
  return <OnDemandReading action="Programı Jinx yorumlasın" title="Jinx programı anlatıyor" config={jinxTotoReadingQuery(gcNo, version)}
    generate={() => mobileApi.getJinxTotoReading(gcNo, version, undefined, true)} />;
}

/* Owner 2026-12-04 (Jinx review items 4-8): analyst readings. Each shows its
   facts at once while the model writes in the background (`pending`). */

/** Haftanın analizi lives with the performance report in Karne. */
export function JinxWeeklyMemo() {
  return <JinxReport period="weekly" />;
}

function JinxReport({ period }: { period: "daily" | "weekly" }) {
  const daily = period === "daily";
  const client = useQueryClient();
  const config = daily ? jinxDailyBriefQuery : jinxWeeklyMemoQuery;
  const query = useQuery(config);
  const once = useSingleFlight();
  const generate = useMutation({
    mutationFn: () => daily ? mobileApi.getJinxDailyBrief(undefined, true) : mobileApi.getJinxWeeklyMemo(undefined, true),
    onSuccess: async (insight) => {
      await client.cancelQueries({ queryKey: config.queryKey, exact: true });
      client.setQueryData<JinxInsight>(config.queryKey, insight);
    }
  });
  const insight = query.data;
  const ready = insight?.source === "MODEL";
  const noFacts = insight?.status === "NO_FACTS";
  const title = daily ? "Günün özeti" : "Haftanın analizi";
  const message = generate.isPending ? "Jinx yorumu hazırlanıyor…" : noFacts ? "Yorum için henüz yeterli veri yok."
    : (generate.isError || generate.isSuccess) && !ready ? "Jinx yorumu şu anda alınamadı." : null;

  return (
    <View style={styles.report}>
      <View style={styles.reportHead}>
        <JinxAvatar size={32} />
        <View style={styles.reportCopy}>
          <Text accessibilityRole="header" aria-level={3} style={styles.reportTitle}>{daily ? "Jinx" : title}</Text>
          <Text style={styles.reportDetail}>{daily ? "Günlük değerlendirme" : "Son tamamlanan hafta"}</Text>
        </View>
        {ready ? null : (
          <Pressable accessibilityRole="button" accessibilityState={{ busy: generate.isPending }}
            disabled={generate.isPending || noFacts} onPress={() => once(() => generate.mutateAsync())}
            style={({ hovered, pressed }) => [styles.ask, (hovered || pressed || generate.isPending || noFacts) && styles.pressed]}>
            <Text style={styles.askText}>{generate.isPending ? "Hazırlanıyor…" : "Jinx yorumlasın"}</Text>
          </Pressable>
        )}
      </View>
      {message ? <Text accessibilityLiveRegion="polite" style={styles.reportDetail}>{message}</Text> : null}
      {ready || (!daily && insight?.source === "FACTS") ? <JinxInsightCard headless insight={insight} standalone={false} title={title} /> : null}
      {daily ? <View style={styles.reportActions}><JinxAskLink /><KarneLink label="Haftanın analizi" /></View> : null}
    </View>
  );
}

/** Karar incelemesi: what happened after one settled decision; it never grades the decision. */
export function JinxDecisionReview({ matchKey, decisionId }: { matchKey: string; decisionId: string }) {
  return <OnDemandReading action="Jinx karar incelemesini aç" title="Karar incelemesi" config={jinxDecisionReviewQuery(matchKey, decisionId)}
    generate={() => mobileApi.getJinxDecisionReview(matchKey, decisionId, undefined, true)} />;
}

export function JinxMatchAnalysis({ matchKey, phase }: { matchKey: string; phase: "live" | "before" | "after" }) {
  const config = phase === "live" ? jinxLiveMomentQuery(matchKey)
    : phase === "before" ? jinxMatchDossierQuery(matchKey) : jinxMatchStoryQuery(matchKey);
  const generate = () => phase === "live" ? mobileApi.getJinxLiveMoment(matchKey, undefined, true)
    : phase === "before" ? mobileApi.getJinxMatchDossier(matchKey, undefined, true) : mobileApi.getJinxMatchStory(matchKey, undefined, true);
  const title = phase === "live" ? "Canlı an" : phase === "before" ? "Maç dosyası" : "Maç hikâyesi";
  const action = phase === "live" ? "Canlı anı yorumla" : phase === "before" ? "Maç dosyasını hazırla" : "Maç hikâyesini hazırla";
  return <OnDemandReading action={action} title={title} config={config} generate={generate} />;
}


/**
 * One on-demand reading. The passive read (GET) never calls the model: it
 * shows a text written before, or only the action. The action asks the BFF
 * to write (POST); a `pending` answer is read again until the text lands.
 * `showFacts` keeps the facts card visible before any request (coupon detail).
 */
function OnDemandReading<TKey extends QueryKey>({ action, title, config, generate, showFacts = false }: {
  action: string; title: string; config: UseQueryOptions<JinxInsight, Error, JinxInsight, TKey> & { queryKey: TKey }; generate: () => Promise<JinxInsight>; showFacts?: boolean;
}) {
  const client = useQueryClient();
  const query = useQuery({ ...config, refetchOnWindowFocus: false, refetchOnReconnect: false });
  const once = useSingleFlight();
  const write = useMutation({
    mutationFn: generate,
    onSuccess: async (insight) => {
      await client.cancelQueries({ queryKey: config.queryKey, exact: true });
      client.setQueryData<JinxInsight>(config.queryKey, insight);
    }
  });
  const insight = query.isError && !write.isSuccess ? undefined : query.data;
  if (!insight && query.isLoading) return null;
  const written = insight?.source === "MODEL";
  const noFacts = insight?.status === "NO_FACTS";
  const requested = write.isPending || write.isSuccess || write.isError;
  // A reading with no facts has nothing to write about: a passive read hides it.
  if (noFacts && !requested) return null;
  const busy = write.isPending || (requested && insight?.pending === true);
  const message = write.isError ? "Jinx yorumu şu anda alınamadı."
    : noFacts ? "Yorum için henüz yeterli veri yok."
    : busy && !written ? "Jinx yorumu hazırlanıyor…"
    : requested && !written ? "Jinx yorumu şu anda alınamadı; ölçülen bilgiler gösteriliyor." : null;
  return (
    <View style={styles.analysis}>
      {written ? null : (
        <Pressable accessibilityRole="button" accessibilityState={{ busy }} disabled={busy}
          onPress={() => once(() => write.mutateAsync())}
          style={({ hovered, pressed }) => [styles.ask, (hovered || pressed || busy) && styles.pressed]}>
          <MaterialCommunityIcons aria-hidden color={semantic.intelligence} name="creation-outline" size={iconSizes.inline} />
          <Text style={styles.askText}>{busy ? "Hazırlanıyor…" : action}</Text>
        </Pressable>
      )}
      {message ? <Text accessibilityLiveRegion="polite" style={styles.reportDetail}>{message}</Text> : null}
      {written || requested || showFacts ? <JinxInsightCard insight={insight} standalone={!showFacts} title={title} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  ask: { flexDirection: "row", alignItems: "center", alignSelf: "flex-start", gap: spacing.xs, minHeight: interaction.minTouchTarget, paddingHorizontal: spacing.md,
    borderRadius: radii.round, borderWidth: 1, borderColor: semantic.intelligence },
  pressed: { opacity: 0.8 },
  askText: { ...typeScale.bodyCompact, color: semantic.intelligence, fontWeight: "700" },
  analysis: { gap: spacing.sm },
  report: { gap: spacing.sm, padding: spacing.md, borderRadius: radii.lg, borderWidth: 1, borderColor: colors.borderSoft, backgroundColor: colors.surface },
  reportHead: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: spacing.sm },
  reportCopy: { flex: 1, flexBasis: 110, minWidth: 0 },
  reportTitle: { ...typeScale.identity, color: colors.text, fontWeight: "800" },
  reportDetail: { ...typeScale.bodyCompact, color: colors.textMuted },
  reportActions: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm }
});
