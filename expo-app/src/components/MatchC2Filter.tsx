import { StyleSheet, Text, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { c2ReasonLabel, c2UnavailableLabel, c2VerdictLabels } from "@/src/api/c2-verdicts-schema";
import { matchC2Query } from "@/src/api/queries";
import type { MatchDetail } from "@/src/api/schemas";
import { colors, radii, semantic, spacing, typeScale } from "@/src/theme/theme";
import { formatSelection } from "@/src/utils/format";
import { formatQuote } from "@/src/utils/rebuild-display";
import { ResultPill, TonePill } from "./DecisionTicket";
import { c2Explanation, c2Tone, formatEffect, formatProbability, matchC2Records } from "./c2-view";

/**
 * C2 v2 form filter on this match's champion decisions (owner decision
 * 2026-12-05). Each decision shows whether the teams' pre-kickoff form and
 * league table count against it. Research only: the champion is unchanged.
 */
export function MatchC2Filter({ match, active }: { match: MatchDetail; active: boolean }) {
  const query = useQuery({ ...matchC2Query(active ? match.key : ""),
    refetchInterval: active && match.status === "LIVE" ? 30_000 : false });
  if (!active) return null;
  const data = query.data;
  const records = matchC2Records(data, match.key);
  const delta = data?.rule?.delta ?? 0.03;
  const status = query.isError ? "C2 verisi alınamadı."
    : query.isLoading ? "Yükleniyor…"
    : data?.availability !== "AVAILABLE" ? c2UnavailableLabel(data?.reason ?? null)
    : records.length ? null : "Bu maçta henüz şampiyon kararı yok.";

  return (
    <View style={styles.box}>
      <View style={styles.head}>
        <Text accessibilityRole="header" style={styles.title}>C2 · Form filtresi</Text>
        <Text style={styles.research}>Araştırma</Text>
      </View>
      <Text style={styles.caption}>Şampiyonun her kararı, takımların maç öncesi formu ve puan tablosuyla sınanır. Şampiyonun kararını değiştirmez.</Text>
      {status ? <Text accessibilityLiveRegion="polite" style={styles.caption}>{status}</Text> : records.map((record) => {
        const note = record.verdict === "NO_DATA" ? c2ReasonLabel(record.reason) : c2Explanation(record, delta);
        return (
          <View accessibilityLabel={`${formatSelection(record.market)}, ${record.minute}. dakika, C2 ${c2VerdictLabels[record.verdict]}`}
            key={record.decisionId} style={styles.row}>
            <View style={styles.rowHead}>
              <View style={styles.copy}>
                <Text style={styles.market}>{formatSelection(record.market)}{record.quote ? ` · ${formatQuote(record.quote)}` : ""}</Text>
                <Text style={styles.caption}>{record.minute}′ · {record.homeScore}–{record.awayScore}</Text>
              </View>
              <TonePill dot label={c2VerdictLabels[record.verdict].toLocaleUpperCase("tr-TR")} tone={c2Tone(record.verdict)} />
              {record.result.state !== "PENDING" ? <ResultPill state={record.result.state} /> : null}
            </View>
            {record.verdict !== "NO_DATA" ? (
              <Text style={styles.metric}>
                Form {formatProbability(record.probability)} · ortalama {formatProbability(record.probabilityNeutral)} · etki {formatEffect(record.formEffect)}
              </Text>
            ) : null}
            {note ? <Text style={styles.caption}>{note}</Text> : null}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { alignSelf: "stretch", gap: spacing.sm, padding: spacing.md, borderRadius: radii.md, borderWidth: 1, borderColor: colors.borderSoft },
  head: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: spacing.sm },
  title: { ...typeScale.label, color: colors.text },
  research: { ...typeScale.label, color: semantic.intelligence, backgroundColor: colors.blueSoft, borderRadius: radii.round, paddingHorizontal: spacing.md, paddingVertical: spacing.xs },
  caption: { ...typeScale.bodyCompact, color: colors.textMuted },
  row: { gap: spacing.xs, paddingTop: spacing.sm, borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.borderSoft },
  rowHead: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: spacing.sm },
  copy: { flex: 1, minWidth: 140, gap: 2 },
  market: { ...typeScale.label, color: colors.text },
  metric: { ...typeScale.bodyCompact, color: colors.text, fontVariant: ["tabular-nums"] }
});
