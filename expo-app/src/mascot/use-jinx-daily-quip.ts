import { useQuery } from "@tanstack/react-query";
import { rebuildCohortsReportQuery } from "@/src/api/queries";
import { jinxWeekQuip } from "./jinx-week";

/** Jinx's ambient and replayed comments use the verified report's wording. */
export function useJinxDailyQuip(requested: boolean) {
  const report = useQuery({ ...rebuildCohortsReportQuery, enabled: requested });
  const period = !report.isError && report.data?.availability === "AVAILABLE"
    ? report.data.periods.find((item) => item.key === "today")
    : undefined;
  const quip = jinxWeekQuip(period);
  return { quip, loading: report.isFetching };
}
