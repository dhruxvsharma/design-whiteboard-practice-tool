"use client";

import { Attempt, formatClock, remainingMs } from "@/lib/attempt";
import type { Challenge } from "@/lib/challenges";

/**
 * The clock. Interview mode counts down and is strict. Practice mode shows the
 * same number as a soft guide that never locks anything.
 */
export function Timer({
  attempt,
  challenge,
  now,
}: {
  attempt: Attempt;
  challenge: Challenge;
  now: number;
}) {
  const remaining = remainingMs(attempt, challenge, now);
  const started = Boolean(attempt.startedAt);
  const minutesLeft = Math.ceil(remaining / 60_000);
  const announce = started && attempt.mode === "interview" && [10, 5, 1].includes(minutesLeft)
    ? `${minutesLeft} ${minutesLeft === 1 ? "minute" : "minutes"} left`
    : "";
  const label = attempt.mode === "interview" ? "Interview mode" : "Practice mode";

  return (
    <div className="text-right">
      <p className="tabular text-[20px] font-semibold leading-none" aria-hidden>
        {started ? formatClock(remaining) : `${challenge.minutes}:00`}
      </p>
      <p className="app-micro mt-1 text-ink-2">
        {label}
        {!started && " · starts at Clarify"}
        {started && attempt.mode === "interview" && minutesLeft <= 5 && minutesLeft > 0 && " · 5 min left"}
        {started && remaining < 0 && attempt.mode === "practice" && " · over the guide"}
      </p>
      <span className="sr-only-text" role="timer" aria-live="polite">
        {announce}
      </span>
    </div>
  );
}
