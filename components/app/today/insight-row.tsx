"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Spot } from "@/components/app/today/kit";
import { WeeklySummary } from "@/components/app/progress-widgets";
import { useHydrated } from "@/lib/attempt";
import { useSavedCards } from "@/lib/decision-cards-store";
import { buildProfile, insight, MIN_PROFILE_DECISIONS } from "@/lib/profile";

/** The latest Decision Profile insight (IA 8.1 block 6) beside this week's counts. */
export function InsightRow() {
  const hydrated = useHydrated();
  const cards = useSavedCards();
  if (!hydrated) return null;
  const profile = buildProfile(cards);
  const text = insight(profile);
  const missing = Math.max(1, MIN_PROFILE_DECISIONS - profile.decisions);

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Spot href="/progress/decisions" className="group flex flex-col p-5">
        <h2 className="app-small font-medium text-ink-2">Decision Profile</h2>
        <p className={`app-body mt-2 ${text ? "" : "text-ink-2"}`}>
          {text ??
            (cards.length === 0
              ? "Your tendencies appear once you have saved a few decisions."
              : `Save ${missing} more ${missing === 1 ? "decision" : "decisions"} with tradeoff chips to see your tendencies.`)}
        </p>
        <span className="app-small mt-auto flex items-center gap-1.5 pt-4 font-medium">
          See your Decision Profile <ArrowRight size={15} strokeWidth={1.75} className="nudge-x" aria-hidden />
        </span>
      </Spot>
      <div className="flex flex-col">
        <WeeklySummary />
        <Link href="/progress/history" className="app-small group mt-3 inline-flex items-center gap-1.5 self-start font-medium underline underline-offset-4">
          History <ArrowRight size={14} strokeWidth={1.75} className="nudge-x" aria-hidden />
        </Link>
      </div>
    </div>
  );
}
