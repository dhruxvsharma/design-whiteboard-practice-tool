import type { Attempt } from "@/lib/attempt";
import type { Challenge } from "@/lib/challenges";
import type { CritiqueInput } from "@/lib/critique";

/** Plain-text payload of an Attempt for the Critique and Decision Card routes. */
export function buildAttemptInput(a: Attempt, c: Challenge, hasPhoto: boolean): CritiqueInput {
  return {
    challengeSlug: c.slug,
    mode: a.mode,
    qa: a.qa.map(({ q, a }) => ({ q, a })),
    assumptions: a.assumptions,
    chosenUser: a.chosenUser,
    chosenUserWhy: a.chosenUserWhy,
    writeup: a.writeup,
    followUps: c.followUps.map((q, i) => ({ q, a: a.followUps[String(i)] ?? "" })),
    sketchProvided: a.sketchKind === "photo" ? hasPhoto : a.canvasShapes > 0,
    hintsUsed: Object.values(a.hintsUsed).reduce((n, x) => n + x, 0),
    timeUsedMinutes: a.startedAt
      ? Math.round(((a.submittedAt ?? a.savedAt) - a.startedAt) / 60000)
      : null,
  };
}
