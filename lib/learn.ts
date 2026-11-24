import { challenges, type Challenge } from "@/lib/challenges";
import { lessons, primarySkill, type Lesson } from "@/lib/lessons";
import { skills, skillName, type SkillSlug } from "@/lib/skills";
import { START_RATING } from "@/lib/ratings-calc";

/**
 * Recommended next Lesson (PRD LE-5, IA Today and Learn): the first unfinished
 * Lesson in the Skill with the lowest Rating, with the reason shown. Skills in
 * path order break ties. When every Lesson is done, nothing is recommended.
 */
export function recommendNext(
  ratings: Partial<Record<SkillSlug, number>>,
  completed: ReadonlySet<string>,
): { lesson: Lesson; skill: SkillSlug; reason: string } | null {
  const candidates = skills
    .map((s) => ({
      skill: s.slug,
      rating: ratings[s.slug] ?? START_RATING,
      rated: ratings[s.slug] !== undefined,
      next: lessons.find((l) => primarySkill(l) === s.slug && !completed.has(l.slug)),
    }))
    .filter((c): c is typeof c & { next: Lesson } => Boolean(c.next));
  if (candidates.length === 0) return null;

  const best = candidates.reduce((a, b) => (b.rating < a.rating ? b : a));
  const anyRated = Object.keys(ratings).length > 0;
  return {
    lesson: best.next,
    skill: best.skill,
    reason: anyRated && best.rated
      ? `Your lowest Rating is ${skillName(best.skill)} (${best.rating}).`
      : anyRated
        ? `You have not been rated in ${skillName(best.skill)} yet.`
        : "A good place to start.",
  };
}

/** The Lesson to link for a Skill: the first unfinished one, else the first. */
export function lessonForSkill(skill: SkillSlug, completed: ReadonlySet<string>): Lesson | undefined {
  const all = lessons.filter((l) => l.skills.includes(skill));
  return all.find((l) => !completed.has(l.slug)) ?? all[0];
}

/**
 * Recommended Challenge (IA Today): one the learner has not submitted, in the
 * lowest-rated Skill when there is one. Null when every Challenge is done.
 */
export function recommendChallenge(
  ratings: Partial<Record<SkillSlug, number>>,
  done: ReadonlySet<string>,
): { challenge: Challenge; reason: string } | null {
  const open = challenges.filter((c) => !done.has(c.slug));
  if (open.length === 0) return null;
  const rated = Object.keys(ratings).length > 0;
  if (rated) {
    const order = [...skills].sort((a, b) => (ratings[a.slug] ?? START_RATING) - (ratings[b.slug] ?? START_RATING));
    for (const s of order) {
      const hit = open.find((c) => c.skills.includes(s.slug));
      if (hit) return { challenge: hit, reason: `It tests ${skillName(s.slug)}, your lowest-rated Skill with a Challenge.` };
    }
  }
  return { challenge: open[0], reason: "A full round, start to finish." };
}
