import { drills } from "../lib/drills";
import { firstName, greetingFor, pickQuickDrill, ratingSummary, weekStrip, xpByDay } from "../lib/today";

let failed = 0;
function ok(name: string, cond: boolean) {
  console.log(`${cond ? "ok  " : "FAIL"} ${name}`);
  if (!cond) failed++;
}

ok("greeting by hour", greetingFor(8) === "Morning" && greetingFor(13) === "Afternoon" && greetingFor(20) === "Evening");
ok("first name", firstName("  Dhruv Sharma ") === "Dhruv" && firstName(undefined) === "");

// 2026-11-17 is a Tuesday
const w = weekStrip("2026-11-17", new Set(["2026-11-16"]), new Set(["2026-11-17"]));
ok("week runs Monday to Sunday", w[0].date === "2026-11-16" && w[6].date === "2026-11-22");
ok("week flags", w[0].done && w[1].today && w[1].started && w[2].future);

const x = xpByDay([{ date: "2026-11-17", xp: { total: 12 } }], "2026-11-17", 7);
ok("xp last 7 days ends today", x.length === 7 && x[6].xp === 12 && x[0].date === "2026-11-11");

const none = ratingSummary({});
ok("unrated average is the start", !none.rated && none.average === 500 && none.lowest === null);
const some = ratingSummary({ tradeoffs: 520, feasibility: 480 });
ok("rated summary", some.rated && some.lowest === "feasibility" && some.delta === 0);

const q = pickQuickDrill({ drills, ratings: { tradeoffs: 400 }, lastDrillAt: {} });
ok("quick drill prefers the lowest Skill", q?.skills[0] === "tradeoffs" || !drills.some((d) => d.skills[0] === "tradeoffs"));
const skip = pickQuickDrill({ drills, ratings: {}, lastDrillAt: {}, exclude: [drills[0].slug] });
ok("quick drill skips excluded", skip?.slug !== drills[0].slug);

process.exit(failed ? 1 : 0);
