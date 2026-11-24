import { chips, type Chip } from "@/lib/drills";
import type { CritiqueInput } from "@/lib/critique";
import type { DraftCard } from "@/lib/decision-cards";

/**
 * Fallback card drafting when no AI key is set. It uses only the learner's own
 * sentences and never invents a decision. Chips are suggestions from keywords.
 * The learner edits everything before saving.
 */
const CHIP_WORDS: Record<Chip, RegExp> = {
  Speed: /\b(fast|faster|quick|quickly|speed|ship|shipping|week|weeks|deadline|timeline|time)\b/i,
  Control: /\b(control|accura|precise|exact|itemi[sz]|customi[sz]|flexib|detail)\w*/i,
  Trust: /\b(trust|confiden|safe|audit|risk|secur|honest|reliab)\w*/i,
  Simplicity: /\b(simple|simpl\w*|one[- ]tap|fewer|less|easy|easier|shorter)\b/i,
  Cost: /\b(fee|fees|budget|expensive|price|pricing|margin|cheap|spend)\b/i,
};

export function guessChips(text: string): Chip[] {
  return chips.filter((c) => CHIP_WORDS[c].test(text));
}

function sentences(text: string) {
  return text
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.split(/\s+/).length >= 5);
}

const GIVE = /\b(gives? up|gave up|at the expense of|sacrific\w*)\b\s*/i;
const OPT = /\boptimi[sz](?:es|ed|ing)?\s+for\b\s*/i;

function split(s: string): { opt: string; give: string } {
  const g = s.search(GIVE);
  const o = s.search(OPT);
  const trim = (x: string) => x.replace(/^[\s,;:-]+|[\s,;:.-]+$/g, "").replace(/\s+and$/i, "");
  let opt = "";
  let give = "";
  if (g >= 0) give = trim(s.slice(g).replace(GIVE, ""));
  if (o >= 0) {
    const end = g > o ? g : s.length;
    opt = trim(s.slice(o, end).replace(OPT, ""));
  }
  return { opt, give };
}

const cap = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);
const short = (s: string, n = 220) => (s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s);

export function basicCards(input: CritiqueInput): DraftCard[] {
  const out: DraftCard[] = [];
  const seen = new Set<string>();
  const add = (decision: string, optimizedFor: string, gaveUp: string, optSource: string, giveSource: string) => {
    const key = decision.toLowerCase().slice(0, 40);
    if (seen.has(key) || out.length >= 4) return;
    seen.add(key);
    const optimizedChips = guessChips(optSource);
    out.push({
      id: crypto.randomUUID(),
      decision: short(cap(decision)),
      optimizedFor: short(optimizedFor, 160),
      gaveUp: short(gaveUp, 160),
      optimizedChips,
      gaveUpChips: guessChips(giveSource).filter((c) => !optimizedChips.includes(c)),
    });
  };

  if (input.chosenUser.trim()) {
    const why = sentences(input.chosenUserWhy)[0] ?? input.chosenUserWhy.trim();
    const who = input.chosenUser.trim().replace(/[.]$/, "").replace(/^The /, "the ");
    add(`Design for ${who} first`, why, "", "", "");
  }

  const w = input.writeup;
  for (const s of sentences(w.tradeoffs)) {
    if (!/(optimi|give[s]? up|gave up|instead of|rather than|cost|trade|at the expense|sacrific)/i.test(s)) continue;
    const { opt, give } = split(s);
    // With no explicit "optimizes for", a sentence about costs or risks says
    // what was given up, not what was protected, so suggest no chips at all.
    const aboutCost = !opt && /\b(costs?|risks?|however|but|downside)\b/i.test(s);
    add(s.replace(/[.]$/, ""), opt, give, aboutCost ? "" : opt || s, give);
  }
  for (const s of sentences(w.priorities)) {
    if (!/\b(first|over|instead|rather than|because|prioriti)/i.test(s)) continue;
    add(s.replace(/[.]$/, ""), "", "", s, "");
  }
  if (out.length === 0) {
    const first = sentences(w.priorities)[0] ?? sentences(w.tradeoffs)[0];
    if (first) add(first.replace(/[.]$/, ""), "", "", first, "");
  }
  return out;
}
