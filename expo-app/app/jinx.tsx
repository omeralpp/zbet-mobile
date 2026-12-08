import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { mobileApi } from "@/src/api";
import type { JinxAsk, JinxAskPrevious } from "@/src/api/jinx-insights-schema";
import { jinxSearchQuery } from "@/src/api/queries";
import { JinxFlagButton } from "@/src/components/JinxFlagButton";
import { Screen } from "@/src/components/Screen";
import { SurfaceMaterial } from "@/src/components/SurfaceMaterial";
import { describeUiError } from "@/src/components/ui-error";
import { isAtLeast } from "@/src/layout/breakpoints";
import { useBreakpoint } from "@/src/layout/use-breakpoint";
import { JinxAvatar } from "@/src/mascot/JinxAvatar";
import { colors, iconSizes, interaction, radii, semantic, spacing, typeScale } from "@/src/theme/theme";
import { intentTarget } from "@/src/utils/search-intent";
import { factHref, matchQuestions, previousTurn } from "@/src/utils/jinx-ask";
import { useSingleFlight } from "@/src/api/single-flight";

/**
 * Jinx'e sor (NXT-OBS-268 a, d). One question goes two ways at once: the BFF
 * answers it only from the app's own records (each line cites numbered facts,
 * betting questions are refused before any model call), and the same sentence
 * is read into the app's filters so the matching screen can be opened. Both
 * surfaces reach this screen; on the web the Ctrl+K palette offers the search
 * half as well.
 *
 * v2 (owner 2026-12-04, Jinx review item 7): team form, standings, a team's
 * decisions, 7/30-day reports and Toto history; a follow-up question carries
 * the previous turn so "o maç" or "bu takım" resolve. "Yeni konu" drops it.
 */
const examples = [
  "Bugün kaç Super kararı tuttu?",
  "Günün kuponları nasıl gidiyor?",
  "Şu an canlı kaç maç var?",
  "Son 30 günde Banko kupon karnesi",
  "Son 7 günde kararlar nasıldı?",
  "Toto'da son programlar kaç maç tuttu?"
];

const refusedText = "Bu soruya cevap vermiyorum: bahis tavsiyesi ya da tahmin isteyen soruları yanıtlamıyorum. Uygulamadaki kayıtlar hakkında sorabilirsin.";

