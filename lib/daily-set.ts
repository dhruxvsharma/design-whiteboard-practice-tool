import { recommendNext } from "@/lib/learn";
import { lessons, type Lesson } from "@/lib/lessons";
import { drills, type Drill } from "@/lib/drills";
import type { SkillSlug } from "@/lib/skills";

/**
 * Daily Set (IA 3, PRD RT-1): one Lesson plus three Drills, about five
 * minutes. It is chosen once per day and saved, so it does not change under
 * the learner mid-day.
 */
export type DailySetRecord = {
  date: string;
  lesson: string;
  drills: string[];
  /** 0 is the Lesson, 1 to 3 are the Drills, 4 means complete */
  step: number;
  startedAt?: number;
  completedAt?: number;
  /** Local date the set was completed on, for the Streak */
  completedDate?: string;
  /** XP the Lesson step earned, taken before its progress resets */
  lessonXp?: number;
  drillResults: Record<string, { responseId: string; optimized: number; gaveUp: number }>;
  xp?: { lesson: number; drills: number; weak: number; total: number };
};

export const STEPS = 4;

function hash(s: string) {
  let h = 0;
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h;
}

/**
 * Choose today's Lesson and Drills. The Lesson is the recommended next one
 * (lowest-rated Skill, first unfinished); with every Lesson done it rotates by
 * date. Drills in the Lesson's Skill come first, then the ones done least
 * recently, up to three.
 */
export function pickDailySet(input: {
  date: string;
  ratings: Partial<Record<SkillSlug, number>>;
  completedLessons: ReadonlySet<string>;
  /** Drill slug to when it was last answered */
  lastDrillAt: Readonly<Record<string, number>>;
}): { lesson: Lesson; drills: Drill[] } {
  const rec = recommendNext(input.ratings, input.completedLessons);
  const lesson = rec?.lesson ?? lessons[hash(input.date) % lessons.length];
  const skill = lesson.skills[0];
  const ordered = [...drills].sort((a, b) => {
    const am = a.skills.includes(skill) ? 0 : 1;
    const bm = b.skills.includes(skill) ? 0 : 1;
    return am - bm || (input.lastDrillAt[a.slug] ?? 0) - (input.lastDrillAt[b.slug] ?? 0);
  });
  return { lesson, drills: ordered.slice(0, 3) };
}
