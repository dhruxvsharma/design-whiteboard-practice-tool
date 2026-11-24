/** Checks for notification preferences and reminder rules: npm run check:notifications */
import {
  allOff, anyOn, defaultPrefs, inQuietHours, lastPracticed, mergePrefs, selectReminders, type ReminderInput,
} from "../lib/notifications";

let failed = 0;
const ok = (name: string, cond: boolean, detail = "") => {
  console.log(`${cond ? "PASS" : "FAIL"}  ${name}${cond ? "" : "  " + detail}`);
  if (!cond) failed++;
};
const DAY = 86_400_000;
const now = 1_800_000_000_000;
const base: ReminderInput = {
  now, hour: 21, date: "2026-10-25", prefs: defaultPrefs,
  streak: { count: 3, atRisk: true }, journal: [], lastPracticed: {}, dismissed: {}, sent: [],
};

// Defaults and merging
ok("defaults have everything on except fading email", defaultPrefs.streakAtRisk.push && defaultPrefs.journalRevisit.email && !defaultPrefs.fadingSkill.email);
ok("an empty saved value falls back to defaults", JSON.stringify(mergePrefs(undefined)) === JSON.stringify(defaultPrefs));
ok("a partial saved value keeps what was set and fills the rest", mergePrefs({ streakAtRisk: { push: false, hour: 18 } }).streakAtRisk.hour === 18 && mergePrefs({ streakAtRisk: { push: false, hour: 18 } }).journalRevisit.push === true);
ok("allOff turns every channel off", !anyOn(allOff(defaultPrefs)) && anyOn(defaultPrefs));
ok("allOff keeps the times and limits", allOff(defaultPrefs).streakAtRisk.hour === 20 && allOff(defaultPrefs).fadingSkill.afterDays === 5);

// Quiet hours
const q = { enabled: true, from: 22, to: 8 };
ok("quiet hours wrap midnight", inQuietHours(23, q) && inQuietHours(3, q) && !inQuietHours(12, q));
ok("quiet hours do not include the end hour", !inQuietHours(8, q) && inQuietHours(22, q));
ok("a same-day window works", inQuietHours(13, { enabled: true, from: 12, to: 14 }) && !inQuietHours(14, { enabled: true, from: 12, to: 14 }));
ok("disabled quiet hours never apply", !inQuietHours(23, { enabled: false, from: 22, to: 8 }));
ok("an empty window never applies", !inQuietHours(5, { enabled: true, from: 6, to: 6 }));

// Streak reminder
ok("streak at risk after the chosen hour", selectReminders(base).some((r) => r.kind === "streak"));
ok("not before the chosen hour", !selectReminders({ ...base, hour: 19 }).some((r) => r.kind === "streak"));
ok("not when the streak is not at risk", !selectReminders({ ...base, streak: { count: 3, atRisk: false } }).some((r) => r.kind === "streak"));
ok("not when turned off", !selectReminders({ ...base, prefs: { ...defaultPrefs, streakAtRisk: { push: false, hour: 20 } } }).some((r) => r.kind === "streak"));
ok("the chosen hour is respected", selectReminders({ ...base, hour: 18, prefs: { ...defaultPrefs, streakAtRisk: { push: true, hour: 18 } } }).some((r) => r.kind === "streak"));
ok("the streak reminder names the count and links to the Daily Set", (() => { const r = selectReminders(base).find((x) => x.kind === "streak")!; return /3-day streak/.test(r.title) && r.href === "/today/set"; })());

// Journal revisit
const j = [{ id: "a", title: "Pricing page", status: "open" as const, revisitAt: now - 1 }, { id: "b", title: "Later", status: "open" as const, revisitAt: now + DAY }, { id: "c", title: "Done", status: "revisited" as const, revisitAt: now - DAY }];
const jr = selectReminders({ ...base, streak: { count: 0, atRisk: false }, journal: j }).filter((r) => r.kind === "journal");
ok("only open entries whose date has come are due", jr.length === 1 && jr[0].href === "/progress/journal/a");
ok("journal reminders respect their switch", selectReminders({ ...base, journal: j, prefs: { ...defaultPrefs, journalRevisit: { push: false, email: true } } }).every((r) => r.kind !== "journal"));

