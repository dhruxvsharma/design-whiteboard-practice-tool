"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { MessageSquareText, PenLine, Layers, Lightbulb } from "lucide-react";
import { useRef, useState } from "react";
import { useSprings } from "@/components/surface";
import { useMediaQuery } from "@/hooks/use-media-query";
import { tween } from "@/lib/motion";

const steps = [
  {
    id: "attempt",
    label: "Attempt",
    Icon: PenLine,
    text: "Take a timed problem. Ask the interviewer questions, sketch, then write up your priorities and tradeoffs.",
  },
  {
    id: "critique",
    label: "Critique",
    Icon: MessageSquareText,
    text: "Get scored on framing, prioritization, tradeoffs, communication and feasibility. Never on visuals.",
  },
  {
    id: "perspectives",
    label: "Perspectives",
    Icon: Layers,
    text: "Unlock the same problem solved at Junior, Mid, Senior and Lead levels.",
  },
  {
    id: "lesson",
    label: "Lesson",
    Icon: Lightbulb,
    text: "A 60 to 90 second lesson on the exact concept you were missing. Then try again.",
  },
] as const;

/**
 * Focus row (docs/design.md 9.6): hover or focus one item, the rest quiet down,
 * its label pill morphs, and a preview rises. Blur is desktop only.
 */
export function LoopRow() {
  const [active, setActive] = useState<string | null>(null);
  const springs = useSprings();
  const reduced = useReducedMotion();
  const desktop = useMediaQuery("(min-width: 768px)");
  const lastPointer = useRef<string>("mouse");
  const blur = desktop && !reduced;
  const current = steps.find((s) => s.id === active);

  return (
    <div>
      <ul className="grid grid-cols-2 gap-x-6 gap-y-12 md:grid-cols-4">
        {steps.map((s, i) => {
          const isActive = active === s.id;
          const dim = active !== null && !isActive;
          return (
            <li
              key={s.id}
              className={`relative flex justify-center ${isActive ? "z-10" : ""}`}
            >
              <motion.button
                type="button"
                aria-expanded={isActive}
                onPointerDown={(e) => (lastPointer.current = e.pointerType)}
                onPointerEnter={(e) => e.pointerType === "mouse" && setActive(s.id)}
                onPointerLeave={(e) => e.pointerType === "mouse" && setActive(null)}
                onFocus={() => setActive(s.id)}
                onBlur={() => setActive(null)}
                onClick={() => {
                  if (lastPointer.current !== "mouse")
                    setActive((a) => (a === s.id ? null : s.id));
                }}
                animate={{
                  opacity: dim ? 0.35 : 1,
                  filter: blur && dim ? "blur(4px)" : "blur(0px)",
                }}
                transition={tween.base}
                className="flex flex-col items-center gap-4 rounded-card p-2"
              >
                <span className="grid size-[72px] place-items-center rounded-[20px] border border-hairline bg-paper-raised text-ink shadow-card">
                  <s.Icon size={28} strokeWidth={1.5} aria-hidden />
                </span>
                <motion.span
                  layout
                  transition={springs.snap}
                  className={`rounded-pill px-4 py-1.5 text-[14px] font-medium transition-colors duration-150 ${
                    isActive ? "bg-ink text-paper" : "bg-paper-sunk text-ink-2"
                  }`}
                >
                  <motion.span layout="position" className="block">
                    {isActive ? `Step ${i + 1} of 4` : s.label}
                  </motion.span>
                </motion.span>
              </motion.button>

              <AnimatePresence>
                {isActive && desktop && (
                  <motion.div
                    key="preview"
                    role="status"
                    className="pointer-events-none absolute bottom-full left-1/2 mb-3 w-64 -translate-x-1/2 rounded-card bg-paper-raised p-4 text-left shadow-float"
                    style={{ transformOrigin: "50% 100%" }}
                    initial={{ opacity: 0, y: reduced ? 0 : 16, scale: reduced ? 1 : 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, transition: tween.fast }}
                    transition={{ default: springs.settle, opacity: tween.base }}
                  >
                    <p className="t-h3 text-[20px]">{s.label}</p>
                    <p className="t-small mt-1 text-ink-2">{s.text}</p>
                  </motion.div>
                )}
              </AnimatePresence>
            </li>
          );
        })}
      </ul>

      <div className="mt-10 min-h-[7.5rem] md:hidden">
        <AnimatePresence mode="wait">
          {current && (
            <motion.div
              key={current.id}
              role="status"
              className="rounded-card bg-paper-raised p-4 shadow-card"
              initial={{ opacity: 0, y: reduced ? 0 : 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, transition: tween.fast }}
              transition={{ default: springs.soft, opacity: tween.base }}
            >
              <p className="t-h3 text-[20px]">{current.label}</p>
              <p className="t-small mt-1 text-ink-2">{current.text}</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <motion.p
        className="t-body mx-auto mt-16 hidden max-w-[28rem] text-center text-ink-2 md:block"
        animate={{
          opacity: active ? 0.35 : 1,
          filter: blur && active ? "blur(4px)" : "blur(0px)",
        }}
        transition={tween.base}
      >
        Repeat until the reasoning feels natural.
      </motion.p>
    </div>
  );
}
