"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Button } from "@/components/button";
import { OnboardingFrame } from "@/components/onboarding/frame";
import { useHydrated } from "@/lib/attempt";
import { recommendChallenge, recommendNext } from "@/lib/learn";
import { useCompletedLessons } from "@/lib/lesson-store";
import { onboardingStore } from "@/lib/onboarding-store";
import { useRatings } from "@/lib/ratings";
import { skillName } from "@/lib/skills";

/** ONB-04: the first Lesson for the weakest Skill, with a Challenge as the alternate way in (ON-5). */
export function StartView() {
  const hydrated = useHydrated();
  const state = onboardingStore.use();
  const ratings = useRatings();
  const completed = useCompletedLessons();
  const router = useRouter();

  useEffect(() => {
    if (hydrated && !state.scores) router.replace("/onboarding/diagnostic");
  }, [hydrated, state.scores, router]);

  if (!hydrated || !state.scores) return <OnboardingFrame step={4}><p className="app-body text-ink-2" role="status">Loading</p></OnboardingFrame>;

  const rec = recommendNext(ratings.values, completed);
  const challenge = recommendChallenge(ratings.values, new Set())?.challenge;
  const interview = state.goal === "interview";

  const lessonCard = rec && (
    <Link href={`/learn/lessons/${rec.lesson.slug}`} className={`block rounded-panel bg-paper-raised p-6 transition-colors hover:bg-paper ${interview ? "border border-hairline hover:border-ink" : "border-[1.5px] border-ink"}`}>
      <p className="app-small text-ink-2">Lesson · about {rec.lesson.minutes} min · {skillName(rec.skill)}</p>
      <p className="app-scenario mt-1">{rec.lesson.title}</p>
      <p className="app-small mt-3 text-ink-2">Your lowest starting Rating is in {skillName(rec.skill)}, so this is where a Lesson helps most.</p>
    </Link>
  );
  const challengeCard = challenge && (
    <Link href={`/challenges/${challenge.slug}`} className={`block rounded-panel bg-paper-raised p-6 transition-colors hover:bg-paper ${interview ? "border-[1.5px] border-ink" : "border border-hairline hover:border-ink"}`}>
      <p className="app-small text-ink-2">Challenge · {challenge.minutes} min · {challenge.difficulty}</p>
      <p className="app-scenario mt-1">{challenge.title}</p>
      <p className="app-small mt-3 text-ink-2">A full whiteboard round, start to finish.</p>
    </Link>
  );

  return (
    <OnboardingFrame step={4}>
      <p className="app-small text-ink-2">Step 4 of 4</p>
      <h1 className="mt-2 font-serif text-[40px] leading-[1.1]">Where to start</h1>
      <p className="app-body mt-3 text-ink-2">
        {interview
          ? "You are preparing for interviews, so a full round comes first. A short Lesson is here if you want a warm-up."
          : "A short Lesson in your weakest Skill is the quickest first step. A full round is here whenever you want one."}
      </p>
      <div className="mt-8 grid gap-4">
        {interview ? challengeCard : lessonCard}
        <p className="app-small text-ink-2">{interview ? "Or warm up with a Lesson" : "Or try a full round"}</p>
        {interview ? lessonCard : challengeCard}
      </div>
      <div className="mt-8">
        <Button href="/today" variant="text" size="lg">Go to Today</Button>
      </div>
    </OnboardingFrame>
  );
}
