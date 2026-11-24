"use client";

import { Check, Flame } from "lucide-react";
import Link from "next/link";
import { useDailyState } from "@/lib/daily-set-store";
import { STEPS } from "@/lib/daily-set";

/** Streak indicator (IA 6.1): the count and today's Daily Set progress. Taps through to Today. */
export function StreakChip({ compact = false }: { compact?: boolean }) {
  const { ready, record, streak } = useDailyState();
  if (!ready) return <div className="h-12" aria-hidden />;

  const progress = streak.doneToday
    ? "Daily Set complete"
    : record && record.step > 0
      ? `Daily Set ${record.step} of ${STEPS}`
      : "Daily Set not started";
  const label = streak.count > 0 ? `${streak.count}-day streak` : "No streak yet";

  return (
    <Link
      href="/today"
      aria-label={`${label}. ${progress}.${streak.freezes > 0 ? ` ${streak.freezes} freeze${streak.freezes === 1 ? "" : "s"} available.` : ""}`}
      className={`flex items-center gap-3 rounded-input transition-colors hover:bg-paper-sunk ${compact ? "px-2 py-1.5" : "px-3 py-2.5"}`}
    >
      <span className={`grid size-9 shrink-0 place-items-center rounded-full ${streak.count > 0 ? "bg-ink text-paper" : "bg-paper-sunk text-ink-2"}`}>
        <Flame size={18} strokeWidth={1.5} aria-hidden />
      </span>
      <span className="min-w-0">
        <span className="app-body block font-medium leading-tight">{label}</span>
        <span className="app-small flex items-center gap-1.5 leading-tight text-ink-2">
          {streak.doneToday && <Check size={13} strokeWidth={2.5} aria-hidden />}
          {progress}
          {streak.freezes > 0 && <span> · {streak.freezes} {streak.freezes === 1 ? "freeze" : "freezes"}</span>}
        </span>
      </span>
    </Link>
  );
}
