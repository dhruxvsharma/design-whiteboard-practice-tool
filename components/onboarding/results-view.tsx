"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Button } from "@/components/button";
import { OnboardingFrame } from "@/components/onboarding/frame";
import { useHydrated } from "@/lib/attempt";
import { diagnostic, profileSummary, startingRating } from "@/lib/diagnostic";
import { onboardingStore } from "@/lib/onboarding-store";
import { useRatings } from "@/lib/ratings";
import { skills } from "@/lib/skills";

const level = (s: number) => (s >= 2 / 3 ? "Strong" : s >= 1 / 3 ? "Developing" : "Early");

/** ONB-03: the Skill profile and the personal Decision Profile sentence (ON-3, ON-4). */
export function ResultsView() {
  const hydrated = useHydrated();
  const state = onboardingStore.use();
  const ratings = useRatings();
  const router = useRouter();
  const scores = state.scores;

  useEffect(() => {
    if (hydrated && !scores) router.replace("/onboarding/diagnostic");
  }, [hydrated, scores, router]);

  if (!hydrated || !scores) return <OnboardingFrame step={3}><p className="app-body text-ink-2" role="status">Loading your results</p></OnboardingFrame>;

  const summary = profileSummary(scores);
  const kept = Object.keys(ratings.applied).length > 0;
  const rows = [...skills].map((s, i) => ({ s, score: scores[s.slug] ?? 0, i })).sort((a, b) => b.score - a.score || a.i - b.i);

  return (
    <OnboardingFrame step={3} wide>
      <p className="app-small text-ink-2">Step 3 of 4</p>
      <h1 className="mt-2 font-serif text-[40px] leading-[1.1]">Your starting profile</h1>
      <p className="mt-5 max-w-[34rem] font-serif text-[30px] leading-[1.2]">{summary.text}</p>

      <ul className="mt-8 grid gap-4" aria-label="Skill profile">
        {rows.map(({ s, score }) => (
          <li key={s.slug}>
            <div className="flex items-baseline justify-between gap-3">
              <span className="app-body font-medium">{s.name}</span>
              <span className="app-small tabular text-ink-2">{level(score)} · starts at {startingRating(score)}</span>
            </div>
            <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-paper-sunk" role="img" aria-label={`${s.name}: ${level(score)}`}>
              <div className="h-full rounded-full bg-ink" style={{ width: `${Math.max(score, 0.04) * 100}%` }} />
            </div>
          </li>
        ))}
      </ul>

      <p className="app-small mt-6 max-w-[34rem] text-ink-2">
        A starting estimate from {diagnostic.length} questions, one for each Skill. Your Ratings move as you practice.
        {kept && " Skills a Critique has already scored keep their earned Ratings."}
      </p>

      <div className="mt-8">
        <Button size="lg" onClick={() => router.push("/onboarding/start")}>Continue</Button>
      </div>
    </OnboardingFrame>
  );
}
