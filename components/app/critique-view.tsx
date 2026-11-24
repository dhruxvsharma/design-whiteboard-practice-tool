"use client";

import { motion, useReducedMotion } from "motion/react";
import { Check, Flag, ThumbsDown, ThumbsUp } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AttemptTabs } from "@/components/app/attempt-tabs";
import { Breadcrumb } from "@/components/app/breadcrumb";
import { LessonCard } from "@/components/app/lesson-card";
import { Dialog } from "@/components/app/dialog";
import { Button } from "@/components/button";
import { useSprings } from "@/components/surface";
import { useNow } from "@/hooks/use-now";
import {
  createAttempt,
  updateAttempt,
  useAttempt,
  useHydrated,
  usePhoto,
  type Attempt,
} from "@/lib/attempt";
import { buildAttemptInput } from "@/lib/attempt-input";
import type { Challenge } from "@/lib/challenges";
import { weakest, type Critique } from "@/lib/critique";
import { drills } from "@/lib/drills";
import { rubric, rubricByKey, RUBRIC_VERSION, scoreWords } from "@/lib/rubric";
import { browserNotify } from "@/lib/notify-browser";
import { notifyStore } from "@/lib/notifications-store";
import { applyAttemptRatings } from "@/lib/ratings";
import { skillName } from "@/lib/skills";
import { tween } from "@/lib/motion";

const inflight = new Set<string>();

export function CritiqueView({ challenge, attemptId }: { challenge: Challenge; attemptId: string }) {
  const hydrated = useHydrated();
  const attempt = useAttempt(attemptId);
  const photo = usePhoto(attemptId);
  const [error, setError] = useState<string | null>(null);
  const [nonce, setNonce] = useState(0);

  const needs = Boolean(attempt && attempt.status === "submitted" && !attempt.critique);

  useEffect(() => {
    if (!needs || !attempt || error || inflight.has(attemptId)) return;
    inflight.add(attemptId);
    (async () => {
      try {
        const res = await fetch("/api/critique", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(buildAttemptInput(attempt, challenge, Boolean(photo))),
        });
        const data = await res.json();
        if (!res.ok || !data.critique) throw new Error(data?.error ?? "No Critique came back.");
        updateAttempt(attemptId, { critique: data.critique as Critique });
        applyAttemptRatings(attemptId, data.critique as Critique);
        if (notifyStore.get().prefs.critiqueReady?.push !== false) browserNotify("Your Critique is ready", challenge.title, `critique:${attemptId}`);
      } catch (e) {
        setError(
          typeof navigator !== "undefined" && !navigator.onLine
            ? "You are offline. Your Attempt is saved. Try again when you are back online."
            : e instanceof Error && e.message
              ? e.message
              : "Something went wrong while writing your Critique. Your Attempt is saved.",
        );
      } finally {
        inflight.delete(attemptId);
      }
    })();
  }, [needs, attempt, attemptId, challenge, photo, error, nonce]);

  if (!hydrated) return null;
  if (!attempt || attempt.challengeSlug !== challenge.slug) {
    return (
      <div className="max-w-[32rem]">
        <h1 className="app-title">We could not find this Attempt</h1>
        <p className="app-body mt-3 text-ink-2">Attempts are saved on the device where you started them.</p>
        <div className="mt-6">
          <Button href="/challenges">Browse Challenges</Button>
        </div>
      </div>
    );
  }

  const crumbs = [
    { label: "Challenges", href: "/challenges" },
    { label: challenge.title, href: `/challenges/${challenge.slug}` },
    { label: "Critique" },
  ];

  if (attempt.status !== "submitted") {
    return (
      <div className="max-w-[36rem]">
        <Breadcrumb items={crumbs} />
        <h1 className="app-title mt-6">Critique unlocks when you submit</h1>
        <p className="app-body mt-3 text-ink-2">
          Finish the round and press Submit Attempt. Your work is saved.
        </p>
        <div className="mt-6">
          <Button href={`/challenges/${challenge.slug}/attempts/${attempt.id}?stage=${attempt.stage}`}>
            Back to your Attempt
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[40rem]">
      <Breadcrumb items={crumbs} />
      <h1 className="app-title mt-6">Critique</h1>
      <AttemptTabs slug={challenge.slug} id={attempt.id} />
      <div className="mt-10">
        {attempt.critique ? (
          <Result challenge={challenge} attempt={attempt} critique={attempt.critique} />
        ) : error ? (
          <div role="alert" className="rounded-panel border border-hairline-strong bg-paper-raised p-6">
            <p className="app-h">We could not write your Critique</p>
            <p className="app-body mt-2 text-ink-2">{error}</p>
            <div className="mt-5">
              <Button
                onClick={() => {
                  setError(null);
                  setNonce((n) => n + 1);
                }}
              >
                Try again
              </Button>
            </div>
          </div>
        ) : (
          <Pending />
        )}
      </div>
    </div>
  );
}

