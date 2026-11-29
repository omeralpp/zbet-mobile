import { Redirect, useRouter } from "expo-router";
import { runtimeConfig } from "@/src/config/runtime";
import { designLabAvailable } from "@/src/design-lab/jinx-motion";
import DesignLabScreen from "@/src/design-lab/DesignLabScreen";
import { detailFallbackPath } from "@/src/navigation/back-navigation";

/** Preview-only route, protected again here as well as in the root navigator. */
export default function DesignLabRoute() {
  const router = useRouter();
  if (!designLabAvailable(runtimeConfig)) return <Redirect href="/" />;
  return <DesignLabScreen onExit={() => {
    if (router.canGoBack()) router.back();
    else router.replace(detailFallbackPath("/design-lab", ""));
  }} />;
}
