/** Checks for Decision Card drafting and ratings: npm run check:cards */
import { basicCards, guessChips } from "../lib/decision-cards-basic";
import { parseCards } from "../lib/decision-cards";
import { critiqueRatingChanges } from "../lib/ratings-calc";
import { basicCritique } from "../lib/critique-basic";
import type { CritiqueInput } from "../lib/critique";

let failed = 0;
const ok = (name: string, cond: boolean) => {
  console.log(`${cond ? "PASS" : "FAIL"}  ${name}`);
  if (!cond) failed++;
};

const input: CritiqueInput = {
  challengeSlug: "split-the-restaurant-bill",
  mode: "practice",
  qa: [{ q: "Who are the users?", a: "x" }],
  assumptions: [],
  chosenUser: "The organizer who paid",
  chosenUserWhy: "They carry the cost and the awkwardness of chasing friends, so relief for them drives repayment.",
  writeup: {
    priorities: "Repayment within 24 hours comes first because it is the metric. One-tap settling over itemized accuracy because speed drives behavior.",
    tradeoffs: "Even split by default optimizes for speed and gives up exactness for item-level splits. Itemizing costs setup time; however receipt scanning risks 15% errors, so I would not rely on it.",
    cut: "Receipt scanning and tip logic.",
    test: "Test the guest link.",
  },
  followUps: [],
  sketchProvided: false,
  hintsUsed: 0,
  timeUsedMinutes: 12,
};

const cards = basicCards(input);
ok("drafts at least two cards from a real answer", cards.length >= 2);
ok("drafts at most four cards", cards.length <= 4);
ok("every card has non-empty decision text", cards.every((c) => c.decision.trim().length > 0));
const tradeoffCard = cards.find((c) => /optimizes for speed/i.test(c.decision));
ok("splits optimized-for and gave-up from the learner's own sentence", !!tradeoffCard && /speed/i.test(tradeoffCard.optimizedFor) && /exactness/i.test(tradeoffCard.gaveUp));
ok("suggests Speed for the optimized side", !!tradeoffCard && tradeoffCard.optimizedChips.includes("Speed"));
ok("suggests Control for the gave-up side", !!tradeoffCard && tradeoffCard.gaveUpChips.includes("Control"));
ok("a chip is never on both sides", cards.every((c) => c.optimizedChips.every((x) => !c.gaveUpChips.includes(x))));
ok("never invents text outside the learner's words (template card aside)", cards.filter((c) => !/^Design for /.test(c.decision)).every((c) => {
  const all = JSON.stringify(input).toLowerCase().replace(/[^a-z\s]/g, "");
  return c.decision.toLowerCase().replace(/…$/, "").split(/\s+/).slice(0, 3).every((w) => all.includes(w.replace(/[^a-z]/g, "")));
}));
const costCard = cards.find((c) => /receipt scanning risks/i.test(c.decision));
ok("a cost-and-risk sentence with no explicit split gets no chip guesses", !!costCard && costCard.optimizedChips.length === 0 && costCard.gaveUpChips.length === 0);
const userCard = cards.find((c) => /^Design for /.test(c.decision));
ok("the user card keeps the learner's wording and guesses no chips", !!userCard && /the organizer who paid/.test(userCard.decision) && userCard.optimizedChips.length === 0);
ok("an empty answer drafts no cards", basicCards({ ...input, chosenUser: "", chosenUserWhy: "", writeup: { priorities: "", tradeoffs: "", cut: "", test: "" } }).length === 0);
ok("guessChips finds Trust and Cost", ["Trust", "Cost"].every((c) => guessChips("builds trust but adds a fee").includes(c as never)));

const good = JSON.stringify({ cards: [{ decision: "Ship even split first.", optimizedFor: "speed", gaveUp: "exactness", optimizedChips: ["Speed", "Banana"], gaveUpChips: ["Speed", "Control"] }] });
const parsed = parseCards(good);
ok("parser accepts valid cards", !!parsed && parsed.length === 1);
ok("parser drops unknown chips", !!parsed && !(parsed[0].optimizedChips as string[]).includes("Banana"));
ok("parser removes chips from gave-up that are optimized", !!parsed && !parsed[0].gaveUpChips.includes("Speed") && parsed[0].gaveUpChips.includes("Control"));
ok("parser accepts fenced JSON", parseCards("```json\n" + good + "\n```") !== null);
ok("parser rejects prose", parseCards("Here are your cards") === null);
ok("parser rejects empty decisions", parseCards('{"cards":[{"decision":"  "}]}') === null);

const crit = basicCritique(input, ["weeks"]);
const ch = critiqueRatingChanges(crit);
ok("one rating change per rubric item", ch.length === 5);
ok("a score of 3 leaves the rating unchanged", critiqueRatingChanges({ ...crit, scores: { ...crit.scores, framing: { score: 3, explanation: "x" } } }).find((c) => c.skill === "problem-framing")?.delta === 0);
ok("a score of 5 adds 20", critiqueRatingChanges({ ...crit, scores: { ...crit.scores, framing: { score: 5, explanation: "x" } } }).find((c) => c.skill === "problem-framing")?.delta === 20);
ok("a score of 1 subtracts 20", critiqueRatingChanges({ ...crit, scores: { ...crit.scores, framing: { score: 1, explanation: "x" } } }).find((c) => c.skill === "problem-framing")?.delta === -20);

process.exit(failed ? 1 : 0);
