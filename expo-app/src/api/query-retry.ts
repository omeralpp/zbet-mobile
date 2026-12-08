import { classifyUiError } from "@/src/components/ui-error";

/**
 * Default query retry: transient failures (network, 5xx, timeouts) get two
 * more attempts; a missing record, a closed session or a refused access is a
 * final answer, so the screen shows it at once instead of after the backoff.
 */
export function shouldRetryQuery(failureCount: number, error: unknown): boolean {
  const category = classifyUiError(error);
  if (category === "NOT_FOUND" || category === "SESSION" || category === "FORBIDDEN") return false;
  return failureCount < 2;
}
