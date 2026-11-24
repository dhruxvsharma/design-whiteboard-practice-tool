import "server-only";
import type { BriefFact } from "@/lib/briefs";

/**
 * Offline fallback for the AI Interviewer. It answers in three tiers, the way
 * a real interviewer does:
 *   1. "brief"    - a fact from the Brief that covers the question.
 *   2. "extended" - an ordinary background detail from lib/briefs-extra.ts.
 *   3. "open"     - nothing covers it. The reply stays in character: it grants
 *                   a stated assumption, hands a judgment call back, or asks
 *                   the candidate to assume. It never makes up a number.
 * With ANTHROPIC_API_KEY set, Claude improvises tier 3 instead (see the route).
 */
export type AnswerTier = "brief" | "extended" | "open";

const stop = new Set(
  "the a an and or of to in on for is are be do does did what how why when who which that this with you your it we they can could would should will about any there their from have has was were not".split(" "),
);

function norm(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9$%\s'-]/g, " ").replace(/\s+/g, " ").trim();
}

/** Small stable hash so the same question always gets the same wording. */
function pick<T>(list: T[], seed: string): T {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return list[h % list.length];
}

/** Question words that fit almost any fact. They count for less than a topic word. */
const generic = new Set([
  "how many", "who", "why", "when", "where", "what", "problem", "data", "reason", "time", "numbers", "feel", "how often", "how long",
  // Nouns that appear in nearly every question about these projects
  "customers", "customer", "users", "user", "people", "company", "app", "product", "team", "teams", "enterprise", "business", "new", "small", "sellers", "seller", "buyers", "buyer",
]);
const esc = (k: string) => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const patterns = new Map<string, RegExp>();
function hasKeyword(q: string, k: string) {
  let re = patterns.get(k);
  if (!re) {
    re = new RegExp(`\\b${esc(k)}(?:s|es|d|ed|ing)?\\b`);
    patterns.set(k, re);
  }
  return re.test(q);
}

/**
 * Everyday ways to ask about a kind of fact. They apply by fact id, so every
 * Challenge's "scope" fact answers "what are the constraints?" without each
 * Brief repeating the same keywords.
 */
const aliases: Record<string, string[]> = {
  scope: ["constraints", "limits", "limitations", "boundaries", "fixed", "cannot change", "off limits", "what is fixed"],
  metric: ["goal", "success", "measure", "kpi", "target", "how will we know", "how do we measure", "what does success look like"],
  users: ["audience", "who uses", "target users", "who are the users", "who are they", "customers"],
  buyers: ["audience", "who are the users", "who uses", "who are they", "visitors"],
  workspaces: ["who are the users", "who uses", "audience", "customers"],
  existing: ["happens today", "how does it work today", "current process", "current experience", "what exists", "today"],
  today: ["happens today", "how does it work today", "current process", "current experience", "what exists"],
  comms: ["happens today", "current experience", "what exists"],
  roles: ["happens today", "current setup", "what exists"],
  onboarding: ["happens today", "current experience", "what exists"],
  team: ["look like", "who is on", "who do you have", "resources", "capacity", "what do you have", "team look"],
  designteam: ["look like", "team look", "what do you have", "resources"],
  social: ["complain", "complaints", "unhappy", "frustrated", "pain", "struggle"],
  complaints: ["complain", "unhappy", "frustrated", "struggle", "what do users say"],
  tickets: ["complain", "complaints", "what do users say", "what goes wrong"],
  tone: ["complain", "complaints", "unhappy", "frustrated", "upset"],
  concerns: ["complain", "complaints", "unhappy", "frustrated", "what do users say"],
  fear: ["complain", "unhappy", "what do users say", "what stops them"],
  feel: ["complain", "complaints", "unhappy", "frustrated", "guilty"],
  support: ["complain", "complaints", "what do users say"],
  sellerfear: ["complain", "complaints", "unhappy", "what do sellers say"],
  retained: ["success", "goal", "measure", "how do we measure", "how will we know", "what does success look like"],
  time: ["complain", "pain", "unhappy", "what do approvers say", "slow"],
  rhythm: ["happens today", "current process", "how does it work today"],
  disputes: ["happens today", "current process", "what exists"],
  platform: ["which platform", "what platform", "which devices"],
  platforms: ["which platform", "what platform", "which devices"],
  mobile: ["which platform", "what platform", "which devices"],
};
const kw = (f: BriefFact) => [...f.keywords, ...(aliases[f.id] ?? [])];

/** How many facts list each keyword. A keyword unique to one fact is a strong signal. */
function documentFrequency(pool: BriefFact[]) {
  const df = new Map<string, number>();
  for (const f of pool) for (const k of new Set(kw(f))) df.set(k, (df.get(k) ?? 0) + 1);
  return df;
}

function score(q: string, words: Set<string>, f: BriefFact, df: Map<string, number>) {
  let s = 0;
  for (const k of kw(f)) {
    if (!hasKeyword(q, k)) continue;
    const n = df.get(k) ?? 1;
    s += generic.has(k) ? 1 : n <= 1 ? 3 : n === 2 ? 2 : 1.2;
  }
  for (const w of norm(f.text).split(" ")) if (words.has(w)) s += 0.5;
  return s;
}

const leadIns = ["", "", "Sure. ", "Good question. ", "Right, ", "As far as I know, "];

/** Join a lead-in to a fact, lowercasing the first word after a comma. */
function say(lead: string, text: string) {
  if (!lead.endsWith(", ") || !/^[A-Z][a-z]/.test(text)) return lead + text;
  return lead + text[0].toLowerCase() + text.slice(1);
}

