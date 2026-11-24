import { skills, skillName, type SkillSlug } from "@/lib/skills";
import { START_RATING } from "@/lib/ratings-calc";

/**
 * Onboarding diagnostic (PRD ON-1 to ON-5, IA 7.2): tap-and-chip decision
 * scenarios, one per Skill, no writing. Each answer is an option (0 to 2
 * points, how strong the reasoning move is) plus up to two reason chips (1
 * point if any chosen chip is a sound reason). So a Skill scores 0 to 3, and
 * the result is a starting estimate, not a verdict. The data is plain so more
 * scenarios can be added per Skill without touching the logic.
 */
export type Goal = "basics" | "interview" | "level-up";

export const goals: { id: Goal; label: string; text: string }[] = [
  { id: "basics", label: "Learn the basics", text: "New to product thinking. Build the fundamentals." },
  { id: "interview", label: "Prep for interviews", text: "Practice full rounds under time pressure." },
  { id: "level-up", label: "Level up", text: "Already working. Sharpen your judgment." },
];

export type DiagItem = {
  id: string;
  skill: SkillSlug;
  scenario: string;
  options: { id: string; label: string; points: 0 | 1 | 2 }[];
  chips: { id: string; label: string; good: boolean }[];
};

export const diagnostic: DiagItem[] = [
  {
    id: "d-framing",
    skill: "problem-framing",
    scenario: "Sign-ups dropped 20% last month. Your lead asks you to redesign the sign-up page.",
    options: [
      { id: "a", label: "Start redesigning the page", points: 0 },
      { id: "b", label: "Ask what changed, and for whom", points: 2 },
      { id: "c", label: "A/B test a new layout", points: 1 },
    ],
    chips: [
      { id: "1", label: "A redesign was requested", good: false },
      { id: "2", label: "The cause is still unknown", good: true },
      { id: "3", label: "Data will settle it", good: false },
    ],
  },
  {
    id: "d-user",
    skill: "user-prioritization",
    scenario: "A travel app serves families, solo travelers and business travelers. You can design for one this quarter.",
    options: [
      { id: "a", label: "Families, the biggest group", points: 1 },
      { id: "b", label: "Whoever drives the most revenue", points: 2 },
      { id: "c", label: "All three, lightly", points: 0 },
    ],
    chips: [
      { id: "1", label: "Value per user, from data", good: true },
      { id: "2", label: "Treating everyone equally", good: false },
      { id: "3", label: "They are easiest to reach", good: false },
    ],
  },
  {
    id: "d-tradeoffs",
    skill: "tradeoffs",
    scenario: "Your team can ship a rough version this week, or a polished one in a month.",
    options: [
      { id: "a", label: "Ship rough this week", points: 1 },
      { id: "b", label: "Polish for a month", points: 1 },
      { id: "c", label: "Ship rough, polish what people use", points: 2 },
    ],
    chips: [
      { id: "1", label: "I gain learning, give up polish", good: true },
      { id: "2", label: "I gain polish, give up time", good: true },
      { id: "3", label: "Nothing is lost either way", good: false },
    ],
  },
  {
    id: "d-feasibility",
    skill: "feasibility",
    scenario: "Your design needs real-time sync. Engineering says three months. You have one.",
    options: [
      { id: "a", label: "Keep the design, ask for more time", points: 0 },
      { id: "b", label: "Cut to a version that fits a month", points: 2 },
      { id: "c", label: "Ship it as designed, fix later", points: 0 },
    ],
    chips: [
      { id: "1", label: "The time limit is fixed", good: true },
      { id: "2", label: "The design matters most", good: false },
      { id: "3", label: "We will manage somehow", good: false },
    ],
  },
  {
    id: "d-viability",
    skill: "business-viability",
    scenario: "A feature delights users but costs money to run and earns no revenue.",
    options: [
      { id: "a", label: "Keep it, users love it", points: 0 },
      { id: "b", label: "Measure what it does for retention", points: 2 },
      { id: "c", label: "Remove it to cut costs", points: 1 },
    ],
    chips: [
      { id: "1", label: "Delight alone justifies it", good: false },
      { id: "2", label: "I need a number for its value", good: true },
      { id: "3", label: "Cost is all that matters", good: false },
    ],
  },
  {
    id: "d-scoping",
    skill: "scoping",
    scenario: "You have eight good ideas and one month.",
    options: [
      { id: "a", label: "Build the three most exciting", points: 1 },
      { id: "b", label: "Rank by the goal, build the top two", points: 2 },
      { id: "c", label: "Build all eight, smaller", points: 0 },
    ],
    chips: [
      { id: "1", label: "A goal makes ranking possible", good: true },
      { id: "2", label: "Excitement keeps teams going", good: false },
      { id: "3", label: "Smaller means doable", good: false },
    ],
  },
  {
    id: "d-communication",
    skill: "communication",
    scenario: "You must explain a design change to a busy executive on one slide.",
    options: [
      { id: "a", label: "Show every option you considered", points: 0 },
      { id: "b", label: "State the recommendation and why", points: 2 },
      { id: "c", label: "Walk through the research timeline", points: 1 },
    ],
    chips: [
      { id: "1", label: "They need the decision first", good: true },
      { id: "2", label: "Completeness builds trust", good: false },
      { id: "3", label: "Process shows rigor", good: false },
    ],
  },
  {
    id: "d-systems",
    skill: "systems-thinking",
    scenario: "You speed up checkout by removing the address confirmation step.",
    options: [
      { id: "a", label: "Ship it, faster is better", points: 0 },
      { id: "b", label: "Ask what it might break downstream", points: 2 },
      { id: "c", label: "Test only the checkout screen", points: 1 },
    ],
    chips: [
      { id: "1", label: "Changes ripple to other teams", good: true },
      { id: "2", label: "Speed is the whole goal", good: false },
      { id: "3", label: "The screen is the product", good: false },
    ],
  },
];

