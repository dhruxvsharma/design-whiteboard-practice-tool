"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useId, useState } from "react";
import { GivesUp, Optimizes } from "@/components/highlight";
import { useSprings } from "@/components/surface";
import { tween } from "@/lib/motion";

const levels = [
  {
    id: "junior",
    label: "Junior",
    framing: "Make the form shorter and easier to fill in.",
    optimizes: "fewer fields",
    givesUp: "support for unusual addresses",
  },
  {
    id: "mid",
    label: "Mid",
    framing: "Reduce failed deliveries, not just form errors.",
    optimizes: "address accuracy",
    givesUp: "a few extra seconds at checkout",
  },
  {
    id: "senior",
    label: "Senior",
    framing: "Treat shipping as a trust moment before payment.",
    optimizes: "buyer confidence",
    givesUp: "a simpler first release",
  },
  {
    id: "lead",
    label: "Lead",
    framing: "Decide which delivery promises the business can keep.",
    optimizes: "reliable delivery promises",
    givesUp: "carrier flexibility",
  },
] as const;

export function Perspectives() {
  const [selected, setSelected] = useState<(typeof levels)[number]["id"]>("junior");
  const springs = useSprings();
  const reduced = useReducedMotion();
  const pillId = useId();
  const level = levels.find((l) => l.id === selected)!;

  return (
    <div className="mt-14">
      <div className="shadow-card rounded-card bg-paper-raised p-6 md:p-8">
        <p className="t-small text-ink-2">The problem</p>
        <p className="mt-1 font-serif text-[28px] leading-[1.15]">
          Redesign the shipping step of a checkout.
        </p>

        <div
          role="tablist"
          aria-label="Level"
          className="mt-8 inline-flex flex-wrap gap-1 rounded-pill border border-hairline bg-paper p-1"
        >
          {levels.map((l) => {
            const on = l.id === selected;
            return (
              <button
                key={l.id}
                role="tab"
                id={`${pillId}-${l.id}`}
                aria-selected={on}
                aria-controls={`${pillId}-panel`}
                onClick={() => setSelected(l.id)}
                className={`relative rounded-pill px-4 py-2 text-[15px] font-medium transition-colors duration-150 ${
                  on ? "text-paper" : "text-ink-2 hover:text-ink"
                }`}
              >
                {on && (
                  <motion.span
                    layoutId={`${pillId}-pill`}
                    transition={springs.snap}
                    className="absolute inset-0 rounded-pill bg-ink"
                  />
                )}
                <span className="relative">{l.label}</span>
              </button>
            );
          })}
        </div>

        <div
          role="tabpanel"
          id={`${pillId}-panel`}
          aria-labelledby={`${pillId}-${selected}`}
          className="mt-8 min-h-[11rem]"
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={level.id}
              initial={{ opacity: 0, y: reduced ? 0 : 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, transition: tween.fast }}
              transition={{ default: springs.soft, opacity: tween.base }}
            >
              <p className="font-serif text-[32px] leading-[1.15] md:text-[40px]">
                {level.framing}
              </p>
              <p className="t-body mt-6 max-w-[34rem] leading-9">
                Optimizes for <Optimizes>{level.optimizes}</Optimizes>. Gives up{" "}
                <GivesUp>{level.givesUp}</GivesUp>.
              </p>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
      <p className="t-small mt-4 text-ink-2">
        Illustration. Real Perspectives are written by designers at each level
        and labeled by level and domain.
      </p>
    </div>
  );
}
