"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/button";
import { OnboardingFrame } from "@/components/onboarding/frame";
import { goals, type Goal } from "@/lib/diagnostic";
import { onboardingStore, patchOnboarding } from "@/lib/onboarding-store";

/** ONB-01: three goals. The goal only changes what Today recommends (IA principle 6). */
export function GoalStep() {
  const router = useRouter();
  const goal = onboardingStore.use().goal;
  return (
    <OnboardingFrame step={1}>
      <p className="app-small text-ink-2">Step 1 of 4</p>
      <h1 className="mt-2 font-serif text-[40px] leading-[1.1]">What brings you here?</h1>
      <p className="app-body mt-3 text-ink-2">Everyone gets the same Lessons, Drills and Challenges. Your goal only changes what we suggest first.</p>
      <fieldset className="mt-8">
        <legend className="sr-only-text">Your goal</legend>
        <div className="grid gap-3">
          {goals.map((g) => {
            const on = goal === g.id;
            return (
              <label
                key={g.id}
                className={`block cursor-pointer rounded-panel bg-paper-raised p-5 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ink ${
                  on ? "border-[1.5px] border-ink" : "border border-hairline hover:border-hairline-strong"
                }`}
              >
                <input type="radio" name="goal" value={g.id} checked={on} onChange={() => patchOnboarding({ goal: g.id as Goal })} className="sr-only-text" />
                <span className="app-body block font-medium">{g.label}</span>
                <span className="app-small mt-1 block text-ink-2">{g.text}</span>
              </label>
            );
          })}
        </div>
      </fieldset>
      <div className="mt-8">
        <Button size="lg" disabled={!goal} onClick={() => router.push("/onboarding/diagnostic?step=1")}>Continue</Button>
      </div>
    </OnboardingFrame>
  );
}
