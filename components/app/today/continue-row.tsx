"use client";

import { ArrowRight, BookOpen, PenTool } from "lucide-react";
import { Fill, Spot } from "@/components/app/today/kit";
import { useAttempts, useHydrated } from "@/lib/attempt";
import { getChallenge } from "@/lib/challenges";
import { recommendChallenge } from "@/lib/learn";
import { lessonStore } from "@/lib/lesson-store";
import { getLesson } from "@/lib/lessons";
import { useRatings } from "@/lib/ratings";

type Item = {
  key: string;
  href: string;
  kind: "Challenge" | "Lesson";
  tag: "Resume" | "Recommended";
  title: string;
  meta: string;
  note?: string;
  progress?: number;
  cta: string;
};

/**
 * Resume and Recommended Challenge (IA 8.1) as one row. Same sources and rules
 * as before: the newest unfinished Attempt, the newest unfinished Lesson, and
 * the Challenge chosen from the lowest-rated Skill. With the interview goal the
 * recommendation leads.
 */
export function ContinueRow({ recommendedFirst = false }: { recommendedFirst?: boolean }) {
  const hydrated = useHydrated();
  const all = useAttempts();
  const progress = lessonStore.use();
  const ratings = useRatings();
  if (!hydrated) return null;

  const attempt = Object.values(all)
    .filter((x) => x.status === "in_progress")
    .sort((x, y) => y.savedAt - x.savedAt)[0];
  const c = attempt && getChallenge(attempt.challengeSlug);
  const lessonEntry = Object.entries(progress)
    .filter(([, p]) => p.screen > 0 && p.screen < 4)
    .sort(([, a], [, b]) => b.startedAt - a.startedAt)[0];
  const lesson = lessonEntry && getLesson(lessonEntry[0]);
  const done = new Set(Object.values(all).filter((a) => a.status === "submitted").map((a) => a.challengeSlug));
  const rec = recommendChallenge(ratings.values, done);

  const resume: Item[] = [];
  if (attempt && c) {
    resume.push({
      key: `a-${attempt.id}`,
      href: `/challenges/${c.slug}/attempts/${attempt.id}?stage=${attempt.stage}`,
      kind: "Challenge",
      tag: "Resume",
      title: c.title,
      meta: `${attempt.mode === "interview" ? "Interview mode" : "Practice mode"} · stage ${attempt.stage} of 6`,
      progress: attempt.stage / 6,
      cta: "Continue",
    });
  }
  if (lesson && lessonEntry) {
    resume.push({
      key: `l-${lesson.slug}`,
      href: `/learn/lessons/${lesson.slug}`,
      kind: "Lesson",
      tag: "Resume",
      title: lesson.title,
      meta: `Screen ${lessonEntry[1].screen + 1} of 5`,
      progress: (lessonEntry[1].screen + 1) / 5,
      cta: "Continue",
    });
  }
  const recommended: Item[] = rec
    ? [
        {
          key: `r-${rec.challenge.slug}`,
          href: `/challenges/${rec.challenge.slug}`,
          kind: "Challenge",
          tag: "Recommended",
          title: rec.challenge.title,
          meta: `${rec.challenge.minutes} min · ${rec.challenge.difficulty}`,
          note: rec.reason,
          cta: "Start Challenge",
        },
      ]
    : [];
  const items = recommendedFirst ? [...recommended, ...resume] : [...resume, ...recommended];
  if (items.length === 0) return null;

  const heading = resume.length > 0 ? "Pick up where you left off" : "Recommended Challenge";
  const cols = items.length === 1 ? "" : items.length === 2 ? "sm:grid-cols-2" : "sm:grid-cols-2 lg:grid-cols-3";

  return (
    <section aria-labelledby="cont-h">
      <h2 id="cont-h" className="app-h">{heading}</h2>
      <ul className={`focus-row mt-3 grid gap-4 ${cols}`}>
        {items.map((it, i) => {
          const Icon = it.kind === "Lesson" ? BookOpen : PenTool;
          return (
            <li key={it.key} className="focus-item flex min-w-0">
              <Spot href={it.href} dots="dark" className="group flex flex-1 flex-col p-5">
                <div className="flex items-center justify-between gap-3">
                  <span className="app-small flex items-center gap-2 text-ink-2">
                    <Icon size={16} strokeWidth={1.5} aria-hidden /> {it.kind}
                  </span>
                  <span
                    className={`app-micro rounded-pill px-2.5 py-0.5 ${it.tag === "Resume" ? "bg-ink text-paper" : "border border-hairline-strong text-ink-2"}`}
                  >
                    {it.tag}
                  </span>
                </div>
                <p className="app-body mt-3 font-medium">{it.title}</p>
                <p className="app-small mt-1 text-ink-2">{it.meta}</p>
                {it.note && <p className="app-small mt-2 text-ink-2">{it.note}</p>}
                {it.progress !== undefined && (
                  <div className="mt-3 h-1 overflow-hidden rounded-full bg-hairline-strong" aria-hidden>
                    <Fill amount={it.progress} delay={0.3 + i * 0.08} className="rounded-full bg-ink" />
                  </div>
                )}
                <span className="app-small mt-auto flex items-center gap-1.5 pt-4 font-medium">
                  {it.cta}
                  <ArrowRight size={15} strokeWidth={1.75} className="nudge-x" aria-hidden />
                </span>
              </Spot>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
