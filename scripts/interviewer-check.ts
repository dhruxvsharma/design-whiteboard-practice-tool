/**
 * Checks for the offline Interviewer: npm run check:interviewer
 * It answers from the Brief, then from background detail, then in character.
 * Stubs `server-only` so the server modules load outside Next.
 */
import Module from "node:module";

const m = Module as unknown as { _load: (...a: unknown[]) => unknown };
const origLoad = m._load;
m._load = function (request: unknown, ...rest: unknown[]) {
  if (request === "server-only") return {};
  return origLoad.call(this, request, ...rest);
};

let failed = 0;
const ok = (name: string, cond: boolean, detail = "") => {
  console.log(`${cond ? "PASS" : "FAIL"}  ${name}${cond ? "" : "  " + detail}`);
  if (!cond) failed++;
};

async function main() {
  const { answerFromBrief } = await import("../lib/interviewer-local");
  const { briefs } = await import("../lib/briefs");
  const { extras } = await import("../lib/briefs-extra");
  const slug = "split-the-restaurant-bill";
  const ask = (q: string) => answerFromBrief(q, briefs[slug], extras[slug]);

  const a1 = ask("How many users does the app have?");
  ok("a Brief question gets the Brief fact", a1.tier === "brief" && /4 million/.test(a1.answer), a1.answer);

  const a2 = ask("Do you have a researcher or any resources on the team?");
  ok("a background question gets an extra detail", a2.tier === "extended" && /researcher/.test(a2.answer), `${a2.tier}: ${a2.answer}`);

  const a3 = ask("Can I assume the user has linked a bank account already?");
  ok("a stated assumption is granted", a3.tier === "open" && /assum|reasonable|go ahead|fine by me/i.test(a3.answer), a3.answer);

  const a4 = ask("Should I design for the organizer or for the guests?");
  ok("a judgment call is handed back, not evaluated", a4.tier === "open" && /(your call|your view|your instinct|make the call|choose)/i.test(a4.answer), a4.answer);

  const a4b = ask("Which design would you pick for me?");
  ok("asking the interviewer to pick is handed back too", /(your call|your view|your instinct|make the call|choose)/i.test(a4b.answer), a4b.answer);

  const a5 = ask("How many restaurants are partnered with the app in total?");
  ok("an unknown figure is never made up", a5.tier === "open" && !/\d/.test(a5.answer) && /(guess|estimate|assume|figure|number)/i.test(a5.answer), a5.answer);

  const a6 = ask("Zorblax quantum flux capacitor roadmap?");
  ok("nothing matches: the reply stays in character", a6.tier === "open" && a6.answer.length > 20, a6.answer);

  const noBrief = [a2, a3, a4, a5, a6].every((a) => !/\bbrief\b/i.test(a.answer));
  ok("replies never say the brief does not cover it", noBrief);

  ok("the same question always gets the same wording", ask("Why do people split unevenly?").answer === ask("Why do people split unevenly?").answer);

  const varied = new Set(["Is there a loyalty program?", "Is there a tipping feature?", "Is there a dark mode?", "Is there a web version for admins?", "Is there any gamification?", "Is there a referral bonus?"].map((q) => ask(q).answer));
  ok("open replies vary", varied.size >= 2);

  ok("short input asks for a real question", answerFromBrief("hi", briefs[slug], extras[slug]).answer === "Go ahead and ask your question.");

  // Every Challenge: at least half of a set of typical questions get a real answer (brief or extra)
  const typical = ["who are the users", "what is the main goal and how do we measure success", "what are the constraints", "what is out of scope", "which platform is this on", "what does the team look like", "what do users complain about", "what happens today"];
  for (const s of Object.keys(briefs)) {
    const hits = typical.filter((q) => answerFromBrief(q, briefs[s], extras[s] ?? []).tier !== "open").length;
    ok(`${s}: typical questions get substantive answers`, hits >= 5, `${hits}/${typical.length}`);
  }
  process.exit(failed ? 1 : 0);
}
main();
