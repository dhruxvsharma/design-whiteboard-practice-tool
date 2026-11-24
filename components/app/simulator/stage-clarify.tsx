"use client";

import { motion, useReducedMotion } from "motion/react";
import { useEffect, useRef } from "react";
import { useSprings } from "@/components/surface";
import { type Attempt } from "@/lib/attempt";
import { AskBox } from "./ask-box";
import { useInterviewer } from "./use-interviewer";
import { VoiceSettings } from "./voice-settings";
import type { Challenge } from "@/lib/challenges";
import { tween } from "@/lib/motion";

export function StageClarify({
  challenge,
  attempt,
  locked,
}: {
  challenge: Challenge;
  attempt: Attempt;
  locked: boolean;
}) {
  const endRef = useRef<HTMLDivElement>(null);
  const springs = useSprings();
  const reduced = useReducedMotion();
  const { ask, pending, error, clearError } = useInterviewer(challenge, attempt, locked);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "end" });
  }, [attempt.qa.length, pending, reduced]);

  return (
    <div>
      <h1 className="app-title">Clarify</h1>
      <p className="app-body mt-2 max-w-[34rem] text-ink-2">
        Ask what you would ask in a real round. The interviewer knows this project well and
        answers like a colleague would. Some things they will not know, and then they will
        ask for your assumption.
      </p>

      <div className="mt-8">
        {attempt.qa.length === 0 && (
          <div className="rounded-panel border border-dashed border-hairline-strong p-5">
            <p className="app-body text-ink-2">
              No questions yet. Who is the user? What is fixed? What does success look like?
            </p>
          </div>
        )}

        <ol className="grid gap-6" aria-label="Conversation" aria-live="polite">
          {attempt.qa.map((t) => (
            <motion.li
              key={t.id}
              initial={{ opacity: 0, y: reduced ? 0 : 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ default: springs.soft, opacity: tween.base }}
            >
              <p className="app-small font-medium text-ink-2">You</p>
              <p className="app-body mt-1">{t.q}</p>
              <div className="mt-3 rounded-panel border border-hairline bg-paper-raised p-4">
                <p className="app-small font-medium text-ink-2">Interviewer (AI)</p>
                <p className="app-body mt-1">{t.a}</p>
              </div>
            </motion.li>
          ))}
          {pending && (
            <li aria-label="The interviewer is answering">
              <div className="inline-flex gap-1.5 rounded-panel border border-hairline bg-paper-raised px-4 py-3">
                {[0, 1, 2].map((i) => (
                  <motion.span
                    key={i}
                    className="size-2 rounded-full bg-ink-3"
                    animate={reduced ? { opacity: 0.6 } : { opacity: [0.25, 1, 0.25] }}
                    transition={{ duration: 1.1, repeat: Infinity, delay: i * 0.15 }}
                  />
                ))}
              </div>
            </li>
          )}
        </ol>
        <div ref={endRef} />
      </div>

      <div className="mt-8">
        <p className="app-small mb-2 text-ink-2">
          {attempt.qa.length} {attempt.qa.length === 1 ? "question" : "questions"} asked
        </p>
        <AskBox id="ask" ask={ask} pending={pending} error={error} locked={locked} onClearError={clearError} />
        <details className="mt-3 rounded-panel border border-hairline bg-paper-raised p-4">
          <summary className="app-small cursor-pointer font-medium">Voice settings</summary>
          <div className="mt-4 max-w-[22rem]"><VoiceSettings /></div>
        </details>
      </div>
    </div>
  );
}
