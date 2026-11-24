"use client";

import { Check } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/button";
import { STEPS } from "@/lib/daily-set";
import { useDailyState } from "@/lib/daily-set-store";
import { getLesson } from "@/lib/lessons";

/** Daily Set card on Today (IA 8.1): progress, time estimate, start or continue. */
export function DailySetCard() {
  const { ready, record, streak, xpTotal } = useDailyState();
  if (!ready) return <div className="min-h-[11rem] rounded-panel border border-hairline bg-paper-raised" aria-hidden />;

  const done = Boolean(record?.completedAt);
  const step = record?.step ?? 0;
  const first = xpTotal === 0 && streak.count === 0 && !record;
  const lesson = record ? getLesson(record.lesson) : undefined;

  return (
    <section aria-labelledby="ds-h" className="rounded-panel border-[1.5px] border-ink bg-paper-raised p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 id="ds-h" className="app-scenario">Daily Set</h2>
          <p className="app-small mt-1 text-ink-2">1 Lesson and 3 Drills · about 5 minutes</p>
        </div>
        {done && (
          <span className="app-micro flex shrink-0 items-center gap-1.5 rounded-pill bg-growth-soft px-3 py-1 text-growth">
            <Check size={13} strokeWidth={2.5} aria-hidden /> Complete
          </span>
        )}
      </div>

      <div className="mt-5 grid grid-cols-4 gap-1.5" role="img" aria-label={`${done ? STEPS : step} of ${STEPS} steps complete`}>
        {Array.from({ length: STEPS }).map((_, i) => (
          <div key={i} className={`h-1.5 rounded-full ${i < (done ? STEPS : step) ? "bg-ink" : "bg-hairline-strong"}`} />
        ))}
      </div>

      {first && (
        <p className="app-body mt-5 max-w-[34rem] text-ink-2">
          A short daily practice: one Lesson, then three Drills. Finish it each day to build a Streak.
        </p>
      )}
      {!first && lesson && !done && (
        <p className="app-body mt-5 text-ink-2">Today: {lesson.title}, then three Drills.</p>
      )}
      {done && record?.xp && (
        <p className="app-body mt-5 text-ink-2">
          You earned <span className="tabular font-medium text-ink">{record.xp.total} XP</span> today. A new Daily Set is ready tomorrow.
        </p>
      )}

      <div className="mt-6 flex flex-wrap items-center gap-3">
        {done ? (
          <Button href="/today/set/complete" variant="secondary">See your results</Button>
        ) : (
          <Button href="/today/set" size="lg">{step > 0 ? "Continue Daily Set" : "Start Daily Set"}</Button>
        )}
        {!done && step > 0 && (
          <Link href="/today/set" className="sr-only-text">Resume</Link>
        )}
      </div>
    </section>
  );
}
