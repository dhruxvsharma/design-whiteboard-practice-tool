"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Lightbulb } from "lucide-react";
import { useSprings } from "@/components/surface";
import { updateAttempt, type Attempt } from "@/lib/attempt";
import { hints } from "@/lib/challenges";
import { tween } from "@/lib/motion";

/** Practice mode only (WB-1). One hint at a time, so nothing is given away early. */
export function HintsPanel({ attempt, stage, open, onToggle }: { attempt: Attempt; stage: number; open: boolean; onToggle: () => void }) {
  const springs = useSprings();
  const reduced = useReducedMotion();
  const list = hints[stage] ?? [];
  const shown = attempt.hintsUsed[stage] ?? 0;

  if (attempt.mode !== "practice" || list.length === 0) return null;

  return (
    <div className="relative">
      <AnimatePresence>
        {open && (
          <motion.div
            id="hints-panel"
            role="region"
            aria-label="Hints"
            className="shadow-float absolute bottom-full right-0 mb-3 w-[min(22rem,calc(100vw-2.5rem))] rounded-card bg-paper-raised p-5"
            style={{ transformOrigin: "100% 100%" }}
            initial={{ opacity: 0, y: reduced ? 0 : 8, scale: reduced ? 1 : 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, transition: tween.fast }}
            transition={{ default: springs.snap, opacity: tween.base }}
          >
            <p className="app-h">Hints for this stage</p>
            {shown === 0 ? (
              <p className="app-small mt-2 text-ink-2">
                Try it first. Open a hint only if you are stuck.
              </p>
            ) : (
              <ul className="mt-3 grid gap-3">
                {list.slice(0, shown).map((h) => (
                  <li key={h} className="app-body">
                    {h}
                  </li>
                ))}
              </ul>
            )}
            {shown < list.length && (
              <button
                type="button"
                onClick={() =>
                  updateAttempt(attempt.id, (a) => ({
                    hintsUsed: { ...a.hintsUsed, [stage]: (a.hintsUsed[stage] ?? 0) + 1 },
                  }))
                }
                className="app-small mt-4 inline-flex h-10 items-center rounded-pill border border-hairline-strong px-4 font-medium hover:bg-paper-sunk"
              >
                {shown === 0 ? "Show a hint" : "Show another hint"}
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
      <button
        type="button"
        aria-expanded={open}
        aria-controls="hints-panel"
        onClick={onToggle}
        className="shadow-float inline-flex h-12 items-center gap-2 rounded-pill bg-paper-raised px-5 text-[15px] font-medium text-ink"
      >
        <Lightbulb size={18} strokeWidth={1.5} aria-hidden />
        Hints
      </button>
    </div>
  );
}
