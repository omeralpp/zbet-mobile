import { useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { FlatList, Platform, RefreshControl, StyleSheet, Text, View } from "react-native";
import { totoProgramsQuery } from "@/src/api/queries";
import type { TotoProgram } from "@/src/api/schemas";
import { FilterChip } from "@/src/components/FilterChip";
import { Screen } from "@/src/components/Screen";
import {
  EmptyState,
  ErrorState,
  LoadingState
} from "@/src/components/StateView";
import { TotoArchiveColumns, TotoProgramCard, totoStatusColor } from "@/src/components/TotoProgramCard";
import { isAtLeast } from "@/src/layout/breakpoints";
import { useBreakpoint } from "@/src/layout/use-breakpoint";
import { colors, spacing, typeScale } from "@/src/theme/theme";
import { Action } from "@/src/components/RebuildEvidencePanel";
import { TutorialTarget } from "@/src/tutorial/TutorialTarget";
import { TotoRefreshNotice } from "@/src/components/TotoRefreshNotice";
import { totoQueryView } from "@/src/utils/toto-query-view";
import { gotham } from "@/src/theme/theme-style";

type StatusFilter = "ALL" | TotoProgram["status"];
type ListRow =
  | { kind: "current"; key: string; programs: TotoProgram[] }
  | { kind: "past"; key: string; program: TotoProgram }
  | { kind: "currentHeading" | "historyHeading"; key: string };
const chunk = <T,>(items: T[], size: number) => Array.from({ length: Math.ceil(items.length / size) }, (_, index) => items.slice(index * size, index * size + size));
const currentStatusOrder: Record<TotoProgram["status"], number> = { WAITING_RESULT: 0, ACTIVE: 1, ERROR: 2, RESULTED: 3 };

/** The lifecycle filters, in lifecycle order; "Hata" only appears when needed. */
const statusFilters: { value: Exclude<StatusFilter, "ALL">; label: string }[] = [
  { value: "ACTIVE", label: "Aktif" },
  { value: "WAITING_RESULT", label: "Sonuç bekliyor" },
  { value: "RESULTED", label: "Sonuçlandı" },
  { value: "ERROR", label: "Hata" }
];

export default function TotoScreen() {
  const query = useQuery(totoProgramsQuery);
  const breakpoint = useBreakpoint();
  const wide = Platform.OS === "web" && isAtLeast(breakpoint, "wide");
  const chipStyle = breakpoint === "compact" ? styles.narrowChip : undefined;
  const list = useRef<FlatList<ListRow>>(null);
  const [filter, setFilter] = useState<StatusFilter>("ALL");
  const [refreshing, setRefreshing] = useState(false);
  const chooseFilter = (next: StatusFilter) => {
    setFilter(next);
    list.current?.scrollToOffset({ offset: 0, animated: false });
  };
  const refresh = async () => {
    setRefreshing(true);
    try { await query.refetch(); } finally { setRefreshing(false); }
  };
  const programs = useMemo(() => query.data ?? [], [query.data]);
  const counts = useMemo(() => {
    const result: Record<TotoProgram["status"], number> = { ACTIVE: 0, WAITING_RESULT: 0, RESULTED: 0, ERROR: 0 };
    for (const program of programs) {
      result[program.status] += 1;
    }
    return result;
  }, [programs]);
  const visible = filter === "ALL" ? programs : programs.filter((program) => program.status === filter);
  const view = totoQueryView(query);
  const current = visible.filter((program) => program.status !== "RESULTED")
    .sort((a, b) => currentStatusOrder[a.status] - currentStatusOrder[b.status]);
  const past = visible.filter((program) => program.status === "RESULTED").sort((a, b) => b.gcNo - a.gcNo);
  const rows: ListRow[] = [
    ...(current.length ? [{ kind: "currentHeading", key: "current" } as const] : []),
    ...chunk(current, wide ? 2 : 1).map((items): ListRow => ({ kind: "current", key: `current:${items[0]!.key}`, programs: items })),
    ...(past.length ? [{ kind: "historyHeading", key: "history" } as const] : []),
    ...past.map((program): ListRow => ({ kind: "past", key: `past:${program.key}`, program }))
  ];
  const firstKey = (current[0] ?? past[0])?.key;
  const card = (program: TotoProgram, compact: boolean) => {
    const stretch = !compact && wide;
    const element = <TotoProgramCard archiveRow={compact && wide} compact={compact} program={program} showContextNote={false} stretch={stretch} />;
    return program.key === firstKey ? <TutorialTarget id="toto-first-card" style={stretch ? styles.stretch : undefined}>{element}</TutorialTarget> : element;
  };

  return (
    <Screen
      brand
      contentStyle={styles.screen}
      eyebrow="SPOR TOTO"
      scroll={false}
      title="Programlar"
      fixedHeader={view.kind === "retained" ? <TotoRefreshNotice receivedAt={view.receivedAt} refreshing={query.isFetching} onRetry={() => { void refresh(); }} /> : undefined}
      wide
    >
      {view.kind === "current" || view.kind === "retained" ? (
        <View accessibilityLabel="Program durumu" role="group" style={styles.filters}>
          <FilterChip count={programs.length} countUnit="program" label="Tümü" onPress={() => chooseFilter("ALL")} selected={filter === "ALL"} style={chipStyle} />
          {statusFilters
            // An empty status is not a choice; the selected one stays so it can be left (NXT-OBS-257).
            .filter((option) => counts[option.value] > 0 || filter === option.value)
            .map((option) => (
              <FilterChip
                count={counts[option.value]}
                countUnit="program"
                dot={totoStatusColor(option.value)}
                key={option.value}
                label={option.label}
                onPress={() => chooseFilter(option.value)}
                selected={filter === option.value}
                style={chipStyle}
              />
            ))}
        </View>
      ) : null}
      {view.kind === "loading" ? (
        <LoadingState label="Toto programları hazırlanıyor" />
      ) : view.kind === "unavailable" ? (
        <ErrorState
          error={query.error}
          message={
            query.error instanceof Error
              ? query.error.message
              : "Toto programları alınamadı."
          }
          onRetry={() => query.refetch()}
        />
      ) : (
        <FlatList
          ref={list}
          contentContainerStyle={styles.list}
          data={rows}
          keyExtractor={(row) => row.key}
          ListEmptyComponent={
            <View style={styles.empty}>
              <EmptyState
                message={filter === "ALL" ? view.kind === "retained" ? "Güncel programları almak için tekrar deneyebilirsin." : "Programlar hazır olduğunda burada görünür." : "Diğer durumdaki programları görmek için filtreyi temizleyebilirsin."}
                title={filter === "ALL" ? view.kind === "retained" ? "Son alınan listede program yok" : "Henüz program yok" : filter === "WAITING_RESULT" ? "Sonuç bekleyen program yok" : filter === "RESULTED" ? "Sonuçlanmış program yok" : filter === "ERROR" ? "Hatalı program yok" : "Aktif program yok"}
              />
              {filter !== "ALL" && programs.length > 0 ? <Action icon="chevron-right" onPress={() => chooseFilter("ALL")} title="Tüm programları göster" /> : null}
            </View>
          }
          refreshControl={
            <RefreshControl
              colors={[gotham ? colors.actionFill : colors.green]}
              onRefresh={() => { void refresh(); }}
              refreshing={refreshing}
              tintColor={gotham ? colors.actionFill : colors.green}
            />
          }
          renderItem={({ item }) => {
            switch (item.kind) {
              case "currentHeading": return <Text accessibilityRole="header" aria-level={2} style={styles.currentTitle}>Güncel programlar</Text>;
              case "historyHeading": return (
                <View style={[styles.historyHead, current.length > 0 && styles.historyAfterCurrent]}>
                  <View style={styles.historyTitleRow}>
                    <Text accessibilityRole="header" aria-level={2} style={styles.sectionTitle}>Geçmiş</Text>
                    <Text style={styles.contextNote}>{past.length} sonuçlanan program</Text>
                  </View>
                  {wide ? <TotoArchiveColumns /> : null}
                </View>
              );
              case "past": return card(item.program, true);
              case "current": return (
                <View style={wide && styles.currentRow}>
                  {item.programs.map((program) => <View key={program.key} style={wide && styles.currentCell}>{card(program, false)}</View>)}
                </View>
              );
            }
          }}
          showsVerticalScrollIndicator={false}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: {
    paddingBottom: 0
  },
  filters: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
    marginBottom: spacing.md
  },
  narrowChip: { paddingHorizontal: 4, gap: 3 },
  currentTitle: { ...typeScale.moduleTitle, color: colors.text, marginBottom: spacing.sm },
  currentRow: { flexDirection: "row", alignItems: "stretch", gap: spacing.lg },
  currentCell: { flex: 1, minWidth: 0 },
  stretch: { flex: 1 },
  historyHead: { gap: spacing.sm, marginBottom: spacing.sm },
  historyAfterCurrent: { marginTop: spacing.sm },
  historyTitleRow: { flexDirection: "row", flexWrap: "wrap", alignItems: "baseline", justifyContent: "space-between", columnGap: spacing.md, rowGap: spacing.xs },
  sectionTitle: { ...typeScale.moduleTitle, color: colors.text },
  list: {
    paddingBottom: 112
  },
  contextNote: { ...typeScale.bodyCompact, color: colors.textMuted },
  empty: { gap: spacing.sm }
});
