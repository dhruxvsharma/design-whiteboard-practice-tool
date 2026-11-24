"use client";

import { useSyncExternalStore } from "react";
import { critiqueRatingChanges, START_RATING } from "@/lib/ratings-calc";
import type { Critique } from "@/lib/critique";
import type { SkillSlug } from "@/lib/skills";

/**
 * Ratings (IA 10: Rating, PRD SK-1). Local only for now. Each Skill starts at
 * 500. A Critique moves the Skills its rubric items map to (lib/ratings-calc).
 * Applying the same Attempt twice does nothing.
 */
export type RatingChange = {
  skill: SkillSlug;
  before: number;
  after: number;
  delta: number;
  /** True when the Critique was the basic automated check, not AI */
  provisional: boolean;
  /** When the change was applied. Missing on changes stored before history existed. */
  at?: number;
};

type Store = { values: Partial<Record<SkillSlug, number>>; applied: Record<string, RatingChange[]> };

const KEY = "ddg:ratings:v1";
const EMPTY: Store = { values: {}, applied: {} };
let cacheRaw: string | null = null;
let cacheVal: Store = EMPTY;
const listeners = new Set<() => void>();

function read(): Store {
  if (typeof window === "undefined") return EMPTY;
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {}
  if (raw !== cacheRaw) {
    cacheRaw = raw;
    try {
      cacheVal = raw ? JSON.parse(raw) : EMPTY;
    } catch {
      cacheVal = EMPTY;
    }
  }
  return cacheVal;
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => e.key === KEY && cb();
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

export function useRatings() {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

export { START_RATING };

export function applyAttemptRatings(attemptId: string, critique: Critique) {
  const store = read();
  if (store.applied[attemptId]) return;
  const values = { ...store.values };
  const changes: RatingChange[] = critiqueRatingChanges(critique).map((c) => {
    const before = values[c.skill] ?? START_RATING;
    const after = before + c.delta;
    values[c.skill] = after;
    return { skill: c.skill, before, after, delta: c.delta, provisional: critique.source === "basic", at: Date.now() };
  });
  try {
    localStorage.setItem(KEY, JSON.stringify({ values, applied: { ...store.applied, [attemptId]: changes } }));
  } catch {
    return;
  }
  listeners.forEach((l) => l());
}

/**
 * Set starting Ratings from the diagnostic. A Skill that has already been moved
 * by a Critique keeps its earned Rating, so a retake only re-estimates Skills
 * you have not yet been scored on.
 */
export function setBaseline(baseline: Partial<Record<SkillSlug, number>>) {
  const store = read();
  const moved = new Set<SkillSlug>();
  Object.values(store.applied).forEach((list) => list.forEach((c) => moved.add(c.skill)));
  const values = { ...store.values };
  for (const [skill, v] of Object.entries(baseline) as [SkillSlug, number][]) {
    if (!moved.has(skill)) values[skill] = v;
  }
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...store, values }));
  } catch {
    return;
  }
  listeners.forEach((l) => l());
}
