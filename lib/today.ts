import type { Drill } from "@/lib/drills";
import { START_RATING } from "@/lib/ratings-calc";
import { addDays } from "@/lib/streak";
import { skills, type SkillSlug } from "@/lib/skills";
import { weakestSkill } from "@/lib/xp";

/**
 * Pure helpers for the Today dashboard (IA 8.1). Nothing here reads the clock
 * or storage, so each one can be checked on its own (scripts/today-check.ts).
 */

export function greetingFor(hour: number): "Morning" | "Afternoon" | "Evening" {
  if (hour < 12) return "Morning";
  if (hour < 17) return "Afternoon";
  return "Evening";
}

/** First word of a name, for the greeting. Empty when there is no name. */
export function firstName(name: string | undefined): string {
  return (name ?? "").trim().split(/\s+/)[0] ?? "";
}

export type WeekDay = {
  date: string;
  label: string;
  done: boolean;
  started: boolean;
  today: boolean;
  future: boolean;
};

const LABELS = ["M", "T", "W", "T", "F", "S", "S"];

/** Monday to Sunday of the week containing `today`, with what happened on each day. */
export function weekStrip(today: string, completed: ReadonlySet<string>, started: ReadonlySet<string>): WeekDay[] {
  const [y, m, d] = today.split("-").map(Number);
  const mondayOffset = (new Date(y, m - 1, d).getDay() + 6) % 7;
  const monday = addDays(today, -mondayOffset);
  return LABELS.map((label, i) => {
    const date = addDays(monday, i);
    return {
      date,
      label,
      done: completed.has(date),
      started: started.has(date) && !completed.has(date),
      today: date === today,
      future: date > today,
    };
  });
}

/** XP earned on each of the last `days` days, oldest first, ending today. */
export function xpByDay(records: readonly { date: string; xp?: { total: number } }[], today: string, days = 7) {
  const totals = new Map<string, number>();
  for (const r of records) totals.set(r.date, (totals.get(r.date) ?? 0) + (r.xp?.total ?? 0));
  return Array.from({ length: days }, (_, i) => {
    const date = addDays(today, i - (days - 1));
    return { date, xp: totals.get(date) ?? 0 };
  });
}

/** The average Rating across the 8 Skills (unrated Skills count as the starting Rating), and how far it sits from the start. */
export function ratingSummary(values: Partial<Record<SkillSlug, number>>) {
  const rated = Object.keys(values).length > 0;
  const list = skills.map((s) => ({ slug: s.slug, name: s.name, value: values[s.slug] ?? START_RATING }));
  const average = Math.round(list.reduce((n, s) => n + s.value, 0) / list.length);
  const lowest = rated ? weakestSkill(values) : null;
  return { rated, list, average, delta: average - START_RATING, lowest };
}

/**
 * A Drill for one spare minute: in the lowest-rated Skill when there is one,
 * the least recently answered first, and not one already in today's Daily Set.
 */
export function pickQuickDrill(input: {
  drills: readonly Drill[];
  ratings: Partial<Record<SkillSlug, number>>;
  lastDrillAt: Readonly<Record<string, number>>;
  exclude?: readonly string[];
}): Drill | undefined {
  const weak = weakestSkill(input.ratings);
  const skip = new Set(input.exclude ?? []);
  const pool = input.drills.filter((d) => !skip.has(d.slug));
  const list = pool.length > 0 ? pool : [...input.drills];
  return [...list].sort((a, b) => {
    const am = weak && a.skills[0] === weak ? 0 : 1;
    const bm = weak && b.skills[0] === weak ? 0 : 1;
    return am - bm || (input.lastDrillAt[a.slug] ?? 0) - (input.lastDrillAt[b.slug] ?? 0);
  })[0];
}

/**
 * A short name for a Drill. Drills written before titles existed fall back to
 * the first few words of the scenario.
 */
export function drillLabel(d: Drill): string {
  const title = (d as { title?: string }).title;
  if (title) return title;
  const words = d.scenario.replace(/\s+/g, " ").trim().split(" ");
  const short = words.slice(0, 7).join(" ").replace(/[.,;:!?]+$/, "");
  return words.length > 7 ? `${short}…` : short;
}
