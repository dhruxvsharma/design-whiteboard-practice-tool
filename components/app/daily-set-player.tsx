"use client";

import { motion } from "motion/react";
import { X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { DrillPlayer } from "@/components/app/drill-player";
import { LessonPlayer } from "@/components/app/lesson-player";
import { useSprings } from "@/components/surface";
import { pickDailySet, STEPS, type DailySetRecord } from "@/lib/daily-set";
import { dailyStore, useDailyState } from "@/lib/daily-set-store";
import { drillStore } from "@/lib/drill-store";
import { getDrill } from "@/lib/drills";
import { useCompletedLessons } from "@/lib/lesson-store";
import { getLesson } from "@/lib/lessons";
import { useRatings } from "@/lib/ratings";
import { localDate } from "@/lib/streak";
import { drillXp, weakSkillBonus } from "@/lib/xp";
import { lessonXp } from "@/lib/xp";
import type { LessonProgress } from "@/lib/lesson-store";

/**
 * Daily Set player (TDY-02, immersive): the Lesson, then three Drills, in one
 * sequence with a single progress bar. Each step reuses its normal player.
 * The step is saved, so a reload resumes at the same step.
 */
export function DailySetPlayer() {
  const { ready, date, record } = useDailyState();
  const router = useRouter();
  const springs = useSprings();
  const ratings = useRatings();
  const completedLessons = useCompletedLessons();
  const responses = drillStore.use();

  // Choose today's set once, then keep it for the day.
  useEffect(() => {
    if (!ready || record) return;
    const lastDrillAt: Record<string, number> = {};
    for (const r of responses) lastDrillAt[r.slug] = Math.max(lastDrillAt[r.slug] ?? 0, r.at);
    const picked = pickDailySet({ date, ratings: ratings.values, completedLessons, lastDrillAt });
    dailyStore.set((all) =>
      all[date]
        ? all
        : {
            ...all,
            [date]: {
              date,
              lesson: picked.lesson.slug,
              drills: picked.drills.map((d) => d.slug),
              step: 0,
              startedAt: Date.now(),
              drillResults: {},
            },
          },
    );
  }, [ready, record, date, ratings.values, completedLessons, responses]);

  // A finished set goes to its results.
  useEffect(() => {
    if (record?.completedAt) router.replace("/today/set/complete");
  }, [record?.completedAt, router]);

  if (!ready || !record || record.completedAt) {
    return <p className="app-body p-10 text-ink-2" role="status">Preparing your Daily Set</p>;
  }

  const lesson = getLesson(record.lesson);
  const step = record.step;

  function patch(p: Partial<DailySetRecord>) {
    dailyStore.set((all) => ({ ...all, [date]: { ...all[date], ...p } }));
  }

  function afterLesson(progress: LessonProgress) {
    patch({ lessonXp: lessonXp(lesson!, progress), step: 1 });
  }

  function afterDrill(i: number) {
    const next = i + 2; // the step after this Drill
    if (next < STEPS) {
      patch({ step: next });
      return;
    }
    const cur = dailyStore.get()[date];
    const drillsXp = Object.values(cur.drillResults).reduce((n, r) => n + drillXp(r.optimized, r.gaveUp), 0);
    const lx = cur.lessonXp ?? 0;
    const weak = lesson ? weakSkillBonus(lesson, ratings.values) : 0;
    patch({
      step: STEPS,
      completedAt: Date.now(),
      completedDate: localDate(Date.now()),
      xp: { lesson: lx, drills: drillsXp, weak, total: lx + drillsXp + weak },
    });
  }

  const labels = ["Lesson", "Drill 1 of 3", "Drill 2 of 3", "Drill 3 of 3"];
  const drillSlug = step >= 1 && step <= 3 ? record.drills[step - 1] : undefined;
  const drill = drillSlug ? getDrill(drillSlug) : undefined;

  return (
    <div className="min-h-svh bg-paper">
      <div className="mx-auto flex h-[4.5rem] max-w-[35rem] items-center gap-3 px-4">
        <Link
          href="/today"
          aria-label="Leave the Daily Set. Your place is saved."
          className="grid size-11 shrink-0 place-items-center rounded-full text-ink-2 hover:bg-paper-sunk hover:text-ink"
        >
          <X size={22} strokeWidth={1.5} aria-hidden />
        </Link>
        <div className="flex-1">
          <div
            className="grid grid-cols-4 gap-1.5"
            role="progressbar"
            aria-label="Daily Set progress"
            aria-valuemin={1}
            aria-valuemax={STEPS}
            aria-valuenow={step + 1}
            aria-valuetext={`Step ${step + 1} of ${STEPS}: ${labels[step]}`}
          >
            {Array.from({ length: STEPS }).map((_, i) => (
              <div key={i} className="h-2 overflow-hidden rounded-full bg-hairline-strong">
                <motion.div
                  className="h-full origin-left rounded-full bg-ink"
                  initial={false}
                  animate={{ scaleX: i <= step ? 1 : 0 }}
                  transition={springs.soft}
                />
              </div>
            ))}
          </div>
          <p className="app-small mt-1.5 text-ink-2">Daily Set · {labels[step]}</p>
        </div>
      </div>

      {step === 0 && lesson && (
        <LessonPlayer key="lesson" lesson={lesson} embedded completeLabel="Continue to Drill 1" onComplete={afterLesson} />
      )}
      {drill && drillSlug && (
        <DrillPlayer
          key={drillSlug}
          drill={drill}
          nextSlug=""
          embedded
          completeLabel={step === 3 ? "See your results" : `Continue to Drill ${step + 1}`}
          onCommit={(r) =>
            dailyStore.set((all) => ({
              ...all,
              [date]: { ...all[date], drillResults: { ...all[date].drillResults, [drillSlug]: r } },
            }))
          }
          onComplete={() => afterDrill(step - 1)}
        />
      )}
    </div>
  );
}