/** SYS-06: a waiting state with progress. Never a blank screen. */
const waitingStages = [
  "Reading your questions",
  "Reading your assumptions and user",
  "Reading your write-up",
  "Scoring against the Rubric",
];

function Pending() {
  const springs = useSprings();
  const [started] = useState(() => Date.now());
  const now = useNow(true);
  const idx = Math.min(waitingStages.length - 1, Math.floor((now - started) / 3500));

  return (
    <div role="status" aria-live="polite" className="rounded-panel border border-hairline bg-paper-raised p-6 md:p-8">
      <p className="app-scenario">Reading your Attempt</p>
      <p className="app-body mt-2 text-ink-2">{waitingStages[idx]}</p>
      <div className="mt-6 h-[2px] overflow-hidden rounded-full bg-hairline-strong">
        <motion.div
          className="h-full origin-left bg-ink"
          animate={{ scaleX: (idx + 1) / waitingStages.length }}
          initial={{ scaleX: 0.05 }}
          transition={springs.soft}
        />
      </div>
      <ol className="mt-6 grid gap-2">
        {waitingStages.map((s, i) => (
          <li
            key={s}
            className={`app-small flex items-center gap-3 ${i <= idx ? "text-ink" : "text-ink-3"}`}
          >
            <span className={`grid size-5 place-items-center rounded-full ${i < idx ? "bg-ink text-paper" : "border border-hairline-strong"}`}>
              {i < idx && <Check size={12} strokeWidth={2.5} aria-hidden />}
            </span>
            {s}
          </li>
        ))}
      </ol>
      <p className="app-small mt-6 text-ink-2">
        This can take up to a minute. You can leave this page. Your Critique will be here when you
        come back.
      </p>
    </div>
  );
}

