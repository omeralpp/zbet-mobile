import { useCallback, useEffect, useRef, useState } from "react";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { useLocalSearchParams } from "expo-router";
import { ActivityIndicator, Linking, Platform, StyleSheet, Text, View } from "react-native";
import { WebView, type WebViewMessageEvent, type WebViewProps } from "react-native-webview";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { mobileApi } from "@/src/api";
import { betslipFillTierSchema, type BetslipFill, type BetslipFillLeg, type BetslipFillTarget } from "@/src/api/betslip-fill-schema";
import { MobileApiError } from "@/src/api/mobile-api";
import { betslipReplaceNotice, fillSummary, inAppFill, legFillLabel, observedTotalOdds, parseInAppFillMessage, type FillTone } from "@/src/components/betslip-fill-view";
import { Action } from "@/src/components/RebuildEvidencePanel";
import { BILYONER_FILL_START_URL, buildBilyonerFillScript, isBilyonerPage } from "@/src/external/bilyoner-fill-script";
import { colors, iconSizes, semantic, spacing, typeScale } from "@/src/theme/theme";
import { formatRate } from "@/src/utils/format";

const toneColors: Record<FillTone, string> = {
  pending: semantic.intelligence,
  positive: semantic.positive,
  warning: semantic.warning,
  negative: semantic.negative
};

type Results = Map<string, { status: BetslipFillLeg["status"]; observedOdds: number | null }>;

/**
 * Bilyoner inside the Android app (owner 2026-12-01): opens bilyoner.com in
 * an in-app browser where the owner signs in once, then fills today's open
 * coupon on Bilyoner's own betslip with the same odd ids the desktop
 * extension uses. The owner enters the stake and plays there; nothing here
 * plays. Only bilyoner.com pages open inside; every other link goes to the
 * system browser.
 */
