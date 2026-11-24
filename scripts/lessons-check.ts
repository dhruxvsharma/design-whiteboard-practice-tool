/** Checks for Lesson content and logic: npm run check:lessons */
import { lessons, type Lesson } from "../lib/lessons";
import { recommendNext, lessonForSkill } from "../lib/learn";
import { skills, skillInfo } from "../lib/skills";

let failed = 0;
const ok = (name: string, cond: boolean, detail = "") => {
  console.log(`${cond ? "PASS" : "FAIL"}  ${name}${cond ? "" : "  " + detail}`);
  if (!cond) failed++;
};
const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

const MAX = 25;
const over: string[] = [];
const check = (slug: string, what: string, text: string, max = MAX) => {
  if (words(text) > max) over.push(`${slug}: ${what} (${words(text)} words): "${text}"`);
};
for (const l of lessons) {
  check(l.slug, "scenario", l.scenario);
  check(l.slug, "choice prompt", l.choicePrompt);
  l.options.forEach((o) => {
    check(l.slug, `option "${o.label}"`, o.label, 8);
    check(l.slug, `reveal for "${o.label}"`, o.reveal);
  });
  check(l.slug, "apply instruction", l.apply.instruction);
  if (l.apply.kind === "pick") l.apply.options.forEach((o) => { check(l.slug, `pick "${o.label}"`, o.label, 10); check(l.slug, "pick feedback", o.feedback); });
  if (l.apply.kind === "sort") l.apply.items.forEach((i) => check(l.slug, `item "${i.label}"`, i.label, 8));
  if (l.apply.kind === "slider") { check(l.slug, "slider below", l.apply.below); check(l.slug, "slider exact", l.apply.exact); check(l.slug, "slider above", l.apply.above); }
  check(l.slug, "takeaway", l.takeaway);
}
ok("every screen has 25 words or fewer (LE-1)", over.length === 0, "\n    " + over.join("\n    "));
ok("there are 16 Lessons", lessons.length === 16);
ok("slugs are unique", new Set(lessons.map((l) => l.slug)).size === lessons.length);

const tagged = lessons.every((l) => l.skills.length >= 1 && l.skills.length <= 3 && new Set(l.skills).size === l.skills.length);
ok("each Lesson has one primary Skill and at most two secondary (IA 9.3)", tagged);
ok("every Skill is the primary Skill of at least one Lesson", skills.every((s) => lessons.some((l) => l.skills[0] === s.slug)));
ok("choices have 2 or 3 options and each has a reveal", lessons.every((l) => l.options.length >= 2 && l.options.length <= 3 && l.options.every((o) => o.reveal.length > 0)));
ok("reveals name the concept", lessons.every((l) => l.options.every((o) => o.reveal.toLowerCase().startsWith(l.concept.split(" ")[0].toLowerCase()) || /^(tradeoff|usability|feasibility|viability|problem framing|choosing|cost|scoping|prioritization|pre-mortem|communication|reversible)/i.test(o.reveal))));

const sortOk = lessons.filter((l) => l.apply.kind === "sort").every((l) => {
  const a = l.apply as Extract<Lesson["apply"], { kind: "sort" }>;
  return a.items.length >= 4 && a.items.length <= 6 && a.items.some((i) => i.bucket === 0) && a.items.some((i) => i.bucket === 1);
});
ok("sort steps have 4 to 6 items with both buckets used", sortOk);
const pickOk = lessons.filter((l) => l.apply.kind === "pick").every((l) => {
  const a = l.apply as Extract<Lesson["apply"], { kind: "pick" }>;
  return a.options.filter((o) => o.best).length === 1 && a.options.length === 3;
});
ok("pick steps have 3 options and exactly one best fit", pickOk);
const sliderOk = lessons.filter((l) => l.apply.kind === "slider").every((l) => {
  const a = l.apply as Extract<Lesson["apply"], { kind: "slider" }>;
  return a.min <= a.start && a.start <= a.max && a.min <= a.answer && a.answer <= a.max && (a.answer - a.min) % a.step === 0;
});
ok("slider answers sit on a reachable step", sliderOk);
ok("at least three kinds of apply step are used (LE-2)", new Set(lessons.map((l) => l.apply.kind)).size === 3);
ok("no verdict words in lesson text", !/\b(wrong answer|incorrect|correct answer)\b/i.test(JSON.stringify(lessons)));

ok("every Skill has a definition and three common mistakes", skills.every((s) => skillInfo[s.slug].definition && skillInfo[s.slug].mistakes.length === 3));

// Recommendation
const none = new Set<string>();
const first = recommendNext({}, none);
ok("with no ratings it starts at the first Skill in the path", first?.skill === "problem-framing" && first.reason === "A good place to start.");
const low = recommendNext({ tradeoffs: 480, scoping: 520 }, none);
ok("recommends the lowest rated Skill", low?.skill === "tradeoffs" && /480/.test(low.reason));
const skip = recommendNext({ tradeoffs: 480 }, new Set(["every-choice-gives-something-up", "reversible-or-irreversible"]));
ok("skips a Skill whose Lessons are all complete", skip !== null && skip.skill !== "tradeoffs");
const allDone = recommendNext({}, new Set(lessons.map((l) => l.slug)));
ok("recommends nothing when every Lesson is complete", allDone === null);
const unrated = recommendNext({ scoping: 520 }, none);
ok("an unrated Skill counts as the starting Rating and says so", unrated?.skill === "problem-framing" && /not been rated/.test(unrated.reason));
ok("lessonForSkill prefers an unfinished Lesson", lessonForSkill("tradeoffs", new Set(["every-choice-gives-something-up"]))?.slug === "reversible-or-irreversible");
ok("lessonForSkill falls back to the first when all are done", lessonForSkill("tradeoffs", new Set(lessons.map((l) => l.slug)))?.slug === "every-choice-gives-something-up");

process.exit(failed ? 1 : 0);
