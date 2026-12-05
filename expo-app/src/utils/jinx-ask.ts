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

/**
 * "Bu maçı Jinx'e sor" (owner 2026-12-05, APP_LEVEL_UP_REVIEW P3): the
 * questions match detail offers, naming the teams so the BFF's team tools
 * (TEAM_MATCH, TEAM_FORM, STANDINGS, TEAM_DECISIONS) find this match. Only
 * the question text is sent, as with any typed question.
 */
export function matchQuestions(home: string, away: string): string[] {
  const h = home.trim(), a = away.trim();
  if (!h || !a) return [];
  return [
    `${h} - ${a} maçı şu an nasıl?`,
    `${h} son maçlarında nasıl?`,
    `${a} son maçlarında nasıl?`,
    `${h} ligde kaçıncı?`,
    `${h} maçlarında BTB kararları nasıl gitti?`
  ];
}
