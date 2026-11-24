"use client";

import { ContinueRow } from "@/components/app/today/continue-row";
import { DailySetHero } from "@/components/app/today/daily-set-hero";
import { InsightRow } from "@/components/app/today/insight-row";
import { EntranceProvider, Reveal } from "@/components/app/today/kit";
import { QuickActions } from "@/components/app/today/quick-actions";
import { SkillsBoard } from "@/components/app/today/skills-board";
import { RatingTile, StreakTile, XpTile } from "@/components/app/today/stat-tiles";
import { RemindersPanel } from "@/components/app/reminders";
import { useNow } from "@/hooks/use-now";
import { STEPS } from "@/lib/daily-set";
import { useDailyState } from "@/lib/daily-set-store";
import { onboardingStore } from "@/lib/onboarding-store";
import { firstName, greetingFor } from "@/lib/today";

function Skeleton() {
  return (
    <div aria-hidden>
      <div className="h-10 w-72 rounded-input bg-paper-sunk" />
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-[11.5rem] rounded-panel border border-hairline bg-paper-raised" />
        ))}
      </div>
    </div>
  );
}

/**
 * Today (IA 8.1). Blocks in priority order: greeting, reminders, the three
 * numbers that matter (Streak, Rating, XP), the Daily Set beside quick
 * actions, resume and recommendations, Skills, and the latest insight. The
 * goal only changes the order: someone preparing for interviews sees the
 * recommended Challenge before the Daily Set.
 */
export function TodayBody() {
  const { ready, record, streak } = useDailyState();
  const onboarding = onboardingStore.use();
  const now = useNow(false);

  return (
    !ready || !now ? (
      <>
        <h1 className="sr-only-text">Today</h1>
        <Skeleton />
      </>
    ) : (
      <Dashboard
        name={firstName(onboarding.name)}
        interview={onboarding.goal === "interview"}
        now={now}
        step={record?.step ?? 0}
        done={Boolean(record?.completedAt)}
        count={streak.count}
      />
    )
  );
}

function Dashboard({ name, interview, now, step, done, count }: { name: string; interview: boolean; now: number; step: number; done: boolean; count: number }) {
  const when = new Date(now);
  const complete = done ? STEPS : step;
  const status = done
    ? "Today's Daily Set is complete."
    : `Your Daily Set takes about five minutes. ${complete} of ${STEPS} done.`;

  const daily = (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <DailySetHero />
      <QuickActions />
    </div>
  );

  return (
    <EntranceProvider>
      <Reveal order={0}>
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
          <div>
            <h1 className="app-title text-[40px]">
              {greetingFor(when.getHours())}
              {name ? `, ${name}.` : "."}
            </h1>
            <p className="app-body mt-2 text-ink-2">
              {status}
              {count > 0 && <span className="tabular"> {count} day streak.</span>}
            </p>
          </div>
          <p className="app-small text-ink-2">
            {when.toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" })}
          </p>
        </div>
      </Reveal>

      <Reveal order={1} className="mt-6 empty:hidden">
        <RemindersPanel />
      </Reveal>

      <Reveal order={2} className="mt-6">
        <div className="grid gap-4 sm:grid-cols-3">
          <StreakTile />
          <RatingTile />
          <XpTile />
        </div>
      </Reveal>

      {interview ? (
        <>
          <Reveal order={3} className="mt-10">
            <ContinueRow recommendedFirst />
          </Reveal>
          <Reveal order={4} className="mt-10">{daily}</Reveal>
        </>
      ) : (
        <>
          <Reveal order={3} className="mt-10">{daily}</Reveal>
          <Reveal order={4} className="mt-10">
            <ContinueRow />
          </Reveal>
        </>
      )}

      <Reveal order={5} className="mt-10">
        <SkillsBoard />
      </Reveal>
      <Reveal order={6} className="mt-10">
        <InsightRow />
      </Reveal>
    </EntranceProvider>
  );
}
