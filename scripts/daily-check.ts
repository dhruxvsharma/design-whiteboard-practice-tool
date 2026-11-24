/** Checks for the Streak, XP and Daily Set rules: npm run check:daily */
import { addDays, computeStreak, localDate, MAX_FREEZES } from "../lib/streak";
import { drillXp, lessonXp, weakSkillBonus, weakestSkill } from "../lib/xp";
import { pickDailySet } from "../lib/daily-set";
import { lessons, getLesson } from "../lib/lessons";
import { recommendChallenge } from "../lib/learn";
import { challenges } from "../lib/challenges";

let failed = 0;
const ok = (name: string, cond: boolean) => {
  console.log(`${cond ? "PASS" : "FAIL"}  ${name}`);
  if (!cond) failed++;
};
const days = (start: string, n: number) => Array.from({ length: n }, (_, i) => addDays(start, i));

// Dates
ok("addDays crosses month ends", addDays("2026-10-31", 1) === "2026-11-01");
ok("addDays crosses year ends", addDays("2026-12-31", 1) === "2027-01-01");
ok("addDays goes backwards", addDays("2026-03-01", -1) === "2026-02-28");
ok("localDate formats with padding", localDate(new Date(2026, 0, 5, 12).getTime()) === "2026-01-05");

// Streak
ok("no completions is a zero streak", computeStreak([], "2026-10-22").count === 0);
const three = computeStreak(days("2026-10-20", 3), "2026-10-22");
ok("consecutive days build a streak", three.count === 3 && three.doneToday && !three.atRisk);
const pending = computeStreak(days("2026-10-20", 2), "2026-10-22");
ok("today not done yet keeps the streak alive but at risk", pending.count === 2 && !pending.doneToday && pending.atRisk);
const miss = computeStreak(["2026-10-18", "2026-10-19", "2026-10-21", "2026-10-22"], "2026-10-22");
ok("a missed day with no freeze resets the streak", miss.count === 2);
const seven = computeStreak(days("2026-10-01", 7), "2026-10-08");
ok("7 days earns a freeze", seven.freezes === 1 && seven.count === 7);
const saved = computeStreak([...days("2026-10-01", 7), "2026-10-09"], "2026-10-09");
ok("a freeze covers one missed day and the streak continues", saved.count === 8 && saved.frozen[0] === "2026-10-08" && saved.freezes === 0);
const lost = computeStreak([...days("2026-10-01", 7), "2026-10-10"], "2026-10-10");
ok("two missed days beat a single freeze", lost.count === 1);
const long = computeStreak(days("2026-09-01", 30), "2026-09-30");
ok(`freezes are capped at ${MAX_FREEZES}`, long.freezes === MAX_FREEZES);
ok("a frozen day does not add to the count", saved.count === 8);
ok("completions in the future are ignored", computeStreak(["2026-10-25"], "2026-10-22").count === 0);
ok("a streak that lapsed days ago is zero", computeStreak(days("2026-10-01", 3), "2026-10-20").count === 0);

// XP
const sort = getLesson("every-choice-gives-something-up")!;
const allRight = Object.fromEntries((sort.apply as { items: { id: string; bucket: 0 | 1 }[] }).items.map((i) => [i.id, i.bucket]));
ok("sort XP is 2 per matching item", lessonXp(sort, { screen: 4, startedAt: 1, checked: true, placed: allRight }) === 10);
ok("sort XP is zero until checked", lessonXp(sort, { screen: 3, startedAt: 1, placed: allRight }) === 0);
ok("sort XP drops with mismatches", lessonXp(sort, { screen: 4, startedAt: 1, checked: true, placed: { ...allRight, a: 1 } }) === 8);
const pick = getLesson("frame-the-problem-first")!;
ok("pick XP is 10 for the best fit", lessonXp(pick, { screen: 4, startedAt: 1, picked: "b" }) === 10);
ok("pick XP is 2 otherwise", lessonXp(pick, { screen: 4, startedAt: 1, picked: "a" }) === 2);
const slider = getLesson("the-cost-of-delay")!;
ok("slider XP is 10 on the answer, 3 otherwise", lessonXp(slider, { screen: 4, startedAt: 1, checked: true, value: 4000 }) === 10 && lessonXp(slider, { screen: 4, startedAt: 1, checked: true, value: 1000 }) === 3);
ok("no progress is no XP", lessonXp(pick, undefined) === 0);
ok("a Drill that names both sides earns more than tap-only", drillXp(1, 1) > drillXp(1, 0) && drillXp(0, 0) === drillXp(2, 0));
ok("completing without reasoning still pays little", drillXp(0, 0) === 1);
ok("no ratings means no weakest Skill and no bonus", weakestSkill({}) === null && weakSkillBonus(pick, {}) === 0);
ok("the weak Skill bonus goes to a Lesson in the lowest-rated Skill", weakSkillBonus(getLesson("every-choice-gives-something-up")!, { tradeoffs: 480, scoping: 520 }) === 5);
ok("no bonus for a Lesson in another Skill", weakSkillBonus(pick, { tradeoffs: 480, scoping: 520 }) === 0);

// Daily Set
const base = { date: "2026-10-22", ratings: {}, completedLessons: new Set<string>(), lastDrillAt: {} };
const s1 = pickDailySet(base);
ok("a Daily Set is one Lesson and up to three Drills", !!s1.lesson && s1.drills.length === 3 && new Set(s1.drills.map((d) => d.slug)).size === 3);
ok("the Lesson is the recommended next one", s1.lesson.slug === lessons[0].slug);
ok("same inputs give the same set", pickDailySet(base).lesson.slug === s1.lesson.slug && pickDailySet(base).drills.map((d) => d.slug).join() === s1.drills.map((d) => d.slug).join());
const s2 = pickDailySet({ ...base, ratings: { tradeoffs: 470 } });
ok("it follows the lowest-rated Skill", s2.lesson.skills[0] === "tradeoffs");
const s3 = pickDailySet({ ...base, completedLessons: new Set(lessons.map((l) => l.slug)) });
ok("with every Lesson done it still offers one", lessons.some((l) => l.slug === s3.lesson.slug));
const s4 = pickDailySet({ ...base, ratings: { feasibility: 470 }, lastDrillAt: { "reuse-or-rebuild-address-form": 5, "link-or-roles-for-sharing": 1 } });
ok("Drills in the Lesson's Skill come first", s4.drills[0].skills.includes("feasibility"));

// Recommended Challenge
const rc0 = recommendChallenge({}, new Set());
ok("with no ratings it recommends the first open Challenge", rc0?.challenge.slug === challenges[0].slug);
const rc1 = recommendChallenge({ "business-viability": 460 }, new Set());
ok("it follows the lowest-rated Skill that has a Challenge", rc1?.challenge.skills.includes("business-viability") === true && /Business viability/.test(rc1.reason));
const rc2 = recommendChallenge({ "business-viability": 460 }, new Set(["seller-first-month-churn"]));
ok("it skips Challenges already submitted", rc2 !== null && rc2.challenge.slug !== "seller-first-month-churn");
ok("it recommends nothing when every Challenge is done", recommendChallenge({}, new Set(challenges.map((c) => c.slug))) === null);

process.exit(failed ? 1 : 0);
