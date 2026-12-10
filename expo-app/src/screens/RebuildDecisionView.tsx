import { useCallback, useMemo, useRef, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Stack, useRouter } from "expo-router";
import {
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent
} from "react-native";
import { matchAnalysisContextQuery, matchQuery, rebuildCohortsReportQuery, rebuildMatchQuery } from "@/src/api/queries";
import type { RebuildRecommendation } from "@/src/api/rebuild-schemas";
import { ListPerforation, ResultPill, toneColor } from "@/src/components/DecisionTicket";
import { EvidenceQuality, RatingStars } from "@/src/components/RatingStars";
import { Screen } from "@/src/components/Screen";
import { EmptyState, ErrorState, LoadingState } from "@/src/components/StateView";
import { Action, useRebuildClock } from "@/src/components/RebuildEvidencePanel";
import { SurfaceMaterial } from "@/src/components/SurfaceMaterial";
import { TeamLogo } from "@/src/components/TeamLogo";
import { CollapsibleModule } from "@/src/layout/CollapsibleModule";
import { isAtLeast } from "@/src/layout/breakpoints";
import type { SuperDetailModuleId } from "@/src/layout/module-registry";
import { useModuleCollapse } from "@/src/layout/module-collapse-store";
import { useModuleLayout } from "@/src/layout/module-layout-store";
import { ReorderableModuleList } from "@/src/layout/ReorderableModuleList";
import { useBreakpoint } from "@/src/layout/use-breakpoint";
import { TutorialTarget } from "@/src/tutorial/TutorialTarget";
import { colors, iconSizes, interaction, radii, semantic, shadows, spacing, typeScale } from "@/src/theme/theme";
import { useReducedMotion } from "@/src/theme/use-reduced-motion";
import { formatFixtureDateTime, formatSelection } from "@/src/utils/format";
import { decisionMatchState } from "@/src/utils/decision-match-state";
import { formatDecimal, formatQuote, formatScore, formatSupport, formatUnits, resultPresentation, unitsTone } from "@/src/utils/rebuild-display";
import { publishedParts } from "@/src/utils/rebuild-log";
import { matchDecisionStatus, verifiedDecisionScore } from "@/src/utils/match-decision-status";
import { JinxDecisionReview } from "@/src/components/JinxInsights";
import { classifyUiError } from "@/src/components/ui-error";
import { gotham } from "@/src/theme/theme-style";

const capLabel: Record<string, string> = { sample: "Havuz", direction: "Yön", timing: "Ölçüm zamanı", xg: "xG kapsamı", time_goals: "Dakika / gereken gol" };
const sectionTitles: Record<SuperDetailModuleId, string> = {
  decisionSummary: "Karar kanıtı",
  decisionField: "Karar anındaki baskı",
  similarity: "Havuz ve yıldız tavanları",
  matchHistory: "Maç boyunca öneriler"
};
const sectionLabels: Record<SuperDetailModuleId, string> = { decisionSummary: "Kanıt", decisionField: "Baskı", similarity: "Yıldız tavanları", matchHistory: "Karar geçmişi" };
const finalStates = new Set(["WIN", "LOSS", "VOID"]);

function Section({ id, eyebrow, children }: { id: SuperDetailModuleId; eyebrow: string; children: ReactNode }) {
  return (
    <CollapsibleModule eyebrow={eyebrow} moduleId={id} surface="superDetail" title={sectionTitles[id]}>
      <View style={styles.sectionCard}>
        <SurfaceMaterial radius={20} />
        {children}
      </View>
    </CollapsibleModule>
  );
}

function Tile({ value, label, color }: { value: string; label: string; color?: string | undefined }) {
  return (
    <View style={styles.tile}>
      <Text numberOfLines={1} style={[styles.tileValue, color ? { color } : null]}>{value}</Text>
      <Text style={styles.tileLabel}>{label}</Text>
    </View>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      {children}
    </View>
  );
}

/** A count out of five as the board's horizontal bar (star ceilings). */
function CapBar({ label, value, lowest }: { label: string; value: number | null; lowest: boolean }) {
  return (
    <View style={styles.capRow}>
      <Text style={[styles.capLabel, lowest && styles.lowestCapText]}>{label}</Text>
      <View aria-hidden accessibilityElementsHidden style={styles.capTrack}>
        {value !== null ? <>
          <View style={[styles.capFill, lowest && styles.poolFill, { flex: value }]} />
          {value < 5 ? <View style={{ flex: 5 - value }} /> : null}
        </> : null}
      </View>
      <Text style={[styles.capValue, lowest && styles.lowestCapText]}>{value === null ? "—" : `${value}/5`}</Text>
    </View>
  );
}

/**
 * Super kararı for one RB1 published record, in the v40 board's layout: the
 * frozen decision (minute, score, market, stars, selection quote) above the
 * Karar fişi seam, the result and current match below it, then the record's
 * backend evidence. Nothing here scores or re-ranks; the model makes no win
 * probability claim, so the board's A3 model score, probability and edge have
 * no RB1 counterpart and are not drawn.
 */
