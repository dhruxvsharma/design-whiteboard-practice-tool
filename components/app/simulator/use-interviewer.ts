"use client";

import { useState } from "react";
import { updateAttempt, type Attempt } from "@/lib/attempt";
import type { Challenge } from "@/lib/challenges";

/**
 * Ask the AI Interviewer (PRD WB-2). The Clarify stage and the floating panel
 * share this, so every question lands in the same conversation. Returns the
 * answer, or null if it failed (the error is kept for display).
 */
export function useInterviewer(challenge: Challenge, attempt: Attempt, locked: boolean) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function ask(q: string): Promise<string | null> {
    const text = q.trim();
    if (!text || pending || locked) return null;
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      setError("You are offline. Your question is kept. Ask again when you are back online.");
      return null;
    }
    setPending(true);
    setError(null);
    try {
      const res = await fetch("/api/interviewer", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          challengeSlug: challenge.slug,
          question: text,
          history: attempt.qa.slice(-12).map(({ q, a }) => ({ q, a })),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.answer) throw new Error(data?.error ?? "No answer came back.");
      updateAttempt(attempt.id, (a) => ({
        qa: [...a.qa, { id: crypto.randomUUID(), q: text, a: data.answer, at: Date.now() }],
      }));
      return data.answer as string;
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : "Could not reach the interviewer. Your question is kept. Try again.");
      return null;
    } finally {
      setPending(false);
    }
  }

  return { ask, pending, error, clearError: () => setError(null) };
}
