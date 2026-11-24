"use client";

import { useEffect } from "react";
import { useAttempts } from "@/lib/attempt";
import { applyAttemptRatings, useRatings } from "@/lib/ratings";

/**
 * Applies Rating changes for any submitted Attempt that has a Critique and has
 * not been applied yet. Safe to run anywhere: applying an Attempt twice does nothing.
 */
export function RatingsSync() {
  const attempts = useAttempts();
  const ratings = useRatings();
  useEffect(() => {
    for (const a of Object.values(attempts)) {
      if (a.status === "submitted" && a.critique && !ratings.applied[a.id]) applyAttemptRatings(a.id, a.critique);
    }
  }, [attempts, ratings]);
  return null;
}
