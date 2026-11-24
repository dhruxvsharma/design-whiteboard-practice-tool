"use client";

import { BookOpen, Check, Play } from "lucide-react";
import { Button } from "@/components/button";
import { Fill } from "@/components/app/today/kit";
import { STEPS, pickDailySet } from "@/lib/daily-set";
import { useDailyState } from "@/lib/daily-set-store";
import { drillStore } from "@/lib/drill-store";
import { getDrill } from "@/lib/drills";
import { useCompletedLessons } from "@/lib/lesson-store";
import { getLesson } from "@/lib/lessons";
import { useRatings } from "@/lib/ratings";
import { skillName } from "@/lib/skills";
import { drillLabel } from "@/lib/today";

type Row = { key: string; kind: "lesson" | "drill"; title: string; meta: string };

/**
 * Daily Set (IA 8.1, RT-1). Same rules as before: Start, Continue, or See your
 * results. Before the set is started it previews what the player will pick,
 * using the same function the player uses.
 */
export function DailySetHero() {
  const { ready, record, streak, xpTotal } = useDailyState();
  const ratings = useRatings();
  const completedLessons = useCompletedLessons();
  const responses = drillStore.use();

  if (!ready) return <div className="min-h-[22rem] rounded-panel border border-hairline bg-paper-raised" aria-hidden />;

  const done = Boolean(record?.completedAt);
  const step = record?.step ?? 0;
  const first = xpTotal === 0 && streak.count === 0 && !record;

  let lesson = record ? getLesson(record.lesson) : undefined;
  let drillList = record ? record.drills.map((s) => getDrill(s)) : [];
  if (!lesson) {
    const lastDrillAt: Record<string, number> = {};
    for (const r of responses) lastDrillAt[r.slug] = Math.max(lastDrillAt[r.slug] ?? 0, r.at);
    const picked = pickDailySet({ date: "preview", ratings: ratings.values, completedLessons, lastDrillAt });
    lesson = picked.lesson;
    drillList = picked.drills;
  }

  const rows: Row[] = [];
  if (lesson) {
    rows.push({
      key: lesson.slug,
      kind: "lesson",
      title: `Lesson: ${lesson.title}`,
      meta: `About ${lesson.minutes} ${lesson.minutes === 1 ? "minute" : "minutes"} · ${skillName(lesson.skills[0])}`,
    });
  }
  for (const d of drillList) {
    if (!d) continue;
    rows.push({ key: d.slug, kind: "drill", title: `Drill: ${drillLabel(d)}`, meta: `${d.minutes} minutes · ${skillName(d.skills[0])}` });
  }
  const complete = done ? STEPS : step;

  return (
    <section aria-labelledby="ds-h" className="rounded-panel border-[1.5px] border-ink bg-paper-raised p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 id="ds-h" className="app-h">Daily Set</h2>
          <p className="app-small mt-1 text-ink-2">1 Lesson and 3 Drills · about 5 minutes</p>
        </div>
        {done ? (
          <span className="app-micro flex shrink-0 items-center gap-1.5 rounded-pill bg-growth-soft px-3 py-1 text-growth">
            <Check size={13} strokeWidth={2.5} aria-hidden /> Complete
          </span>
        ) : (
          <span className="app-small tabular shrink-0 text-ink-2">{complete} of {STEPS} done</span>
        )}
      </div>

      <div className="mt-5 grid grid-cols-4 gap-1.5" role="img" aria-label={`${complete} of ${STEPS} steps complete`}>
        {Array.from({ length: STEPS }).map((_, i) => (
          <div key={i} className="h-1.5 overflow-hidden rounded-full bg-hairline-strong">
            <Fill amount={i < complete ? 1 : 0} delay={0.3 + i * 0.08} className="rounded-full bg-ink" />
          </div>
        ))}
      </div>

      <ol className="mt-5 grid gap-1">
        {rows.map((r, i) => {
          const isDone = done || i < step;
          const current = !done && i === step;
          const Icon = r.kind === "lesson" ? BookOpen : Play;
          return (
            <li
              key={r.key}
              aria-current={current ? "step" : undefined}
              className={`flex items-center gap-3 rounded-input px-2 py-2.5 transition-colors ${current ? "bg-paper-sunk" : ""}`}
            >
              <span
                className={`grid size-10 shrink-0 place-items-center rounded-input transition-colors ${
                  isDone ? "bg-growth-soft text-growth" : current ? "bg-ink text-paper" : "bg-paper-sunk text-ink-2"
                }`}
              >
                {isDone ? <Check size={18} strokeWidth={2.25} aria-hidden /> : <Icon size={17} strokeWidth={1.5} aria-hidden />}
              </span>
              <span className="min-w-0 flex-1">
                <span className={`app-body block truncate font-medium ${isDone ? "text-ink-2" : ""}`}>{r.title}</span>
                <span className="app-small block truncate text-ink-2">{r.meta}</span>
              </span>
              {isDone && <span className="app-micro shrink-0 text-ink-2">Done</span>}
              {current && (
                <span className="app-micro flex shrink-0 items-center gap-1.5 text-ink">
                  <span aria-hidden className="today-halo size-1.5 rounded-full bg-ink" />
                  {step === 0 ? "Start here" : "Up next"}
                </span>
              )}
            </li>
          );
        })}
      </ol>

      {first && (
        <p className="app-small mt-4 max-w-[34rem] text-ink-2">
          One Lesson, then three Drills. Finish it each day to build a Streak.
        </p>
      )}
      {done && record?.xp && (
        <p className="app-body mt-4 text-ink-2">
          You earned <span className="tabular font-medium text-ink">{record.xp.total} XP</span> today. A new Daily Set is ready tomorrow.
        </p>
      )}

      <div className="mt-5 flex flex-wrap items-center gap-3">
        {done ? (
          <Button href="/today/set/complete" variant="secondary">See your results</Button>
        ) : (
          <Button href="/today/set" size="lg">{step > 0 ? "Continue Daily Set" : "Start Daily Set"}</Button>
        )}
      </div>
    </section>
  );
}
