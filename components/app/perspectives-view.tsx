"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useId, useRef, useState } from "react";
import { PlaceholderBanner } from "@/components/app/placeholder-banner";
import { ResultsShell } from "@/components/app/results-shell";
import { Button } from "@/components/button";
import { GivesUp, Optimizes } from "@/components/highlight";
import { useSprings } from "@/components/surface";
import type { Challenge, Level } from "@/lib/challenges";
import { tween } from "@/lib/motion";
import { getPerspectives, levels, type Perspective } from "@/lib/perspectives";

export function PerspectivesView({ challenge, attemptId }: { challenge: Challenge; attemptId: string }) {
  return (
    <ResultsShell challenge={challenge} attemptId={attemptId} page="Perspectives">
      {(attempt) => <Content challenge={challenge} attemptId={attempt.id} />}
    </ResultsShell>
  );
}

function Content({ challenge, attemptId }: { challenge: Challenge; attemptId: string }) {
  const set = getPerspectives(challenge.slug);
  const [level, setLevel] = useState<Level>(challenge.targetLevel);
  const springs = useSprings();
  const reduced = useReducedMotion();
  const pillId = useId();
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});

  if (!set) {
    return <p className="app-body text-ink-2">There are no Perspectives for this Challenge yet.</p>;
  }
  const p = set.perspectives[level];

  function onKey(e: React.KeyboardEvent, i: number) {
    const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const next = levels[(i + d + levels.length) % levels.length];
    setLevel(next);
    refs.current[next]?.focus();
  }

  return (
    <div>
      <PlaceholderBanner />

      <div
        role="tablist"
        aria-label="Level"
        className="mt-8 inline-flex flex-wrap gap-1 rounded-pill border border-hairline bg-paper-raised p-1"
      >
        {levels.map((l, i) => {
          const on = l === level;
          return (
            <button
              key={l}
              ref={(el) => {
                refs.current[l] = el;
              }}
              role="tab"
              id={`${pillId}-${l}`}
              aria-selected={on}
              aria-controls={`${pillId}-panel`}
              tabIndex={on ? 0 : -1}
              onClick={() => setLevel(l)}
              onKeyDown={(e) => onKey(e, i)}
              className={`relative rounded-pill px-5 py-2 text-[15px] font-medium transition-colors duration-150 ${
                on ? "text-paper" : "text-ink-2 hover:text-ink"
              }`}
            >
              {on && (
                <motion.span
                  layoutId={`${pillId}-pill`}
                  transition={springs.snap}
                  className="absolute inset-0 rounded-pill bg-ink"
                />
              )}
              <span className="relative">{l}</span>
              {l === challenge.targetLevel && (
                <span className="sr-only-text"> (the level this Challenge is written for)</span>
              )}
            </button>
          );
        })}
      </div>
      <p className="app-small mt-2 text-ink-2">
        This Challenge is written for {challenge.targetLevel}.
      </p>

      <div role="tabpanel" id={`${pillId}-panel`} aria-labelledby={`${pillId}-${level}`} className="mt-8">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={level}
            initial={{ opacity: 0, y: reduced ? 0 : 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, transition: tween.fast }}
            transition={{ default: springs.soft, opacity: tween.base }}
          >
            <Panel p={p} />
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="mt-12 flex flex-wrap items-center gap-3">
        <Button href={`/challenges/${challenge.slug}/attempts/${attemptId}/compare`} size="lg">
          Compare with your answer
        </Button>
        <Button href={`/challenges/${challenge.slug}/attempts/${attemptId}/critique`} variant="text" size="lg">
          Back to Critique
        </Button>
      </div>
    </div>
  );
}

function Panel({ p }: { p: Perspective }) {
  return (
    <div>
      <p className="flex flex-wrap items-center gap-2 app-small text-ink-2">
        <span className="font-medium text-ink">{p.level}</span>
        <span aria-hidden>·</span>
        <span>{p.domain}</span>
        {p.ai && (
          <span className="app-micro rounded-pill border border-hairline-strong px-2.5 py-0.5 text-ink">
            AI-written placeholder
          </span>
        )}
      </p>

      <p className="mt-4 max-w-[40rem] font-serif text-[34px] leading-[1.15] md:text-[42px]">{p.framing}</p>

      <div className="mt-10 grid gap-x-10 gap-y-8 md:grid-cols-2">
        <Block title="Questions asked" items={p.questions} />
        <Block title="Priorities" items={p.priorities} />
        <Block title="Cuts" items={p.cuts} />
        <Block title="Success measures" items={p.success} />
      </div>

      <section className="mt-10 rounded-panel border border-hairline bg-paper-raised p-6">
        <h3 className="app-h">Tradeoff accepted</h3>
        <p className="app-body mt-3 leading-9">
          Optimizes for <Optimizes>{p.tradeoff.optimizes}</Optimizes>. Gives up{" "}
          <GivesUp>{p.tradeoff.givesUp}</GivesUp>.
        </p>
        <p className="app-body mt-3 text-ink-2">{p.tradeoff.note}</p>
      </section>

      <div className="mt-8 grid gap-x-10 gap-y-8 md:grid-cols-2">
        <Block title="What they would refuse" items={p.refuses} empty="Nothing in particular." />
        <section>
          <h3 className="app-h">Time split</h3>
          <div
            className="mt-3 flex h-3 overflow-hidden rounded-full bg-paper-sunk"
            role="img"
            aria-label={p.timeSplit.map((t) => `${t.label} ${t.pct}%`).join(", ")}
          >
            {p.timeSplit.map((t, i) => (
              <div
                key={t.label}
                style={{ width: `${t.pct}%`, opacity: [1, 0.7, 0.45, 0.25][i] }}
                className="h-full border-r-2 border-paper bg-ink last:border-r-0"
              />
            ))}
          </div>
          <ul className="app-small mt-3 flex flex-wrap gap-x-4 gap-y-1 text-ink-2">
            {p.timeSplit.map((t) => (
              <li key={t.label}>
                {t.label} <span className="tabular text-ink">{t.pct}%</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}

function Block({ title, items, empty }: { title: string; items: string[]; empty?: string }) {
  return (
    <section>
      <h3 className="app-h">{title}</h3>
      {items.length === 0 ? (
        <p className="app-body mt-3 text-ink-2">{empty ?? "None."}</p>
      ) : (
        <ul className="app-body mt-3 grid list-disc gap-2 pl-5">
          {items.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
      )}
    </section>
  );
}
