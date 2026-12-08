import { useState } from "react";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useSingleFlight } from "@/src/api/single-flight";
import { useRouter } from "expo-router";
import { Platform, StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";
import { Action } from "./RebuildEvidencePanel";
import { mobileApi } from "@/src/api";
import type { BetslipFillTarget } from "@/src/api/betslip-fill-schema";
import { MobileApiError } from "@/src/api/mobile-api";
import { colors, iconSizes, radii, semantic, spacing, typeScale } from "@/src/theme/theme";
import { formatRate } from "@/src/utils/format";
import { BilyonerButton } from "./BilyonerButton";
import { betslipReplaceNotice, fillSummary, isFillActive, legFillLabel, observedTotalOdds, type FillTone } from "./betslip-fill-view";

const toneColors: Record<FillTone, string> = {
  pending: semantic.intelligence,
  positive: semantic.positive,
  warning: semantic.warning,
  negative: semantic.negative
};
const toneIcons = {
  pending: "progress-clock",
  positive: "check-circle-outline",
  warning: "alert-outline",
  negative: "close-circle-outline"
} as const;

/**
 * "Bilyoner'de doldur" (owner 2026-12-01, phase 1): sends today's open coupon
 * to the owner's Chrome on the BFF computer, where the BTB Bilyoner Doldur
 * extension puts every match on the Bilyoner betslip. The app shows each
 * match's progress. Neither the app nor the extension plays the coupon: the
 * stake and "Hemen oyna" stay with the owner on Bilyoner.
 *
 * Android (platform exception, owner 2026-12-01): the main button opens
 * Bilyoner inside the app and fills it there (app/bilyoner-fill.tsx); filling
 * the computer's Chrome stays available as the second action. Web keeps the
 * computer fill only.
 */
export function BetslipFillPanel({ target, style }: { target: BetslipFillTarget; style?: StyleProp<ViewStyle> }) {
  const router = useRouter();
  const [requestId, setRequestId] = useState<string | null>(null);
  const once = useSingleFlight();
  const create = useMutation({
    mutationFn: () => mobileApi.createBetslipFill(target),
    onSuccess: (fill) => setRequestId(fill.id)
  });
  const status = useQuery({
    queryKey: ["betslipFill", "betslip-fill.v1", requestId],
    queryFn: ({ signal }) => mobileApi.getBetslipFill(requestId ?? "", signal),
    enabled: requestId !== null,
    initialData: create.data && create.data.id === requestId ? create.data : undefined,
    refetchInterval: (query) => (isFillActive(query.state.data) ? 1_500 : false),
    retry: false,
    staleTime: 0
  });
  const fill = requestId ? status.data : undefined;
  const active = create.isPending || isFillActive(fill);
  const summary = fill ? fillSummary(fill) : null;
  const total = fill ? observedTotalOdds(fill) : null;
  const createError = create.error instanceof MobileApiError || create.error instanceof Error ? create.error.message : null;

  const fillOnComputer = () => { if (!active) once(() => create.mutateAsync()); };
  return (
    <View style={[styles.panel, style]}>
      <Text style={styles.message}>{betslipReplaceNotice}</Text>
      {Platform.OS === "android" ? (
        <>
          {/* Android: Bilyoner opens inside the app and is filled there; the computer stays an option. */}
          <BilyonerButton
            hint={`${betslipReplaceNotice} Kupon uygulama içinde doldurulur. Oynama adımı sana aittir.`}
            icon="ticket-confirmation-outline"
            label="Bilyoner'de doldur"
            onPress={() => router.push({ pathname: "/bilyoner-fill", params: "tier" in target ? { tier: target.tier } : { match: target.matchKey } } as never)}
            role="button"
          />
          <Action busy={active} onPress={fillOnComputer} title={active ? "Bilgisayarda dolduruluyor…" : "Bilgisayardaki Chrome'a doldur"} />
        </>
      ) : (
        <BilyonerButton
          busy={active}
          hint={`${betslipReplaceNotice} Kupon bilgisayarındaki Chrome'da doldurulur. Oynama adımı sana aittir.`}
          icon="ticket-confirmation-outline"
          label={active ? "Dolduruluyor…" : fill ? "Tekrar doldur" : "Bilyoner'de doldur"}
          onPress={fillOnComputer}
          role="button"
        />
      )}
      {createError ? (
        <Text accessibilityLiveRegion="polite" style={[styles.message, { color: semantic.negative }]}>{createError}</Text>
      ) : null}
      {status.isError && fill === undefined && requestId ? (
        <Text accessibilityLiveRegion="polite" style={[styles.message, { color: semantic.negative }]}>Doldurma durumu alınamadı.</Text>
      ) : null}
      {fill && summary ? (
        <View accessibilityLiveRegion="polite" style={styles.status}>
          <View style={styles.statusHead}>
            <MaterialCommunityIcons color={toneColors[summary.tone]} name={toneIcons[summary.tone]} size={iconSizes.small} />
            <Text style={styles.title}>{summary.title}</Text>
            {total !== null && Math.abs(total - fill.totalOdds) >= 0.01 ? (
              <Text style={styles.total}>{formatRate(fill.totalOdds)} → {formatRate(total)}</Text>
            ) : null}
          </View>
          <Text style={styles.message}>{summary.message}</Text>
          {fill.legs.map((leg) => {
            const label = legFillLabel(leg);
            const moved = leg.observedOdds !== null && Math.abs(leg.observedOdds - leg.odds) >= 0.005;
            return (
              <View accessibilityLabel={`${leg.home} – ${leg.away}: ${label.label}`} accessible key={leg.fixtureId} style={styles.leg}>
                <Text numberOfLines={1} style={styles.fixture}>{leg.home} – {leg.away}</Text>
                {moved ? <Text style={styles.odds}>{formatRate(leg.odds)} → {formatRate(leg.observedOdds ?? leg.odds)}</Text> : null}
                <Text style={[styles.legStatus, { color: toneColors[label.tone] }]}>{label.label}</Text>
              </View>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { gap: spacing.sm, paddingTop: spacing.xs },
  status: { gap: spacing.xs, padding: spacing.sm, borderRadius: radii.md, borderWidth: 1, borderColor: colors.borderSoft },
  statusHead: { flexDirection: "row", alignItems: "center", gap: spacing.xs },
  title: { ...typeScale.bodyCompact, color: colors.text, fontWeight: "700", flex: 1 },
  total: { ...typeScale.metricCompact, color: semantic.warning },
  message: { ...typeScale.meta, color: colors.textMuted },
  leg: { flexDirection: "row", alignItems: "center", gap: spacing.sm, minHeight: 28 },
  fixture: { ...typeScale.meta, color: colors.text, flex: 1, minWidth: 0 },
  odds: { ...typeScale.meta, color: semantic.warning },
  legStatus: { ...typeScale.meta, fontWeight: "700" }
});