// Fading Skills
const lp = { tradeoffs: now - 9 * DAY, scoping: now - 6 * DAY, feasibility: now - 2 * DAY } as ReminderInput["lastPracticed"];
const noStreak = { ...base, streak: { count: 0, atRisk: false } };
const f = selectReminders({ ...noStreak, lastPracticed: lp }).filter((r) => r.kind === "fading");
ok("skills not practiced for the set period fade", f.length === 2 && f.every((r) => !/feasibility/.test(r.title)));
ok("the most neglected Skill comes first", /tradeoffs/.test(f[0].title));
ok("the reminder reads like the PRD example", f[0].title === "2 minutes to refresh tradeoffs" && /9 days ago/.test(f[0].body));
ok("it links to that Skill's page", f[0].href === "/learn/skills/tradeoffs");
const cap1 = selectReminders({ ...noStreak, lastPracticed: lp, prefs: { ...defaultPrefs, fadingSkill: { ...defaultPrefs.fadingSkill, maxPerWeek: 1 } } }).filter((r) => r.kind === "fading");
ok("the weekly cap limits new reminders", cap1.length === 1 && cap1[0].isNew === true);
const sentKey = f[0].key;
const withSent = selectReminders({ ...noStreak, lastPracticed: lp, sent: [{ key: sentKey, at: now - DAY }], prefs: { ...defaultPrefs, fadingSkill: { ...defaultPrefs.fadingSkill, maxPerWeek: 1 } } }).filter((r) => r.kind === "fading");
ok("a reminder already shown keeps showing and uses up the cap", withSent.length === 1 && withSent[0].key === sentKey && withSent[0].isNew === false);
const oldSent = selectReminders({ ...noStreak, lastPracticed: lp, sent: [{ key: "fading:x:1", at: now - 10 * DAY }], prefs: { ...defaultPrefs, fadingSkill: { ...defaultPrefs.fadingSkill, maxPerWeek: 1 } } }).filter((r) => r.kind === "fading");
ok("reminders sent more than a week ago do not count toward the cap", oldSent.length === 1);
ok("a longer period fades fewer Skills", selectReminders({ ...noStreak, lastPracticed: lp, prefs: { ...defaultPrefs, fadingSkill: { ...defaultPrefs.fadingSkill, afterDays: 14 } } }).every((r) => r.kind !== "fading"));
ok("practicing again clears it", selectReminders({ ...noStreak, lastPracticed: { ...lp, tradeoffs: now } }).filter((r) => r.kind === "fading").every((r) => !/tradeoffs/.test(r.title)));
ok("a never-practiced Skill is not 'fading'", selectReminders({ ...noStreak, lastPracticed: {} }).length === 0);

// Dismissal and no verdict words
ok("a dismissed reminder stays gone", selectReminders({ ...base, dismissed: { [`streak:${base.date}`]: 1 } }).every((r) => r.kind !== "streak"));
ok("the next day's streak reminder is a new one", selectReminders({ ...base, date: "2026-10-26", dismissed: { "streak:2026-10-25": 1 } }).some((r) => r.kind === "streak"));
ok("no reminder uses verdict or pressure words", ![...selectReminders({ ...base, journal: j, lastPracticed: lp })].some((r) => /\b(wrong|fail|lose|don't|hurry|last chance)\b/i.test(r.title + r.body)));

// Last practiced
const lpv = lastPracticed([{ skills: ["tradeoffs", "scoping"], at: 100 }, { skills: ["tradeoffs"], at: 300 }, { skills: ["scoping"], at: 0 }]);
ok("last practiced takes the latest activity per Skill", lpv.tradeoffs === 300 && lpv.scoping === 100);
ok("events without a time are ignored", lastPracticed([{ skills: ["tradeoffs"], at: 0 }]).tradeoffs === undefined);

process.exit(failed ? 1 : 0);
