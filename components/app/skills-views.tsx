"use client";

import Link from "next/link";
import { Spot } from "@/components/app/today/kit";
import { Rise } from "@/components/app/ui";
import { Breadcrumb } from "@/components/app/breadcrumb";
import { RetakeButton } from "@/components/onboarding/retake-button";
import { LessonCard } from "@/components/app/lesson-card";
import { RatingChart, Sparkline } from "@/components/app/sparkline";
import { SkillRadar } from "@/components/app/progress-widgets";
import { useAttempts, useHydrated } from "@/lib/attempt";
import { challenges, getChallenge } from "@/lib/challenges";
import { useSavedCards } from "@/lib/decision-cards-store";
import { drills } from "@/lib/drills";
import { START_RATING, useRatings } from "@/lib/ratings";
import { skillHistory } from "@/lib/ratings-calc";
import { rubric } from "@/lib/rubric";
import { skillName, skills, type SkillSlug } from "@/lib/skills";

/** Skills (PRG-02): a Rating per Skill over time. */
export function SkillsList() {
  const hydrated = useHydrated();
  const ratings = useRatings();
  if (!hydrated) return null;
  const measured = new Set(rubric.map((r) => r.skill));
  const hasRatings = Object.keys(ratings.values).length > 0;
  return (
    <div>
      <p className="app-body max-w-[34rem] text-ink-2">
        Every Skill starts at {START_RATING}. A Critique moves the Skills its Rubric criteria map to.
      </p>

      {hasRatings && (
        <div className="mt-6">
          <SkillRadar />
        </div>
      )}

      <ul className="mt-6 grid gap-4 sm:grid-cols-2">
        {skills.map((s, i) => {
          const v = ratings.values[s.slug];
          const hist = skillHistory(ratings.applied, s.slug);
          return (
            <li key={s.slug}>
              <Rise i={i}>
                <Spot href={`/progress/skills/${s.slug}`} className="group flex items-center justify-between gap-4 p-5">
                  <span>
                    <span className="app-body block font-medium">{s.name}</span>
                    <span className="app-small text-ink-2">
                      {measured.has(s.slug) ? `${hist.length} ${hist.length === 1 ? "change" : "changes"}` : "No Rubric criterion measures this Skill yet"}
                    </span>
                  </span>
                  <span className="flex items-center gap-4">
                    <Sparkline values={[START_RATING, ...hist.map((h) => h.value)]} width={72} height={28} />
                    <span className="tabular min-w-[3rem] text-right text-[26px] font-semibold leading-none">{v === undefined ? <span className="app-small font-normal text-ink-2">Not rated</span> : v}</span>
                  </span>
                </Spot>
              </Rise>
            </li>
          );
        })}
      </ul>
      <div className="mt-8 rounded-panel border border-hairline bg-paper-raised p-5">
        <p className="app-body font-medium">Retake the diagnostic</p>
        <p className="app-small mt-1 max-w-[32rem] text-ink-2">
          Re-estimate the Skills a Critique has not scored yet. Ratings you have earned stay.
        </p>
        <div className="mt-3"><RetakeButton /></div>
      </div>
    </div>
  );
}

/** Skill detail (PRG-03): history for one Skill and the content linked to it. */
export function SkillDetail({ slug }: { slug: SkillSlug }) {
  const hydrated = useHydrated();
  const ratings = useRatings();
  const attempts = useAttempts();
  const cards = useSavedCards();
  if (!hydrated) return null;

  const name = skillName(slug);
  const hist = skillHistory(ratings.applied, slug);
  const current = ratings.values[slug];
  const values = [START_RATING, ...hist.map((h) => h.value)];
  const linkedDrills = drills.filter((d) => d.skills.includes(slug));
  const linkedChallenges = challenges.filter((c) => c.skills.includes(slug));
  const cardCount = cards.filter((c) => c.skills.includes(slug)).length;
  const measured = rubric.some((r) => r.skill === slug);

  return (
    <div>
      <Breadcrumb items={[{ label: "Skills", href: "/progress/skills" }, { label: name }]} />
      <h2 className="app-title mt-6">{name}</h2>
      <p className="app-body tabular mt-2">
        {current === undefined ? <span className="text-ink-2">Not rated yet</span> : <>Rating <span className="font-semibold">{current}</span></>}
      </p>

      <div className="mt-6">
        {hist.length >= 1 ? (
          <RatingChart values={values} label={`${name} Rating over time, from ${values[0]} to ${values[values.length - 1]}`} />
        ) : (
          <p className="app-body text-ink-2">
            {measured
              ? "No history yet. Your first Critique that scores this Skill starts it."
              : "No Rubric criterion measures this Skill yet, so Critique cannot move it."}
          </p>
        )}
      </div>

      {hist.length > 0 && (
        <section className="mt-10" aria-labelledby="sd-hist">
          <h3 id="sd-hist" className="app-h">History</h3>
          <ul className="mt-4 divide-y divide-hairline rounded-panel border border-hairline bg-paper-raised">
            {[...hist].reverse().map((h) => {
              const a = attempts[h.attemptId];
              const c = a && getChallenge(a.challengeSlug);
              return (
                <li key={h.attemptId + h.at} className="flex items-center justify-between gap-3 px-5 py-3.5">
                  <span className="app-body">
                    {a && c ? (
                      <Link href={`/challenges/${a.challengeSlug}/attempts/${a.id}/critique`} className="underline underline-offset-4">{c.title}</Link>
                    ) : (
                      "Attempt"
                    )}
                    {h.at ? <span className="app-small ml-2 text-ink-2">{new Date(h.at).toLocaleDateString()}</span> : null}
                  </span>
                  <span className="app-body tabular flex items-center gap-3">
                    <span className="text-ink-2">{h.value}</span>
                    <span className={`min-w-[4.5rem] rounded-pill px-2.5 py-0.5 text-center text-[13px] font-medium ${h.delta > 0 ? "bg-growth-soft text-growth" : "bg-paper-sunk text-ink-2"}`}>
                      {h.delta > 0 ? `+${h.delta}` : h.delta === 0 ? "No change" : h.delta}
                    </span>
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section className="mt-10" aria-labelledby="sd-link">
        <h3 id="sd-link" className="app-h">Practice this Skill</h3>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <LessonCard skill={slug} />
          <Link href={`/progress/decisions/cards?skill=${slug}`} className="block rounded-panel border border-hairline bg-paper-raised p-5 lift">
            <p className="app-small text-ink-2">Decision Cards</p>
            <p className="app-body mt-1 font-medium">{cardCount} {cardCount === 1 ? "decision" : "decisions"} tagged {name}</p>
          </Link>
          {linkedDrills.map((d) => (
            <Link key={d.slug} href={`/learn/drills/${d.slug}`} className="block rounded-panel border border-hairline bg-paper-raised p-5 lift">
              <p className="app-small text-ink-2">Drill · {d.minutes} min</p>
              <p className="app-body mt-1 font-medium">{d.scenario.split(". ")[0]}.</p>
            </Link>
          ))}
          {linkedChallenges.map((c) => (
            <Link key={c.slug} href={`/challenges/${c.slug}`} className="block rounded-panel border border-hairline bg-paper-raised p-5 lift">
              <p className="app-small text-ink-2">Challenge · {c.minutes} min</p>
              <p className="app-body mt-1 font-medium">{c.title}</p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
