import type { SkillSlug } from "@/lib/skills";

/**
 * The Rubric (PRD 6.5, IA 9.1). Fixed criteria, versioned. Critique scores
 * reasoning, never visuals. Each item maps to exactly one Skill (IA rule 3).
 *
 * Note: user-prioritization, business-viability and systems-thinking have no
 * rubric item, so Critique cannot move those Skills yet. Open question for the
 * Rubric owner.
 */
export const RUBRIC_VERSION = "2026-10-a";

export type RubricKey =
  | "framing"
  | "prioritization"
  | "tradeoffs"
  | "communication"
  | "feasibility";

export type RubricItem = {
  key: RubricKey;
  label: string;
  skill: SkillSlug;
  question: string;
  /** Calibrated anchors for scores 1, 3 and 5 (PRD CR-7) */
  anchors: { 1: string; 3: string; 5: string };
};

export const rubric: RubricItem[] = [
  {
    key: "framing",
    label: "Problem framing",
    skill: "problem-framing",
    question: "Did you pin down the real problem, the user and the goal before designing?",
    anchors: {
      1: "Starts designing with no clarifying questions and no named user.",
      3: "Asks some useful questions and names a user, but the goal or the constraints stay vague.",
      5: "Restates the problem in their own words, asks questions that change the approach, and picks a user with a clear reason.",
    },
  },
  {
    key: "prioritization",
    label: "Prioritization",
    skill: "scoping",
    question: "Did you decide what matters most, and say why?",
    anchors: {
      1: "Lists ideas with no order and no reason.",
      3: "Puts one thing first with a reason, but the reason is generic.",
      5: "Ranks by a stated goal, explains why the top item beats the next one, and ties it to the user and the metric.",
    },
  },
  {
    key: "tradeoffs",
    label: "Tradeoffs",
    skill: "tradeoffs",
    question: "Did you say what each choice optimizes for and what it gives up?",
    anchors: {
      1: "Presents choices as simply good, with no cost named.",
      3: "Names a cost for the main choice but not for the alternatives.",
      5: "Names what each key choice optimizes for and gives up, compares against a real alternative, and says what would change the decision.",
    },
  },
  {
    key: "communication",
    label: "Communication",
    skill: "communication",
    question: "Could someone follow your reasoning without you in the room?",
    anchors: {
      1: "Fragments with no structure. The reasoning cannot be followed.",
      3: "Readable and mostly complete, but the order or emphasis makes the reader work.",
      5: "Clear structure, the answer first, reasoning in a logical order, and the sketch and words support each other.",
    },
  },
  {
    key: "feasibility",
    label: "Feasibility awareness",
    skill: "feasibility",
    question: "Did you respect the constraints and say what you would cut and test?",
    anchors: {
      1: "Ignores the stated constraints and proposes everything.",
      3: "Acknowledges a constraint and cuts something, but does not say how to check the riskiest assumption.",
      5: "Designs inside the constraints, cuts on purpose with a reason, and names a cheap test for the riskiest assumption.",
    },
  },
];

export const rubricByKey = Object.fromEntries(rubric.map((r) => [r.key, r])) as Record<
  RubricKey,
  RubricItem
>;

export const scoreWords = ["", "Not yet shown", "Emerging", "Solid", "Strong", "Standout"] as const;
