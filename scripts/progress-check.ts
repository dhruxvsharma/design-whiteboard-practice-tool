/** Checks for the Progress calculations: npm run check:progress */
import { buildProfile, insight, MIN_PROFILE_DECISIONS } from "../lib/profile";
import { buildCalibration, MIN_CALIBRATION_ENTRIES, type CalibrationEntry } from "../lib/calibration";
import { skillHistory } from "../lib/ratings-calc";

let failed = 0;
const ok = (name: string, cond: boolean) => {
  console.log(`${cond ? "PASS" : "FAIL"}  ${name}`);
  if (!cond) failed++;
};

const card = (id: string, o: string[], g: string[]) => ({ id, optimizedChips: o as never, gaveUpChips: g as never });

// Decision Profile
const none = buildProfile([]);
ok("empty profile is not enough and has no insight", !none.enough && insight(none) === null);
const few = buildProfile([card("1", ["Speed"], ["Control"]), card("2", ["Speed"], [])]);
ok(`fewer than ${MIN_PROFILE_DECISIONS} decisions says nothing yet`, !few.enough && insight(few) === null);
const cards = [
  card("1", ["Speed"], ["Control"]),
  card("2", ["Speed"], ["Control"]),
  card("3", ["Speed", "Simplicity"], ["Trust"]),
  card("4", [], []),
];
const p = buildProfile(cards);
ok("cards with no chips are not counted", p.decisions === 3);
ok("counts optimized chips", p.opt.Speed === 3 && p.opt.Simplicity === 1);
ok("counts gave-up chips", p.give.Control === 2 && p.give.Trust === 1);
ok("finds the top optimized chip", p.topOpt?.chip === "Speed" && p.topOpt.n === 3);
ok("finds the top gave-up chip", p.topGive?.chip === "Control" && p.topGive.n === 2);
ok("finds the top pairing", p.topPair?.opt === "Speed" && p.topPair.give === "Control" && p.topPair.n === 2);
ok("insight names the pairing in plain words", insight(p) === "You tend to trade control for speed (2 of 3 decisions).");
const single = buildProfile([card("1", ["Trust"], []), card("2", ["Trust"], []), card("3", ["Cost"], [])]);
ok("falls back to the top optimized chip when no pairing repeats", insight(single) === "You optimize for trust most often (2 of 3 decisions).");
ok("insight never uses verdict words", !/\b(wrong|correct|bad|mistake)\b/i.test(insight(p) ?? ""));

// Calibration
const e = (confidence: number, result: number, i = 0): CalibrationEntry => ({ id: String(i), source: "attempt", label: "x", confidence, result, at: i, href: "/" });
const cal0 = buildCalibration([]);
ok("no entries means no verdict", cal0.verdict === "none" && !cal0.enough);
const over = buildCalibration([e(5, 3, 1), e(5, 2, 2), e(4, 3, 3), e(5, 3, 4), e(4, 2, 5)]);
ok("detects being more confident than results", over.verdict === "over" && over.bias > 0.5);
ok(`enough at ${MIN_CALIBRATION_ENTRIES} entries`, over.enough);
const under = buildCalibration([e(2, 4, 1), e(1, 3, 2), e(2, 4, 3)]);
ok("detects being less confident than results", under.verdict === "under" && !under.enough);
const close = buildCalibration([e(3, 3, 1), e(4, 4, 2), e(2, 3, 3), e(4, 3.5, 4)]);
ok("detects close calibration", close.verdict === "close");
ok("buckets average results per confidence level", over.buckets[4].n === 3 && Math.abs((over.buckets[4].avgResult ?? 0) - 8 / 3) < 1e-9);
ok("empty buckets have a null average", over.buckets[0].avgResult === null);

// Rating history
const applied = {
  a2: [{ skill: "tradeoffs" as const, after: 510, delta: 10, at: 200 }],
  a1: [{ skill: "tradeoffs" as const, after: 520, delta: 20, at: 100 }, { skill: "scoping" as const, after: 500, delta: 0, at: 100 }],
};
const h = skillHistory(applied, "tradeoffs");
ok("history is oldest first", h.length === 2 && h[0].attemptId === "a1" && h[1].attemptId === "a2");
ok("history only includes the requested Skill", skillHistory(applied, "scoping").length === 1);
ok("history copes with changes stored without timestamps", skillHistory({ x: [{ skill: "tradeoffs" as const, after: 510, delta: 10 }] }, "tradeoffs")[0].at === 0);

process.exit(failed ? 1 : 0);
