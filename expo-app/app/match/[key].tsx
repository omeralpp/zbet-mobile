import { useLocalSearchParams } from "expo-router";
import { MatchDetailView } from "@/src/screens/MatchDetailView";
import { requestedDecision } from "@/src/utils/rebuild-hero";
import { requestedMoment } from "@/src/components/gotham-opening";

function firstParam(value: string | string[] | undefined): string {
  const raw = Array.isArray(value) ? value[0] ?? "" : value ?? "";
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

/** The full-screen match detail route; the view itself lives in src/screens. */
export default function MatchDetailScreen() {
  const params = useLocalSearchParams<{ key?: string | string[]; from?: string | string[]; decision?: string | string[]; moment?: string | string[] }>();
  return <MatchDetailView matchKey={firstParam(params.key)} origin={firstParam(params.from)} decisionId={requestedDecision(firstParam(params.decision))}
    focusMoment={requestedMoment(firstParam(params.moment))} />;
}
