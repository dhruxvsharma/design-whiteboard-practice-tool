"use client";

import { motion, useReducedMotion } from "motion/react";
import { Check, Plus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AttemptWork } from "@/components/app/attempt-work";
import { DecisionCardEditor } from "@/components/app/decision-card-editor";
import { LessonCard } from "@/components/app/lesson-card";
import { ResultsShell } from "@/components/app/results-shell";
import { Button } from "@/components/button";
import { useSprings } from "@/components/surface";
import {
  createAttempt,
  formatClock,
  updateAttempt,
  useAttempts,
  usePhoto,
  type Attempt,
} from "@/lib/attempt";
import { buildAttemptInput } from "@/lib/attempt-input";
import { challenges, type Challenge } from "@/lib/challenges";
import { weakest } from "@/lib/critique";
import type { DraftCard } from "@/lib/decision-cards";
import { saveCards } from "@/lib/decision-cards-store";
import { drills } from "@/lib/drills";
import { tween } from "@/lib/motion";
import { applyAttemptRatings, useRatings } from "@/lib/ratings";
import { rubric, rubricByKey } from "@/lib/rubric";
import { skillName, skills } from "@/lib/skills";

const inflight = new Set<string>();

export function SessionReport({ challenge, attemptId }: { challenge: Challenge; attemptId: string }) {
  return (
    <ResultsShell challenge={challenge} attemptId={attemptId} page="Session Report">
      {(attempt) => <Content challenge={challenge} attempt={attempt} />}
    </ResultsShell>
  );
}

