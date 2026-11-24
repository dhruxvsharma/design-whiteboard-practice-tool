"use client";

import Link from "next/link";
import { useHydrated } from "@/lib/attempt";
import { lessonForSkill } from "@/lib/learn";
import { useCompletedLessons } from "@/lib/lesson-store";
import { skillName, type SkillSlug } from "@/lib/skills";

/** The Lesson linked to a Skill: the first unfinished one, else the first. Used wherever a result points to a Lesson. */
export function LessonCard({ skill }: { skill: SkillSlug }) {
  const hydrated = useHydrated();
  const completed = useCompletedLessons();
  const lesson = lessonForSkill(skill, completed);
  if (!hydrated) return <div className="min-h-[7rem] rounded-panel border border-hairline" aria-hidden />;
  if (!lesson) {
    return (
      <div className="rounded-panel border border-dashed border-hairline-strong p-5">
        <p className="app-small text-ink-2">Lesson</p>
        <p className="app-body mt-1 font-medium">{skillName(skill)}</p>
        <p className="app-small mt-2 text-ink-2">No Lesson for this Skill yet.</p>
      </div>
    );
  }
  return (
    <Link href={`/learn/lessons/${lesson.slug}`} className="block rounded-panel border border-hairline bg-paper-raised p-5 lift">
      <p className="app-small text-ink-2">Lesson · about {lesson.minutes} min{completed.has(lesson.slug) ? " · completed" : ""}</p>
      <p className="app-body mt-1 font-medium">{lesson.title}</p>
      <p className="app-small mt-2 text-ink-2">{lesson.concept}</p>
    </Link>
  );
}
