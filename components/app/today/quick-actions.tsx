"use client";

import { Library, NotebookPen, Target, Zap, ArrowUpRight } from "lucide-react";
import { Spot } from "@/components/app/today/kit";
import { IconTile } from "@/components/app/ui";
import { useAttempts, useHydrated } from "@/lib/attempt";
import { useDailyState } from "@/lib/daily-set-store";
import { drillStore } from "@/lib/drill-store";
import { drills } from "@/lib/drills";
import { recommendChallenge } from "@/lib/learn";
import { useRatings } from "@/lib/ratings";
import { drillLabel, pickQuickDrill } from "@/lib/today";

type Action = { href: string; label: string; hint: string; Icon: typeof Zap };

/** Quick actions: the fastest way into practice from Today. Every destination already exists. */
export function QuickActions() {
  const hydrated = useHydrated();
  const ratings = useRatings();
  const attempts = useAttempts();
  const { record } = useDailyState();
  const responses = drillStore.use();
  if (!hydrated) return <div className="min-h-[22rem] rounded-panel border border-hairline bg-paper-raised" aria-hidden />;

  const lastDrillAt: Record<string, number> = {};
  for (const r of responses) lastDrillAt[r.slug] = Math.max(lastDrillAt[r.slug] ?? 0, r.at);
  const quick = pickQuickDrill({ drills, ratings: ratings.values, lastDrillAt, exclude: record?.drills });
  const done = new Set(Object.values(attempts).filter((a) => a.status === "submitted").map((a) => a.challengeSlug));
  const rec = recommendChallenge(ratings.values, done);

  const actions: Action[] = [];
  if (quick) actions.push({ href: `/learn/drills/${quick.slug}`, label: "Quick Drill", hint: `${drillLabel(quick)} · ${quick.minutes} min`, Icon: Zap });
  actions.push({
    href: rec ? `/challenges/${rec.challenge.slug}` : "/challenges",
    label: "Start Challenge",
    hint: rec ? `${rec.challenge.title} · ${rec.challenge.minutes} min` : "Browse all Challenges",
    Icon: Target,
  });
  actions.push({ href: "/progress/journal/new", label: "Log a decision", hint: "Write down a real call to revisit later", Icon: NotebookPen });
  actions.push({ href: "/learn", label: "Browse Lessons and Drills", hint: "Your Skill path", Icon: Library });

  return (
    <section aria-labelledby="qa-h" className="flex flex-col">
      <h2 id="qa-h" className="app-h">Quick actions</h2>
      <ul className="mt-3 grid flex-1 gap-3">
        {actions.map(({ href, label, hint, Icon }) => (
          <li key={label} className="flex min-w-0">
            <Spot href={href} className="group flex min-w-0 flex-1 items-center gap-3 p-4">
              <IconTile size="size-10">
                <Icon size={18} strokeWidth={1.5} aria-hidden />
              </IconTile>
              <span className="min-w-0 flex-1">
                <span className="app-body block font-medium">{label}</span>
                <span className="app-small block truncate text-ink-2">{hint}</span>
              </span>
              <ArrowUpRight size={18} strokeWidth={1.5} className="nudge shrink-0 text-ink-3 group-hover:text-ink" aria-hidden />
            </Spot>
          </li>
        ))}
      </ul>
    </section>
  );
}
