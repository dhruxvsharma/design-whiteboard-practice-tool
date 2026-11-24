/**
 * Calibration (PRD DM-4): stated confidence against the result, over time.
 * Confidence and result are both 1 to 5. An Attempt's result is the mean of
 * its Rubric scores. A Journal Entry's result is how well it turned out.
 */
export const MIN_CALIBRATION_ENTRIES = 5; // placeholder number, as in the IA

export type CalibrationEntry = {
  id: string;
  source: "attempt" | "journal";
  label: string;
  confidence: number;
  result: number;
  at: number;
  href: string;
};

export type Calibration = {
  n: number;
  enough: boolean;
  /** Mean of (confidence minus result). Positive means more confident than the results. */
  bias: number;
  verdict: "close" | "over" | "under" | "none";
  buckets: { confidence: number; n: number; avgResult: number | null }[];
};

export function buildCalibration(entries: CalibrationEntry[]): Calibration {
  const n = entries.length;
  const bias = n ? entries.reduce((s, e) => s + (e.confidence - e.result), 0) / n : 0;
  const buckets = [1, 2, 3, 4, 5].map((c) => {
    const rows = entries.filter((e) => e.confidence === c);
    return {
      confidence: c,
      n: rows.length,
      avgResult: rows.length ? rows.reduce((s, e) => s + e.result, 0) / rows.length : null,
    };
  });
  return {
    n,
    enough: n >= MIN_CALIBRATION_ENTRIES,
    bias,
    verdict: n === 0 ? "none" : Math.abs(bias) < 0.5 ? "close" : bias > 0 ? "over" : "under",
    buckets,
  };
}

export const verdictText: Record<Calibration["verdict"], string> = {
  none: "",
  close: "Your confidence has been close to your results.",
  over: "You have tended to be more confident than your results.",
  under: "You have tended to be less confident than your results.",
};
