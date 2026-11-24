"use client";

import { useMemo } from "react";
import { useAttempts } from "@/lib/attempt";
import { getChallenge } from "@/lib/challenges";
import { drillStore } from "@/lib/drill-store";
import { lessonStore } from "@/lib/lesson-store";
import { getLesson } from "@/lib/lessons";
import { lastPracticed } from "@/lib/notifications";
import { useRatings } from "@/lib/ratings";
import type { SkillSlug } from "@/lib/skills";

/** When each Skill was last practiced: Attempts, Drills, completed Lessons and Rating changes. */
export function useLastPracticed(): Partial<Record<SkillSlug, number>> {
  const attempts = useAttempts();
  const drills = drillStore.use();
  const lessons = lessonStore.use();
  const ratings = useRatings();
  return useMemo(() => {
    const events: { skills: SkillSlug[]; at: number }[] = [];
    for (const a of Object.values(attempts)) {
      const c = getChallenge(a.challengeSlug);
      if (c && a.status === "submitted") events.push({ skills: c.skills, at: a.submittedAt ?? a.savedAt });
    }
    for (const d of drills) events.push({ skills: d.skills, at: d.at });
    for (const [slug, p] of Object.entries(lessons)) {
      const l = getLesson(slug);
      if (l && p.completedAt) events.push({ skills: l.skills, at: p.completedAt });
    }
    for (const list of Object.values(ratings.applied)) {
      for (const c of list) if (c.at) events.push({ skills: [c.skill], at: c.at });
    }
    return lastPracticed(events);
  }, [attempts, drills, lessons, ratings]);
}
