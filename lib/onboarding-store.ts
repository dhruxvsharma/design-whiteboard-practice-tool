"use client";

import type { Answer, Goal } from "@/lib/diagnostic";
import { createStore } from "@/lib/local-store";
import type { SkillSlug } from "@/lib/skills";

/** The learner's goal, diagnostic answers and profile. Device-local until the backend exists. */
export type OnboardingState = {
  goal?: Goal;
  answers: Record<string, Answer>;
  /** Snapshot of the latest diagnostic, 0 to 1 per Skill */
  scores?: Partial<Record<SkillSlug, number>>;
  /** Set when the diagnostic is first completed. This is what ends onboarding. */
  completedAt?: number;
  retakes: number;
  name?: string;
  experience?: string;
};

export const onboardingStore = createStore<OnboardingState>("ddg:onboarding:v1", { answers: {}, retakes: 0 });

export function patchOnboarding(p: Partial<OnboardingState>) {
  onboardingStore.set((s) => ({ ...s, ...p }));
}

/** Save a finished diagnostic. The first completion is what ends onboarding. */
export function completeDiagnostic(scores: Partial<Record<SkillSlug, number>>, retake: boolean) {
  onboardingStore.set((s) => ({
    ...s,
    scores,
    completedAt: s.completedAt ?? Date.now(),
    retakes: s.retakes + (retake ? 1 : 0),
  }));
}
