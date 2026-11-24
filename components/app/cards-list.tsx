"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { GivesUp, Optimizes } from "@/components/highlight";
import { useHydrated } from "@/lib/attempt";
import { useSavedCards } from "@/lib/decision-cards-store";
import { chips } from "@/lib/drills";
import { getChallenge } from "@/lib/challenges";
import { skillName, skills } from "@/lib/skills";

/** Decision Cards (PRG-06), filterable by Skill and tradeoff chip. */
export function CardsList() {
  const hydrated = useHydrated();
  const cards = useSavedCards();
  const params = useSearchParams();
  const [skill, setSkill] = useState(params.get("skill") ?? "");
  const [chip, setChip] = useState(params.get("chip") ?? "");

  if (!hydrated) return null;

  if (cards.length === 0) {
    return (
      <div className="rounded-panel border border-dashed border-hairline-strong p-8">
        <p className="app-body text-ink-2">Decision Cards appear after your first Attempt or Drill.</p>
        <Link href="/today" className="app-body mt-3 inline-block font-medium underline underline-offset-4">
          Start a Drill
        </Link>
      </div>
    );
  }

  const shown = cards
    .filter((c) => !skill || c.skills.includes(skill as never))
    .filter((c) => !chip || c.optimizedChips.includes(chip as never) || c.gaveUpChips.includes(chip as never))
    .sort((a, b) => b.createdAt - a.createdAt);

  const select =
    "app-body h-11 rounded-input border border-hairline-strong bg-paper-raised px-3 focus:border-ink";

  return (
    <div>
      <div className="flex flex-wrap gap-4">
        <div>
          <label htmlFor="f-skill" className="app-small block text-ink-2">Skill</label>
          <select id="f-skill" value={skill} onChange={(e) => setSkill(e.target.value)} className={`${select} mt-1`}>
            <option value="">All Skills</option>
            {skills.map((s) => (
              <option key={s.slug} value={s.slug}>{s.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="f-chip" className="app-small block text-ink-2">Tradeoff</label>
          <select id="f-chip" value={chip} onChange={(e) => setChip(e.target.value)} className={`${select} mt-1`}>
            <option value="">All tradeoffs</option>
            {chips.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
      </div>

      <p className="app-small mt-4 text-ink-2" role="status">
        {shown.length} {shown.length === 1 ? "card" : "cards"}
      </p>

      {shown.length === 0 ? (
        <p className="app-body mt-4 text-ink-2">No cards match those filters.</p>
      ) : (
        <ul className="mt-4 grid gap-3">
          {shown.map((c) => {
            const ch = getChallenge(c.challengeSlug);
            return (
              <li key={`${c.attemptId}-${c.id}`} className="rounded-panel border border-hairline bg-paper-raised p-5">
                <p className="app-body font-medium">
                  <Link href={`/progress/decisions/cards/${c.attemptId}--${c.id}`} className="hover:underline underline-offset-4">
                    {c.decision}
                  </Link>
                </p>
                {(c.optimizedFor || c.gaveUp) && (
                  <p className="app-body mt-3 leading-9">
                    {c.optimizedFor && (
                      <>
                        Optimized for <Optimizes>{c.optimizedFor}</Optimizes>.{" "}
                      </>
                    )}
                    {c.gaveUp && (
                      <>
                        Gave up <GivesUp>{c.gaveUp}</GivesUp>.
                      </>
                    )}
                  </p>
                )}
                {(c.optimizedChips.length > 0 || c.gaveUpChips.length > 0) && (
                  <p className="mt-3 flex flex-wrap gap-2">
                    {c.optimizedChips.map((x) => (
                      <span key={`o-${x}`} className="hl-opt app-micro" style={{ padding: "2px 10px" }}>{x}</span>
                    ))}
                    {c.gaveUpChips.map((x) => (
                      <span key={`g-${x}`} className="hl-give app-micro" style={{ padding: "2px 10px" }}>{x}</span>
                    ))}
                  </p>
                )}
                <p className="app-small mt-3 text-ink-2">
                  {c.skills.map(skillName).join(", ")} · {new Date(c.createdAt).toLocaleDateString()}
                  {c.source === "drill" ? " · Drill" : ch ? ` · ${ch.title}` : ""}
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
