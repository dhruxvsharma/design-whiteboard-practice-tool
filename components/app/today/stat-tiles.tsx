"use client";

import { motion } from "motion/react";
import { Check, Flame, Snowflake, TrendingUp } from "lucide-react";
import { CountUp, Fill, Spot, useEntrance } from "@/components/app/today/kit";
import { useSprings } from "@/components/surface";
import { dailyStore, useDailyState } from "@/lib/daily-set-store";
import { useRatings } from "@/lib/ratings";
import { START_RATING } from "@/lib/ratings-calc";
import { ratingSummary, weekStrip, xpByDay } from "@/lib/today";

const label = "app-small font-medium text-ink-2";

/** Streak (RT-2): the count, this week at a glance, and what finishing today does. */
export function StreakTile() {
  const { date, record, streak } = useDailyState();
  const all = dailyStore.use();
  const play = useEntrance();
  const springs = useSprings();

  const records = Object.values(all);
  const week = weekStrip(
    date,
    new Set(records.filter((r) => r.completedDate).map((r) => r.completedDate as string)),
    new Set(records.filter((r) => !r.completedDate && r.step > 0).map((r) => r.date)),
  );
  const note = streak.doneToday
    ? "Done for today. See you tomorrow."
    : streak.count > 0
      ? `Finish today's Daily Set to reach ${streak.count + 1}.`
      : record && record.step > 0
        ? "Finish today's Daily Set to start a streak."
        : "Complete a Daily Set to start a streak.";

  return (
    <Spot className="group p-5" dots={streak.doneToday ? "growth" : "dark"} glow={streak.doneToday ? "var(--growth-soft)" : undefined}>
      <div className="flex items-start justify-between gap-3">
        <p className={label}>Streak</p>
        {streak.freezes > 0 && (
          <span className="app-micro flex items-center gap-1 rounded-pill border border-hairline-strong px-2 py-0.5 text-ink-2">
            <Snowflake size={12} strokeWidth={1.75} aria-hidden />
            {streak.freezes} {streak.freezes === 1 ? "freeze" : "freezes"}
          </span>
        )}
      </div>

      <div className="mt-2 flex items-end justify-between gap-3">
        <p className="flex items-baseline gap-2">
          <CountUp value={streak.count} className="text-[44px] font-semibold leading-none tracking-tight" />
          <span className="app-body text-ink-2">{streak.count === 1 ? "day" : "days"}</span>
        </p>
        <span
          className={`grid size-10 shrink-0 place-items-center rounded-full ${streak.count > 0 ? "bg-ink text-paper" : "bg-paper-sunk text-ink-2"}`}
        >
          <Flame size={20} strokeWidth={1.5} className="flame-lean" aria-hidden />
        </span>
      </div>

      <ol className="mt-4 flex justify-between gap-1" aria-label="This week">
        {week.map((d, i) => {
          const base = "relative grid size-8 place-items-center rounded-full text-[12px] font-medium";
          const tone = d.done
            ? "bg-growth text-[var(--paper-raised)]"
            : d.started
              ? "bg-gives-up-soft text-[var(--gives-up)]"
              : d.today
                ? "border-2 border-ink text-ink"
                : d.future
                  ? "text-ink-3"
                  : "bg-paper-sunk text-ink-3";
          return (
            <motion.li
              key={d.date}
              className={`${base} ${tone}`}
              aria-label={`${d.date}${d.done ? ", done" : d.today ? ", today" : ""}`}
              initial={play ? { scale: 0.5, opacity: 0 } : false}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ scale: { ...springs.press, delay: 0.25 + i * 0.05 }, opacity: { duration: 0.2, delay: 0.25 + i * 0.05 } }}
            >
              {d.today && !d.done && <span aria-hidden className="today-halo absolute -inset-1 rounded-full border border-ink" />}
              {d.done ? <Check size={14} strokeWidth={2.5} aria-hidden /> : d.label}
            </motion.li>
          );
        })}
      </ol>
      <p className="app-small mt-3 text-ink-2">{note}</p>
    </Spot>
  );
}

