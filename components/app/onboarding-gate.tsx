"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useAttempts, useHydrated } from "@/lib/attempt";
import { dailyStore } from "@/lib/daily-set-store";
import { useSavedCards } from "@/lib/decision-cards-store";
import { isOnboarded } from "@/lib/diagnostic";
import { drillStore } from "@/lib/drill-store";
import { journalStore } from "@/lib/journal";
import { lessonStore } from "@/lib/lesson-store";
import { onboardingStore } from "@/lib/onboarding-store";
import { useRatings } from "@/lib/ratings";

/**
 * Holds a new learner in onboarding (IA role table: the learner app is limited
 * until onboarding ends). Anyone who already has activity on this device counts
 * as onboarded, so existing data never gets locked behind it.
 */
export function OnboardingGate({ children }: { children: React.ReactNode }) {
  const hydrated = useHydrated();
  const state = onboardingStore.use();
  const router = useRouter();
  const attempts = useAttempts();
  const drills = drillStore.use();
  const lessons = lessonStore.use();
  const daily = dailyStore.use();
  const cards = useSavedCards();
  const journal = journalStore.use();
  const ratings = useRatings();

  const active =
    Object.keys(attempts).length > 0 ||
    drills.length > 0 ||
    Object.keys(lessons).length > 0 ||
    Object.keys(daily).length > 0 ||
    cards.length > 0 ||
    journal.length > 0 ||
    Object.keys(ratings.applied).length > 0;
  const ok = hydrated && isOnboarded(state, active);

  useEffect(() => {
    if (hydrated && !ok) router.replace("/onboarding/goal");
  }, [hydrated, ok, router]);

  return <div style={{ visibility: ok ? "visible" : "hidden" }}>{children}</div>;
}
