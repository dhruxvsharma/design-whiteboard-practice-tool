"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Sparkline } from "@/components/app/sparkline";
import { Spot } from "@/components/app/today/kit";
import { useHydrated } from "@/lib/attempt";
import { usePrefs } from "@/lib/notifications-store";
import { useLastPracticed } from "@/lib/practice-data";
import { useRatings } from "@/lib/ratings";
import { skillHistory, START_RATING } from "@/lib/ratings-calc";
import { ratingSummary } from "@/lib/today";
import { useNow } from "@/hooks/use-now";

const DAY = 86_400_000;

/** All 8 Skills at a glance: Rating, trend, and a way straight into practice. */
export function SkillsBoard() {
  const hydrated = useHydrated();
  const ratings = useRatings();
  const last = useLastPracticed();
  const prefs = usePrefs();
  const now = useNow(false);
  if (!hydrated || !now) return null;

  const s = ratingSummary(ratings.values);
  const cutoff = now - prefs.fadingSkill.afterDays * DAY;

  return (
    <section aria-labelledby="sk-h">
      <div className="flex items-baseline justify-between gap-4">
        <h2 id="sk-h" className="app-h">Skills</h2>
        <Link href="/progress/skills" className="app-small group inline-flex items-center gap-1 font-medium underline underline-offset-4">
          All Skills <ArrowRight size={14} strokeWidth={1.75} className="nudge-x" aria-hidden />
        </Link>
      </div>
      <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {s.list.map((x) => {
          const hist = skillHistory(ratings.applied, x.slug);
          const lastAt = last[x.slug];
          const fading = lastAt !== undefined && lastAt < cutoff;
          const lowest = x.slug === s.lowest;
          const delta = x.value - START_RATING;
          return (
            <li key={x.slug}>
              <Spot href={`/learn/skills/${x.slug}`} className="group flex h-full flex-col p-4" aria-label={`${x.name}, Rating ${x.value}. Practice this Skill.`}>
                <div className="flex items-start justify-between gap-2">
                  <p className="app-small font-medium leading-snug">{x.name}</p>
                  {(lowest || fading) && (
                    <span className="app-micro shrink-0 rounded-pill border border-hairline-strong px-2 py-0.5 text-ink-2">
                      {lowest ? "Lowest" : "Fading"}
                    </span>
                  )}
                </div>
                <div className="mt-3 flex items-end justify-between gap-2">
                  <p className="flex items-baseline gap-1.5">
                    <span className="tabular text-[26px] font-semibold leading-none">{x.value}</span>
                    {ratings.values[x.slug] !== undefined && delta !== 0 && (
                      <span className="app-micro tabular text-ink-2">{delta > 0 ? `+${delta}` : `−${Math.abs(delta)}`}</span>
                    )}
                  </p>
                  {hist.length > 0 && <Sparkline values={[START_RATING, ...hist.map((h) => h.value)]} width={64} height={24} />}
                </div>
                <span className="app-small mt-3 flex items-center gap-1 text-ink-2 transition-colors group-hover:text-ink">
                  Practice
                  <ArrowRight size={14} strokeWidth={1.75} className="nudge-x" aria-hidden />
                </span>
              </Spot>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