/** Rating (SK-1): the average across the 8 Skills, with one bar per Skill. */
export function RatingTile() {
  const { values } = useRatings();
  const s = ratingSummary(values);
  // Bars sit on a fixed 400 to 600 window around the starting Rating.
  const level = (v: number) => 0.12 + 0.88 * Math.max(0, Math.min(1, (v - (START_RATING - 100)) / 200));

  return (
    <Spot href="/progress/skills" className="group block p-5" dots={s.delta > 0 ? "growth" : "dark"} glow={s.delta > 0 ? "var(--growth-soft)" : undefined}>
      <div className="flex items-start justify-between gap-3">
        <p className={label}>Rating</p>
        <span className="nudge-x app-small text-ink-3" aria-hidden>
          Skills
        </span>
      </div>
      <div className="mt-2 flex items-end justify-between gap-3">
        <p className="flex items-baseline gap-2">
          <CountUp value={s.average} className="text-[44px] font-semibold leading-none tracking-tight" />
          <span className="app-body text-ink-2">average</span>
        </p>
        {s.rated && s.delta !== 0 && (
          <span
            className={`app-micro flex items-center gap-1 rounded-pill px-2 py-1 ${s.delta > 0 ? "bg-growth-soft text-growth" : "bg-paper-sunk text-ink-2"}`}
          >
            {s.delta > 0 && <TrendingUp size={12} strokeWidth={2} aria-hidden />}
            <span className="tabular">{s.delta > 0 ? `+${s.delta}` : `−${Math.abs(s.delta)}`}</span>
          </span>
        )}
      </div>

      <div
        role="img"
        aria-label={`Ratings by Skill: ${s.list.map((x) => `${x.name} ${x.value}`).join(", ")}`}
        className="mt-4 flex h-12 items-end gap-1.5"
      >
        {s.list.map((x, i) => (
          <span key={x.slug} className="block h-full flex-1 overflow-hidden rounded-[4px] bg-paper-sunk">
            <span className="flex h-full items-end">
              <span className="block w-full" style={{ height: `${level(x.value) * 100}%` }}>
                <Fill axis="y" amount={1} delay={0.2 + i * 0.04} className={x.slug === s.lowest ? "bg-ink" : "bg-hairline-strong"} />
              </span>
            </span>
          </span>
        ))}
      </div>
      <p className="app-small mt-3 text-ink-2">
        {s.rated
          ? s.lowest
            ? `Lowest: ${s.list.find((x) => x.slug === s.lowest)?.name}.`
            : "Rated across your Skills."
          : "Ratings start after your diagnostic or first Critique."}
      </p>
    </Spot>
  );
}

/** XP (RT-4): the total, today's, and the last seven days. */
export function XpTile() {
  const { date, record, xpTotal } = useDailyState();
  const all = dailyStore.use();
  const days = xpByDay(Object.values(all), date, 7);
  const max = Math.max(1, ...days.map((d) => d.xp));
  const today = record?.xp?.total ?? 0;

  return (
    <Spot className="p-5" dots="dark">
      <p className={label}>XP</p>
      <div className="mt-2 flex items-end justify-between gap-3">
        <p className="flex items-baseline gap-2">
          <CountUp value={xpTotal} className="text-[44px] font-semibold leading-none tracking-tight" />
          <span className="app-body text-ink-2">total</span>
        </p>
        {today > 0 && (
          <span className="app-micro tabular rounded-pill bg-growth-soft px-2 py-1 text-growth">+{today} today</span>
        )}
      </div>
      <div
        role="img"
        aria-label={`XP over the last 7 days: ${days.map((d) => d.xp).join(", ")}`}
        className="mt-4 flex h-12 items-end gap-1.5"
      >
        {days.map((d, i) => (
          <span key={d.date} className="block h-full flex-1 overflow-hidden rounded-[4px] bg-paper-sunk">
            <span className="flex h-full items-end">
              <span className="block w-full" style={{ height: `${Math.max(d.xp > 0 ? 0.14 : 0, d.xp / max) * 100}%` }}>
                <Fill axis="y" amount={1} delay={0.2 + i * 0.04} className={i === days.length - 1 ? "bg-ink" : "bg-hairline-strong"} />
              </span>
            </span>
          </span>
        ))}
      </div>
      <p className="app-small mt-3 text-ink-2">
        {xpTotal === 0 ? "XP rewards reasoning, not just finishing." : "Last 7 days. Earned for reasoning, not just finishing."}
      </p>
    </Spot>
  );
}
