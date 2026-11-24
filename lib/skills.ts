/** The 8 Skills (IA section 9.1). One name per concept: Skill. */
export const skills = [
  { slug: "problem-framing", name: "Problem framing" },
  { slug: "user-prioritization", name: "User prioritization" },
  { slug: "tradeoffs", name: "Tradeoffs" },
  { slug: "feasibility", name: "Feasibility" },
  { slug: "business-viability", name: "Business viability" },
  { slug: "scoping", name: "Prioritization and scoping" },
  { slug: "communication", name: "Communication" },
  { slug: "systems-thinking", name: "Systems thinking" },
] as const;

export type SkillSlug = (typeof skills)[number]["slug"];

export function skillName(slug: SkillSlug) {
  return skills.find((s) => s.slug === slug)?.name ?? slug;
}

export type Difficulty = "Beginner" | "Intermediate" | "Advanced";

/** One-sentence definitions and common mistakes (IA 8.2, Skill page). */
export const skillInfo: Record<SkillSlug, { definition: string; mistakes: string[] }> = {
  "problem-framing": {
    definition: "Defining who struggles, where, and why before choosing a solution.",
    mistakes: ["Starting from a solution", "Describing symptoms as the problem", "Skipping the user and the goal"],
  },
  "user-prioritization": {
    definition: "Choosing which user to serve first, and defending the choice.",
    mistakes: ["Serving everyone equally", "Picking the loudest user", "Not saying why"],
  },
  tradeoffs: {
    definition: "Naming what a choice optimizes for and what it gives up.",
    mistakes: ["Presenting choices as free", "Naming costs for only one option", "Forgetting what would change your mind"],
  },
  feasibility: {
    definition: "Judging what can be built, by this team, within these limits.",
    mistakes: ["Ignoring stated constraints", "Proposing everything", "Not saying what to cut or test"],
  },
  "business-viability": {
    definition: "Weighing a design against what it earns, costs and delays.",
    mistakes: ["Ignoring the cost of delay", "Treating revenue as someone else's job", "Having no success measure"],
  },
  scoping: {
    definition: "Deciding what is in this release and what waits, in a stated order.",
    mistakes: ["A list with no order", "Cutting nothing", "Prioritizing without a reason"],
  },
  communication: {
    definition: "Making your reasoning easy to follow without you in the room.",
    mistakes: ["Burying the decision", "Skipping structure", "A sketch and words that disagree"],
  },
  "systems-thinking": {
    definition: "Seeing how a change ripples through people, teams and time.",
    mistakes: ["Looking only at the screen", "Ignoring second-order effects", "Having no plan for how it could fail"],
  },
};