export function RebuildDecisionView({ decisionId, matchKey: matchParam, onEdgeSwipeBack }: { decisionId: string; matchKey: string; onEdgeSwipeBack: () => void }) {
  const router = useRouter();
  const breakpoint = useBreakpoint();
  const wide = Platform.OS === "web" && isAtLeast(breakpoint, "wide");
  const desktop = Platform.OS === "web" && isAtLeast(breakpoint, "medium");
  const { width, fontScale } = useWindowDimensions();
  const compactScore = width / Math.max(1, fontScale) < 420;
  const [compactHeader, setCompactHeader] = useState(false);
  const [showDetail, setShowDetail] = useState(false);
  const [reordering, setReordering] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const scrollRef = useRef<ScrollView | null>(null);
  const scrollOffset = useRef(0);
  const contentTopRef = useRef<View | null>(null);
  const heroHeight = useRef(0);
  const moduleRefs = useRef(new Map<SuperDetailModuleId, View | null>());
  const reduceMotion = useReducedMotion();
  const { collapsed, toggle: toggleModule } = useModuleCollapse("superDetail");
  const { order, reorderVisible } = useModuleLayout("superDetail");
  // v2 lists every accepted cohort, so an older cohort's decision still opens.
  const report = useQuery(rebuildCohortsReportQuery);
  const fromReport = report.data?.recommendations.find((item) => item.decisionId === decisionId);
  const matchKey = fromReport?.matchKey || matchParam;
  const rebuild = useQuery(rebuildMatchQuery(matchKey));
  const record = rebuild.data?.history.find((item) => item.decisionId === decisionId) ?? fromReport;
  const pending = record?.result.state === "PENDING";
  const reviewable = Boolean(record && finalStates.has(record.result.state));
  const context = useQuery({ ...matchAnalysisContextQuery(matchKey), enabled: Boolean(matchKey && pending),
    refetchInterval: pending ? 30_000 : false });
  // Settled detail needs match identity and final score, without polling the full context.
  const match = useQuery({ ...matchQuery(matchKey), enabled: Boolean(matchKey && record && !pending) });
  const clock = useRebuildClock(pending);
  const votes = useMemo(() => [...(record?.votes ?? [])].sort((a, b) => Date.parse(a.endsAt) - Date.parse(b.endsAt)), [record?.votes]);
  const handleScroll = useCallback((event: NativeSyntheticEvent<NativeScrollEvent>) => {
    scrollOffset.current = event.nativeEvent.contentOffset.y;
    const next = heroHeight.current > 0 && event.nativeEvent.contentOffset.y >= Math.min(120, heroHeight.current / 2);
    setCompactHeader((current) => (current === next ? current : next));
  }, []);
  // A manual refetch ignores `enabled`, so the match reads wait for a key.
  const refresh = async () => {
    setRefreshing(true);
    try { await Promise.all([report.refetch(), ...(matchKey ? [rebuild.refetch(), ...(record ? [pending ? context.refetch() : match.refetch()] : [])] : [])]); }
    finally { setRefreshing(false); }
  };
  // Match rows are cleared after the day closes; the link appears only while the match record exists.
  const matchRead = pending ? context : match;
  const matchGone = classifyUiError(matchRead.error) === "NOT_FOUND";
  const matchOpenable = Boolean(matchKey && matchRead.data);
  const openMatch = () => {
    if (matchKey) router.push({ pathname: "/match/[key]", params: { key: matchKey, decision: decisionId, from: "/super" } } as never);
  };
  const jumpToModule = (id: SuperDetailModuleId) => {
    if (collapsed.includes(id)) toggleModule(id);
    setTimeout(() => {
      const target = moduleRefs.current.get(id);
      const top = contentTopRef.current;
      if (!target || !top) return;
      top.measureInWindow((_topX, topY) => {
        target.measureInWindow((_x, y) => {
          scrollRef.current?.scrollTo({ y: Math.max(0, y - topY), animated: !reduceMotion });
          if (Platform.OS === "web") (target as unknown as HTMLElement).focus({ preventScroll: true });
        });
      });
    }, 60);
  };

  const header = (
    <Stack.Screen
      options={{
        title: "Super kararı",
        // Desktop already carries the shell's Yenile button.
        ...(desktop ? {} : {
          headerRight: () => (
            <Pressable accessibilityLabel="Ekrandaki verileri yenile" accessibilityRole="button" hitSlop={8} onPress={() => { void refresh(); }} style={styles.headerAction}>
              <MaterialCommunityIcons color={semantic.intelligence} name="refresh" size={iconSizes.control} />
            </Pressable>
          )
        })
      }}
    />
  );

  if (!record && (report.isLoading || rebuild.isLoading)) {
    return (
      <Screen edgeSwipeBack onEdgeSwipeBack={onEdgeSwipeBack}>
        {header}
        <LoadingState label="Super kararı hazırlanıyor" />
      </Screen>
    );
  }
  if (!record) {
    const unavailable = report.data?.availability === "UNAVAILABLE";
    return (
      <Screen edgeSwipeBack onEdgeSwipeBack={onEdgeSwipeBack}>
        {header}
        {report.isError || rebuild.isError ? (
          <ErrorState error={report.error ?? rebuild.error} onRetry={() => { void refresh(); }} />
        ) : unavailable ? (
          <>
            <EmptyState kind="NO_DECISION" message="Karar raporuna şu anda erişilemiyor." title="Karar kaydı doğrulanamadı" />
            <Action busy={refreshing} icon="refresh" onPress={() => { if (!refreshing) void refresh(); }} title={refreshing ? "Yenileniyor…" : "Yeniden dene"} />
          </>
        ) : (
          <EmptyState kind="NO_DECISION" message="Karar, erişilebilen rapor ve maç kayıtlarında bulunamadı." title="Karar bulunamadı" />
        )}
        <Action icon="chevron-right" onPress={() => router.replace("/super")} title="Karar günlüğüne dön" />
      </Screen>
    );
  }

  const scoreContext = context.isError ? undefined : context.data;
  const readAt = Math.max(clock, context.dataUpdatedAt);
  const verified = pending ? verifiedDecisionScore(scoreContext, record, matchKey, readAt) : null;
  const scoreStatus = matchDecisionStatus(scoreContext, record, matchKey, readAt);
  const detail = pending ? context.data?.sources.matchDetail : match.data;
  const facts = fromReport?.matchKey === record.matchKey ? fromReport.match : undefined;
  const final = fromReport?.result.revision === record.result.revision && fromReport?.result.state === record.result.state ? facts?.finalScore : null;
  const latestScore = final
    ? { score: `${final.home}–${final.away}`, label: "Maç sonu", live: false }
    : pending ? verified ? decisionMatchState(verified) : { score: "—", label: context.isLoading ? "Skor yükleniyor" : "Güncel skor doğrulanamadı", live: false }
      : decisionMatchState(match.isError ? undefined : match.data, match.isLoading);
  const latestHeading = final ? "Sonuçta kullanılan skor" : pending ? "Son doğrulanan skor" : "Maç skoru";
  const kickoff = detail ? formatFixtureDateTime(detail.matchDate, detail.matchTime) : facts?.kickoff;
  const published = publishedParts(record.publishedAt);
  const tone = record.result.net === null ? "neutral" : unitsTone(record.result.net);
  const support = formatSupport(record.poolWins, record.poolTotal);
  const lastVote = votes.filter(vote => Date.parse(vote.endsAt) <= Date.parse(record.publishedAt)).at(-1);
  const voteHome = lastVote ? Number(lastVote.home) : 0;
  const voteAway = lastVote ? Number(lastVote.away) : 0;
  const caps = Object.entries(record.caps).map(([key, value]) => ({ key, value: value >= 1 && value <= 5 ? value : null }));
  const knownCeilings = caps.flatMap(cap => cap.value === null ? [] : [cap.value]);
  const lowestCap = knownCeilings.length ? Math.min(...knownCeilings) : null;
  const savedHistory = rebuild.data?.history ?? [];
  const history = savedHistory.some((item) => item.decisionId === record.decisionId) ? savedHistory : [record, ...savedHistory];

  const sections: Record<SuperDetailModuleId, ReactNode> = {
    decisionSummary: (
      <Section eyebrow={`${record.minute}′ · KARAR ANI`} id="decisionSummary">
        <View style={styles.tiles}>
          <Tile label="Tutarlılık puanı" value={formatScore(record.consistencyScore)} />
          <Tile label={record.poolTotal > 0 ? `Havuz desteği · ${support.share}` : "Havuz desteği"} value={record.poolTotal > 0 ? support.counts : "—"} />
          <Tile label="Baskı teyidi" value={record.votesUsed > 0 ? `${record.votesSupport}/${record.votesUsed}` : "—"} />
        </View>
        <Text style={styles.contextNote}>Tutarlılık, havuz desteği ve yıldızlar karar anındaki kanıtı özetler. Kazanma olasılığı ölçülmez.</Text>
        <Pressable
          accessibilityLabel={showDetail ? "Ayrıntıyı gizle" : "Kanıt ayrıntısı"}
          accessibilityRole="button"
          accessibilityState={{ expanded: showDetail }}
          aria-expanded={showDetail}
          onPress={() => setShowDetail((open) => !open)}
          style={({ pressed }) => [styles.disclosure, pressed && styles.pressed]}
        >
          <Text style={styles.disclosureText}>{showDetail ? "Ayrıntıyı gizle" : "Kanıt ayrıntısı"}</Text>
          <MaterialCommunityIcons aria-hidden color={semantic.intelligence} name={showDetail ? "chevron-up" : "chevron-down"} size={iconSizes.small} />
        </Pressable>
        {showDetail ? (
          <View style={styles.rows}>
            <Row label="Yön çelişkisi"><Text style={[styles.rowValue, record.directionConflict ? { color: semantic.warning } : null]}>{record.directionConflict ? "Var" : "Yok"}</Text></Row>
            <Row label="Ters oy"><Text style={styles.rowValue}>{record.dissent ? "Var" : "Yok"}</Text></Row>
            <Row label="Lider skorlar"><Text style={styles.rowValue}>{record.leaders.map((s) => `${s.home}–${s.away}`).join(" · ") || "—"}</Text></Row>
            <Text style={styles.formula}>{record.poolTotal > 0 ? `Havuz kesintisi · 20 × (${record.poolTotal} − ${record.poolWins}) / ${record.poolTotal}` : "Havuz kesintisi · Örneklem yok"}</Text>
            <Text style={styles.contextNote}>Yön kesintisi {record.directionConflict ? 20 : 0} · Ters oy kesintisi {record.dissent ? 5 : 0}</Text>
          </View>
        ) : null}
      </Section>
    ),
    decisionField: (
      <Section eyebrow="SAHA" id="decisionField">
        {lastVote ? (
          <View style={styles.balance}>
            <View style={styles.flexRow}>
              <Text style={styles.balanceTitle}>Karar öncesi son ölçüm</Text>
              <Text style={styles.bandLabel}>{publishedParts(lastVote.startsAt).time}–{publishedParts(lastVote.endsAt).time} · İstanbul{lastVote.estimated ? " · Tahmini" : ""}</Text>
            </View>
            {voteHome > 0 || voteAway > 0 ? <View aria-hidden accessibilityElementsHidden style={styles.balanceBar}>
              {voteHome > 0 ? <View style={[styles.balanceHome, { flex: voteHome }]} /> : null}
              {voteAway > 0 ? <View style={[styles.balanceAway, { flex: voteAway }]} /> : null}
            </View> : null}
            <View style={styles.rowBetween}>
              <Text style={[styles.balanceLabel, { color: semantic.intelligence }]}>{record.homeTeam} · {formatDecimal(lastVote.home)}</Text>
              <Text style={[styles.balanceLabel, styles.alignEnd, { color: colors.orange }]}>{record.awayTeam} · {formatDecimal(lastVote.away)}</Text>
            </View>
          </View>
        ) : null}
        {votes.length ? (
            <View style={styles.rows}>
              {votes.map((vote, index) => {
                const period = `${publishedParts(vote.startsAt).time}–${publishedParts(vote.endsAt).time}`;
                return <View key={`${vote.startsAt}:${vote.endsAt}:${index}`} style={styles.voteRow}>
                  <MaterialCommunityIcons aria-hidden color={vote.supports ? semantic.positive : semantic.negative} name={vote.supports ? "check-circle-outline" : "close-circle-outline"} size={iconSizes.small} />
                  <View style={styles.voteCopy}>
                    <Text style={styles.voteText}>{index + 1}. aralık · {period} · {vote.supports ? "Destekliyor" : "Ters oy"}{vote.estimated ? " · Tahmini" : ""}</Text>
                    <Text style={styles.contextNote}>Ev {formatDecimal(vote.home)} · Deplasman {formatDecimal(vote.away)} · Toplam {formatDecimal(vote.total)}</Text>
                  </View>
                </View>;
              })}
            </View>
        ) : (
          <Text style={styles.muted}>Bu kararda baskı ölçümü kaydı yok.</Text>
        )}
        {record.directionConflict ? (
          <View style={styles.warning}>
            <MaterialCommunityIcons color={colors.gold} name="alert-circle-outline" size={iconSizes.small} />
            <Text style={styles.warningText}>Bu kararda yön çelişkisi kaydedildi.</Text>
          </View>
        ) : null}
      </Section>
    ),
    similarity: (
      <Section eyebrow="BAĞLAM" id="similarity">
        <View style={styles.tiles}>
          <Tile label="En düşük kayıtlı tavan" color={colors.gold} value={lowestCap === null ? "—" : `${lowestCap}/5`} />
          <Tile label="Karara verilen yıldız" value={`${record.stars}/5`} />
        </View>
        {caps.map(({ key, value }) => (
          <CapBar key={key} label={capLabel[key] ?? key} value={value} lowest={value !== null && value === lowestCap} />
        ))}
        <View style={styles.note}>
          <MaterialCommunityIcons color={colors.textMuted} name="information-outline" size={iconSizes.small} />
          <Text style={styles.noteText}>Tavan, verilebilecek yıldız için üst sınırdır. Havuz, farklı arşiv referans kayıtlarını sayar. Fiziksel maç tekilliği doğrulanmamıştır.</Text>
        </View>
      </Section>
    ),
    matchHistory: (
      <Section eyebrow="MAÇ" id="matchHistory">
        {history.map((item: RebuildRecommendation) => {
          const itemTone = item.result.net === null ? "neutral" : unitsTone(item.result.net);
          const selected = item.decisionId === record.decisionId;
          return (
            <Pressable
              accessibilityLabel={`${selected ? "Bu karar, " : ""}${formatSelection(item.market)}, ${item.minute}. dakika, ${resultPresentation[item.result.state].label}`}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              disabled={selected}
              key={item.decisionId}
              onPress={() => router.replace({ pathname: "/super/[key]", params: { key: item.decisionId, match: item.matchKey } } as never)}
              style={({ pressed, hovered }) => [styles.historyRow, selected && styles.historySelected, hovered && styles.hover, pressed && styles.pressed]}
            >
              <View style={styles.historyCopy}>
                <View style={styles.historyMeta}>
                  <RatingStars rating={item.stars} size={12} />
                  <ResultPill state={item.result.state} />
                  {selected ? <Text style={styles.currentHistoryLabel}>Bu karar</Text> : null}
                </View>
                <Text style={styles.historyMarket}>{formatSelection(item.market)} · {formatQuote(item.quote)} · {item.minute}′</Text>
              </View>
              {item.result.net !== null ? (
                <>
                  <ListPerforation />
                  <View style={styles.historyUnits}>
                    <Text style={[styles.historyNet, { color: itemTone === "neutral" ? colors.textMuted : toneColor[itemTone] }]}>{formatUnits(item.result.net)}</Text>
                    <Text style={styles.bandLabel}>birim</Text>
                  </View>
                </>
              ) : null}
            </Pressable>
          );
        })}
      </Section>
    )
  };
  const items = order
    .filter((id): id is SuperDetailModuleId => id in sections)
    .map((id) => ({
      id,
      node: (
        <View accessibilityLabel={sectionTitles[id]} collapsable={false} tabIndex={Platform.OS === "web" ? -1 : undefined}
          ref={(node) => { moduleRefs.current.set(id, node); }}>
          {sections[id]}
        </View>
      )
    }));

  const decisionScore = `${record.homeScore}–${record.awayScore}`;
  const selectionLabel = formatSelection(record.market);
  const sectionNavigation = (
    <View role={Platform.OS === "web" ? "navigation" : undefined} aria-label="Karar bölümleri">
      <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.sectionShortcuts}>
        {items.map(({ id }) => (
          <Pressable key={id} accessibilityLabel={`${sectionTitles[id]} bölümüne git`} accessibilityRole="button"
            onPress={() => jumpToModule(id)} style={styles.sectionTarget}>
            {({ hovered, pressed }) => <View style={[styles.sectionShortcut, hovered && styles.hover, pressed && styles.pressed]}>
              <Text style={styles.disclosureText}>{sectionLabels[id]}</Text>
              <MaterialCommunityIcons aria-hidden color={semantic.intelligence} name="arrow-down" size={iconSizes.small} />
            </View>}
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );

  return (
    <>
      {header}
      <Screen
        contentStyle={styles.screen}
        edgeSwipeBack
        fixedHeader={compactHeader ? <View style={styles.pinned} testID="super-decision-pinned">
          <Text numberOfLines={1} style={styles.pinnedTitle}>{selectionLabel} · {record.minute}′ · {decisionScore}</Text>
          <Text numberOfLines={2} style={styles.bandLabel}>{latestScore.score !== "—" ? `${latestScore.score} · ${latestScore.label} · ` : ""}Karar sonucu {resultPresentation[record.result.state].label.toLocaleLowerCase("tr-TR")}</Text>
          {sectionNavigation}
        </View> : null}
        onEdgeSwipeBack={onEdgeSwipeBack}
        scrollProps={{
          alwaysBounceVertical: true,
          onScroll: handleScroll,
          scrollEnabled: !reordering,
          scrollEventThrottle: 16,
          refreshControl: (
            <RefreshControl
              colors={[colors.gold]}
              onRefresh={() => { void refresh(); }}
              refreshing={refreshing}
              tintColor={colors.gold}
            />
          )
        }}
        scrollRef={scrollRef}
        wide
      >
        <View collapsable={false} ref={contentTopRef} onLayout={event => { heroHeight.current = event.nativeEvent.layout.height; }}>
          <TutorialTarget id="super-summary" radius={22}>
            <View style={styles.hero} testID="super-decision-summary">
              <SurfaceMaterial radius={22} />
              {/* The dossier tab: a decision is read as a file with three
                  separately readable parts (moment, supports, result). */}
              {gotham ? <View style={styles.fileTab}>
                <View aria-hidden style={styles.fileSlit} />
                <Text style={styles.fileTabText}>SUPER DOSYASI</Text>
                <View aria-hidden style={styles.fileRule} />
                <Text style={styles.fileTabMeta}>{published.day} · {published.time}</Text>
              </View> : null}
              <View style={styles.flexRow}>
                <Text style={styles.league}>{detail?.league ?? facts?.league ?? "Super kararı"}</Text>
                {kickoff ? <Text style={styles.bandLabel}>{kickoff}</Text> : null}
              </View>
              <View style={styles.teamsRow}>
                <View style={styles.teamCell}>
                  <TeamLogo name={record.homeTeam} participantId={detail?.homeParticipantId} size="standard" />
                  <Text style={styles.teamName}>{record.homeTeam}</Text>
                </View>
                <Text style={styles.versus}>–</Text>
                <View style={styles.teamCell}>
                  <TeamLogo name={record.awayTeam} participantId={detail?.awayParticipantId} size="standard" />
                  <Text style={styles.teamName}>{record.awayTeam}</Text>
                </View>
              </View>
              <View style={styles.decisionReadout}>
                <View style={styles.marketCopy}>
                  {gotham ? <Text style={styles.fileIndex}>01 · KARAR</Text> : null}
                  <Text accessibilityRole="header" aria-level={1} style={styles.market}>{selectionLabel}</Text>
                  <EvidenceQuality stars={record.stars} size={13} />
                </View>
                <View style={styles.priceReadout}>
                  <Text style={styles.price}>{formatQuote(record.quote)}</Text>
                  <Text style={styles.bandLabel}>Karar anındaki oran</Text>
                </View>
              </View>
              {gotham ? <Pressable
                accessibilityHint="Karar kanıtı bölümüne gider"
                accessibilityLabel={`Dayanaklar: tutarlılık ${formatScore(record.consistencyScore)}, havuz ${record.poolTotal > 0 ? support.counts : "yok"}, baskı teyidi ${record.votesUsed > 0 ? `${record.votesSupport}/${record.votesUsed}` : "yok"}`}
                accessibilityRole="button"
                onPress={() => jumpToModule("decisionSummary")}
                style={({ hovered, pressed }) => [styles.supports, hovered && styles.hover, pressed && styles.pressed]}
                testID="super-decision-supports">
                <Text style={styles.fileIndex}>02 · DAYANAKLAR</Text>
                <View style={styles.supportsRow}>
                  <Text style={styles.supportItem}><Text style={styles.supportValue}>{formatScore(record.consistencyScore)}</Text> tutarlılık</Text>
                  <Text style={styles.supportItem}><Text style={styles.supportValue}>{record.poolTotal > 0 ? support.counts : "—"}</Text> havuz</Text>
                  <Text style={styles.supportItem}><Text style={styles.supportValue}>{record.votesUsed > 0 ? `${record.votesSupport}/${record.votesUsed}` : "—"}</Text> baskı teyidi</Text>
                  <MaterialCommunityIcons aria-hidden color={semantic.intelligence} name="arrow-down" size={iconSizes.small} />
                </View>
              </Pressable> : null}
              <View style={styles.scoreGrid}>
                <View style={styles.scoreCell} testID="super-decision-frozen">
                  {gotham ? <Text style={styles.fileIndex}>03 · KARAR ANI</Text> : null}
                  <Text style={styles.outcomeTitle}>Karar anı · {record.minute}′</Text>
                  <Text style={styles.score}>{decisionScore}</Text>
                  <Text style={styles.bandLabel}>{published.day} · {published.time} · İstanbul</Text>
                </View>
                <View style={styles.scoreCell} testID="super-decision-current">
                  {gotham ? <Text style={styles.fileIndex}>{final ? "04 · SONUÇ SKORU" : "04 · SON SKOR"}</Text> : null}
                  <Text accessibilityLabel={latestHeading} style={styles.outcomeTitle}>{compactScore ? final ? "Sonuç skoru" : "Son skor" : latestHeading}</Text>
                  {latestScore.score !== "—" ? <Text style={[styles.score, latestScore.live && styles.liveScore]}>{latestScore.score}</Text> : null}
                  <Text style={styles.bandLabel}>{latestScore.label}</Text>
                </View>
                <View style={[styles.scoreCell, gotham && styles.resultCell, gotham && { borderLeftColor: tone === "neutral" ? colors.border : toneColor[tone] }, compactScore && styles.compactResult]} testID="super-decision-result">
                  {gotham ? <Text style={styles.fileIndex}>05 · SONUÇ</Text> : null}
                  <Text style={styles.outcomeTitle}>Karar sonucu</Text>
                  <View style={styles.resultRow}><ResultPill state={record.result.state} /></View>
                  {record.result.net !== null ? <Text style={styles.bandLabel}>
                    <Text style={[styles.historyNet, { color: tone === "neutral" ? colors.textMuted : toneColor[tone] }]}>{formatUnits(record.result.net)}</Text>
                    {" varsayımsal birim"}
                  </Text> : null}
                </View>
              </View>
              {scoreStatus ? <View style={styles.condition} testID="super-decision-condition">
                <Text style={[styles.outcomeTitle, scoreStatus.tone === "warning" && styles.conditionWarning]}>{scoreStatus.label}</Text>
                <Text style={styles.contextNote}>{scoreStatus.text}</Text>
              </View> : null}
              {matchOpenable ? (
                <Pressable
                  accessibilityHint="Bu karşılaşmanın güncel maç detayını açar"
                  accessibilityLabel="Maç detayını aç"
                  accessibilityRole="button"
                  onPress={openMatch}
                  style={({ hovered, pressed }) => [styles.outcomeAction, hovered && styles.hover, pressed && styles.pressed]}>
                  <Text style={styles.disclosureText}>Maç detayını aç</Text>
                  <MaterialCommunityIcons aria-hidden color={semantic.intelligence} name="chevron-right" size={iconSizes.control} />
                </Pressable>
              ) : matchGone ? (
                <Text style={styles.contextNote} testID="super-decision-match-closed">Maç kaydı gün sonunda kapandı; karar ve sonuç bu sayfada.</Text>
              ) : null}
            </View>
          </TutorialTarget>
        </View>
        <View style={styles.sectionNav}>{compactHeader ? null : sectionNavigation}</View>
        {wide ? (
          <View style={styles.grid}>
            {items.map((item) => (
              <View key={item.id} style={styles.gridCell}>{item.node}</View>
            ))}
          </View>
        ) : (
          <ReorderableModuleList
            items={items}
            onDragStateChange={setReordering}
            onReorder={(from, to) => reorderVisible(items.map((item) => item.id), from, to)}
            scrollOffsetRef={scrollOffset}
            scrollRef={scrollRef}
          />
        )}
        {matchKey && reviewable ? <JinxDecisionReview key={`${record.decisionId}:${record.result.revision}`} matchKey={matchKey} decisionId={record.decisionId} /> : null}
      </Screen>
    </>
  );
}

const styles = StyleSheet.create({
  // The same room under the header as match detail (NXT-OBS-257).
  screen: { paddingTop: spacing.lg, gap: spacing.md },
  headerAction: { width: interaction.minTouchTarget, height: interaction.minTouchTarget, alignItems: "center", justifyContent: "center", borderRadius: radii.round },
  hover: { backgroundColor: colors.surfaceStrong },
  pressed: { opacity: 0.72 },
  rowBetween: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.sm },
  hero: { borderRadius: 22, borderWidth: 1, borderColor: colors.borderSoft, padding: spacing.md, gap: spacing.md, ...shadows.card },
  flexRow: { flexDirection: "row", flexWrap: "wrap", alignItems: "baseline", justifyContent: "space-between", columnGap: spacing.md, rowGap: 2 },
  league: { color: colors.textMuted, ...typeScale.eyebrow },
  teamsRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  teamCell: { flex: 1, minWidth: 0, flexDirection: "row", alignItems: "center", gap: spacing.xs },
  teamName: { flex: 1, minWidth: 0, color: colors.text, ...typeScale.bodyCompact, fontWeight: "700" },
  versus: { color: colors.textMuted, ...typeScale.bodyCompact },
  decisionReadout: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: spacing.sm,
    borderTopWidth: 1, borderTopColor: colors.borderSoft, paddingTop: spacing.sm },
  marketCopy: { flexGrow: 1, flexShrink: 1, flexBasis: 124, minWidth: 0, gap: 4 },
  priceReadout: { alignItems: "flex-start", gap: 2 },
  scoreGrid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.xs },
  fileTab: { flexDirection: "row", alignItems: "center", gap: spacing.sm, marginBottom: -spacing.xs },
  fileSlit: { width: 3, height: 14, backgroundColor: semantic.actionFill },
  fileTabText: { color: colors.text, ...typeScale.eyebrow, letterSpacing: 1.6 },
  fileRule: { flex: 1, height: 1, backgroundColor: colors.border },
  fileTabMeta: { color: colors.textMuted, ...typeScale.label, letterSpacing: 0 },
  fileIndex: { color: colors.textMuted, ...typeScale.eyebrow, fontSize: 10, letterSpacing: 1.4 },
  supports: { gap: 4, borderLeftWidth: 2, borderLeftColor: semantic.actionFill, paddingLeft: spacing.sm, paddingVertical: 4, minHeight: interaction.minTouchTarget, justifyContent: "center" },
  supportsRow: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: spacing.md, rowGap: 2 },
  supportItem: { color: colors.textMuted, ...typeScale.label, letterSpacing: 0 },
  supportValue: { color: colors.text, fontWeight: "800" },
  // Solid: a settled verdict is on record. Dashed stays reserved for a
  // theoretical scenario (Toto), so the two never share one convention.
  resultCell: { borderWidth: 1, borderLeftWidth: 3, borderColor: colors.border },
  scoreCell: { flexGrow: 1, flexShrink: 1, flexBasis: 75, minWidth: 0, gap: spacing.xs, padding: spacing.sm,
    borderRadius: 12, backgroundColor: colors.backgroundElevated },
  compactResult: { flexBasis: "100%", flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: spacing.sm },
  score: { color: colors.text, ...typeScale.score, fontSize: 32, lineHeight: 34, fontWeight: "800" },
  liveScore: { color: semantic.live },
  market: { color: colors.text, ...typeScale.decision },
  price: { color: colors.text, ...typeScale.metric, fontSize: 26, lineHeight: 28 },
  bandLabel: { color: colors.textMuted, ...typeScale.label, letterSpacing: 0, fontWeight: "500" },
  outcomeTitle: { color: colors.text, ...typeScale.label, letterSpacing: 0, fontWeight: "700" },
  resultRow: { flexDirection: "row", alignItems: "center" },
  condition: { flexDirection: "row", flexWrap: "wrap", alignItems: "baseline", columnGap: spacing.sm, rowGap: 2,
    borderRadius: 10, backgroundColor: colors.backgroundElevated, paddingHorizontal: spacing.sm, paddingVertical: spacing.xs },
  conditionWarning: { color: semantic.warning },
  outcomeAction: { alignSelf: "flex-start", minHeight: interaction.minTouchTarget, flexDirection: "row", alignItems: "center", gap: 6, borderRadius: radii.round, borderWidth: 1, borderColor: colors.borderSoft, paddingHorizontal: 12, paddingVertical: 6 },
  pinned: { backgroundColor: colors.background, borderBottomWidth: 1, borderColor: colors.borderSoft, paddingHorizontal: spacing.lg, paddingTop: spacing.sm, gap: 2 },
  pinnedTitle: { color: colors.text, ...typeScale.identity, fontWeight: "700" },
  sectionNav: { minHeight: interaction.minTouchTarget },
  sectionShortcuts: { flexDirection: "row", gap: spacing.sm },
  sectionTarget: { minHeight: interaction.minTouchTarget, justifyContent: "center" },
  sectionShortcut: { minHeight: 32, flexDirection: "row", alignItems: "center", gap: 4, borderRadius: 12, borderWidth: 1, borderColor: colors.borderSoft, paddingHorizontal: 10, backgroundColor: colors.backgroundElevated },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.lg },
  gridCell: { flexBasis: "48%", flexGrow: 1, minWidth: 320 },
  sectionCard: { gap: 12, paddingHorizontal: 16, paddingTop: 14, paddingBottom: 16, borderRadius: 20, borderWidth: 1, borderColor: colors.borderSoft },
  tiles: { flexDirection: "row", flexWrap: "wrap", gap: spacing.xs },
  tile: { flexBasis: 63, flexGrow: 1, minWidth: 0, padding: spacing.sm, borderRadius: 10, backgroundColor: colors.surfaceStrong },
  tileValue: { color: colors.text, ...typeScale.metric, fontSize: 24, lineHeight: 26, fontWeight: "800" },
  tileLabel: { color: colors.textMuted, ...typeScale.label, letterSpacing: 0 },
  disclosure: { alignSelf: "flex-start", minHeight: interaction.minTouchTarget, marginVertical: -6, flexDirection: "row", alignItems: "center", gap: 4 },
  disclosureText: { flexShrink: 1, color: semantic.intelligence, ...typeScale.label, letterSpacing: 0, fontWeight: "700" },
  rows: { borderTopWidth: 1, borderTopColor: colors.border },
  row: { minHeight: 36, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border },
  rowLabel: { flexShrink: 1, color: colors.textMuted, ...typeScale.bodyCompact },
  rowValue: { flexShrink: 1, textAlign: "right", color: colors.text, ...typeScale.metricCompact },
  formula: { color: colors.textMuted, ...typeScale.label, letterSpacing: 0, paddingTop: spacing.sm },
  balance: { gap: 6 },
  balanceTitle: { color: colors.text, ...typeScale.bodyCompact, fontWeight: "700" },
  balanceBar: { flexDirection: "row", gap: 3, height: 8 },
  balanceHome: { borderRadius: 4, backgroundColor: semantic.intelligence },
  balanceAway: { borderRadius: 4, backgroundColor: colors.orange },
  balanceLabel: { flex: 1, ...typeScale.label, letterSpacing: 0, fontWeight: "700" },
  alignEnd: { textAlign: "right" },
  voteRow: { flexDirection: "row", alignItems: "flex-start", gap: spacing.sm, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.border },
  voteCopy: { flex: 1, minWidth: 0, gap: 3 },
  voteText: { color: colors.text, ...typeScale.bodyCompact },
  muted: { color: colors.textMuted, ...typeScale.bodyCompact },
  warning: { flexDirection: "row", alignItems: "flex-start", gap: spacing.sm },
  warningText: { flex: 1, color: colors.gold, ...typeScale.label, letterSpacing: 0 },
  capRow: { flexDirection: "row", alignItems: "center", gap: spacing.md, minHeight: 28 },
  capLabel: { width: "50%", maxWidth: 132, color: colors.textMuted, ...typeScale.label, letterSpacing: 0 },
  capTrack: { flex: 1, height: 8, flexDirection: "row", borderRadius: 4, overflow: "hidden", backgroundColor: colors.surfaceStrong },
  capFill: { borderRadius: 4, backgroundColor: semantic.intelligence },
  poolFill: { backgroundColor: colors.gold },
  capValue: { minWidth: 40, textAlign: "right", color: colors.text, ...typeScale.metricCompact },
  lowestCapText: { color: colors.gold, fontWeight: "700" },
  note: { flexDirection: "row", alignItems: "flex-start", gap: spacing.sm },
  noteText: { flex: 1, color: colors.textMuted, ...typeScale.label, letterSpacing: 0, lineHeight: 18 },
  contextNote: { color: colors.textMuted, ...typeScale.label, letterSpacing: 0, lineHeight: 18 },
  historyRow: { flexDirection: "row", alignItems: "center", gap: spacing.md, minHeight: 60, paddingVertical: 8, borderRadius: 12, marginHorizontal: -8, paddingHorizontal: 8 },
  historySelected: { backgroundColor: semantic.intelligenceSoft },
  historyCopy: { flex: 1, minWidth: 0, gap: 4 },
  historyMeta: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: spacing.sm },
  currentHistoryLabel: { color: semantic.intelligence, ...typeScale.label, letterSpacing: 0 },
  historyMarket: { color: colors.text, ...typeScale.bodyCompact, fontWeight: "700" },
  historyUnits: { alignItems: "flex-end", minWidth: 52 },
  historyNet: { ...typeScale.metricCompact, fontWeight: "800" }
});
