import { rubric, RUBRIC_VERSION, type RubricKey } from "@/lib/rubric";

/** Critique (IA 10). Source is AI Critique or a basic automated check. */
export type CritiqueScore = { score: 1 | 2 | 3 | 4 | 5; explanation: string };

export type Critique = {
  source: "ai" | "basic";
  rubricVersion: string;
  createdAt: number;
  summary: string;
  topImprovement: { key: RubricKey; text: string };
  scores: Record<RubricKey, CritiqueScore>;
  strengths: string[];
  /** CR-6: the learner's rating and flag */
  rating?: "helpful" | "not_helpful";
  flag?: { reason: string; note: string; at: number };
};

/** What the client sends to /api/critique. Plain text of the Attempt. */
export type CritiqueInput = {
  challengeSlug: string;
  mode: "interview" | "practice";
  qa: { q: string; a: string }[];
  assumptions: string[];
  chosenUser: string;
  chosenUserWhy: string;
  writeup: { priorities: string; tradeoffs: string; cut: string; test: string };
  followUps: { q: string; a: string }[];
  sketchProvided: boolean;
  hintsUsed: number;
  timeUsedMinutes: number | null;
};

const keys = rubric.map((r) => r.key);
const clip = (s: unknown, n: number) => (typeof s === "string" ? s.trim().slice(0, n) : "");

/** Validate untrusted model output into a Critique, or null if it does not fit. */
export function parseCritique(text: string): Critique | null {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  let raw: unknown;
  try {
    raw = JSON.parse(text.slice(start, end + 1));
  } catch {
    return null;
  }
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;

  const scores = {} as Record<RubricKey, CritiqueScore>;
  const rs = r.scores as Record<string, { score?: unknown; explanation?: unknown }> | undefined;
  if (!rs) return null;
  for (const k of keys) {
    const s = rs[k];
    const n = Number(s?.score);
    const explanation = clip(s?.explanation, 700);
    if (!Number.isInteger(n) || n < 1 || n > 5 || !explanation) return null;
    scores[k] = { score: n as CritiqueScore["score"], explanation };
  }

  const top = r.topImprovement as { key?: unknown; text?: unknown } | undefined;
  const topKey = top?.key as RubricKey;
  const topText = clip(top?.text, 700);
  if (!keys.includes(topKey) || !topText) return null;

  const strengths = Array.isArray(r.strengths)
    ? r.strengths.map((s) => clip(s, 400)).filter(Boolean).slice(0, 4)
    : [];
  const summary = clip(r.summary, 700);
  if (!summary || strengths.length === 0) return null;

  return {
    source: "ai",
    rubricVersion: RUBRIC_VERSION,
    createdAt: Date.now(),
    summary,
    topImprovement: { key: topKey, text: topText },
    scores,
    strengths,
  };
}

/** The weakest rubric item. Ties go to the earlier item, which comes first in a real round. */
export function weakest(scores: Record<RubricKey, CritiqueScore>): RubricKey {
  return keys.reduce((a, b) => (scores[b].score < scores[a].score ? b : a));
}
