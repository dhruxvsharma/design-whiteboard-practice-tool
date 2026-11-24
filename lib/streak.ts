/**
 * Streak (IA 3, PRD RT-2): consecutive days with the Daily Set completed, with
 * a freeze. A freeze keeps the streak alive across one missed day. You earn one
 * for every 7 days of streak, and can hold at most 2.
 * Dates are local calendar dates as YYYY-MM-DD, so nothing here reads the clock.
 */
export const FREEZE_EVERY = 7;
export const MAX_FREEZES = 2;

export function localDate(ts: number): string {
  const d = new Date(ts);
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${mm}-${dd}`;
}

export function addDays(date: string, n: number): string {
  const [y, m, d] = date.split("-").map(Number);
  const t = new Date(y, m - 1, d + n);
  return localDate(t.getTime());
}

export type StreakState = {
  count: number;
  freezes: number;
  /** Days a freeze was spent on */
  frozen: string[];
  doneToday: boolean;
  /** Today is not done yet, so the streak is alive but not extended */
  atRisk: boolean;
};

export function computeStreak(completed: readonly string[], today: string): StreakState {
  const done = new Set(completed);
  const doneToday = done.has(today);
  const first = [...done].filter((d) => d <= today).sort()[0];
  if (!first) return { count: 0, freezes: 0, frozen: [], doneToday, atRisk: false };

  let count = 0;
  let freezes = 0;
  const frozen: string[] = [];
  for (let d = first; d <= today; d = addDays(d, 1)) {
    if (done.has(d)) {
      count++;
      if (count % FREEZE_EVERY === 0) freezes = Math.min(MAX_FREEZES, freezes + 1);
    } else if (d === today) {
      // Today is still open. It cannot break the streak yet.
    } else if (freezes > 0 && count > 0) {
      freezes--;
      frozen.push(d);
    } else {
      count = 0;
    }
  }
  return { count, freezes, frozen, doneToday, atRisk: !doneToday && count > 0 };
}
