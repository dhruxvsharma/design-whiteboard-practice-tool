"use client";

import { useNow } from "@/hooks/use-now";
import type { DailySetRecord } from "@/lib/daily-set";
import { createStore } from "@/lib/local-store";
import { computeStreak, localDate, type StreakState } from "@/lib/streak";

/** One Daily Set per local date, saved so it survives reloads. */
export const dailyStore = createStore<Record<string, DailySetRecord>>("ddg:daily:v1", {});

export type DailyState = {
  ready: boolean;
  date: string;
  record: DailySetRecord | undefined;
  streak: StreakState;
  xpTotal: number;
};

/** Today's Daily Set, the Streak and total XP. `ready` is false until the clock is available. */
export function useDailyState(): DailyState {
  const all = dailyStore.use();
  const now = useNow(false);
  const date = now ? localDate(now) : "";
  const records = Object.values(all);
  const completed = records.filter((r) => r.completedDate).map((r) => r.completedDate as string);
  return {
    ready: Boolean(now),
    date,
    record: all[date],
    streak: date ? computeStreak(completed, date) : { count: 0, freezes: 0, frozen: [], doneToday: false, atRisk: false },
    xpTotal: records.reduce((n, r) => n + (r.xp?.total ?? 0), 0),
  };
}
