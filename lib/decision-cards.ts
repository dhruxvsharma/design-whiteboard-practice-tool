import { chips, type Chip } from "@/lib/drills";
import type { SkillSlug } from "@/lib/skills";

/**
 * Decision Cards (IA 10, PRD DM-1): one extracted decision with its tradeoff.
 * Pure types and validation, safe on the server. The device-local store is in
 * decision-cards-store.ts.
 */
export type DraftCard = {
  id: string;
  decision: string;
  optimizedFor: string;
  gaveUp: string;
  optimizedChips: Chip[];
  gaveUpChips: Chip[];
};

export type DecisionCard = DraftCard & {
  /** Id of the source: an Attempt id, or a Drill response id when source is "drill" */
  attemptId: string;
  /** Empty for cards that came from a Drill */
  challengeSlug: string;
  /** Cards saved before Drills could create them have no source, which means "attempt" */
  source?: "attempt" | "drill";
  drillSlug?: string;
  skills: SkillSlug[];
  createdAt: number;
};

const clip = (s: unknown, n: number) => (typeof s === "string" ? s.trim().slice(0, n) : "");
const asChips = (v: unknown): Chip[] =>
  Array.isArray(v) ? (v.filter((c): c is Chip => (chips as readonly string[]).includes(c as string)) as Chip[]) : [];

/** Validate untrusted model output into draft cards. Returns null if nothing usable. */
export function parseCards(text: string): DraftCard[] | null {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  let raw: unknown;
  try {
    raw = JSON.parse(text.slice(start, end + 1));
  } catch {
    return null;
  }
  const list = (raw as { cards?: unknown })?.cards;
  if (!Array.isArray(list)) return null;
  const cards: DraftCard[] = [];
  for (const c of list.slice(0, 5)) {
    const decision = clip(c?.decision, 300);
    if (!decision) continue;
    const optimizedChips = asChips(c?.optimizedChips);
    cards.push({
      id: crypto.randomUUID(),
      decision,
      optimizedFor: clip(c?.optimizedFor, 200),
      gaveUp: clip(c?.gaveUp, 200),
      optimizedChips,
      gaveUpChips: asChips(c?.gaveUpChips).filter((x) => !optimizedChips.includes(x)),
    });
  }
  return cards.length ? cards : null;
}