export type Answer = { option: string; chips: string[] };
export const MAX_CHIPS = 2;
export const MAX_ITEM_SCORE = 3;

export function itemScore(item: DiagItem, a: Answer | undefined): number {
  if (!a) return 0;
  const opt = item.options.find((o) => o.id === a.option)?.points ?? 0;
  const sound = a.chips.slice(0, MAX_CHIPS).some((c) => item.chips.find((x) => x.id === c)?.good);
  return opt + (sound ? 1 : 0);
}

/** Score per Skill from 0 to 1. Skills without an item are omitted. */
export function skillScores(answers: Record<string, Answer>): Partial<Record<SkillSlug, number>> {
  const out: Partial<Record<SkillSlug, number>> = {};
  for (const item of diagnostic) out[item.skill] = itemScore(item, answers[item.id]) / MAX_ITEM_SCORE;
  return out;
}

/** Starting Rating from a score: 450 for 0, 500 for half, 550 for full marks. */
export function startingRating(score: number): number {
  return START_RATING - 50 + Math.round(score * 100);
}

export function startingRatings(scores: Partial<Record<SkillSlug, number>>): Partial<Record<SkillSlug, number>> {
  return Object.fromEntries(Object.entries(scores).map(([k, v]) => [k, startingRating(v as number)]));
}

/**
 * The personal decision profile as one plain sentence (ON-4), such as "Strong
 * on user prioritization and tradeoffs. Most room to grow in feasibility."
 */
export function profileSummary(scores: Partial<Record<SkillSlug, number>>): { strong: SkillSlug[]; weak: SkillSlug[]; text: string } {
  const ranked = skills
    .map((s, i) => ({ slug: s.slug, score: scores[s.slug] ?? 0, i }))
    .sort((a, b) => b.score - a.score || a.i - b.i);
  const top = ranked[0]?.score ?? 0;
  const bottom = ranked[ranked.length - 1]?.score ?? 0;
  const lc = (s: SkillSlug) => skillName(s).toLowerCase();

  if (top === bottom) {
    return { strong: [], weak: [], text: "Your answers were even across the eight Skills, so no one stands out yet." };
  }
  const strong = ranked.filter((r) => r.score === top && r.score >= 2 / 3).slice(0, 2).map((r) => r.slug);
  // Ties break by path order, the same way the recommended first Lesson does.
  const weak = ranked.filter((r) => r.score === bottom && r.score <= 1 / 3).sort((a, b) => a.i - b.i).slice(0, 2).map((r) => r.slug);
  const list = (a: SkillSlug[]) => (a.length === 2 ? `${lc(a[0])} and ${lc(a[1])}` : lc(a[0]));

  const parts: string[] = [];
  if (strong.length) parts.push(`Strong on ${list(strong)}.`);
  if (weak.length) parts.push(`Most room to grow in ${list(weak)}.`);
  if (parts.length === 0) {
    const low = ranked.filter((r) => r.score === bottom).sort((a, b) => a.i - b.i)[0].slug;
    parts.push(`Your lowest area was ${lc(low)}.`);
  }
  return { strong, weak, text: parts.join(" ") };
}

/** Where a learner is allowed to be before onboarding ends (IA role table). */
export function isOnboarded(state: { completedAt?: number }, hasActivity: boolean): boolean {
  return Boolean(state.completedAt) || hasActivity;
}

/** First unanswered question (0-based), or the length when every one is answered. */
export function firstUnanswered(answers: Record<string, Answer>): number {
  const i = diagnostic.findIndex((d) => !answers[d.id]);
  return i === -1 ? diagnostic.length : i;
}