export default function BilyonerFillScreen() {
  const params = useLocalSearchParams<{ tier?: string; match?: string }>();
  // A Daily Coupon tier, or a match whose active Super selection is filled (owner 2026-12-02).
  const tierParse = betslipFillTierSchema.safeParse(params.tier);
  const matchKey = typeof params.match === "string" && /^\d{4}-\d{2}-\d{2}:\d+:\d{2}:\d{2}(?::\d{2})?$/.test(params.match) ? params.match : null;
  const target: BetslipFillTarget | null = tierParse.success ? { tier: tierParse.data } : matchKey ? { matchKey } : null;
  const webView = useRef<WebView<WebViewProps>>(null);
  // The app draws edge to edge: without the bottom inset Bilyoner's cookie
  // notice sits under Android's navigation bar and cannot be answered.
  const insets = useSafeAreaInsets();
  const [fill, setFill] = useState<BetslipFill | null>(null);
  const [startedAt, setStartedAt] = useState(0);
  const [pageReady, setPageReady] = useState(false);
  const [injected, setInjected] = useState(false);
  const results = useRef<Results>(new Map());
  const legs = useQuery({
    queryKey: ["betslipLegs", "betslip-legs.v1", target],
    queryFn: ({ signal }) => mobileApi.getBetslipLegs(target ?? { tier: "BANKO" }, signal),
    enabled: target !== null,
    retry: false,
    staleTime: 0
  });

  const start = useCallback(() => {
    if (!legs.data || !webView.current) return;
    setInjected(true);
    results.current = new Map();
    const now = Date.now();
    setStartedAt(now);
    setFill(inAppFill(legs.data, "FILLING", null, results.current, now));
    webView.current.injectJavaScript(buildBilyonerFillScript(legs.data.legs));
  }, [legs.data]);

  // The page or the coupon can arrive first; fill once both are there.
  useEffect(() => {
    if (pageReady && legs.data && !injected) start();
  }, [pageReady, legs.data, injected, start]);

  const onMessage = useCallback((event: WebViewMessageEvent) => {
    if (!legs.data || !isBilyonerPage(event.nativeEvent.url)) return;
    const message = parseInAppFillMessage(event.nativeEvent.data, legs.data);
    if (!message) return;
    for (const [id, result] of message.results) results.current.set(id, result);
    setFill(inAppFill(legs.data, message.state, message.reason, results.current, startedAt));
  }, [legs.data, startedAt]);

  if (Platform.OS === "web") {
    return <Notice text="Bu ekran yalnızca Android uygulamasında açılır. Webde kupon bilgisayardaki Chrome eklentisiyle doldurulur." />;
  }
  if (!target) return <Notice text="Doldurulacak kupon geçersiz." />;
  if (legs.isError) {
    const message = legs.error instanceof MobileApiError || legs.error instanceof Error ? legs.error.message : "Kupon alınamadı.";
    return <Notice text={message} />;
  }

  const summary = fill ? fillSummary(fill) : null;
  const total = fill ? observedTotalOdds(fill) : null;
  const running = fill?.state === "FILLING";
  return (
    <View style={[styles.screen, { paddingBottom: insets.bottom }]}>
      <View accessibilityLiveRegion="polite" style={styles.status}>
        {summary && fill ? (
          <>
            <View style={styles.statusHead}>
              <MaterialCommunityIcons color={toneColors[summary.tone]} name={running ? "progress-clock" : summary.tone === "positive" ? "check-circle-outline" : "alert-outline"} size={iconSizes.small} />
              <Text style={styles.title}>{summary.title}</Text>
              {total !== null && Math.abs(total - fill.totalOdds) >= 0.01 ? (
                <Text style={styles.total}>{formatRate(fill.totalOdds)} → {formatRate(total)}</Text>
              ) : null}
            </View>
            <Text style={styles.message}>{summary.message}</Text>
            {fill.legs.map((leg) => {
              const label = legFillLabel(leg);
              return (
                <View accessible key={leg.fixtureId} style={styles.leg}>
                  <Text numberOfLines={1} style={styles.fixture}>{leg.home} – {leg.away}</Text>
                  <Text style={[styles.legStatus, { color: toneColors[label.tone] }]}>{label.label}</Text>
                </View>
              );
            })}
            {!running ? (
              <>
                <Text style={styles.message}>{betslipReplaceNotice}</Text>
                <Action icon="refresh" onPress={start} title="Tekrar doldur" />
              </>
            ) : null}
          </>
        ) : (
          <View style={styles.statusHead}>
            <ActivityIndicator color={semantic.intelligence} />
            <Text style={styles.message}>{legs.data ? "Bilyoner açılıyor; giriş yaptıysan kupon birazdan dolar." : "Kupon alınıyor…"}</Text>
          </View>
        )}
      </View>
      <WebView<WebViewProps>
        ref={webView}
        source={{ uri: BILYONER_FILL_START_URL }}
        style={styles.web}
        javaScriptEnabled
        domStorageEnabled
        sharedCookiesEnabled
        thirdPartyCookiesEnabled={false}
        setSupportMultipleWindows={false}
        originWhitelist={["https://*"]}
        onShouldStartLoadWithRequest={(request) => {
          if (isBilyonerPage(request.url)) return true;
          void Linking.openURL(request.url);
          return false;
        }}
        onLoadEnd={(event) => {
          if (isBilyonerPage(event.nativeEvent.url)) setPageReady(true);
        }}
        onMessage={onMessage}
      />
    </View>
  );
}

function Notice({ text }: { text: string }) {
  return (
    <View style={styles.notice}>
      <MaterialCommunityIcons color={semantic.warning} name="alert-outline" size={iconSizes.control} />
      <Text style={styles.message}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  status: { gap: spacing.xs, padding: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.borderSoft },
  statusHead: { flexDirection: "row", alignItems: "center", gap: spacing.xs },
  title: { ...typeScale.bodyCompact, color: colors.text, fontWeight: "700", flex: 1 },
  total: { ...typeScale.metricCompact, color: semantic.warning },
  message: { ...typeScale.meta, color: colors.textMuted, flexShrink: 1 },
  leg: { flexDirection: "row", alignItems: "center", gap: spacing.sm, minHeight: 24 },
  fixture: { ...typeScale.meta, color: colors.text, flex: 1, minWidth: 0 },
  legStatus: { ...typeScale.meta, fontWeight: "700" },
  web: { flex: 1 },
  notice: { flex: 1, alignItems: "center", justifyContent: "center", gap: spacing.md, padding: spacing.xl, backgroundColor: colors.background }
});
