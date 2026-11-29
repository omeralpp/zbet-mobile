// Client error reports for the BFF's POST /v1/client-errors (learning-loop
// audit, 2026-11-29). Pure logic only, so it runs under the unit tests; the
// platform hooks live in install-client-error-reporting.ts.

export type ClientErrorSurface = "android" | "web";
export type ClientErrorKind = "unhandled" | "promise" | "render";

export type ClientErrorReport = {
  surface: ClientErrorSurface;
  kind: ClientErrorKind;
  name: string;
  message: string;
  route?: string;
  at: string;
};

/** The same redaction the BFF applies: no tokens, query strings or line breaks leave the device. */
export function redactClientText(text: unknown, limit: number): string {
  return String(text ?? "")
    .replace(/[\r\n\t]+/g, " ")
    .replace(/\?[^\s"']*/g, "?[query]")
    .replace(/[A-Za-z0-9_\-+/=]{24,}/g, "[redacted]")
    .trim()
    .slice(0, limit);
}

function describe(error: unknown): { name: string; message: string } {
  if (error instanceof Error) return { name: error.name || "Error", message: error.message || String(error) };
  if (typeof error === "string") return { name: "Error", message: error };
  try {
    return { name: "Error", message: JSON.stringify(error) ?? String(error) };
  } catch {
    return { name: "Error", message: String(error) };
  }
}

export function buildClientErrorReport(input: {
  surface: ClientErrorSurface;
  kind: ClientErrorKind;
  error: unknown;
  route?: string | null;
  now?: number;
}): ClientErrorReport | null {
  const { name, message } = describe(input.error);
  const cleanMessage = redactClientText(message, 300);
  if (!cleanMessage) return null;
  const route = redactClientText(String(input.route ?? "").split("?")[0], 120);
  return {
    surface: input.surface,
    kind: input.kind,
    name: redactClientText(name, 80) || "Error",
    message: cleanMessage,
    ...(route ? { route } : {}),
    at: new Date(input.now ?? Date.now()).toISOString()
  };
}

/**
 * Sends reports without ever throwing. The same error (name, message, route)
 * is sent at most once per dedupe window, and at most maxPerMinute reports a
 * minute leave the device, so a render loop cannot flood the BFF.
 */
export function createClientErrorReporter(options: {
  send: (report: ClientErrorReport) => Promise<unknown>;
  now?: () => number;
  maxPerMinute?: number;
  dedupeMs?: number;
}) {
  const now = options.now ?? Date.now;
  const maxPerMinute = options.maxPerMinute ?? 10;
  const dedupeMs = options.dedupeMs ?? 10 * 60_000;
  const sentAt = new Map<string, number>();
  const window: number[] = [];
  let sending = false;

  return function report(next: ClientErrorReport | null): boolean {
    if (!next || sending) return false;
    const at = now();
    const key = `${next.name}|${next.message}|${next.route ?? ""}`;
    const previous = sentAt.get(key);
    if (previous !== undefined && at - previous < dedupeMs) return false;
    while (window.length && at - (window[0] ?? at) > 60_000) window.shift();
    if (window.length >= maxPerMinute) return false;
    window.push(at);
    sentAt.set(key, at);
    if (sentAt.size > 200) sentAt.delete(sentAt.keys().next().value as string);
    // A failure while reporting is never reported again.
    sending = true;
    try {
      void options.send(next).catch(() => undefined);
    } catch {
      // Never let reporting break the app.
    } finally {
      sending = false;
    }
    return true;
  };
}
