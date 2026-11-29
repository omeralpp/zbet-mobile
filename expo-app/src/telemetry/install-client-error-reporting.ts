// Platform hooks for client error reports (client-error-report.ts). Both
// surfaces report to the same BFF route: Android with its pilot key, the web
// client through its Cloudflare Access session. Preview and mock builds send
// nothing.
import { Platform } from "react-native";
import { getApiAuthHeaders } from "@/src/api/api-auth-headers";
import { runtimeConfig } from "@/src/config/runtime";
import {
  buildClientErrorReport,
  createClientErrorReporter,
  type ClientErrorKind,
  type ClientErrorReport
} from "./client-error-report";

const surface = Platform.OS === "web" ? "web" : "android";
let currentRoute = "";
let installed = false;

function reportingEnabled(): boolean {
  return !runtimeConfig.useMocks && (runtimeConfig.authMode === "pilot" || runtimeConfig.authMode === "edge");
}

async function send(report: ClientErrorReport): Promise<void> {
  if (!reportingEnabled()) return;
  await fetch(`${runtimeConfig.mobileApiUrl}/v1/client-errors`, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      ...getApiAuthHeaders(runtimeConfig.pilotAccessKey)
    },
    body: JSON.stringify(report),
    keepalive: true,
    ...(runtimeConfig.authMode === "edge" ? { redirect: "manual" as const } : {})
  });
}

const reporter = createClientErrorReporter({ send });

export function setClientErrorRoute(route: string): void {
  currentRoute = route;
}

export function reportClientError(kind: ClientErrorKind, error: unknown): void {
  try {
    reporter(buildClientErrorReport({ surface, kind, error, route: currentRoute }));
  } catch {
    // Reporting never breaks the app.
  }
}

type ErrorUtilsShape = {
  getGlobalHandler?: () => ((error: unknown, isFatal?: boolean) => void) | undefined;
  setGlobalHandler?: (handler: (error: unknown, isFatal?: boolean) => void) => void;
};

/** Installs the global handlers once; earlier handlers keep running. */
export function installClientErrorReporting(): void {
  if (installed || !reportingEnabled()) return;
  installed = true;
  if (Platform.OS === "web") {
    if (typeof window === "undefined") return;
    window.addEventListener("error", (event) => reportClientError("unhandled", event.error ?? event.message));
    window.addEventListener("unhandledrejection", (event) => reportClientError("promise", event.reason));
    return;
  }
  const errorUtils = (globalThis as { ErrorUtils?: ErrorUtilsShape }).ErrorUtils;
  if (errorUtils?.getGlobalHandler && errorUtils.setGlobalHandler) {
    const previous = errorUtils.getGlobalHandler();
    errorUtils.setGlobalHandler((error, isFatal) => {
      reportClientError("unhandled", error);
      previous?.(error, isFatal);
    });
  }
  const hermes = (globalThis as {
    HermesInternal?: { enablePromiseRejectionTracker?: (options: { allRejections: boolean; onUnhandled: (id: number, reason: unknown) => void }) => void };
  }).HermesInternal;
  hermes?.enablePromiseRejectionTracker?.({
    allRejections: true,
    onUnhandled: (_id, reason) => reportClientError("promise", reason)
  });
}
