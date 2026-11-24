import type { Lesson } from "@/lib/lessons";
import type { LessonProgress } from "@/lib/lesson-store";
import { skills, type SkillSlug } from "@/lib/skills";

/**
 * XP (IA 3, PRD RT-4): points for reasoning, not for finishing. A Daily Set
 * pays out for how well the Lesson step landed, whether each Drill states both
 * what was optimized for and what was given up, and practicing your weakest
 * Skill. Calibration XP needs results and arrives with them.
 */
export const XP_RULES = [
  "Lesson: points for the apply step, more when your answer matches the scenario.",
  "Drill: more when you name both what you optimized for and what you gave up.",
  "Weak Skill: a bonus when the Lesson is in your lowest-rated Skill.",
] as const;

export const DRILL_XP = { expressed: 4, tapOnly: 1 } as const;
export const WEAK_SKILL_BONUS = 5;

export function lessonXp(lesson: Lesson, p: LessonProgress | undefined): number {
  if (!p) return 0;
  const a = lesson.apply;
  if (a.kind === "sort") {
    if (!p.checked || !p.placed) return 0;
    return a.items.filter((i) => p.placed?.[i.id] === i.bucket).length * 2;
  }
  if (a.kind === "pick") {
    if (p.picked === undefined) return 0;
    return a.options.find((o) => o.id === p.picked)?.best ? 10 : 2;
  }
  if (!p.checked) return 0;
  return p.value === a.answer ? 10 : 3;
}

export function drillXp(optimizedCount: number, gaveUpCount: number): number {
  return optimizedCount > 0 && gaveUpCount > 0 ? DRILL_XP.expressed : DRILL_XP.tapOnly;
}

/** The lowest-rated Skill, or null before any Skill has been rated. */
export function weakestSkill(ratings: Partial<Record<SkillSlug, number>>): SkillSlug | null {
  if (Object.keys(ratings).length === 0) return null;
  return skills.reduce((a, b) => ((ratings[b.slug] ?? 500) < (ratings[a.slug] ?? 500) ? b : a)).slug;
}

export function weakSkillBonus(lesson: Lesson, ratings: Partial<Record<SkillSlug, number>>): number {
  return weakestSkill(ratings) === lesson.skills[0] ? WEAK_SKILL_BONUS : 0;
}
