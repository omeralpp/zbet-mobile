import { useRouter } from "expo-router";
import { useRecentRebuildReport } from "@/src/api/use-last-verified-report";
import { semantic } from "@/src/theme/theme";
import { formatUnits, outcomeSegments, unitsTone } from "@/src/utils/rebuild-display";
import { publishedParts, verifiedReportPeriod } from "@/src/utils/rebuild-log";
import { toneColor } from "./DecisionTicket";
import { MetricTile } from "./MetricCard";

export function TodayResultCard({ now, lead = false }: { now: number; lead?: boolean }) {
  const { query, report, stale, today } = useRecentRebuildReport(now);
  const router = useRouter();
  const period = verifiedReportPeriod(report, { days: 1, through: today });
  const verifiedAt = stale && period && report ? publishedParts(report.asOf) : null;
  const active = Boolean(period && period.recommendations > 0);
  const tone = period ? unitsTone(period.net) : "neutral";
  const outcomes = period ? outcomeSegments(period).map(({ count, label }) => `${count} ${label}`).join(" · ") : "";
  const value = active && period ? formatUnits(period.net) : "—";
  const caption = active ? "varsayımsal net · birim" : undefined;
  const status = active ? outcomes : period ? "Henüz öneri yok" : query.isPending ? "Hazırlanıyor" : "Rapor alınamadı";
  const detail = verifiedAt ? `${status} · Son doğrulama ${verifiedAt.day} ${verifiedAt.time}` : status;
  return <MetricTile
    accessibilityHint="Tüm Super kararlarını ve sonuç raporunu açar"
    accessibilityLabel={`Bugünkü Super sonuçları: ${value}, ${caption ? `${caption}, ` : ""}${detail}${active ? ". Öneri başına ilk oranla 1 birim." : ""}`}
    accent={semantic.intelligence}
    detail={detail}
    icon="chart-timeline-variant"
    label="Bugünkü Super sonuçları"
    lead={lead}
    onPress={() => router.push("/super" as never)}
    value={value}
    valueCaption={caption}
    valueColor={tone !== "neutral" ? toneColor[tone] : undefined}
  />;
}
