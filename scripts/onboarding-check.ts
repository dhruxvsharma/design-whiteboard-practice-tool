/** Checks for the diagnostic and onboarding rules: npm run check:onboarding */
import {
  diagnostic, firstUnanswered, goals, isOnboarded, itemScore, MAX_ITEM_SCORE, profileSummary,
  skillScores, startingRating, startingRatings, type Answer,
} from "../lib/diagnostic";
import { recommendNext } from "../lib/learn";
import { skills } from "../lib/skills";

let failed = 0;
const ok = (name: string, cond: boolean, detail = "") => {
  console.log(`${cond ? "PASS" : "FAIL"}  ${name}${cond ? "" : "  " + detail}`);
  if (!cond) failed++;
};
const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

// Content
ok("one scenario per Skill, covering all 8", skills.every((s) => diagnostic.filter((d) => d.skill === s.slug).length >= 1) && diagnostic.length >= 8);
ok("ids are unique", new Set(diagnostic.map((d) => d.id)).size === diagnostic.length);
ok("every item has exactly 3 options and a strongest option worth 2", diagnostic.every((d) => d.options.length === 3 && Math.max(...d.options.map((o) => o.points)) === 2));
ok("every item has exactly one strongest option (2 points)", diagnostic.every((d) => d.options.filter((o) => o.points === 2).length === 1));
ok("every item has at least one sound chip and one unsound chip", diagnostic.every((d) => d.chips.some((c) => c.good) && d.chips.some((c) => !c.good)));
const long = diagnostic.flatMap((d) => [
  words(d.scenario) > 30 ? `${d.id} scenario` : "",
  ...d.options.map((o) => (words(o.label) > 8 ? `${d.id} option ${o.label}` : "")),
  ...d.chips.map((c) => (words(c.label) > 8 ? `${d.id} chip ${c.label}` : "")),
]).filter(Boolean);
ok("scenarios are 30 words or fewer and options and chips 8 or fewer", long.length === 0, long.join("; "));
ok("the strongest option is not always in the same position", new Set(diagnostic.map((d) => d.options.findIndex((o) => o.points === 2))).size > 1);
ok("three goals as in the IA", goals.length === 3 && goals.map((g) => g.label).join() === "Learn the basics,Prep for interviews,Level up");
ok("no verdict words", !/\b(wrong answer|incorrect|correct answer)\b/i.test(JSON.stringify(diagnostic)));

// Scoring
const best = Object.fromEntries(diagnostic.map((d) => [d.id, { option: d.options.find((o) => o.points === 2)!.id, chips: [d.chips.find((c) => c.good)!.id] }])) as Record<string, Answer>;
const worst = Object.fromEntries(diagnostic.map((d) => [d.id, { option: d.options.find((o) => o.points === 0)?.id ?? d.options[0].id, chips: [d.chips.find((c) => !c.good)!.id] }])) as Record<string, Answer>;
ok("best answers score full marks on every Skill", Object.values(skillScores(best)).every((v) => v === 1));
ok("weak answers score at or near zero", Object.values(skillScores(worst)).every((v) => (v as number) <= 1 / 3));
ok("an item scores 0 to 3", diagnostic.every((d) => itemScore(d, best[d.id]) === MAX_ITEM_SCORE && itemScore(d, undefined) === 0));
const d0 = diagnostic[0];
ok("a sound chip adds one point", itemScore(d0, { option: "a", chips: ["2"] }) === 1 && itemScore(d0, { option: "a", chips: ["1"] }) === 0);
ok("only the first two chips count", itemScore(d0, { option: "a", chips: ["1", "3", "2"] }) === 0);
ok("starting Ratings run from 450 to 550", startingRating(0) === 450 && startingRating(0.5) === 500 && startingRating(1) === 550);
ok("startingRatings maps every Skill", Object.keys(startingRatings(skillScores(best))).length === 8);

// Profile sentence
const mixed = { ...skillScores(worst), "user-prioritization": 1, tradeoffs: 1, feasibility: 0 };
const pm = profileSummary(mixed);
ok("names the strongest Skills and the weakest", /Strong on user prioritization and tradeoffs\./.test(pm.text) && /Most room to grow in/.test(pm.text), pm.text);
ok("even answers say so instead of inventing a ranking", /even across/.test(profileSummary(skillScores(best)).text));
const noneStrong = profileSummary({ ...skillScores(worst), scoping: 1 / 3, feasibility: 0 });
ok("no strong Skill means no 'Strong on' claim", !/Strong on/.test(noneStrong.text), noneStrong.text);
ok("the sentence uses lowercase Skill names and ends with a period", /[a-z]\.$/.test(pm.text));

// Tied weakest Skills: the sentence and the recommendation agree
const tied = { ...skillScores(best), feasibility: 0, "business-viability": 0, "systems-thinking": 0 };
const tiedSummary = profileSummary(tied);
const tiedRec = recommendNext(startingRatings(tied), new Set());
ok("tied weakest Skills are named in path order", tiedSummary.weak.join() === "feasibility,business-viability", tiedSummary.weak.join());
ok("the sentence's first weak Skill is the one the first Lesson targets", tiedRec?.skill === tiedSummary.weak[0]);

// Recommendation after the diagnostic
const lowFeas = recommendNext(startingRatings({ ...skillScores(best), feasibility: 0 }), new Set());
ok("the recommended first Lesson targets the weakest Skill", lowFeas?.skill === "feasibility");

// Gate and resume
ok("a new learner is not onboarded", !isOnboarded({}, false));
ok("completing the diagnostic onboards", isOnboarded({ completedAt: 1 }, false));
ok("existing activity counts as onboarded", isOnboarded({}, true));
ok("resume goes to the first unanswered question", firstUnanswered({}) === 0 && firstUnanswered({ [diagnostic[0].id]: best[diagnostic[0].id], [diagnostic[1].id]: best[diagnostic[1].id] }) === 2);
ok("all answered returns the length", firstUnanswered(best) === diagnostic.length);

process.exit(failed ? 1 : 0);
