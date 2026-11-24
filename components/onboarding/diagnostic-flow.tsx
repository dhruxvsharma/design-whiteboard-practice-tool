"use client";

import { motion, useReducedMotion } from "motion/react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { Button } from "@/components/button";
import { OnboardingFrame } from "@/components/onboarding/frame";
import { useSprings } from "@/components/surface";
import { useHydrated } from "@/lib/attempt";
import { diagnostic, firstUnanswered, MAX_CHIPS, skillScores, startingRatings } from "@/lib/diagnostic";
import { tween } from "@/lib/motion";
import { completeDiagnostic, onboardingStore, patchOnboarding } from "@/lib/onboarding-store";
import { setBaseline } from "@/lib/ratings";

/**
 * ONB-02: one tap-and-chip scenario per screen, no writing. Choose an option,
 * then tap up to two reasons. Answers autosave. On a first run it cannot be
 * skipped; on a retake you can cancel (ON-6, IA 6.5).
 */
export function DiagnosticFlow() {
  const hydrated = useHydrated();
  const state = onboardingStore.use();
  const params = useSearchParams();
  const router = useRouter();
  const springs = useSprings();
  const reduced = useReducedMotion();
  const retake = params.get("retake") === "1";
  const total = diagnostic.length;

  const raw = Number(params.get("step"));
  const requested = Number.isInteger(raw) && raw >= 1 && raw <= total ? raw : null;
  const resume = Math.min(firstUnanswered(state.answers) + 1, total);
  const step = requested ?? resume;
  const item = diagnostic[step - 1];
  const answer = state.answers[item.id];

  // Arriving without a step resumes at the first unanswered question, then pins it
  // in the URL so answering does not move the page.
  useEffect(() => {
    if (hydrated && requested === null) {
      router.replace(`/onboarding/diagnostic?step=${resume}${retake ? "&retake=1" : ""}`);
    }
  }, [hydrated, requested, resume, retake, router]);

  // The goal comes first on a first run.
  useEffect(() => {
    if (hydrated && !retake && !state.goal) router.replace("/onboarding/goal");
  }, [hydrated, retake, state.goal, router]);

  if (!hydrated) return <OnboardingFrame step={2}><p className="app-body text-ink-2" role="status">Loading</p></OnboardingFrame>;

  const q = `${retake ? "&retake=1" : ""}`;
  const choose = (option: string) =>
    patchOnboarding({ answers: { ...state.answers, [item.id]: { option, chips: answer?.chips ?? [] } } });
  const toggleChip = (id: string) => {
    if (!answer) return;
    const has = answer.chips.includes(id);
    const chips = has ? answer.chips.filter((c) => c !== id) : answer.chips.length >= MAX_CHIPS ? [...answer.chips.slice(1), id] : [...answer.chips, id];
    patchOnboarding({ answers: { ...state.answers, [item.id]: { ...answer, chips } } });
  };

  function next() {
    if (step < total) {
      router.push(`/onboarding/diagnostic?step=${step + 1}${q}`);
      return;
    }
    const scores = skillScores(state.answers);
    completeDiagnostic(scores, retake);
    setBaseline(startingRatings(scores));
    router.push(`/onboarding/results${retake ? "?retake=1" : ""}`);
  }

  return (
    <OnboardingFrame step={2}>
      <div className="flex items-center justify-between gap-4">
        <p className="app-small text-ink-2">Question {step} of {total}</p>
        {retake && (
          <button type="button" onClick={() => router.push("/progress/skills")} className="app-small font-medium underline underline-offset-4">
            Cancel retake
          </button>
        )}
      </div>
      <div className="mt-3 grid gap-1" style={{ gridTemplateColumns: `repeat(${total}, minmax(0, 1fr))` }} role="progressbar" aria-label="Diagnostic progress" aria-valuemin={1} aria-valuemax={total} aria-valuenow={step} aria-valuetext={`Question ${step} of ${total}`}>
        {diagnostic.map((d, i) => (
          <div key={d.id} className={`h-1.5 rounded-full ${i < step ? "bg-ink" : "bg-hairline-strong"}`} />
        ))}
      </div>

      <motion.div
        key={step}
        initial={{ opacity: 0, y: reduced ? 0 : 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ default: springs.soft, opacity: tween.base }}
      >
        <h1 className="mt-8 font-serif text-[32px] leading-[1.2]">{item.scenario}</h1>

        <fieldset className="mt-6">
          <legend className="sr-only-text">What would you do?</legend>
          <div className="grid gap-3">
            {item.options.map((o) => {
              const on = answer?.option === o.id;
              return (
                <label
                  key={o.id}
                  className={`block cursor-pointer rounded-panel bg-paper-raised p-4 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ink ${
                    on ? "border-[1.5px] border-ink" : "border border-hairline hover:border-hairline-strong"
                  }`}
                >
                  <input type="radio" name={item.id} value={o.id} checked={on} onChange={() => choose(o.id)} className="sr-only-text" />
                  <span className="app-body">{o.label}</span>
                </label>
              );
            })}
          </div>
        </fieldset>

        {answer && (
          <motion.div
            className="mt-8"
            initial={{ opacity: 0, y: reduced ? 0 : 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ default: springs.soft, opacity: tween.base }}
          >
            <p className="app-h">What drove your choice?</p>
            <p className="app-small mt-1 text-ink-2">Tap up to two.</p>
            <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Reasons">
              {item.chips.map((c) => {
                const on = answer.chips.includes(c.id);
                return (
                  <button
                    key={c.id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggleChip(c.id)}
                    className={`app-micro relative min-h-8 rounded-pill border px-3.5 py-1.5 before:absolute before:-inset-[6px] before:content-[''] ${
                      on ? "border-ink bg-ink text-paper" : "border-hairline-strong bg-paper-raised text-ink hover:border-ink"
                    }`}
                  >
                    {c.label}
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}

        <div className="mt-10 flex items-center gap-3">
          <Button size="lg" disabled={!answer} onClick={next}>{step < total ? "Next" : "See your results"}</Button>
          {step > 1 && (
            <Button variant="text" size="lg" onClick={() => router.push(`/onboarding/diagnostic?step=${step - 1}${q}`)}>Back</Button>
          )}
        </div>
      </motion.div>
    </OnboardingFrame>
  );
}
