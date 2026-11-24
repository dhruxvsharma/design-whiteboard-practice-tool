"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { ArrowRight, Clock, Target } from "lucide-react";
import { useId } from "react";
import { Fill, Spot } from "@/components/app/today/kit";
import { IconTile, Pill, Rise } from "@/components/app/ui";
import { useSprings } from "@/components/surface";
import { useSearchParams } from "next/navigation";
import { useNow } from "@/hooks/use-now";
import { remainingMs, formatClock, useAttempts, useHydrated } from "@/lib/attempt";
import { challenges, getChallenge } from "@/lib/challenges";
import { skillName } from "@/lib/skills";

const tabs = [
  { id: "browse", label: "Browse" },
  { id: "in-progress", label: "In progress" },
  { id: "completed", label: "Completed" },
] as const;

/** Challenge browser (CHL-01) with Browse, In progress and Completed tabs. */
export function ChallengeBrowser() {
  const params = useSearchParams();
  const springs = useSprings();
  const id = useId();
  const tab = tabs.find((t) => t.id === params.get("tab"))?.id ?? "browse";
  const hydrated = useHydrated();
  const now = useNow(tab === "in-progress");
  const all = useAttempts();
  const attempts = Object.values(all).sort((a, b) => b.savedAt - a.savedAt);
  const inProgress = attempts.filter((a) => a.status === "in_progress");
  const completed = attempts.filter((a) => a.status === "submitted");

  return (
    <div>
      <div role="tablist" aria-label="Challenges" className="inline-flex gap-1 rounded-pill border border-hairline bg-paper-sunk p-1">
        {tabs.map((t) => {
          const on = t.id === tab;
          const count = t.id === "in-progress" ? inProgress.length : t.id === "completed" ? completed.length : 0;
          return (
            <Link
              key={t.id}
              role="tab"
              aria-selected={on}
              href={t.id === "browse" ? "/challenges" : `/challenges?tab=${t.id}`}
              replace
              className={`relative rounded-pill px-4 py-2 text-[15px] font-medium transition-colors ${on ? "text-ink" : "text-ink-2 hover:text-ink"}`}
            >
              {on && <motion.span layoutId={`${id}-ctab`} transition={springs.soft} className="absolute inset-0 rounded-pill border border-hairline bg-paper-raised" />}
              <span className="relative">
                {t.label}
                {hydrated && count > 0 && <span className="tabular ml-2 text-ink-2">{count}</span>}
              </span>
            </Link>
          );
        })}
      </div>

      <div className="mt-6" role="tabpanel">
        {tab === "browse" && (
          <ul className="grid gap-4 md:grid-cols-2">
            {challenges.map((c, i) => (
              <li key={c.slug} className="flex">
                <Rise i={i} className="flex flex-1">
                  <Spot href={`/challenges/${c.slug}`} dots="dark" className="group flex flex-1 flex-col p-5">
                    <div className="flex items-center justify-between gap-3">
                      <IconTile size="size-10">
                        <Target size={18} strokeWidth={1.5} aria-hidden />
                      </IconTile>
                      <span className="app-small flex items-center gap-1.5 text-ink-2">
                        <Clock size={14} strokeWidth={1.5} aria-hidden /> {c.minutes} min
                      </span>
                    </div>
                    <p className="app-h mt-4">{c.title}</p>
                    <p className="app-body mt-1 text-ink-2">{c.prompt.split(". ")[0]}.</p>
                    <div className="mt-4 flex flex-wrap gap-1.5">
                      <Pill tone="soft">{c.track}</Pill>
                      <Pill tone="soft">{c.difficulty}</Pill>
                      <Pill tone="soft">Written for {c.targetLevel}</Pill>
                    </div>
                    <p className="app-small mt-3 text-ink-2">{c.skills.map(skillName).join(", ")}</p>
                    <span className="app-small mt-auto flex items-center gap-1.5 pt-4 font-medium">
                      View Challenge <ArrowRight size={15} strokeWidth={1.75} className="nudge-x" aria-hidden />
                    </span>
                  </Spot>
                </Rise>
              </li>
            ))}
          </ul>
        )}

        {tab === "in-progress" &&
          (inProgress.length === 0 ? (
            <Empty text="No Attempts in progress." />
          ) : (
            <ul className="grid gap-3">
              {inProgress.map((a) => {
                const c = getChallenge(a.challengeSlug);
                if (!c) return null;
                return (
                  <li key={a.id}>
                    <Spot href={`/challenges/${c.slug}/attempts/${a.id}?stage=${a.stage}`} className="group block p-5">
                      <p className="app-h">{c.title}</p>
                      <p className="app-small mt-2 text-ink-2">
                        In progress · {a.mode === "interview" ? "Interview mode" : "Practice mode"} · stage {a.stage} of 6
                        {a.startedAt && ` · ${formatClock(remainingMs(a, c, now))} on the clock`}
                      </p>
                      <div className="mt-3 h-1 overflow-hidden rounded-full bg-hairline-strong" aria-hidden>
                        <Fill amount={a.stage / 6} className="rounded-full bg-ink" />
                      </div>
                    </Spot>
                  </li>
                );
              })}
            </ul>
          ))}

        {tab === "completed" &&
          (completed.length === 0 ? (
            <Empty text="No submitted Attempts yet." />
          ) : (
            <ul className="grid gap-3">
              {completed.map((a) => {
                const c = getChallenge(a.challengeSlug);
                if (!c) return null;
                return (
                  <li key={a.id}>
                    <Spot href={`/challenges/${c.slug}/attempts/${a.id}/critique`} className="group block p-5">
                      <p className="app-h">{c.title}</p>
                      <p className="app-small mt-2 text-ink-2">
                        Submitted · {new Date(a.submittedAt ?? a.savedAt).toLocaleDateString()}
                      </p>
                    </Spot>
                  </li>
                );
              })}
            </ul>
          ))}
      </div>
    </div>
  );
}

function Empty({ text }: { text: string }) {
  return (
    <div className="rounded-panel border border-dashed border-hairline-strong p-8">
      <p className="app-body text-ink-2">{text}</p>
      <Link href="/challenges" className="app-body mt-3 inline-block font-medium underline underline-offset-4">
        Browse Challenges
      </Link>
    </div>
  );
}
