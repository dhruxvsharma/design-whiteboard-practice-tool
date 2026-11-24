/**
 * Quick checks for the Critique engine: npm run check:critique
 * Covers the basic scorer on a thin and a strong Attempt, and the parser on
 * good, malformed and out-of-range model output.
 */
import { basicCritique } from "../lib/critique-basic";
import { parseCritique, type CritiqueInput } from "../lib/critique";

let failed = 0;
const ok = (name: string, cond: boolean) => {
  console.log(`${cond ? "PASS" : "FAIL"}  ${name}`);
  if (!cond) failed++;
};

const base: CritiqueInput = {
  challengeSlug: "split-the-restaurant-bill",
  mode: "practice",
  qa: [],
  assumptions: [],
  chosenUser: "",
  chosenUserWhy: "",
  writeup: { priorities: "", tradeoffs: "", cut: "", test: "" },
  followUps: [],
  sketchProvided: false,
  hintsUsed: 0,
  timeUsedMinutes: 10,
};
const cw = ["weeks", "engineers", "existing", "timeline"];

const thin = basicCritique({ ...base, chosenUser: "friends", writeup: { ...base.writeup, priorities: "split bill", tradeoffs: "easy" } }, cw);
const strong = basicCritique(
  {
    ...base,
    qa: [
      { q: "Who are the users and how many are there?", a: "x" },
      { q: "What is the success metric for the company?", a: "x" },
      { q: "What are the constraints on the timeline and team?", a: "x" },
      { q: "What is the data on how often people go unpaid?", a: "x" },
    ],
    assumptions: ["Most groups already use the app"],
    chosenUser: "The organizer who paid",
    chosenUserWhy: "They carry the cost and the awkwardness of chasing friends, so relief for them drives repayment.",
    writeup: {
      priorities:
        "Repayment within 24 hours comes first because it is the metric the company cares about. I put the organizer first since they feel the pain most, and one-tap settling over itemized accuracy because speed drives behavior and the goal is repayment.",
      tradeoffs:
        "Even split by default optimizes for speed and gives up exactness for item-level splits. Itemizing costs setup time but is the alternative for the half of groups who split by items; however, receipt scanning risks 15% errors, so I would not rely on it.",
      cut: "Receipt scanning and tip logic, because six weeks and three engineers cannot cover both.",
      test: "Test whether guests without the app will pay through a link, using a prototype with five real groups.",
    },
    sketchProvided: true,
  },
  cw,
);
ok("thin attempt scores low on average", Object.values(thin.scores).reduce((n, s) => n + s.score, 0) / 5 <= 2.2);
ok("strong attempt outscores thin on every item", (Object.keys(thin.scores) as (keyof typeof thin.scores)[]).every((k) => strong.scores[k].score >= thin.scores[k].score));
ok("strong attempt averages at least 4", Object.values(strong.scores).reduce((n, s) => n + s.score, 0) / 5 >= 4);
ok("scores stay within 1 to 5", [thin, strong].every((c) => Object.values(c.scores).every((s) => s.score >= 1 && s.score <= 5)));
ok("top improvement is a real rubric key", ["framing", "prioritization", "tradeoffs", "communication", "feasibility"].includes(thin.topImprovement.key));
ok("no verdict words in basic output", ![thin, strong].some((c) => /\b(incorrect|wrong answer|correct answer)\b/i.test(JSON.stringify(c))));
ok("strengths never empty", thin.strengths.length > 0 && strong.strengths.length > 0);

const good = JSON.stringify({
  summary: "Clear framing, thin tradeoffs.",
  topImprovement: { key: "tradeoffs", text: "Name what the even split gives up." },
  scores: Object.fromEntries(["framing", "prioritization", "tradeoffs", "communication", "feasibility"].map((k) => [k, { score: 3, explanation: "Fine." }])),
  strengths: ["Asked about the metric."],
});
ok("parser accepts valid JSON", parseCritique(good) !== null);
ok("parser accepts JSON wrapped in code fences", parseCritique("```json\n" + good + "\n```") !== null);
ok("parser rejects non-JSON", parseCritique("Here is my critique: great job") === null);
ok("parser rejects a score of 7", parseCritique(good.replace('"score":3', '"score":7')) === null);
ok("parser rejects a missing item", parseCritique(good.replace('"feasibility"', '"other"')) === null);
ok("parser rejects an unknown improvement key", parseCritique(good.replace('"key":"tradeoffs"', '"key":"vibes"')) === null);

process.exit(failed ? 1 : 0);
