"use client";

import { useMemo } from "react";
import { useAttempts } from "@/lib/attempt";
import type { CalibrationEntry } from "@/lib/calibration";
import { getChallenge } from "@/lib/challenges";
import { journalStore } from "@/lib/journal";
import { rubric } from "@/lib/rubric";

/** Every answer that has both a confidence rating and a result. */
export function useCalibrationEntries(): CalibrationEntry[] {
  const attempts = useAttempts();
  const journal = journalStore.use();
  return useMemo(() => {
    const out: CalibrationEntry[] = [];
    for (const a of Object.values(attempts)) {
      if (a.status !== "submitted" || !a.critique || a.confidence === undefined) continue;
      const mean = rubric.reduce((s, r) => s + a.critique!.scores[r.key].score, 0) / rubric.length;
      out.push({
        id: a.id,
        source: "attempt",
        label: getChallenge(a.challengeSlug)?.title ?? "Attempt",
        confidence: a.confidence,
        result: Math.round(mean * 10) / 10,
        at: a.submittedAt ?? a.savedAt,
        href: `/challenges/${a.challengeSlug}/attempts/${a.id}/critique`,
      });
    }
    for (const j of journal) {
      if (j.status !== "revisited" || !j.outcome) continue;
      out.push({
        id: j.id,
        source: "journal",
        label: j.title,
        confidence: j.confidence,
        result: j.outcome.result,
        at: j.outcome.at,
        href: `/progress/journal/${j.id}`,
      });
    }
    return out.sort((a, b) => b.at - a.at);
  }, [attempts, journal]);
}
