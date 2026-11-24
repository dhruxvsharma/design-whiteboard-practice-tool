import { chips, type Chip } from "@/lib/drills";

/**
 * Decision Profile (PRD DM-6): tendencies from the learner's own Decision
 * Cards. Counts only, no verdicts. Needs a few cards before it says anything.
 */
export const MIN_PROFILE_DECISIONS = 3;

type CardLike = { id: string; optimizedChips: Chip[]; gaveUpChips: Chip[] };

export type Profile = {
  /** Cards with at least one tradeoff chip */
  decisions: number;
  enough: boolean;
  opt: Record<Chip, number>;
  give: Record<Chip, number>;
  topOpt?: { chip: Chip; n: number };
  topGive?: { chip: Chip; n: number };
  /** The most common "optimized X, gave up Y" pairing */
  topPair?: { opt: Chip; give: Chip; n: number };
};

const zero = () => Object.fromEntries(chips.map((c) => [c, 0])) as Record<Chip, number>;

function top(counts: Record<Chip, number>) {
  let best: { chip: Chip; n: number } | undefined;
  for (const c of chips) if (counts[c] > 0 && (!best || counts[c] > best.n)) best = { chip: c, n: counts[c] };
  return best;
}

export function buildProfile(cards: CardLike[]): Profile {
  const opt = zero();
  const give = zero();
  const pairs = new Map<string, number>();
  let decisions = 0;
  for (const c of cards) {
    if (c.optimizedChips.length === 0 && c.gaveUpChips.length === 0) continue;
    decisions++;
    c.optimizedChips.forEach((x) => opt[x]++);
    c.gaveUpChips.forEach((x) => give[x]++);
    for (const o of c.optimizedChips) for (const g of c.gaveUpChips) pairs.set(`${o}|${g}`, (pairs.get(`${o}|${g}`) ?? 0) + 1);
  }
  let topPair: Profile["topPair"];
  for (const [k, n] of pairs) {
    const [o, g] = k.split("|") as [Chip, Chip];
    if (!topPair || n > topPair.n) topPair = { opt: o, give: g, n };
  }
  return {
    decisions,
    enough: decisions >= MIN_PROFILE_DECISIONS,
    opt,
    give,
    topOpt: top(opt),
    topGive: top(give),
    topPair,
  };
}

/** One plain-language insight, or null while there is not enough data. */
export function insight(p: Profile): string | null {
  if (!p.enough) return null;
  if (p.topPair && p.topPair.n >= 2) {
    return `You tend to trade ${p.topPair.give.toLowerCase()} for ${p.topPair.opt.toLowerCase()} (${p.topPair.n} of ${p.decisions} decisions).`;
  }
  if (p.topOpt) return `You optimize for ${p.topOpt.chip.toLowerCase()} most often (${p.topOpt.n} of ${p.decisions} decisions).`;
  return null;
}
