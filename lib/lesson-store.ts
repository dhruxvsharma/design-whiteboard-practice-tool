"use client";

import { createStore } from "@/lib/local-store";

/** A learner's place in a Lesson. It autosaves, so closing and reopening resumes. */
export type LessonProgress = {
  /** 0 to 4: scenario, choice, reveal, apply, takeaway */
  screen: number;
  choice?: string;
  /** Sort: item id to bucket (0 or 1) */
  placed?: Record<string, 0 | 1>;
  /** Pick: chosen option id. Slider: chosen value. */
  picked?: string;
  value?: number;
  /** Sort or slider: the answer has been checked */
  checked?: boolean;
  startedAt: number;
  completedAt?: number;
};

export const lessonStore = createStore<Record<string, LessonProgress>>("ddg:lessons:v1", {});

export function useCompletedLessons(): ReadonlySet<string> {
  const all = lessonStore.use();
  return new Set(Object.entries(all).filter(([, p]) => p.completedAt).map(([slug]) => slug));
}
