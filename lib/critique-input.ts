import type { CritiqueInput } from "@/lib/critique";

/** Validate and bound an Attempt payload from the client before it reaches a model. */
const t = (s: unknown, n: number) => (typeof s === "string" ? s.slice(0, n) : "");

export function cleanInput(raw: Partial<CritiqueInput>): CritiqueInput | null {
  if (!raw || typeof raw.challengeSlug !== "string") return null;
  const w = raw.writeup ?? { priorities: "", tradeoffs: "", cut: "", test: "" };
  return {
    challengeSlug: raw.challengeSlug,
    mode: raw.mode === "interview" ? "interview" : "practice",
    qa: (Array.isArray(raw.qa) ? raw.qa : []).slice(0, 30).map((x) => ({ q: t(x?.q, 500), a: t(x?.a, 800) })),
    assumptions: (Array.isArray(raw.assumptions) ? raw.assumptions : []).slice(0, 20).map((x) => t(x, 400)),
    chosenUser: t(raw.chosenUser, 400),
    chosenUserWhy: t(raw.chosenUserWhy, 1500),
    writeup: {
      priorities: t(w.priorities, 4000),
      tradeoffs: t(w.tradeoffs, 4000),
      cut: t(w.cut, 3000),
      test: t(w.test, 3000),
    },
    followUps: (Array.isArray(raw.followUps) ? raw.followUps : []).slice(0, 6).map((x) => ({ q: t(x?.q, 300), a: t(x?.a, 2000) })),
    sketchProvided: Boolean(raw.sketchProvided),
    hintsUsed: Number(raw.hintsUsed) || 0,
    timeUsedMinutes: typeof raw.timeUsedMinutes === "number" ? raw.timeUsedMinutes : null,
  };
}

