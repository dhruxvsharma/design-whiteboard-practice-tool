import type { Critique, CritiqueInput, CritiqueScore } from "@/lib/critique";
import { RUBRIC_VERSION, type RubricKey } from "@/lib/rubric";
import { weakest } from "@/lib/critique";

/**
 * Basic automated check. Used when no AI key is configured or the AI call
 * fails. It looks at structure and signals in the text, not at meaning, and
 * says so in the interface. The real first pass is the AI Critique (CR-1).
 */
const words = (s: string) => (s.trim() ? s.trim().split(/\s+/).length : 0);
const count = (s: string, patterns: RegExp[]) =>
  patterns.reduce((n, p) => n + (s.match(p)?.length ?? 0), 0);
const clamp = (n: number) => Math.max(1, Math.min(5, Math.round(n))) as CritiqueScore["score"];

const CATEGORIES: { name: string; re: RegExp }[] = [
  { name: "the user", re: /\b(user|users|customer|customers|who|people|persona|audience|segment)\b/i },
  { name: "the goal or metric", re: /\b(goal|metric|success|measure|kpi|objective|north star)\b/i },
  { name: "constraints", re: /\b(constraint|timeline|budget|team|resources|deadline|scope|limit|capacity|weeks|quarter)\b/i },
  { name: "the problem and evidence", re: /\b(data|evidence|research|why|how many|how often|currently|today|problem|pain)\b/i },
];

