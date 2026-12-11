import { useCallback, useSyncExternalStore } from "react";
import { useQueryClient, type QueryClient } from "@tanstack/react-query";
import {
  adaptationDeviationsQuery, allMatchesQuery, dashboardQuery, dailyCouponsQuery, jinxAiStatusQuery,
  matchAnalysisContextQuery, matchesQuery, rebuildCohortsReportQuery, rebuildMatchQuery, rebuildSeriesQuery,
  totoProgramQuery, totoProgramsQuery
} from "@/src/api/queries";
import { resolveLiveMatchCount } from "@/src/api/live-match-count";
import { screenInfoLine, type ScreenCache, type ScreenParams } from "./jinx-screen-info-core";

/** Reads the query cache only: no query is mounted and no fetch starts. */
function screenCache(client: QueryClient): ScreenCache {
  return {
    matches: all => client.getQueryData((all ? allMatchesQuery : matchesQuery).queryKey),
    matchDetail: key => client.getQueryData(matchAnalysisContextQuery(key).queryKey)?.sources.matchDetail,
    cohortsReport: () => client.getQueryData(rebuildCohortsReportQuery.queryKey),
    rebuildMatch: key => client.getQueryData(rebuildMatchQuery(key).queryKey),
    dailyCoupons: day => client.getQueryData(dailyCouponsQuery(day, false).queryKey),
    totoPrograms: () => client.getQueryData(totoProgramsQuery.queryKey),
    totoProgram: (gcNo, version) => client.getQueryData(totoProgramQuery(gcNo, version).queryKey),
    series: () => client.getQueryData(rebuildSeriesQuery.queryKey),
    adaptationBands: () => client.getQueryData(adaptationDeviationsQuery.queryKey),
    aiStatus: () => client.getQueryData(jinxAiStatusQuery.queryKey)
  };
}

function cachedLiveCount(client: QueryClient): number | null {
  const matches = client.getQueryState(matchesQuery.queryKey);
  const dashboard = client.getQueryState(dashboardQuery.queryKey);
  return resolveLiveMatchCount(
    { data: matches?.data, isError: matches?.status === "error", fetchStatus: matches?.fetchStatus ?? "idle" },
    { data: dashboard?.data, isError: dashboard?.status === "error" }
  );
}

export function cachedScreenInfo(client: QueryClient, path: string, params: ScreenParams, now = Date.now()): string | null {
  return screenInfoLine(screenCache(client), path, params, now);
}

function useCacheSnapshot<T>(client: QueryClient, read: () => T): T {
  const subscribe = useCallback((changed: () => void) =>
    client.getQueryCache().subscribe(event => {
      if (event.type === "updated" || event.type === "removed") changed();
    }), [client]);
  return useSyncExternalStore(subscribe, read, read);
}

/** Subscribes to cache updates without mounting a query or starting a fetch. */
export function useJinxScreenInfo(path: string, params: ScreenParams) {
  const client = useQueryClient();
  return {
    line: useCacheSnapshot(client, () => cachedScreenInfo(client, path, params)),
    liveCount: useCacheSnapshot(client, () => cachedLiveCount(client))
  };
}