export default function JinxAskScreen() {
  const router = useRouter();
  const wide = isAtLeast(useBreakpoint(), "wide");
  // From match detail (owner 2026-12-05, P3): the match's own questions replace the general examples.
  const { home, away } = useLocalSearchParams<{ home?: string; away?: string }>();
  const forMatch = matchQuestions(home ?? "", away ?? "");
  const suggestions = forMatch.length ? forMatch : examples;
  const [draft, setDraft] = useState("");
  const [asked, setAsked] = useState("");
  const [previous, setPrevious] = useState<JinxAskPrevious | null>(null);
  const ask = useMutation({ mutationFn: ({ question, previous: turn }: { question: string; previous: JinxAskPrevious | null }) => mobileApi.askJinx(question, turn) });
  const search = useQuery(jinxSearchQuery(asked, true));
  const once = useSingleFlight();
  const target = asked && !search.isError ? intentTarget(search.data?.intent) : null;

  const submit = (text = draft) => {
    const question = text.trim();
    if (question.length < 3 || ask.isPending) return;
    // The answered turn on screen becomes the follow-up's context.
    const turn = previousTurn(asked, ask.data) ?? null;
    if (!once(() => ask.mutateAsync({ question, previous: turn }))) return;
    setPrevious(turn);
    setDraft(question);
    setAsked(question);
  };
  const newTopic = () => {
    setPrevious(null);
    setAsked("");
    setDraft("");
    ask.reset();
  };

  return (
    <Screen edgeSwipeBack onEdgeSwipeBack={() => {
      if (router.canGoBack()) router.back();
      else router.replace("/more");
    }} title="Jinx'e sor" subtitle="Cevaplar yalnız uygulamadaki kayıtlardan gelir." wide={wide}>
      <View style={[styles.column, wide && styles.columnWide]}>
        <View style={styles.composer}>
          <SurfaceMaterial accent={semantic.intelligence} radius={radii.lg} />
          <View style={styles.inputRow}>
            <JinxAvatar size={36} />
            <TextInput
              accessibilityLabel="Jinx'e soru"
              maxLength={280}
              onChangeText={setDraft}
              onSubmitEditing={() => submit()}
              placeholder="Kararlar, kuponlar, Toto veya canlı maçlar hakkında sor…"
              placeholderTextColor={colors.textSubtle}
              returnKeyType="send"
              style={styles.input}
              value={draft}
            />
            <Pressable accessibilityRole="button" accessibilityLabel="Sor" accessibilityState={{ disabled: draft.trim().length < 3 || ask.isPending }}
              disabled={draft.trim().length < 3 || ask.isPending} onPress={() => submit()}
              style={({ hovered, pressed }) => [styles.send, (hovered || pressed) && styles.pressed, (draft.trim().length < 3 || ask.isPending) && styles.disabled]}>
              <MaterialCommunityIcons aria-hidden color={colors.background} name="send" size={iconSizes.control} />
            </Pressable>
          </View>
          {!asked && forMatch.length ? <Text style={styles.matchContext}>{home} – {away} maçı için:</Text> : null}
          {!asked ? (
            <View style={styles.examples}>
              {suggestions.map((example) => (
                <Pressable key={example} accessibilityRole="button" onPress={() => submit(example)}
                  style={({ hovered, pressed }) => [styles.chip, (hovered || pressed) && styles.pressed]}>
                  <Text style={styles.chipText}>{example}</Text>
                </Pressable>
              ))}
            </View>
          ) : null}
        </View>

        {previous ? (
          <View style={styles.context}>
            <Text numberOfLines={2} style={styles.caption}>Önceki soru bağlam olarak kullanıldı · {previous.question}</Text>
            <Pressable accessibilityRole="button" onPress={newTopic} style={({ hovered, pressed }) => [styles.chip, (hovered || pressed) && styles.pressed]}>
              <Text style={styles.chipText}>Yeni konu</Text>
            </Pressable>
          </View>
        ) : null}
        {ask.isPending ? <Text role="status" accessibilityLiveRegion="polite" style={styles.caption}>Jinx kayıtlara bakıyor…</Text> : null}
        {ask.isError ? <Text role="alert" style={styles.error}>{describeUiError(ask.error).message}</Text> : null}
        {ask.data ? <Answer answer={ask.data} onOpen={(href) => router.push(href as never)} /> : null}

        {target ? (
          <View style={styles.intent}>
            <Text accessibilityRole="header" aria-level={2} style={styles.sectionTitle}>İlgili ekran</Text>
            <Text style={styles.caption}>Anlaşılan · {target.understood.join(" · ")}</Text>
            {target.notApplied.length ? (
              <Text style={styles.caption}>Ekranda kendin seç: {target.notApplied.join(" · ")}</Text>
            ) : null}
            <Pressable accessibilityRole="button" onPress={() => router.push(target.href as never)}
              style={({ hovered, pressed }) => [styles.open, (hovered || pressed) && styles.pressed]}>
              <Text style={styles.openText}>{target.label} · aç</Text>
              <MaterialCommunityIcons aria-hidden color={semantic.intelligence} name="arrow-right" size={iconSizes.inline} />
            </Pressable>
          </View>
        ) : null}

        <Text style={styles.footnote}>
          Jinx bahis tavsiyesi vermez ve tahmin yapmaz. Her cümle numaralı kayıtlara dayanır; model yoksa kayıtlar olduğu gibi gösterilir.
        </Text>
      </View>
    </Screen>
  );
}

function Answer({ answer, onOpen }: { answer: JinxAsk; onOpen: (href: string) => void }) {
  if (answer.status === "REFUSED") return <Notice text={refusedText} />;
  if (answer.status === "INVALID") return <Notice text="Soruyu anlayamadım. Biraz daha açık yazar mısın?" />;
  if (answer.status === "NO_FACTS" || !answer.lines.length) return <Notice text="Bu soru için uygulamada kayıt bulamadım." />;
  const cited = new Set(answer.lines.flatMap((line) => line.facts));
  const facts = answer.facts.filter((fact) => cited.has(fact.id));
  return (
    <View style={styles.answer}>
      <SurfaceMaterial accent={semantic.intelligence} radius={radii.lg} />
      <Text style={styles.source}>{answer.source === "MODEL" ? `Yapay zekâ · ${answer.model ?? "model"}` : "Olgu modu · model kullanılmadı"}</Text>
      <View style={styles.lines}>
        {answer.lines.map((line) => (
          <View key={line.text} style={styles.line}>
            <View style={styles.bullet} />
            <Text style={styles.text}>{line.text}</Text>
          </View>
        ))}
      </View>
      {facts.length ? (
        <View style={styles.facts}>
          <Text style={styles.factsTitle}>Dayanaklar</Text>
          {facts.map((fact) => (
            <View key={fact.id} style={styles.factRow}>
              <Text style={styles.fact}>{fact.text}</Text>
              {fact.screen && factHref(fact.screen) ? (
                <Pressable accessibilityRole="link" accessibilityLabel={`${fact.text} ekranını aç`} onPress={() => onOpen(factHref(fact.screen as string) as string)}
                  style={({ hovered, pressed }) => [styles.factLink, (hovered || pressed) && styles.pressed]}>
                  <MaterialCommunityIcons aria-hidden color={semantic.intelligence} name="open-in-app" size={iconSizes.inline} />
                </Pressable>
              ) : null}
            </View>
          ))}
        </View>
      ) : null}
      {answer.source === "MODEL" ? <JinxFlagButton feature="ASK" label="Cevapta yanlış bir cümle var" /> : null}
    </View>
  );
}

