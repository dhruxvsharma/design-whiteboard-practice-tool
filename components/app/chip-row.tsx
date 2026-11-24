"use client";

import { motion } from "motion/react";
import { chips, type Chip } from "@/lib/drills";

/** Tradeoff chips (IA 9.2). A chip is either optimized for or given up, never both. */
export function ChipRow({
  title,
  tone,
  selected,
  blocked,
  disabled,
  onToggle,
}: {
  title: string;
  tone: "opt" | "give";
  selected: Chip[];
  blocked: Chip[];
  disabled: boolean;
  onToggle: (c: Chip) => void;
}) {
  const on =
    tone === "opt"
      ? "bg-optimizes-soft text-optimizes border-optimizes"
      : "bg-gives-up-soft text-gives-up border-gives-up";
  return (
    <div role="group" aria-label={title}>
      <p className="app-h">{title}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {chips.map((c) => {
          const isOn = selected.includes(c);
          const isBlocked = blocked.includes(c);
          return (
            <motion.button
              key={c}
              type="button"
              aria-pressed={isOn}
              disabled={disabled || isBlocked}
              onClick={() => onToggle(c)}
              whileTap={{ scale: 0.96 }}
              transition={{ type: "spring", duration: 0.28, bounce: 0.15 }}
              className={`app-micro relative h-8 rounded-pill border px-3.5 before:absolute before:-inset-[6px] before:content-[''] disabled:cursor-not-allowed ${
                isOn ? on : "border-hairline-strong bg-paper-raised text-ink"
              } ${isBlocked ? "opacity-35" : ""}`}
            >
              {c}
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}
