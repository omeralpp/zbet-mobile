import { useCallback, useId, useRef, useState, type ReactNode } from "react";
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
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent
} from "react-native";
import { matchPeriodScoreQuery, matchQuery, rebuildCohortsReportQuery, rebuildMatchQuery } from "@/src/api/queries";
import type { RebuildRecommendation } from "@/src/api/rebuild-schemas";
import { ListPerforation, ResultPill, TicketSeam, toneColor } from "@/src/components/DecisionTicket";
import { PitchMarkings } from "@/src/components/PitchMarkings";
import { EvidenceQuality, RatingStars } from "@/src/components/RatingStars";
import { Screen } from "@/src/components/Screen";
import { EmptyState, ErrorState, LoadingState } from "@/src/components/StateView";
import { Action } from "@/src/components/RebuildEvidencePanel";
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
import { colors, iconSizes, interaction, semantic, shadows, spacing, typeScale } from "@/src/theme/theme";
import { useReducedMotion } from "@/src/theme/use-reduced-motion";
import { formatFixtureDateTime, formatSelection } from "@/src/utils/format";
import { decisionMatchState } from "@/src/utils/decision-match-state";
import { formatDecimal, formatQuote, formatScore, formatSupport, formatUnits, resultPresentation, unitsTone } from "@/src/utils/rebuild-display";
import { publishedParts } from "@/src/utils/rebuild-log";
import { publishedExplanation } from "@/src/utils/rebuild-presentation";
import { JinxDecisionReview } from "@/src/components/JinxInsights";