function Notice({ text }: { text: string }) {
  return (
    <View style={styles.notice}>
      <JinxAvatar size={28} />
      <Text style={styles.noticeText}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  column: { gap: spacing.lg },
  columnWide: { maxWidth: 760, width: "100%", alignSelf: "center" },
  composer: { gap: spacing.md, padding: spacing.lg, borderRadius: radii.lg, borderWidth: 1, borderColor: colors.borderSoft, overflow: "hidden" },
  inputRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  input: { flex: 1, minHeight: 48, ...typeScale.body, color: colors.text, paddingHorizontal: spacing.sm, borderRadius: radii.md,
    borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  send: { width: 48, height: 48, borderRadius: radii.round, alignItems: "center", justifyContent: "center", backgroundColor: semantic.intelligence },
  pressed: { opacity: 0.8 },
  disabled: { opacity: 0.4 },
  examples: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  matchContext: { ...typeScale.meta, color: colors.textMuted, fontWeight: "700" },
  chip: { minHeight: interaction.minTouchTarget, justifyContent: "center", paddingHorizontal: spacing.md, borderRadius: radii.round, borderWidth: 1, borderColor: colors.border },
  chipText: { ...typeScale.bodyCompact, color: colors.text },
  caption: { ...typeScale.meta, color: colors.textMuted },
  error: { ...typeScale.bodyCompact, color: semantic.negative },
  answer: { gap: spacing.sm, padding: spacing.lg, borderRadius: radii.lg, borderWidth: 1, borderColor: colors.borderSoft, overflow: "hidden" },
  source: { ...typeScale.label, color: semantic.intelligence, fontWeight: "700" },
  lines: { gap: spacing.xs },
  line: { flexDirection: "row", gap: spacing.sm, alignItems: "flex-start" },
  bullet: { width: 6, height: 6, borderRadius: 3, marginTop: 8, backgroundColor: semantic.intelligence },
  text: { flex: 1, ...typeScale.body, color: colors.text },
  facts: { gap: 4, paddingVertical: spacing.sm, paddingHorizontal: spacing.md, borderRadius: radii.sm, borderLeftWidth: 3,
    borderLeftColor: semantic.intelligence, backgroundColor: colors.surfaceStrong },
  factsTitle: { ...typeScale.label, color: colors.textMuted, fontWeight: "700" },
  factRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  fact: { flex: 1, ...typeScale.bodyCompact, color: colors.textMuted },
  factLink: { width: interaction.minTouchTarget, height: interaction.minTouchTarget, alignItems: "center", justifyContent: "center" },
  notice: { flexDirection: "row", alignItems: "center", gap: spacing.sm, padding: spacing.md, borderRadius: radii.md, backgroundColor: colors.surface },
  noticeText: { flex: 1, ...typeScale.bodyCompact, color: colors.text },
  intent: { gap: spacing.xs },
  context: { flexDirection: "row", alignItems: "center", gap: spacing.sm, flexWrap: "wrap" },
  sectionTitle: { ...typeScale.moduleTitle, color: colors.text },
  open: { flexDirection: "row", alignItems: "center", alignSelf: "flex-start", gap: spacing.xs, minHeight: 44, paddingHorizontal: spacing.md,
    borderRadius: radii.round, borderWidth: 1, borderColor: semantic.intelligence },
  openText: { ...typeScale.bodyCompact, color: semantic.intelligence, fontWeight: "700" },
  footnote: { ...typeScale.micro, color: colors.textSubtle }
});