export function basicCritique(input: CritiqueInput, constraintWords: string[]): Critique {
  const w = input.writeup;
  const questions = input.qa.map((t) => t.q).join(" ");
  const allText = [w.priorities, w.tradeoffs, w.cut, w.test, input.chosenUserWhy, ...input.assumptions].join(" ");

  // Framing
  const covered = CATEGORIES.filter((c) => c.re.test(questions));
  const missed = CATEGORIES.filter((c) => !c.re.test(questions));
  let framing = 1 + Math.min(covered.length, 3);
  if (input.chosenUser.trim() && words(input.chosenUserWhy) >= 8 && covered.length >= 2) framing += 1;
  if (!input.chosenUser.trim()) framing = Math.min(framing, 2);

  // Prioritization
  const pw = words(w.priorities);
  const reasons = count(w.priorities, [
    /\bbecause\b/gi, /\bso that\b/gi, /\bsince\b/gi, /\bfirst\b/gi, /\bover\b/gi,
    /\binstead\b/gi, /\brather than\b/gi, /\bbefore\b/gi, /\bmatters?\b/gi, /\bmost\b/gi,
  ]);
  const ties = /\b(goal|metric|success|measure|user)\b/i.test(w.priorities);
  let prioritization = pw < 12 ? 1 : reasons === 0 ? 2 : reasons < 3 ? 3 : 4;
  if (prioritization === 4 && (pw < 45 || !ties)) prioritization = 3;
  if (prioritization === 4 && reasons >= 5 && pw >= 80 && ties) prioritization = 5;

  // Tradeoffs
  const tw = words(w.tradeoffs);
  const costs = count(w.tradeoffs, [
    /\bgives? up\b/gi, /\bgave up\b/gi, /\bcosts?\b/gi, /\bat the expense\b/gi, /\binstead of\b/gi,
    /\brather than\b/gi, /\btrade-?offs?\b/gi, /\bdownside\b/gi, /\brisk\b/gi, /\bsacrific/gi,
    /\bwon'?t\b/gi, /\bbut\b/gi, /\bhowever\b/gi,
  ]);
  const optimizes = count(w.tradeoffs, [/\boptimi[sz]/gi, /\bprioriti[sz]/gi]);
  let tradeoffs = tw < 8 ? 1 : costs === 0 ? 2 : 3;
  if (costs >= 2 && (optimizes >= 1 || tw >= 40)) tradeoffs = 4;
  if (costs >= 3 && optimizes >= 1 && tw >= 60) tradeoffs = 5;

  // Communication
  const filled = [w.priorities, w.tradeoffs, w.cut, w.test].filter((s) => words(s) >= 3).length;
  const total = words([w.priorities, w.tradeoffs, w.cut, w.test].join(" "));
  const answered = input.followUps.filter((f) => words(f.a) >= 3).length;
  let communication = 1;
  if (filled >= 2) communication++;
  if (filled === 4) communication++;
  if (total >= 150) communication++;
  if (input.sketchProvided || answered > 0) communication++;

  // Feasibility
  const hits = constraintWords.filter((c) => new RegExp(`\\b${c}\\b`, "i").test(allText)).length;
  let feasibility = 1;
  if (words(w.cut) >= 4) feasibility++;
  if (words(w.test) >= 4) feasibility++;
  if (hits >= 1) feasibility++;
  if (hits >= 3 || (hits >= 2 && words(w.cut) >= 12)) feasibility++;

  const scores: Record<RubricKey, CritiqueScore> = {
    framing: {
      score: clamp(framing),
      explanation: input.qa.length === 0
        ? "You did not ask any clarifying questions, so the framing rests on assumptions. Ask who the user is, what success means and what is fixed before you design."
        : `You asked ${input.qa.length} ${input.qa.length === 1 ? "question" : "questions"} touching ${covered.length ? covered.map((c) => c.name).join(", ") : "none of the core areas"}.${missed.length ? ` Nothing you asked reached ${missed.map((c) => c.name).join(" or ")}.` : ""}${input.chosenUser.trim() ? "" : " You also did not name one user to design for first."}`,
    },
    prioritization: {
      score: clamp(prioritization),
      explanation: pw < 12
        ? "Your priorities are very short. Say what comes first and why it beats the next thing."
        : reasons === 0
          ? "You list priorities but give no reasons. Add a because: why this first, for this user, against this goal?"
          : ties
            ? "You give reasons and connect them to a user or goal. To go further, say why your first priority beats your second."
            : "You give reasons, but they are not tied to the user or the success measure. Anchor the order to one of them.",
    },
    tradeoffs: {
      score: clamp(tradeoffs),
      explanation: tw < 8
        ? "Your tradeoffs section is too short to show a tradeoff. For your main choice, say what it optimizes for and what it gives up."
        : costs === 0
          ? "You describe choices without naming a cost. Every option gives something up. Say what, for your main choice and for one alternative."
          : optimizes >= 1
            ? "You name costs and what you optimized for. Strengthen it by comparing against a real alternative and saying what would change your mind."
            : `You name costs (${costs} signals) but not what each choice optimizes for. Pair every cost with the thing you were protecting.`,
    },
    communication: {
      score: clamp(communication),
      explanation: `${filled} of 4 write-up sections have real content, about ${total} words in total.${input.sketchProvided ? " You added a sketch." : " You did not add a sketch."}${answered ? ` You answered ${answered} follow-up${answered === 1 ? "" : "s"}.` : ""} ${filled < 4 ? "Fill the empty sections so the reasoning can be followed end to end." : "Lead with your answer so a reader gets it in the first two lines."}`,
    },
    feasibility: {
      score: clamp(feasibility),
      explanation: hits === 0
        ? "Nothing in your answer refers to the stated constraints. Say how the timeline, team or existing systems shaped what you chose."
        : words(w.test) < 4
          ? `You referred to the constraints (${hits} ${hits === 1 ? "mention" : "mentions"}) but did not say how you would test your riskiest assumption.`
          : words(w.cut) < 4
            ? "You say how you would test, but you did not say what you would cut. Name something you left out on purpose."
            : "You tie your choices to the constraints, cut something and name a test. Make the test cheaper and faster to strengthen it.",
    },
  };

  const keys = Object.keys(scores) as RubricKey[];
  const weakKey = weakest(scores);
  const strongKey = keys.reduce((a, b) => (scores[b].score > scores[a].score ? b : a));
  const labels: Record<RubricKey, string> = {
    framing: "problem framing",
    prioritization: "prioritization",
    tradeoffs: "tradeoffs",
    communication: "communication",
    feasibility: "feasibility awareness",
  };
  const nextStep: Record<RubricKey, string> = {
    framing: "Before you design, ask about the user, the goal and the constraints, then restate the problem in one sentence.",
    prioritization: "Rank your priorities and give a because for the order, tied to the user or the success measure.",
    tradeoffs: "For your main choice, write one sentence for what it optimizes for and one for what it gives up, then compare it to an alternative.",
    communication: "Fill every write-up section and open with your answer in the first two lines.",
    feasibility: "Name what the constraints forced you to cut and one quick test for your riskiest assumption.",
  };

  const strengths: string[] = [];
  if (input.qa.length >= 3) strengths.push(`You asked ${input.qa.length} clarifying questions before designing.`);
  if (input.chosenUser.trim() && words(input.chosenUserWhy) >= 8) strengths.push("You chose one user and gave a reason for starting with them.");
  if (costs >= 2) strengths.push("You named costs for your choices instead of presenting them as free.");
  if (words(w.cut) >= 4) strengths.push("You said what you cut on purpose.");
  if (words(w.test) >= 4) strengths.push("You named how you would test an assumption.");
  if (input.sketchProvided) strengths.push("You added a sketch alongside your write-up.");
  if (strengths.length === 0) strengths.push("You completed the required parts of the round and submitted.");

  return {
    source: "basic",
    rubricVersion: RUBRIC_VERSION,
    createdAt: Date.now(),
    summary:
      scores[strongKey].score === scores[weakKey].score
        ? `Your answer is even across the rubric, with ${labels[weakKey]} as the place to push first.`
        : `Your strongest area was ${labels[strongKey]}. ${labels[weakKey][0].toUpperCase() + labels[weakKey].slice(1)} has the most room to grow.`,
    topImprovement: { key: weakKey, text: nextStep[weakKey] },
    scores,
    strengths: strengths.slice(0, 4),
  };
}
