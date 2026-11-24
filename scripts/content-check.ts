/**
 * Integrity checks for Challenge, Brief, Perspective and Drill content:
 * npm run check:content
 * Run it after adding or editing anything in lib/challenges.ts, lib/briefs.ts,
 * lib/perspectives.ts or lib/drills.ts. It stubs `server-only` so the Briefs
 * can be read outside Next.
 */
import Module from "node:module";

// lib/briefs.ts imports "server-only", which throws outside the Next server.
const origLoad = (Module as unknown as { _load: (...a: unknown[]) => unknown })._load;
(Module as unknown as { _load: (...a: unknown[]) => unknown })._load = function (request: unknown, ...rest: unknown[]) {
  if (request === "server-only") return {};
  return origLoad.call(this, request, ...rest);
};

let failed = 0;
const ok = (name: string, cond: boolean, detail = "") => {
  console.log(`${cond ? "PASS" : "FAIL"}  ${name}${cond ? "" : "  " + detail}`);
  if (!cond) failed++;
};

async function main() {
  const { challenges } = await import("../lib/challenges");
  const { briefs } = await import("../lib/briefs");
  const { extras } = await import("../lib/briefs-extra");
  const { perspectiveSets, levels } = await import("../lib/perspectives");
  const { drills } = await import("../lib/drills");
  const { skills } = await import("../lib/skills");

  const skillSlugs = new Set<string>(skills.map((s) => s.slug));
  const verdict = /\b(wrong|incorrect|correct answer|perfect)\b|!/i;

  // Challenges
  ok("Challenge slugs are unique", new Set(challenges.map((c) => c.slug)).size === challenges.length);
  ok("each Challenge tests 2 to 4 known Skills with no repeats (IA 9.3)", challenges.every((c) => c.skills.length >= 2 && c.skills.length <= 4 && new Set(c.skills).size === c.skills.length && c.skills.every((s) => skillSlugs.has(s))));
  ok("each Challenge has constraints and two follow-ups", challenges.every((c) => c.constraints.length >= 1 && c.followUps.length === 2));
  ok("every Track has at least one Challenge", ["Consumer", "B2B", "Fintech", "Marketplace"].every((t) => challenges.some((c) => c.track === t)));
  ok("every Skill is tested by at least one Challenge", skills.every((s) => challenges.some((c) => c.skills.includes(s.slug))));

  // Briefs
  const slugs = challenges.map((c) => c.slug);
  ok("every Challenge has a Brief", slugs.every((s) => (briefs[s] ?? []).length >= 10), slugs.filter((s) => (briefs[s] ?? []).length < 10).join(", "));
  ok("no Brief exists for a missing Challenge", Object.keys(briefs).every((s) => slugs.includes(s)));
  ok("Brief fact ids are unique within a Brief and have keywords", Object.values(briefs).every((fs) => new Set(fs.map((f) => f.id)).size === fs.length && fs.every((f) => f.text.length > 0 && f.keywords.length >= 3)));
  ok("every Brief states what is out of scope", Object.values(briefs).every((fs) => fs.some((f) => f.id === "scope")));

  // Extra interviewer knowledge and the public Brief context
  ok("every Challenge has at least 8 background details for the Interviewer", slugs.every((s) => (extras[s] ?? []).length >= 8), slugs.filter((s) => (extras[s] ?? []).length < 8).join(", "));
  ok("no extras exist for a missing Challenge", Object.keys(extras).every((s) => slugs.includes(s)));
  ok("extra ids are unique and do not repeat a Brief id", slugs.every((s) => { const ids = [...(briefs[s] ?? []), ...(extras[s] ?? [])].map((f) => f.id); return new Set(ids).size === ids.length; }));
  ok("extras have text and at least 4 keywords", Object.values(extras).every((fs) => fs.every((f) => f.text.length > 0 && f.keywords.length >= 4)));
  ok("every Challenge shows a situation and three voices in stage 1", challenges.every((c) => (c.background?.length ?? 0) >= 2 && (c.voices?.length ?? 0) === 3));

  // Perspectives
  ok("every Challenge has a Perspective set", slugs.every((s) => !!perspectiveSets[s]), slugs.filter((s) => !perspectiveSets[s]).join(", "));
  ok("no Perspective set exists for a missing Challenge", Object.keys(perspectiveSets).every((s) => slugs.includes(s)));
  ok("each set has all four Levels with matching level fields", Object.values(perspectiveSets).every((set) => levels.every((l) => set.perspectives[l]?.level === l)));
  ok("every placeholder Perspective carries the AI label (PE-4)", Object.values(perspectiveSets).every((set) => levels.every((l) => set.perspectives[l].ai === true)));
  ok("time splits sum to 100 and axes sit in range", Object.values(perspectiveSets).every((set) => levels.every((l) => { const p = set.perspectives[l]; return p.timeSplit.reduce((a, b) => a + b.pct, 0) === 100 && p.axis >= -1 && p.axis <= 1; })));
  ok("each set has shifts and each Perspective has a tradeoff and a success measure", Object.values(perspectiveSets).every((set) => set.shifts.length >= 3 && levels.every((l) => { const p = set.perspectives[l]; return p.framing && p.tradeoff.optimizes && p.tradeoff.givesUp && p.success.length >= 1; })));

  // Drills
  ok("Drill slugs are unique", new Set(drills.map((d) => d.slug)).size === drills.length);
  ok("each Drill has 2 or 3 options with unique ids and an axis in range", drills.every((d) => d.options.length >= 2 && d.options.length <= 3 && new Set(d.options.map((o) => o.id)).size === d.options.length && d.options.every((o) => o.axis >= -1 && o.axis <= 1)));
  ok("peer shares cover every option and sum to 100", drills.every((d) => d.options.every((o) => typeof d.peers[o.id] === "number") && Object.keys(d.peers).length === d.options.length && Object.values(d.peers).reduce((a, b) => a + b, 0) === 100));
  ok("junior and senior reasoning point at real options", drills.every((d) => d.options.some((o) => o.id === d.junior.optionId) && d.options.some((o) => o.id === d.senior.optionId)));
  ok("each Drill has 1 to 3 known Skills with no repeats", drills.every((d) => d.skills.length >= 1 && d.skills.length <= 3 && new Set(d.skills).size === d.skills.length && d.skills.every((s) => skillSlugs.has(s))));
  ok("every Skill has at least one Drill", skills.every((s) => drills.some((d) => d.skills.includes(s.slug))));

  // Tone (design.md section 14)
  // Keywords are matching terms the learner never sees, so only displayed text is scanned.
  const shown = (m: Record<string, { text: string }[]>) => Object.values(m).flat().map((f) => f.text);
  const text = JSON.stringify({ challenges, perspectiveSets, drills, briefs: shown(briefs), extras: shown(extras) });
  ok("no verdict words or exclamation marks in this content", !verdict.test(text), (text.match(verdict) ?? []).join(","));

  process.exit(failed ? 1 : 0);
}
main();