const assumeOk = [
  "Sure, that is a reasonable assumption. Write it down and keep going.",
  "Fine by me. State it clearly in your assumptions and we will build on it.",
  "Go ahead and assume that. Just make sure it shows up in your write-up.",
];
const handBack = [
  "That is your call. What would you choose, and why?",
  "I would rather hear your view first. What is your instinct, and what is it based on?",
  "I will not steer you there. Make the call and tell me what it costs.",
];
const quantity = [
  "I do not have an exact figure for that. Give me a rough guess and tell me how you would check it.",
  "Not a number I have to hand. Pick a sensible estimate, say it out loud, and move on.",
  "I could not give you a reliable figure. What would you assume, and what would change if you were off by half?",
];
const owner = [
  "That sits with another team and I do not have the details. Assume you can work with them, and note the dependency.",
  "Someone else owns that, and I cannot speak for them. Treat it as a dependency and say how you would handle it.",
];
const why = [
  "We have not dug into that yet, which is part of why I am asking you. What is your guess?",
  "Honestly, nobody has a clean answer to that. What would you want to find out, and how?",
];
const exists = [
  "I am not sure. Treat it as an assumption, and tell me what you would do if it turned out otherwise.",
  "Probably, but I cannot confirm it. Do not build your whole answer on it.",
  "I would not rely on that. State what you are assuming and how you would check it.",
];
const open = [
  "Fair question. I do not have more detail than that, so make a reasonable assumption and tell me what it is.",
  "Not something I know off the top of my head. What would you assume, and how would you check it?",
  "I cannot say for certain. Pick the most likely answer, state it, and carry on, as you would on a real project.",
  "Good thing to wonder about, but I do not have it. Tell me how the answer would change your approach.",
];

const assumption = /\b(can|may|could) i (just |also |safely )?assume\b|\bis it (ok|okay|fine|alright) (if|to) i\b|\bi('ll| will| am going to) assume\b|\bmy assumption is\b|\bi('m| am) assuming\b|\bassuming that\b/;
const advice = /\b(should i|do you think|what do you recommend|is it better|which is better|do you want me to|is it a good idea|would you prefer|am i on the right track|would you (pick|choose|go with|recommend)|what should i|which (one|option|design|approach) (should|would))\b/;

function openReply(raw: string, q: string): string {
  if (/\b(how many|how much|how often|how long|what percent|what percentage|what share|how big|what size|what number|what is the budget)\b/.test(q)) {
    return pick(quantity, raw);
  }
  if (/\b(who owns|who is responsible|which team|who decides|who approves|who manages|who would|stakeholder|owner)\b/.test(q)) {
    return pick(owner, raw);
  }
  if (/^(why|what causes|what is behind|do we know why)\b|\bwhy (do|does|did|are|is|would)\b/.test(q)) {
    return pick(why, raw);
  }
  if (/^(is there|are there|do they|do users|do people|does it|does the|do customers|can users|can people|can customers|have we|has the|has anyone)\b/.test(q)) {
    return pick(exists, raw);
  }
  return pick(open, raw);
}

export function answerFromBrief(question: string, facts: BriefFact[], extras: BriefFact[] = []) {
  const q = norm(question);
  if (q.split(" ").length < 3) {
    return { answer: "Go ahead and ask your question.", matched: false, tier: "open" as AnswerTier };
  }
  const words = new Set(q.split(" ").filter((w) => w.length > 3 && !stop.has(w)));
  const df = documentFrequency([...facts, ...extras]);
  const asksOwner = /\b(who owns|who is responsible|which team|who decides|who approves|who manages|ownership)\b/.test(q);
  const rank = (list: BriefFact[]) =>
    list
      .map((f) => ({
        f,
        score: score(q, words, f, df) + (asksOwner && /\b(team|teams|owns|roadmaps?)\b/.test(f.text.toLowerCase()) ? 3 : 0),
      }))
      .sort((a, b) => b.score - a.score);
  const fromBrief = rank(facts);
  const fromExtras = rank(extras);
  const topBrief = fromBrief[0]?.score ?? 0;
  const topExtra = fromExtras[0]?.score ?? 0;

  // A candidate stating an assumption: grant it, unless a fact clearly says otherwise.
  if (assumption.test(q)) {
    const strongest = topBrief >= topExtra ? fromBrief[0] : fromExtras[0];
    if (strongest && strongest.score >= 5) {
      return { answer: "Careful with that one. " + strongest.f.text, matched: true, tier: (topBrief >= topExtra ? "brief" : "extended") as AnswerTier };
    }
    return { answer: pick(assumeOk, question), matched: false, tier: "open" as AnswerTier };
  }

  // Asking what to do or whether an idea is good: hand it back, never hint.
  if (advice.test(q)) {
    return { answer: pick(handBack, question), matched: false, tier: "open" as AnswerTier };
  }

  if (topBrief >= 2 && topBrief >= topExtra) {
    const picks = fromBrief.filter((s) => s.score >= topBrief * 0.85 && s.score >= 2).slice(0, 2);
    return { answer: say(pick(leadIns, q), picks.map((p) => p.f.text).join(" ")), matched: true, tier: "brief" as AnswerTier };
  }
  if (topExtra >= 2) {
    return { answer: say(pick(leadIns, q), fromExtras[0].f.text), matched: true, tier: "extended" as AnswerTier };
  }
  return { answer: openReply(question, q), matched: false, tier: "open" as AnswerTier };
}
