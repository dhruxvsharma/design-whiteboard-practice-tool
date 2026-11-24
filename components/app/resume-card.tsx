"use client";

import Link from "next/link";
import { useAttempts, useHydrated } from "@/lib/attempt";
import { getChallenge } from "@/lib/challenges";
import { recommendChallenge } from "@/lib/learn";
import { lessonStore } from "@/lib/lesson-store";
import { getLesson } from "@/lib/lessons";
import { useRatings } from "@/lib/ratings";

/** Resume (IA: Today). Unfinished Attempt and Lesson, hidden when there is neither. */
export function ResumeCard() {
  const hydrated = useHydrated();
  const all = useAttempts();
  const progress = lessonStore.use();

  const attempt = Object.values(all)
    .filter((x) => x.status === "in_progress")
    .sort((x, y) => y.savedAt - x.savedAt)[0];
  const c = attempt && getChallenge(attempt.challengeSlug);

  const lessonEntry = Object.entries(progress)
    .filter(([, p]) => p.screen > 0 && p.screen < 4)
    .sort(([, a], [, b]) => b.startedAt - a.startedAt)[0];
  const lesson = lessonEntry && getLesson(lessonEntry[0]);

  if (!hydrated || (!(attempt && c) && !lesson)) return null;

  const cls = "mt-3 block rounded-panel border border-hairline-strong bg-paper-raised p-5 lift";
  return (
    <section aria-labelledby="resume-h" className="mt-10">
      <h2 id="resume-h" className="app-h">Resume</h2>
      {attempt && c && (
        <Link href={`/challenges/${c.slug}/attempts/${attempt.id}?stage=${attempt.stage}`} className={cls}>
          <p className="app-body font-medium">{c.title}</p>
          <p className="app-small mt-1 text-ink-2">
            Challenge · {attempt.mode === "interview" ? "Interview mode" : "Practice mode"} · stage {attempt.stage} of 6
          </p>
        </Link>
      )}
      {lesson && lessonEntry && (
        <Link href={`/learn/lessons/${lesson.slug}`} className={cls}>
          <p className="app-body font-medium">{lesson.title}</p>
          <p className="app-small mt-1 text-ink-2">Lesson · screen {lessonEntry[1].screen + 1} of 5</p>
        </Link>
      )}
    </section>
  );
}

/** Recommended Challenge (IA Today): one not yet submitted, in the lowest-rated Skill, with the reason. */
export function RecommendedChallenge({ first = false }: { first?: boolean }) {
  const hydrated = useHydrated();
  const ratings = useRatings();
  const attempts = useAttempts();
  if (!hydrated) return null;
  const done = new Set(Object.values(attempts).filter((a) => a.status === "submitted").map((a) => a.challengeSlug));
  const rec = recommendChallenge(ratings.values, done);
  if (!rec) return null;
  return (
    <section aria-labelledby="rec-h" className={first ? "" : "mt-10"}>
      <h2 id="rec-h" className="app-h">Recommended Challenge</h2>
      <Link href={`/challenges/${rec.challenge.slug}`} className="mt-3 block rounded-panel border border-hairline bg-paper-raised p-5 lift">
        <p className="app-small text-ink-2">Challenge · {rec.challenge.minutes} min · {rec.challenge.difficulty}</p>
        <p className="app-body mt-1 font-medium">{rec.challenge.title}</p>
        <p className="app-small mt-2 text-ink-2">{rec.reason}</p>
      </Link>
    </section>
  );
}