function Content({ challenge, attempt }: { challenge: Challenge; attempt: Attempt }) {
  const springs = useSprings();
  const reduced = useReducedMotion();
  const router = useRouter();
  const photo = usePhoto(attempt.id);
  const all = useAttempts();
  const ratings = useRatings();
  const [cardsError, setCardsError] = useState<string | null>(null);
  const [nonce, setNonce] = useState(0);

  const critique = attempt.critique;
  const used = attempt.startedAt ? (attempt.submittedAt ?? attempt.savedAt) - attempt.startedAt : 0;
  const drafts = attempt.cardDrafts;

  // Ratings move once per Attempt, when its Critique exists.
  useEffect(() => {
    if (critique) applyAttemptRatings(attempt.id, critique);
  }, [critique, attempt.id]);

  // Draft Decision Cards from the Attempt (DM-1).
  useEffect(() => {
    if (drafts || cardsError || inflight.has(attempt.id)) return;
    inflight.add(attempt.id);
    (async () => {
      try {
        const res = await fetch("/api/decision-cards", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(buildAttemptInput(attempt, challenge, Boolean(photo))),
        });
        const data = await res.json();
        if (!res.ok || !Array.isArray(data.cards)) throw new Error(data?.error ?? "No cards came back.");
        updateAttempt(attempt.id, { cardDrafts: data.cards as DraftCard[], cardsSource: data.source, cardsSaved: false });
      } catch (e) {
        setCardsError(
          typeof navigator !== "undefined" && !navigator.onLine
            ? "You are offline. Try again when you are back online."
            : e instanceof Error && e.message
              ? e.message
              : "Something went wrong while finding your decisions.",
        );
      } finally {
        inflight.delete(attempt.id);
      }
    })();
  }, [drafts, cardsError, attempt, challenge, photo, nonce]);

  const step = (i: number) => ({
    initial: { opacity: 0, y: reduced ? 0 : 12 },
    animate: { opacity: 1, y: 0 },
    transition: { default: { ...springs.soft, delay: 0.05 * i }, opacity: { ...tween.base, delay: 0.05 * i } },
  });

  function editCards(next: DraftCard[]) {
    updateAttempt(attempt.id, { cardDrafts: next, cardsSaved: false });
  }

  function save() {
    if (!drafts) return;
    if (saveCards(attempt.id, challenge.slug, challenge.skills, drafts)) {
      updateAttempt(attempt.id, { cardsSaved: true });
    }
  }

  const changes = ratings.applied[attempt.id];
  const gaps = critique
    ? rubric.map((r) => ({ r, s: critique.scores[r.key] })).filter((x) => x.s.score <= 3).sort((a, b) => a.s.score - b.s.score)
    : [];

  const weakKey = critique ? weakest(critique.scores) : null;
  const skill = weakKey ? rubricByKey[weakKey].skill : null;
  const drill = skill ? drills.find((d) => d.skills.includes(skill)) : undefined;
  const done = new Set(
    Object.values(all)
      .filter((a) => a.status === "submitted")
      .map((a) => a.challengeSlug),
  );
  const others = challenges.filter((c) => c.slug !== challenge.slug && !done.has(c.slug));
  const nextChallenge =
    (skill && others.find((c) => c.skills.includes(skill))) || others[0] || undefined;

  const validCount = drafts?.filter((d) => d.decision.trim()).length ?? 0;

  return (
    <div className="max-w-[44rem]">
      <motion.dl className="grid grid-cols-3 gap-4 rounded-panel border border-hairline bg-paper-raised p-5" {...step(0)}>
        <Stat k="Time used" v={formatClock(used)} />
        <Stat k="Questions asked" v={String(attempt.qa.length)} />
        <Stat k="Decisions saved" v={attempt.cardsSaved ? String(validCount) : "0"} />
      </motion.dl>

      {/* 1. Strengths and gaps */}
      <motion.section className="mt-12" aria-labelledby="sg-h" {...step(1)}>
        <h2 id="sg-h" className="app-h">Strengths and gaps</h2>
        {!critique ? (
          <div className="mt-4 rounded-panel border border-dashed border-hairline-strong p-5">
            <p className="app-body text-ink-2">
              Strengths and gaps come from your Critique, which has not been written yet.
            </p>
            <div className="mt-3">
              <Button href={`/challenges/${challenge.slug}/attempts/${attempt.id}/critique`} variant="secondary">
                Get your Critique
              </Button>
            </div>
          </div>
        ) : (
          <div className="mt-4 grid gap-6 md:grid-cols-2">
            <div>
              <p className="app-small font-medium text-ink-2">Strengths</p>
              <ul className="mt-3 grid gap-3">
                {critique.strengths.map((s) => (
                  <li key={s} className="app-body flex gap-3">
                    <span className="mt-1 grid size-5 shrink-0 place-items-center rounded-full bg-growth-soft text-growth">
                      <Check size={12} strokeWidth={2.5} aria-hidden />
                    </span>
                    {s}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className="app-small font-medium text-ink-2">Gaps</p>
              {gaps.length === 0 ? (
                <p className="app-body mt-3 text-ink-2">No criterion scored below 4.</p>
              ) : (
                <ul className="mt-3 grid gap-4">
                  {gaps.map(({ r, s }) => (
                    <li key={r.key}>
                      <p className="app-body font-medium">
                        {r.label} <span className="app-small tabular font-normal text-ink-2">{s.score} of 5</span>
                      </p>
                      <p className="app-small mt-1 text-ink-2">{s.explanation}</p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </motion.section>

      {/* 2. Decision Cards */}
      <motion.section className="mt-14" aria-labelledby="dc-h" {...step(2)}>
        <h2 id="dc-h" className="app-h">Decision Cards</h2>
        <p className="app-body mt-1 max-w-[36rem] text-ink-2">
          The decisions in your answer, each with what it optimized for and what it gave up. Edit
          anything before you save.
        </p>

        {!drafts && !cardsError && (
          <p role="status" className="app-body mt-4 text-ink-2">
            Finding the decisions in your answer
          </p>
        )}
        {cardsError && (
          <div role="alert" className="mt-4 rounded-panel border border-hairline-strong bg-paper-raised p-5">
            <p className="app-body">{cardsError}</p>
            <div className="mt-3">
              <Button
                onClick={() => {
                  setCardsError(null);
                  setNonce((n) => n + 1);
                }}
                variant="secondary"
              >
                Try again
              </Button>
            </div>
          </div>
        )}

        {drafts && (
          <>
            <p className="app-small mt-3 text-ink-2">
              {attempt.cardsSource === "ai"
                ? "Drafted by AI from your answer."
                : "Drafted from your own sentences, with chips suggested from keywords. Check them."}
            </p>
            {drafts.length === 0 && (
              <p className="app-body mt-4 text-ink-2">
                We could not find a clear decision in your write-up. Add one yourself.
              </p>
            )}
            <ul className="mt-4 grid gap-4">
              {drafts.map((c, i) => (
                <DecisionCardEditor
                  key={c.id}
                  card={c}
                  index={i}
                  onChange={(n) => editCards(drafts.map((x) => (x.id === c.id ? n : x)))}
                  onRemove={() => editCards(drafts.filter((x) => x.id !== c.id))}
                />
              ))}
            </ul>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <Button
                variant="secondary"
                onClick={() =>
                  editCards([
                    ...drafts,
                    { id: crypto.randomUUID(), decision: "", optimizedFor: "", gaveUp: "", optimizedChips: [], gaveUpChips: [] },
                  ])
                }
              >
                <Plus size={16} strokeWidth={1.5} className="mr-1.5" aria-hidden />
                Add a decision
              </Button>
              {attempt.cardsSaved ? (
                <p className="app-body flex items-center gap-2" role="status">
                  <span className="grid size-5 place-items-center rounded-full bg-growth-soft text-growth">
                    <Check size={12} strokeWidth={2.5} aria-hidden />
                  </span>
                  Saved {validCount} {validCount === 1 ? "card" : "cards"}.{" "}
                  <Link href="/progress/decisions/cards" className="font-medium underline underline-offset-4">
                    See all Decision Cards
                  </Link>
                </p>
              ) : (
                <Button onClick={save} disabled={validCount === 0}>
                  Save {validCount || ""} Decision {validCount === 1 ? "Card" : "Cards"}
                </Button>
              )}
            </div>
          </>
        )}
      </motion.section>

      {/* 3. Rating changes per Skill */}
      <motion.section className="mt-14" aria-labelledby="rc-h" {...step(3)}>
        <h2 id="rc-h" className="app-h">Rating changes</h2>
        {!critique ? (
          <p className="app-body mt-2 text-ink-2">Ratings move once your Critique is written.</p>
        ) : !changes ? (
          <p className="app-body mt-2 text-ink-2" role="status">Updating your Ratings</p>
        ) : (
          <>
            <ul className="mt-4 divide-y divide-hairline rounded-panel border border-hairline bg-paper-raised">
              {changes.map((c) => (
                <li key={c.skill} className="flex items-center justify-between gap-4 px-5 py-3.5">
                  <span className="app-body">{skillName(c.skill)}</span>
                  <span className="app-body tabular flex items-center gap-3">
                    <span className="text-ink-2">
                      {c.before} to {c.after}
                    </span>
                    <span
                      className={`min-w-[4.5rem] rounded-pill px-2.5 py-0.5 text-center text-[13px] font-medium ${
                        c.delta > 0 ? "bg-growth-soft text-growth" : "bg-paper-sunk text-ink-2"
                      }`}
                    >
                      {c.delta > 0 ? `+${c.delta}` : c.delta === 0 ? "No change" : c.delta}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
            <p className="app-small mt-3 max-w-[36rem] text-ink-2">
              Each Rubric criterion moves one Skill. A score of 3 holds your Rating, and each point
              above or below moves it by 10.
              {changes.some((c) => c.provisional) &&
                " These changes are provisional because your Critique was the basic automated check, not AI."}{" "}
              {(() => {
                const moved = new Set(changes.map((c) => c.skill));
                const rest = skills.filter((s) => !moved.has(s.slug)).map((s) => s.name.toLowerCase());
                return rest.length ? `This Challenge does not measure ${rest.join(", ")} yet.` : "";
              })()}
            </p>
          </>
        )}
      </motion.section>

      {/* 4. Next steps */}
      <motion.section className="mt-14" aria-labelledby="ns-h" {...step(4)}>
        <h2 id="ns-h" className="app-h">Next steps</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {nextChallenge ? (
            <Link
              href={`/challenges/${nextChallenge.slug}`}
              className="block rounded-panel border border-hairline bg-paper-raised p-5 lift"
            >
              <p className="app-small text-ink-2">Next Challenge</p>
              <p className="app-body mt-1 font-medium">{nextChallenge.title}</p>
              <p className="app-small mt-2 text-ink-2">
                {nextChallenge.difficulty} · {nextChallenge.minutes} min
              </p>
            </Link>
          ) : (
            <div className="rounded-panel border border-dashed border-hairline-strong p-5">
              <p className="app-small text-ink-2">Next Challenge</p>
              <p className="app-body mt-1">You have tried every Challenge. Try this one again.</p>
            </div>
          )}
          <LessonCard skill={skill ?? "tradeoffs"} />
          <Link
            href={drill ? `/learn/drills/${drill.slug}` : "/today"}
            className="block rounded-panel border border-hairline bg-paper-raised p-5 lift"
          >
            <p className="app-small text-ink-2">Drill</p>
            <p className="app-body mt-1 font-medium">
              {drill ? `${drill.scenario.split(". ")[0]}.` : "Practice a Drill"}
            </p>
          </Link>
        </div>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Button
            size="lg"
            onClick={() => {
              const next = createAttempt(challenge, attempt.mode);
              router.push(`/challenges/${challenge.slug}/attempts/${next.id}?stage=1`);
            }}
          >
            Try again
          </Button>
          <Button href="/challenges" variant="text" size="lg">
            Back to Challenges
          </Button>
        </div>
      </motion.section>

      {/* The record */}
      <motion.section className="mt-14 border-t border-hairline pt-8" {...step(5)}>
        <details className="rounded-panel border border-hairline bg-paper-raised p-5">
          <summary className="app-h cursor-pointer">Your Attempt</summary>
          <div className="mt-6">
            <AttemptWork challenge={challenge} a={attempt} />
          </div>
        </details>
      </motion.section>
    </div>
  );
}

function Stat({ k, v }: { k: string; v: string }) {
  return (
    <div>
      <dt className="app-small text-ink-2">{k}</dt>
      <dd className="tabular mt-0.5 text-[24px] font-semibold leading-none">{v}</dd>
    </div>
  );
}
