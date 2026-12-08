import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSingleFlight } from "@/src/api/single-flight";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { mobileApi } from "@/src/api";
import { pickJinxNote, type JinxNotes } from "@/src/api/jinx-notes-schema";
import { jinxNotesQuery } from "@/src/api/queries";
import { colors, iconSizes, interaction, radii, semantic, spacing, typeScale } from "@/src/theme/theme";

const LABEL = { PRE: "Maç öncesi", DECISION: "Karar anı", POST: "Maç sonu" } as const;

/**
 * Jinx's note (owner 2026-11-26): one stored sentence for the match moment
 * that matters now. Written by the BFF from its own facts; display only, so it
 * never changes a BTB decision. This component mounts when its note is opened.
 * NXT-OBS-276: opening reads stored notes only; a missing note is written on
 * an explicit tap, and every later read reuses it.
 */
export function JinxNote({ matchKey, decisionId }: { matchKey: string; decisionId?: string | null | undefined }) {
  const client = useQueryClient();
  const config = jinxNotesQuery(matchKey);
  const query = useQuery(config);
  const once = useSingleFlight();
  const write = useMutation({
    mutationFn: () => mobileApi.getJinxNotes(matchKey, undefined, true),
    onSuccess: async (notes) => {
      await client.cancelQueries({ queryKey: config.queryKey, exact: true });
      client.setQueryData<JinxNotes>(config.queryKey, notes);
    }
  });
  const note = query.isError && !write.isSuccess ? null : pickJinxNote(query.data, decisionId);
  if (!note) {
    if (query.data?.status === "DISABLED") return <Text style={styles.text}>Jinx notları şu anda kapalı.</Text>;
    const message = query.isLoading ? "Jinx notu yükleniyor…" : write.isPending ? "Jinx notu yazılıyor…"
      : write.isError || (write.isSuccess && !note) ? "Jinx notu şu anda yazılamadı." : query.isError ? "Jinx notu alınamadı." : null;
    return (
      <View style={styles.empty}>
        {message ? <Text accessibilityLiveRegion="polite" style={styles.muted}>{message}</Text> : null}
        {query.isLoading ? null : (
          <Pressable accessibilityRole="button" accessibilityState={{ busy: write.isPending }} disabled={write.isPending}
            onPress={() => once(() => write.mutateAsync())} style={({ hovered, pressed }) => [styles.action, (hovered || pressed || write.isPending) && styles.pressed]}>
            <MaterialCommunityIcons aria-hidden color={semantic.intelligence} name="creation-outline" size={iconSizes.inline} />
            <Text style={styles.actionText}>{write.isPending ? "Yazılıyor…" : "Jinx notu yazsın"}</Text>
          </Pressable>
        )}
      </View>
    );
  }
  return (
    <View accessible accessibilityLabel={`Jinx notu, ${LABEL[note.kind]}: ${note.text}`} style={styles.note}>
      <View style={styles.head}>
        <MaterialCommunityIcons aria-hidden color={semantic.intelligence} name="comment-quote-outline" size={iconSizes.inline} />
        <Text style={styles.label}>Jinx notu · {LABEL[note.kind]}</Text>
      </View>
      <Text style={styles.text}>{note.text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  note: { gap: 4, paddingVertical: spacing.sm, paddingHorizontal: spacing.md, borderRadius: radii.sm,
    borderLeftWidth: 3, borderLeftColor: semantic.intelligence, backgroundColor: colors.surfaceStrong },
  head: { flexDirection: "row", alignItems: "center", gap: 6 },
  label: { color: semantic.intelligence, ...typeScale.label, letterSpacing: 0, fontWeight: "700" },
  text: { color: colors.text, ...typeScale.bodyCompact },
  empty: { gap: spacing.sm },
  muted: { color: colors.textMuted, ...typeScale.bodyCompact },
  action: { flexDirection: "row", alignItems: "center", alignSelf: "flex-start", gap: spacing.xs, minHeight: interaction.minTouchTarget,
    paddingHorizontal: spacing.md, borderRadius: radii.round, borderWidth: 1, borderColor: semantic.intelligence },
  pressed: { opacity: 0.8 },
  actionText: { ...typeScale.bodyCompact, color: semantic.intelligence, fontWeight: "700" }
});
