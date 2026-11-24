"use client";

import Link from "next/link";
import { Button } from "@/components/button";
import { useAttempts } from "@/lib/attempt";
import { useDailyState } from "@/lib/daily-set-store";
import { FREEZE_EVERY } from "@/lib/streak";
import { recommendChallenge } from "@/lib/learn";
import { useRatings } from "@/lib/ratings";
import { XP_RULES } from "@/lib/xp";
import { getLesson } from "@/lib/lessons";

/** Daily Set complete (TDY-03): XP earned, the Streak update and the next suggestion. */
export function DailySetComplete() {
  const { ready, record, streak, xpTotal } = useDailyState();
  const attempts = useAttempts();
  const ratings = useRatings();
  if (!ready) return null;

  if (!record?.completedAt || !record.xp) {
    return (
      <div className="max-w-[36rem]">
        <h1 className="app-title">Your Daily Set is not finished</h1>
        <p className="app-body mt-3 text-ink-2">Finish the Lesson and three Drills to see your results.</p>
        <div className="mt-6"><Button href="/today/set">{record && record.step > 0 ? "Continue Daily Set" : "Start Daily Set"}</Button></div>
      </div>
    );
  }

  const xp = record.xp;
  const lesson = getLesson(record.lesson);
  const done = new Set(Object.values(attempts).filter((a) => a.status === "submitted").map((a) => a.challengeSlug));
  const next = recommendChallenge(ratings.values, done);
  const earnedFreeze = streak.count > 0 && streak.count % FREEZE_EVERY === 0;
  const lastFrozen = streak.frozen[streak.frozen.length - 1];

  const rows: { label: string; note: string; n: number }[] = [
    { label: "Lesson", note: lesson ? lesson.title : "Apply step", n: xp.lesson },
    { label: "Drills", note: "Three Drills, more when you name both sides of each tradeoff", n: xp.drills },
    ...(xp.weak > 0 ? [{ label: "Weak Skill bonus", note: "The Lesson was in your lowest-rated Skill", n: xp.weak }] : []),
  ];

  return (
    <div className="max-w-[40rem]">
      <p className="app-small text-ink-2">Daily Set</p>
      <h1 className="app-title mt-1">Daily Set complete</h1>

      <section className="mt-8 rounded-panel border-[1.5px] border-ink bg-paper-raised p-6" aria-labelledby="dc-xp">
        <h2 id="dc-xp" className="app-small text-ink-2">XP earned today</h2>
        <p className="tabular mt-1 font-serif text-[56px] leading-none">+{xp.total}</p>
        <ul className="mt-5 divide-y divide-hairline">
          {rows.map((r) => (
            <li key={r.label} className="flex items-baseline justify-between gap-4 py-2.5">
              <span className="app-body">
                {r.label}
                <span className="app-small block text-ink-2">{r.note}</span>
              </span>
              <span className="app-body tabular font-medium">+{r.n}</span>
            </li>
          ))}
        </ul>
        <p className="app-small tabular mt-3 text-ink-2">{xpTotal} XP in total</p>
        <details className="mt-4">
          <summary className="app-small cursor-pointer font-medium">How XP works</summary>
          <p className="app-small mt-2 text-ink-2">XP rewards reasoning, not finishing.</p>
          <ul className="app-small mt-2 grid list-disc gap-1 pl-5 text-ink-2">
            {XP_RULES.map((r) => <li key={r}>{r}</li>)}
          </ul>
        </details>
      </section>

      <section className="mt-8" aria-labelledby="dc-streak">
        <h2 id="dc-streak" className="app-h">Streak</h2>
        <p className="app-body mt-2">
          <span className="tabular font-semibold">{streak.count}-day streak.</span>{" "}
          {streak.count === 1 ? "It starts today. Come back tomorrow to extend it." : "Come back tomorrow to keep it going."}
        </p>
        {earnedFreeze && (
          <p className="app-small mt-2 text-ink-2">You earned a freeze. It keeps your streak alive if you miss a day.</p>
        )}
        <p className="app-small mt-2 text-ink-2">
          {streak.freezes > 0
            ? `You have ${streak.freezes} ${streak.freezes === 1 ? "freeze" : "freezes"}.`
            : `You earn a freeze for every ${FREEZE_EVERY} days of streak.`}
          {lastFrozen ? ` A freeze kept your streak alive on ${new Date(lastFrozen + "T12:00:00").toLocaleDateString()}.` : ""}
        </p>
      </section>

      <section className="mt-10" aria-labelledby="dc-next">
        <h2 id="dc-next" className="app-h">Next</h2>
        {next ? (
          <Link href={`/challenges/${next.challenge.slug}`} className="mt-4 block rounded-panel border border-hairline bg-paper-raised p-5 lift">
            <p className="app-small text-ink-2">Challenge · {next.challenge.minutes} min</p>
            <p className="app-body mt-1 font-medium">{next.challenge.title}</p>
            <p className="app-small mt-2 text-ink-2">{next.reason}</p>
          </Link>
        ) : (
          <p className="app-body mt-3 text-ink-2">You have submitted every Challenge. Look back at how your decisions are changing.</p>
        )}
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Button href="/today" size="lg">Back to Today</Button>
          <Button href="/progress" variant="text" size="lg">See your Progress</Button>
        </div>
      </section>
    </div>
  );
}
