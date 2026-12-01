import { useLocalSearchParams } from "expo-router";
import { CouponMatchDetailView } from "@/src/screens/CouponMatchDetailView";

export default function CouponMatchDetailScreen() {
  const { fixture, day, tier, from } = useLocalSearchParams<{ fixture?: string; day?: string; tier?: string; from?: string }>();
  return <CouponMatchDetailView fixture={fixture ?? ""} day={day ?? ""} tier={tier ?? ""} origin={from ?? ""} />;
}
