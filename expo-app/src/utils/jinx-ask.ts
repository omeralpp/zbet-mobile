import type { JinxAsk, JinxAskPrevious } from "@/src/api/jinx-insights-schema";

/**
 * Jinx'e sor helpers (owner 2026-12-04, Jinx review item 7). The BFF names
 * the screen behind each fact; `factHref` maps that name to the app route
 * that shows it (an unknown name gets no link). `previousTurn` is the one
 * earlier turn a follow-up question carries, so "o maç" or "bu takım"
 * resolve; only an answered turn qualifies and its text is bounded.
 */
const SCREENS: Record<string, string> = { report: "/super", coupons: "/super?view=COUPONS", toto: "/toto", live: "/live?scope=LIVE" };
export const PREVIOUS_ANSWER_CHARS = 600;

export function factHref(screen: string): string | null {
  if (screen.startsWith("match:")) return screen.length > 6 ? `/match/${encodeURIComponent(screen.slice(6))}` : null;
  return SCREENS[screen] ?? null;
}

export function previousTurn(question: string, answer: JinxAsk | undefined): JinxAskPrevious | null {
  if (!question.trim() || !answer || answer.status !== "ANSWERED" || !answer.lines.length) return null;
  return { question: question.trim(), answer: answer.lines.map((line) => line.text).join(" ").slice(0, PREVIOUS_ANSWER_CHARS) };
}