const capLabel: Record<string, string> = { sample: "Havuz", direction: "Yön", timing: "Ölçüm zamanı", xg: "xG kapsamı", time_goals: "Dakika / gereken gol" };
const sectionTitles: Record<SuperDetailModuleId, string> = {
  decisionSummary: "Karar kanıtı",
  decisionField: "Karar anındaki baskı",
  similarity: "Havuz ve yıldız tavanları",
  matchHistory: "Maç boyunca öneriler"
};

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
function CapBar({ label, value }: { label: string; value: number }) {
  return (
    <View style={styles.capRow}>
      <Text style={styles.capLabel}>{label}</Text>
      <View accessibilityElementsHidden style={styles.capTrack}>
        <View style={[styles.capFill, { flex: value }]} />
        {value < 5 ? <View style={{ flex: 5 - value }} /> : null}
      </View>
      <Text style={styles.capValue}>{value}</Text>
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
  const [compactHeader, setCompactHeader] = useState(false);
  const [showDetail, setShowDetail] = useState(false);
  const [showSections, setShowSections] = useState(false);
  const [reordering, setReordering] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const scrollRef = useRef<ScrollView | null>(null);
  const scrollOffset = useRef(0);
  const contentTopRef = useRef<View | null>(null);
  const moduleRefs = useRef(new Map<SuperDetailModuleId, View | null>());
  const sectionListId = useId();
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
  const match = useQuery({ ...matchQuery(matchKey), refetchInterval: pending ? 30_000 : false });
  const periodScore = useQuery(matchPeriodScoreQuery(matchKey));
  const handleScroll = useCallback((event: NativeSyntheticEvent<NativeScrollEvent>) => {
    scrollOffset.current = event.nativeEvent.contentOffset.y;
    const next = event.nativeEvent.contentOffset.y > 150;
    setCompactHeader((current) => (current === next ? current : next));
  }, []);
  // A manual refetch ignores `enabled`, so the match reads wait for a key.
  const refresh = async () => {
    setRefreshing(true);
    try { await Promise.all([report.refetch(), ...(matchKey ? [rebuild.refetch(), match.refetch(), periodScore.refetch()] : [])]); }
    finally { setRefreshing(false); }
  };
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
        title: compactHeader && record ? `${record.homeTeam} – ${record.awayTeam}` : "Super kararı",
        // Desktop already carries the shell's Yenile button.
        ...(wide ? {} : {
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

  const detail = match.data;
  const facts = fromReport?.matchKey === record.matchKey ? fromReport.match : undefined;
  const final = fromReport?.result.revision === record.result.revision && fromReport?.result.state === record.result.state ? facts?.finalScore : null;
  const now = !detail && final
    ? { score: `${final.home}–${final.away}`, label: "Karar sonucunda kullanılan maç skoru", live: false }
    : decisionMatchState(detail, match.isLoading);
  const kickoff = detail ? formatFixtureDateTime(detail.matchDate, detail.matchTime) : facts?.kickoff;
  const published = publishedParts(record.publishedAt);
  const tone = record.result.net === null ? "neutral" : unitsTone(record.result.net);
  const halfTime = record.minute > 45 && periodScore.data?.halfTimeScore ? `İY ${periodScore.data.halfTimeScore.homeScore}–${periodScore.data.halfTimeScore.awayScore}` : null;
  const support = formatSupport(record.poolWins, record.poolTotal);
  const lastVote = record.votes.at(-1);
  const voteHome = lastVote ? Number(lastVote.home) : 0;
  const voteAway = lastVote ? Number(lastVote.away) : 0;
  const savedHistory = rebuild.data?.history ?? [];
  const history = savedHistory.some((item) => item.decisionId === record.decisionId) ? savedHistory : [record, ...savedHistory];
  const statement = publishedExplanation(record);

  const sections: Record<SuperDetailModuleId, ReactNode> = {
    decisionSummary: (
      <Section eyebrow="KARAR" id="decisionSummary">
        <Text style={styles.headline}>{formatSelection(record.market)} · {record.minute}′ kararı</Text>
        <View style={styles.bigFigure}>
          <Text style={styles.bigValue}>{formatScore(record.consistencyScore)}</Text>
          <Text style={styles.bigLabel}>tutarlılık puanı</Text>
        </View>
        <Text style={styles.contextNote}>Tutarlılık puanı ve yıldızlar kararın kanıtını özetler. Bu bilgilerden kazanma olasılığı hesaplanamaz.</Text>
        <View style={styles.tiles}>
          <Tile label={`havuz desteği · ${support.share}`} value={support.counts} />
          <Tile label="baskı teyidi" value={`${record.votesSupport}/${record.votesUsed}`} />
        </View>
        <Pressable
          accessibilityLabel={showDetail ? "Ayrıntıyı gizle" : "Kanıt ayrıntısı"}
          accessibilityRole="button"
          accessibilityState={{ expanded: showDetail }}
          aria-expanded={showDetail}
          onPress={() => setShowDetail((open) => !open)}
          style={({ pressed }) => [styles.disclosure, pressed && styles.pressed]}
        >
          <Text style={styles.disclosureText}>{showDetail ? "Ayrıntıyı gizle" : "Kanıt ayrıntısı"}</Text>
          <MaterialCommunityIcons accessible={false} color={semantic.intelligence} name={showDetail ? "chevron-up" : "chevron-down"} size={iconSizes.small} />
        </Pressable>
        {showDetail ? (
          <View style={styles.rows}>
            <Row label="Yön çelişkisi"><Text style={[styles.rowValue, record.directionConflict ? { color: semantic.warning } : null]}>{record.directionConflict ? "Var" : "Yok"}</Text></Row>
            <Row label="Ters oy"><Text style={styles.rowValue}>{record.dissent ? "Var" : "Yok"}</Text></Row>
            <Row label="Lider skorlar"><Text style={styles.rowValue}>{record.leaders.map((s) => `${s.home}–${s.away}`).join(" · ") || "—"}</Text></Row>
            <Text style={styles.formula}>
              Puan kesintileri: Havuz 20 × ({record.poolTotal}−{record.poolWins})/{record.poolTotal} · Yön {record.directionConflict ? 20 : 0} · Ters oy {record.dissent ? 5 : 0}
            </Text>
          </View>
        ) : null}
        <View style={styles.statement}>
          <MaterialCommunityIcons color={semantic.intelligence} name="star-four-points-outline" size={iconSizes.small} />
          <Text style={styles.statementText}>{statement}</Text>
        </View>
        {/* Owner 2026-12-04 (Jinx review item 6): what happened after a settled decision; it never grades it. */}
        {matchKey && record.result.state !== "PENDING"
          ? <JinxDecisionReview key={`review:${record.decisionId}`} matchKey={matchKey} decisionId={record.decisionId} settled /> : null}
      </Section>
    ),
    decisionField: (
      <Section eyebrow="SAHA" id="decisionField">
        {lastVote ? (
          <>
            <View style={styles.tiles}>
              <Tile label="toplam baskı" value={formatDecimal(lastVote.total)} />
              <Tile label="teyit eden aralık" value={`${record.votesSupport}/${record.votesUsed}`} />
              <Tile color={semantic.intelligence} label="ev baskısı" value={formatDecimal(lastVote.home)} />
              <Tile color={colors.orange} label="deplasman baskısı" value={formatDecimal(lastVote.away)} />
            </View>
            <View style={styles.balance}>
              <Text style={styles.balanceTitle}>Son ölçüm aralığı baskı dengesi</Text>
              <View accessibilityElementsHidden style={styles.balanceBar}>
                <View style={[styles.balanceHome, { flex: Math.max(voteHome, 0.001) }]} />
                <View style={[styles.balanceAway, { flex: Math.max(voteAway, 0.001) }]} />
              </View>
              <View style={styles.rowBetween}>
                <Text style={[styles.balanceLabel, { color: semantic.intelligence }]}>{record.homeTeam} {formatDecimal(lastVote.home)}</Text>
                <Text style={[styles.balanceLabel, styles.alignEnd, { color: colors.orange }]}>{formatDecimal(lastVote.away)} {record.awayTeam}</Text>
              </View>
            </View>
            <View style={styles.rows}>
              {record.votes.map((vote, index) => (
                <View key={vote.endsAt} style={styles.voteRow}>
                  <MaterialCommunityIcons color={vote.supports ? semantic.positive : semantic.negative} name={vote.supports ? "check-circle-outline" : "close-circle-outline"} size={iconSizes.small} />
                  <Text style={styles.voteText}>
                    {index + 1}. aralık · {vote.supports ? "Destekliyor" : "Ters oy"}
                    <Text style={styles.muted}> · Ev {formatDecimal(vote.home)} / Deplasman {formatDecimal(vote.away)} / Toplam {formatDecimal(vote.total)}{vote.estimated ? " · tahmini" : ""}</Text>
                  </Text>
                </View>
              ))}
            </View>
          </>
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
        <Text style={styles.groupTitle}>Havuz desteği</Text>
        <View style={styles.capRow}>
          <Text style={styles.capLabel}>Kazanan / toplam</Text>
          <View accessibilityElementsHidden style={styles.capTrack}>
            <View style={[styles.capFill, styles.poolFill, { flex: record.poolWins }]} />
            {record.poolTotal > record.poolWins ? <View style={{ flex: record.poolTotal - record.poolWins }} /> : null}
          </View>
          <Text style={styles.capValue}>{support.counts}</Text>
        </View>
        <Text style={styles.groupTitle}>Yıldız tavanları</Text>
        {Object.entries(record.caps).map(([key, value]) => (
          <CapBar key={key} label={capLabel[key] ?? key} value={value} />
        ))}
        <View style={styles.rows}>
          <Row label="Yıldız"><RatingStars rating={record.stars} size={13} /></Row>
        </View>
        <View style={styles.note}>
          <MaterialCommunityIcons color={colors.textMuted} name="information-outline" size={iconSizes.small} />
          <Text style={styles.noteText}>Yıldız: tutarlılık ve kanıt kalitesi. Havuz desteği farklı arşiv referans kayıtlarını sayar; fiziksel maç tekilliği doğrulanmamıştır.</Text>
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

  const identity = (
    <View style={[styles.identity, wide && styles.identityWide]}>
      <PitchMarkings boxes={false} circle={116} />
      <View style={styles.identityMeta}>
        <Text style={styles.league}>{detail?.league ?? facts?.league ?? "Super kararı"}</Text>
        {kickoff ? <Text style={styles.kickoff}>{kickoff}</Text> : null}
      </View>
      <View style={styles.teamsRow}>
        <View style={styles.teamCell}>
          <TeamLogo name={record.homeTeam} participantId={detail?.homeParticipantId} size="hero" />
          <Text style={styles.teamName}>{record.homeTeam}</Text>
        </View>
        <Text style={styles.versus}>–</Text>
        <View style={styles.teamCell}>
          <TeamLogo name={record.awayTeam} participantId={detail?.awayParticipantId} size="hero" />
          <Text style={styles.teamName}>{record.awayTeam}</Text>
        </View>
      </View>
    </View>
  );
  const decision = (
    <View style={[styles.band, wide && styles.bandWide]}>
      <Text style={styles.eyebrowBronze}>KARAR ANI · {record.minute}′</Text>
      <Text style={styles.bandLabel}>{published.day} · {published.time} · İstanbul</Text>
      <View style={styles.bandMarket}>
        <Text style={styles.market}>{formatSelection(record.market)}</Text>
        <EvidenceQuality stars={record.stars} />
      </View>
      <View style={styles.bandRow}>
        <View style={styles.bandMetric}>
          <Text style={styles.bandLabel}>Karar skoru</Text>
          <Text style={styles.score}>{record.homeScore}–{record.awayScore}</Text>
          {halfTime ? <Text style={styles.bandLabel}>{halfTime}</Text> : null}
        </View>
        <View style={styles.bandMetric}>
          <Text style={styles.bandLabel}>Seçim oranı</Text>
          <Text style={styles.price}>{formatQuote(record.quote)}</Text>
        </View>
      </View>
    </View>
  );
  const outcome = (
    <View style={[styles.band, wide && styles.outcomeWide]}>
      <View style={styles.outcomeResult}>
        <Text style={styles.outcomeTitle}>Kararın sonucu</Text>
        <View style={styles.resultRow}>
          <ResultPill state={record.result.state} />
          {record.result.net !== null ? (
            <Text style={styles.bandLabel}>
              <Text style={[styles.historyNet, { color: tone === "neutral" ? colors.textMuted : toneColor[tone] }]}>{formatUnits(record.result.net)}</Text>
              {" varsayımsal birim"}
            </Text>
          ) : null}
        </View>
      </View>
      <View style={styles.matchStatus}>
        <Text style={styles.outcomeTitle}>Maç durumu</Text>
        {now.score !== "—" ? <Text style={[styles.score, now.live ? { color: semantic.live } : null]}>{now.score}</Text> : null}
        <Text style={styles.bandLabel}>{now.label}</Text>
      </View>
      {matchKey ? (
        <Pressable
          accessibilityHint="Bu karşılaşmanın güncel maç detayını açar"
          accessibilityLabel="Maç detayını aç"
          accessibilityRole="button"
          onPress={openMatch}
          style={({ hovered, pressed }) => [styles.outcomeAction, hovered && styles.hover, pressed && styles.pressed]}
        >
          <Text style={styles.disclosureText}>Maç detayını aç</Text>
          <MaterialCommunityIcons accessible={false} color={semantic.intelligence} name="chevron-right" size={iconSizes.control} />
        </Pressable>
      ) : null}
    </View>
  );

  return (
    <>
      {header}
      <Screen
        contentStyle={styles.screen}
        edgeSwipeBack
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
        <View collapsable={false} ref={contentTopRef}>
          <TutorialTarget id="super-summary" radius={22}>
            <View style={[styles.hero, wide && styles.heroWide]}>
              <SurfaceMaterial radius={22} />
              {wide ? (
                <>
                  {identity}
                  <View style={styles.heroDividerVertical} />
                  {decision}
                  <TicketSeam inset={0} orientation="vertical" />
                  {outcome}
                </>
              ) : (
                <>
                  {identity}
                  <View style={styles.heroDivider} />
                  {decision}
                  <View style={styles.seamGap} />
                  <TicketSeam inset={16} />
                  {outcome}
                </>
              )}
            </View>
          </TutorialTarget>
        </View>
        <View role={Platform.OS === "web" ? "navigation" : undefined} aria-label="Karar bölümleri" style={styles.sectionNav}>
          {!wide ? (
            <Pressable
              accessibilityLabel="Bölümlere git"
              accessibilityRole="button"
              accessibilityState={{ expanded: showSections }}
              aria-controls={showSections ? sectionListId : undefined}
              aria-expanded={showSections}
              onPress={() => setShowSections((visible) => !visible)}
              style={({ hovered, pressed }) => [styles.sectionShortcut, hovered && styles.hover, pressed && styles.pressed]}
            >
              <MaterialCommunityIcons accessible={false} color={semantic.intelligence} name="format-list-bulleted" size={iconSizes.small} />
              <Text style={styles.disclosureText}>Bölümlere git</Text>
              <MaterialCommunityIcons accessible={false} color={semantic.intelligence} name={showSections ? "chevron-up" : "chevron-down"} size={iconSizes.small} />
            </Pressable>
          ) : null}
          {wide || showSections ? (
            <View nativeID={sectionListId} style={styles.sectionShortcuts}>
              {items.map(({ id }) => (
                <Pressable key={id} accessibilityLabel={sectionTitles[id]} accessibilityRole="button" onPress={() => jumpToModule(id)}
                  style={({ hovered, pressed }) => [styles.sectionShortcut, hovered && styles.hover, pressed && styles.pressed]}>
                  <Text style={styles.disclosureText}>{sectionTitles[id]}</Text>
                  <MaterialCommunityIcons accessible={false} color={semantic.intelligence} name="arrow-down" size={iconSizes.small} />
                </Pressable>
              ))}
            </View>
          ) : null}
        </View>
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
      </Screen>
    </>
  );
}

const styles = StyleSheet.create({
  // The same room under the header as match detail (NXT-OBS-257).
  screen: { paddingTop: spacing.lg, gap: spacing.md },
  headerAction: { width: interaction.minTouchTarget, height: interaction.minTouchTarget, alignItems: "center", justifyContent: "center", borderRadius: 14 },
  hover: { backgroundColor: colors.surfaceStrong },
  pressed: { opacity: 0.72 },
  rowBetween: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.sm },
  hero: { borderRadius: 22, borderWidth: 1, borderColor: colors.borderSoft, paddingHorizontal: 16, paddingBottom: 16, ...shadows.card },
  heroWide: { flexDirection: "row", alignItems: "stretch", paddingBottom: 0, paddingHorizontal: 0, minHeight: 156 },
  identity: { gap: 14, paddingVertical: 16, marginHorizontal: -16, paddingHorizontal: 16, overflow: "hidden" },
  identityWide: { width: 272, marginHorizontal: 0, paddingHorizontal: 20 },
  identityMeta: { zIndex: 1 },
  league: { color: colors.textMuted, ...typeScale.eyebrow },
  kickoff: { color: colors.textMuted, ...typeScale.label, letterSpacing: 0 },
  teamsRow: { zIndex: 1, flexDirection: "row", alignItems: "center", gap: spacing.sm },
  teamCell: { flex: 1, minWidth: 0, alignItems: "center", gap: 6 },
  teamName: { color: colors.text, ...typeScale.identity, fontWeight: "700", textAlign: "center" },
  versus: { color: colors.textMuted, fontSize: 20, lineHeight: 24 },
  heroDivider: { height: 1, backgroundColor: colors.border, opacity: 0.7 },
  seamGap: { height: 16 },
  heroDividerVertical: { width: 1, backgroundColor: colors.border, opacity: 0.7 },
  band: { gap: 10, paddingTop: 14 },
  bandWide: { flex: 1, minWidth: 0, paddingHorizontal: 24, paddingVertical: 20 },
  outcomeWide: { width: 300, paddingHorizontal: 24, paddingVertical: 20 },
  bandRow: { flexDirection: "row", gap: spacing.md },
  bandMarket: { gap: 6 },
  bandMetric: { flex: 1, minWidth: 0, gap: 2, paddingTop: spacing.sm, borderTopWidth: 1, borderTopColor: colors.border },
  eyebrowBronze: { color: colors.bronze, ...typeScale.eyebrow },
  score: { color: colors.text, ...typeScale.score, fontSize: 32, lineHeight: 34, fontWeight: "800" },
  market: { color: colors.text, ...typeScale.decision },
  price: { color: colors.text, ...typeScale.metric, fontSize: 26, lineHeight: 28 },
  bandLabel: { color: colors.textMuted, ...typeScale.label, letterSpacing: 0, fontWeight: "500" },
  outcomeTitle: { color: colors.text, ...typeScale.bodyCompact, fontWeight: "700" },
  outcomeResult: { gap: 6 },
  resultRow: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: spacing.sm },
  matchStatus: { gap: 4, paddingTop: spacing.sm, borderTopWidth: 1, borderTopColor: colors.border },
  outcomeAction: { alignSelf: "stretch", minHeight: interaction.minTouchTarget, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 6, borderRadius: 12, borderWidth: 1, borderColor: colors.borderSoft, paddingHorizontal: 12, paddingVertical: 6 },
  sectionNav: { alignItems: "flex-start", gap: spacing.sm },
  sectionShortcuts: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  sectionShortcut: { minHeight: interaction.minTouchTarget, maxWidth: "100%", flexDirection: "row", alignItems: "center", gap: 6, borderRadius: 12, borderWidth: 1, borderColor: colors.borderSoft, paddingHorizontal: 12, paddingVertical: 6 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.lg },
  gridCell: { flexBasis: "48%", flexGrow: 1, minWidth: 320 },
  sectionCard: { gap: 12, paddingHorizontal: 16, paddingTop: 14, paddingBottom: 16, borderRadius: 20, borderWidth: 1, borderColor: colors.borderSoft },
  headline: { color: colors.text, ...typeScale.decision },
  bigFigure: { flexDirection: "row", flexWrap: "wrap", alignItems: "baseline", gap: 10 },
  bigValue: { color: colors.text, ...typeScale.display, fontSize: 46, lineHeight: 48 },
  bigLabel: { color: colors.textMuted, ...typeScale.bodyCompact, fontWeight: "700" },
  tiles: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  tile: { flexBasis: "45%", flexGrow: 1, minWidth: 120, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 14, backgroundColor: colors.surfaceStrong },
  tileValue: { color: colors.text, ...typeScale.metric, fontSize: 24, lineHeight: 26, fontWeight: "800" },
  tileLabel: { color: colors.textMuted, ...typeScale.label, letterSpacing: 0 },
  disclosure: { alignSelf: "flex-start", minHeight: interaction.minTouchTarget, marginVertical: -6, flexDirection: "row", alignItems: "center", gap: 4 },
  disclosureText: { flexShrink: 1, color: semantic.intelligence, ...typeScale.label, letterSpacing: 0, fontWeight: "700" },
  rows: { borderTopWidth: 1, borderTopColor: colors.border },
  row: { minHeight: 36, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border },
  rowLabel: { flexShrink: 1, color: colors.textMuted, ...typeScale.bodyCompact },
  rowValue: { flexShrink: 1, textAlign: "right", color: colors.text, ...typeScale.metricCompact },
  formula: { color: colors.textMuted, ...typeScale.label, letterSpacing: 0, paddingTop: spacing.sm },
  statement: { flexDirection: "row", alignItems: "flex-start", gap: 10, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 14, backgroundColor: semantic.intelligenceSoft },
  statementText: { flex: 1, color: colors.text, ...typeScale.bodyCompact },
  balance: { gap: 6 },
  balanceTitle: { color: colors.text, ...typeScale.bodyCompact, fontWeight: "700" },
  balanceBar: { flexDirection: "row", gap: 3, height: 8 },
  balanceHome: { borderRadius: 4, backgroundColor: semantic.intelligence },
  balanceAway: { borderRadius: 4, backgroundColor: colors.orange },
  balanceLabel: { flex: 1, ...typeScale.label, letterSpacing: 0, fontWeight: "700" },
  alignEnd: { textAlign: "right" },
  voteRow: { flexDirection: "row", alignItems: "flex-start", gap: spacing.sm, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.border },
  voteText: { flex: 1, color: colors.text, ...typeScale.bodyCompact },
  muted: { color: colors.textMuted, ...typeScale.bodyCompact },
  warning: { flexDirection: "row", alignItems: "flex-start", gap: spacing.sm },
  warningText: { flex: 1, color: colors.gold, ...typeScale.label, letterSpacing: 0 },
  groupTitle: { color: colors.text, ...typeScale.bodyCompact, fontWeight: "700" },
  capRow: { flexDirection: "row", alignItems: "center", gap: spacing.md, minHeight: 28 },
  capLabel: { width: "50%", maxWidth: 132, color: colors.textMuted, ...typeScale.label, letterSpacing: 0 },
  capTrack: { flex: 1, height: 8, flexDirection: "row", borderRadius: 4, overflow: "hidden", backgroundColor: colors.surfaceStrong },
  capFill: { borderRadius: 4, backgroundColor: semantic.intelligence },
  poolFill: { backgroundColor: colors.gold },
  capValue: { minWidth: 40, textAlign: "right", color: colors.text, ...typeScale.metricCompact },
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
