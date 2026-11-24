import type { Critique } from "@/lib/critique";
import { rubric } from "@/lib/rubric";
import type { SkillSlug } from "@/lib/skills";

/**
 * A score of 3 (Solid) holds a Rating steady. Each point above or below moves
 * it by 10. Each rubric item maps to one Skill (IA rule 3).
 */
export const RATING_STEP = 10;
export const START_RATING = 500;

export function critiqueRatingChanges(critique: Critique): { skill: SkillSlug; delta: number }[] {
  return rubric.map((r) => ({
    skill: r.skill,
    delta: (critique.scores[r.key].score - 3) * RATING_STEP,
  }));
}

export type HistoryPoint = { at: number; value: number; delta: number; attemptId: string };

/**
 * One Skill's Rating over time, oldest first, from the stored per-Attempt
 * changes (PRG-02, PRG-03). Changes stored before timestamps existed sort first.
 */
export function skillHistory(
  applied: Record<string, { skill: SkillSlug; after: number; delta: number; at?: number }[]>,
  skill: SkillSlug,
): HistoryPoint[] {
  const pts: HistoryPoint[] = [];
  for (const [attemptId, list] of Object.entries(applied)) {
    for (const c of list) if (c.skill === skill) pts.push({ at: c.at ?? 0, value: c.after, delta: c.delta, attemptId });
  }
  return pts.sort((a, b) => a.at - b.at || a.value - b.value);
}