function Result({
  challenge,
  attempt,
  critique,
}: {
  challenge: Challenge;
  attempt: Attempt;
  critique: Critique;
}) {
  const router = useRouter();
  const springs = useSprings();
  const reduced = useReducedMotion();
  const [flagging, setFlagging] = useState(false);
  const [reason, setReason] = useState("It got something about my answer wrong");
  const [note, setNote] = useState("");

  const step = (i: number) => ({
    initial: { opacity: 0, y: reduced ? 0 : 12 },
    animate: { opacity: 1, y: 0 },
    transition: {
      default: { ...springs.soft, delay: 0.06 * i },
      opacity: { ...tween.base, delay: 0.06 * i },
    },
  });

  const weakKey = weakest(critique.scores);
  const top = critique.topImprovement;
  const topItem = rubricByKey[top.key];
  const skill = rubricByKey[weakKey].skill;
  const drill = drills.find((d) => d.skills.includes(skill));

  function setRating(rating: "helpful" | "not_helpful") {
    updateAttempt(attempt.id, (a) => ({
      critique: a.critique && { ...a.critique, rating: a.critique.rating === rating ? undefined : rating },
    }));
  }

  return (
    <div>
      <motion.div {...step(0)}>
        <p className="app-small text-ink-2">
          {critique.source === "ai" ? "AI Critique" : "Basic automated check"} · Rubric {critique.rubricVersion}
        </p>
        <p className="app-scenario mt-3">{critique.summary}</p>
        {critique.source === "basic" && (
          <p className="app-small mt-3 rounded-panel border border-dashed border-hairline-strong p-3 text-ink-2">
            No AI key is set up, so this is a rule-based check of structure and signals in your
            text. It cannot judge meaning. Add an Anthropic key to get the full AI Critique.
          </p>
        )}
        <p className="app-small mt-3 text-ink-2">
          Critique reads your questions, assumptions and write-up. It does not score your sketch.
        </p>
      </motion.div>

      <motion.section className="mt-8 rounded-panel border-[1.5px] border-ink bg-paper-raised p-6" {...step(1)}>
        <p className="app-small text-ink-2">The most important thing to improve</p>
        <p className="app-micro mt-3 inline-block rounded-pill bg-paper-sunk px-3 py-1">{topItem.label}</p>
        <p className="app-body mt-3 text-[18px] leading-7">{top.text}</p>
      </motion.section>

      <motion.section className="mt-12" aria-labelledby="scores-h" {...step(2)}>
        <h2 id="scores-h" className="app-h">Rubric scores</h2>
        <ul className="mt-5 grid gap-7">
          {rubric.map((r, i) => {
            const s = critique.scores[r.key];
            return (
              <li key={r.key}>
                <div className="flex items-baseline justify-between gap-4">
                  <p className="app-body font-medium">
                    {r.label}
                    {r.key === weakKey && (
                      <span className="app-micro ml-2 rounded-pill border border-hairline-strong px-2 py-0.5 text-ink-2">
                        Most room to grow
                      </span>
                    )}
                  </p>
                  <p className="app-small tabular text-ink-2">
                    {s.score} of 5 · {scoreWords[s.score]}
                  </p>
                </div>
                <div
                  className="mt-2 grid grid-cols-5 gap-1.5"
                  role="img"
                  aria-label={`${r.label}: ${s.score} of 5`}
                >
                  {[1, 2, 3, 4, 5].map((n) => (
                    <div key={n} className="h-2 overflow-hidden rounded-full bg-paper-sunk">
                      {n <= s.score && (
                        <motion.div
                          className="h-full origin-left rounded-full bg-ink"
                          initial={{ scaleX: reduced ? 1 : 0 }}
                          animate={{ scaleX: 1 }}
                          transition={{ ...springs.soft, delay: 0.3 + i * 0.08 + n * 0.03 }}
                        />
                      )}
                    </div>
                  ))}
                </div>
                <p className="app-body mt-3 text-ink-2">{s.explanation}</p>
              </li>
            );
          })}
        </ul>
        <details className="mt-8 rounded-panel border border-hairline bg-paper-raised p-4">
          <summary className="app-body cursor-pointer font-medium">How this is scored</summary>
          <p className="app-small mt-3 text-ink-2">
            Five fixed criteria, version {RUBRIC_VERSION}, scored 1 to 5 against what is expected at
            the level the Challenge is written for ({challenge.targetLevel}). Critique scores
            reasoning, never visuals.
          </p>
          <ul className="mt-4 grid gap-5">
            {rubric.map((r) => (
              <li key={r.key}>
                <p className="app-body font-medium">{r.label}</p>
                <p className="app-small text-ink-2">{r.question}</p>
                <dl className="app-small mt-2 grid gap-1">
                  {([1, 3, 5] as const).map((n) => (
                    <div key={n} className="grid grid-cols-[2.5rem_1fr] gap-2">
                      <dt className="tabular font-medium">{n}</dt>
                      <dd className="text-ink-2">{r.anchors[n]}</dd>
                    </div>
                  ))}
                </dl>
              </li>
            ))}
          </ul>
        </details>
      </motion.section>

      <motion.section className="mt-12" aria-labelledby="strengths-h" {...step(3)}>
        <h2 id="strengths-h" className="app-h">Strengths</h2>
        <ul className="mt-4 grid gap-3">
          {critique.strengths.map((s) => (
            <li key={s} className="app-body flex gap-3">
              <span className="mt-1 grid size-5 shrink-0 place-items-center rounded-full bg-growth-soft text-growth">
                <Check size={12} strokeWidth={2.5} aria-hidden />
              </span>
              {s}
            </li>
          ))}
        </ul>
      </motion.section>

      <motion.section className="mt-12" aria-labelledby="next-h" {...step(4)}>
        <h2 id="next-h" className="app-h">Practice this next</h2>
        <p className="app-small mt-1 text-ink-2">
          Linked to your lowest-scoring criterion, {rubricByKey[weakKey].label.toLowerCase()}, which
          builds the {skillName(skill)} Skill.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <LessonCard skill={skill} />
          {drill ? (
            <Link
              href={`/learn/drills/${drill.slug}`}
              className="block rounded-panel border border-hairline bg-paper-raised p-5 lift"
            >
              <p className="app-small text-ink-2">Drill · {drill.minutes} min</p>
              <p className="app-body mt-1 font-medium">{drill.scenario.split(". ")[0]}.</p>
              <p className="app-small mt-2 text-ink-2">{skillName(drill.skills[0])} · {drill.difficulty}</p>
            </Link>
          ) : (
            <Link
              href="/today"
              className="block rounded-panel border border-hairline bg-paper-raised p-5 lift"
            >
              <p className="app-small text-ink-2">Drill</p>
              <p className="app-body mt-1 font-medium">No Drill for {skillName(skill)} yet</p>
              <p className="app-small mt-2 text-ink-2">Practice another Skill in Today.</p>
            </Link>
          )}
        </div>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Button
            href={`/challenges/${challenge.slug}/attempts/${attempt.id}/perspectives`}
            size="lg"
          >
            See how others solved it
          </Button>
          <Button
            variant="secondary"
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

      <motion.section className="mt-14 border-t border-hairline pt-8" aria-labelledby="rate-h" {...step(5)}>
        <h2 id="rate-h" className="app-h">Was this Critique helpful?</h2>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          {(
            [
              ["helpful", "Helpful", ThumbsUp],
              ["not_helpful", "Not helpful", ThumbsDown],
            ] as const
          ).map(([v, label, Icon]) => (
            <button
              key={v}
              type="button"
              aria-pressed={critique.rating === v}
              onClick={() => setRating(v)}
              className={`inline-flex h-11 items-center gap-2 rounded-pill border px-5 text-[15px] font-medium ${
                critique.rating === v ? "border-ink bg-ink text-paper" : "border-hairline-strong bg-paper-raised text-ink hover:border-ink"
              }`}
            >
              <Icon size={16} strokeWidth={1.5} aria-hidden />
              {label}
            </button>
          ))}
          {critique.flag ? (
            <p className="app-small text-ink-2">Flagged for review. Thank you.</p>
          ) : (
            <button
              type="button"
              onClick={() => setFlagging(true)}
              className="inline-flex h-11 items-center gap-2 px-3 text-[15px] font-medium text-ink-2 hover:text-ink hover:underline underline-offset-4"
            >
              <Flag size={16} strokeWidth={1.5} aria-hidden />
              Flag as wrong or unhelpful
            </button>
          )}
        </div>
      </motion.section>

      <Dialog open={flagging} onClose={() => setFlagging(false)} title="Flag this Critique">
        <fieldset className="mt-3">
          <legend className="sr-only-text">What was the problem?</legend>
          <div className="grid gap-2">
            {[
              "It got something about my answer wrong",
              "It was too generic",
              "It missed something important",
              "Something else",
            ].map((r) => (
              <label key={r} className="app-body flex cursor-pointer items-center gap-3">
                <input type="radio" name="reason" checked={reason === r} onChange={() => setReason(r)} className="size-4 accent-ink" />
                {r}
              </label>
            ))}
          </div>
        </fieldset>
        <label htmlFor="flag-note" className="app-small mt-4 block text-ink-2">
          Anything else we should know (optional)
        </label>
        <textarea
          id="flag-note"
          rows={3}
          maxLength={500}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          className="app-body mt-2 w-full resize-none rounded-input border border-hairline-strong bg-paper-raised px-3 py-2 focus:border-ink"
        />
        <div className="mt-5 flex justify-end gap-3">
          <Button variant="secondary" onClick={() => setFlagging(false)}>
            Cancel
          </Button>
          <Button
            onClick={() => {
              updateAttempt(attempt.id, (a) => ({
                critique: a.critique && { ...a.critique, flag: { reason, note: note.trim(), at: Date.now() } },
              }));
              setFlagging(false);
            }}
          >
            Send flag
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
