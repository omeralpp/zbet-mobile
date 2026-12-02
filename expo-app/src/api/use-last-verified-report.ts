import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { displayedReport, reportIstanbulDay } from "@/src/utils/rebuild-log";
import { rebuildCohortsReportQuery } from "./queries";
import type { RebuildCohortsReport } from "./rebuild-schemas";

const retainedKey = (scope: string) => ["lastVerifiedReport", scope] as const;

/**
 * The newest verified report for one display scope, kept in memory only.
 */
export function useLastVerifiedReport(scope: string, latest: RebuildCohortsReport | undefined): RebuildCohortsReport | null {
  const cache = useQueryClient();
  const retained = useQuery<RebuildCohortsReport | null>({ queryKey: retainedKey(scope), queryFn: async () => null, enabled: false, staleTime: Infinity });
  useEffect(() => {
    if (latest?.availability === "AVAILABLE") cache.setQueryData(retainedKey(scope), latest);
  }, [cache, scope, latest]);
  return retained.data ?? null;
}

export function useRecentRebuildReport(now?: number) {
  const [openedAt] = useState(() => Date.now());
  const query = useQuery(rebuildCohortsReportQuery);
  const lastVerified = useLastVerifiedReport("daily", query.data);
  const clock = Math.max(now ?? openedAt, query.dataUpdatedAt, query.errorUpdatedAt);
  const today = reportIstanbulDay(clock, query.data?.asOf, query.dataUpdatedAt);
  return { query, today, ...displayedReport(query.data, lastVerified, query.isError) };
}
