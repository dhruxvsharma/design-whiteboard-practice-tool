"use client";

import { motion, useReducedMotion } from "motion/react";
import { X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/button";
import { GivesUp, Optimizes } from "@/components/highlight";
import { useSprings } from "@/components/surface";
import { TradeoffMap } from "@/components/app/tradeoff-map";
import { ChipRow } from "@/components/app/chip-row";
import { type Chip, type Drill, type DrillReasoning } from "@/lib/drills";
import { tween } from "@/lib/motion";
import { skillName } from "@/lib/skills";
import { upsertCard } from "@/lib/decision-cards-store";
import { lessonForSkill } from "@/lib/learn";
import { useCompletedLessons } from "@/lib/lesson-store";
import { drillStore } from "@/lib/drill-store";

/** Join items as "A, B and C" for sentences. */
function list(items: string[]) {
  const lower = items.map((s) => s.toLowerCase());
  if (lower.length < 2) return lower.join("");
  return `${lower.slice(0, -1).join(", ")} and ${lower[lower.length - 1]}`;
}

export function DrillPlayer({
  drill,
  nextSlug,
  embedded = false,
  onCommit,
  onComplete,
  completeLabel = "Continue",
}: {
  drill: Drill;
  nextSlug: string;
  /** Inside the Daily Set: no close link, and the reveal ends with one button to the next step */
  embedded?: boolean;
  onCommit?: (r: { responseId: string; optimized: number; gaveUp: number }) => void;
  onComplete?: () => void;
  completeLabel?: string;
}) {
  const springs = useSprings();
  const reduced = useReducedMotion();
  const [choice, setChoice] = useState<string | null>(null);
  const [optimized, setOptimized] = useState<Chip[]>([]);
  const [gaveUp, setGaveUp] = useState<Chip[]>([]);
  const [confidence, setConfidence] = useState(3);
  const [committed, setCommitted] = useState(false);

  const ready = choice !== null && optimized.length > 0 && gaveUp.length > 0;
  const chosen = drill.options.find((o) => o.id === choice);

  function toggle(list: Chip[], set: (c: Chip[]) => void, chip: Chip) {
    set(list.includes(chip) ? list.filter((c) => c !== chip) : [...list, chip]);
  }

  /** Commit locks the answer, then saves it to History and as a Decision Card (DM-1). */
  function commit() {
    if (!chosen) return;
    setCommitted(true);
    const id = crypto.randomUUID();
    const at = Date.now();
    drillStore.set((all) => [
      ...all,
      {
        id,
        slug: drill.slug,
        optionId: chosen.id,
        optionLabel: chosen.label,
        optimized,
        gaveUp,
        confidence,
        axis: chosen.axis,
        skills: drill.skills,
        at,
      },
    ]);
    onCommit?.({ responseId: id, optimized: optimized.length, gaveUp: gaveUp.length });
    upsertCard({
      id,
      attemptId: id,
      source: "drill",
      drillSlug: drill.slug,
      challengeSlug: "",
      decision: `${chosen.label}. ${chosen.detail}`,
      optimizedFor: list(optimized),
      gaveUp: list(gaveUp),
      optimizedChips: optimized,
      gaveUpChips: gaveUp,
      skills: drill.skills,
      createdAt: at,
    });
  }

  const enter = {
    initial: { opacity: 0, y: reduced ? 0 : 12 },
    animate: { opacity: 1, y: 0 },
    transition: { default: springs.soft, opacity: tween.base },
  };

  return (
    <div className="mx-auto max-w-[35rem] px-6 pb-24 pt-6">
      <header className="flex items-center justify-between">
        {embedded ? (
          <span aria-hidden />
        ) : (
          <Link
            href="/today"
            aria-label="Close"
            className="grid size-11 place-items-center rounded-full text-ink-2 hover:bg-paper-sunk hover:text-ink"
          >
            <X size={22} strokeWidth={1.5} aria-hidden />
          </Link>
        )}
        <p className="app-small text-ink-2">
          {skillName(drill.skills[0])} · {drill.difficulty}
        </p>
      </header>

      <h1 className="app-scenario mt-10">{drill.scenario}</h1>

      <fieldset className="mt-8" disabled={committed}>
        <legend className="sr-only-text">Choose an option</legend>
        <div className="grid gap-3">
          {drill.options.map((o) => {
            const on = choice === o.id;
            return (
              <label
                key={o.id}
                className={`block cursor-pointer rounded-panel bg-paper-raised p-5 transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ink ${
                  on ? "border-[1.5px] border-ink" : "border border-hairline hover:border-hairline-strong"
                } ${committed && !on ? "opacity-60" : ""}`}
              >
                <input
                  type="radio"
                  name="option"
                  value={o.id}
                  checked={on}
                  onChange={() => setChoice(o.id)}
                  className="sr-only-text"
                />
                <span className="app-body block font-medium">{o.label}</span>
                <span className="app-small mt-1 block text-ink-2">{o.detail}</span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {choice && (
        <motion.section key="chips" className="mt-10" {...enter}>
          <ChipRow
            title="I optimized for"
            tone="opt"
            selected={optimized}
            blocked={gaveUp}
            disabled={committed}
            onToggle={(c) => toggle(optimized, setOptimized, c)}
          />
          <div className="h-6" />
          <ChipRow
            title="I gave up"
            tone="give"
            selected={gaveUp}
            blocked={optimized}
            disabled={committed}
            onToggle={(c) => toggle(gaveUp, setGaveUp, c)}
          />
        </motion.section>
      )}

      {ready && (
        <motion.section key="commit" className="mt-10" {...enter}>
          <label htmlFor="confidence" className="app-h block">
            How sure are you?
          </label>
          <input
            id="confidence"
            type="range"
            min={1}
            max={5}
            step={1}
            value={confidence}
            disabled={committed}
            onChange={(e) => setConfidence(Number(e.target.value))}
            aria-valuetext={`${confidence} of 5`}
            className="confidence mt-1"
            style={{ ["--fill" as string]: `${((confidence - 1) / 4) * 100}%` }}
          />
          <div className="app-small flex justify-between text-ink-2" aria-hidden>
            <span>Not sure</span>
            <span>Very sure</span>
          </div>
          {!committed && (
            <div className="mt-8">
              <Button onClick={commit} size="lg">
                Commit answer
              </Button>
            </div>
          )}
        </motion.section>
      )}

      {committed && chosen && (
        <Reveal
          drill={drill}
          chosenId={chosen.id}
          chosenLabel={chosen.label}
          axis={chosen.axis}
          optimized={optimized}
          gaveUp={gaveUp}
          confidence={confidence}
          nextSlug={nextSlug}
          embedded={embedded}
          onComplete={onComplete}
          completeLabel={completeLabel}
        />
      )}
    </div>
  );
}

function Reveal({
  drill,
  chosenId,
  chosenLabel,
  axis,
  optimized,
  gaveUp,
  confidence,
  nextSlug,
  embedded,
  onComplete,
  completeLabel,
}: {
  drill: Drill;
  chosenId: string;
  chosenLabel: string;
  axis: number;
  optimized: Chip[];
  gaveUp: Chip[];
  confidence: number;
  nextSlug: string;
  embedded: boolean;
  onComplete?: () => void;
  completeLabel: string;
}) {
  const springs = useSprings();
  const reduced = useReducedMotion();
  const completedLessons = useCompletedLessons();
  const peerPct = drill.peers[chosenId];
  const lesson = lessonForSkill(drill.skills[0], completedLessons);
  const lessonHref = lesson ? `/learn/lessons/${lesson.slug}` : null;
  const step = (i: number) => ({
    initial: { opacity: 0, y: reduced ? 0 : 12 },
    animate: { opacity: 1, y: 0 },
    transition: {
      default: { ...springs.soft, delay: 0.06 * i },
      opacity: { ...tween.base, delay: 0.06 * i },
    },
  });
  const junior = drill.options.find((o) => o.id === drill.junior.optionId)!;
  const senior = drill.options.find((o) => o.id === drill.senior.optionId)!;

  return (
    <section aria-label="Reveal" className="mt-14 border-t border-hairline pt-12">
      <motion.h2 className="app-title" {...step(0)}>
        Where your decision sits
      </motion.h2>

      <motion.p className="app-body mt-5 leading-8" {...step(1)}>
        You chose <strong className="font-semibold">{chosenLabel}</strong>. It{" "}
        <Optimizes>optimizes for {list(optimized)}</Optimizes> and{" "}
        <GivesUp>gives up {list(gaveUp)}</GivesUp>. You rated your confidence{" "}
        {confidence} of 5. In the sample data, {peerPct}% of peers chose the same option.
      </motion.p>

      <motion.div className="mt-10" {...step(2)}>
        <h3 className="app-h">What peers chose</h3>
        <ul className="mt-4 grid gap-3">
          {drill.options.map((o, i) => {
            const pct = drill.peers[o.id];
            const mine = o.id === chosenId;
            return (
              <li key={o.id}>
                <div className="app-small flex justify-between">
                  <span className={mine ? "font-semibold" : "text-ink-2"}>
                    {o.label}
                    {mine ? " (your choice)" : ""}
                  </span>
                  <span className="tabular text-ink-2">{pct}%</span>
                </div>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-paper-sunk">
                  <motion.div
                    className={`h-full origin-left rounded-full ${mine ? "bg-ink" : "bg-hairline-strong"}`}
                    style={{ width: `${pct}%` }}
                    initial={{ scaleX: reduced ? 1 : 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{ ...springs.soft, delay: 0.25 + i * 0.06 }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      </motion.div>

      <motion.div className="mt-10 grid gap-4" {...step(3)}>
        <Reasoning title="How a junior reasoned" r={drill.junior} label={junior.label} />
        <Reasoning title="How a senior reasoned" r={drill.senior} label={senior.label} />
      </motion.div>

      <motion.div className="mt-10" {...step(4)}>
        <h3 className="app-h">Tradeoff Map</h3>
        <p className="app-small mt-1 text-ink-2">
          Neither side is better. It shows where each decision leans.
        </p>
        <TradeoffMap
          markers={[
            { id: "you", label: "You", axis, you: true },
            { id: "junior", label: "Junior", axis: junior.axis },
            { id: "senior", label: "Senior", axis: senior.axis },
          ]}
        />
      </motion.div>

      <motion.p className="app-small mt-8 text-ink-2" {...step(5)}>
        Peer numbers and the junior and senior reasoning are sample content for
        this prototype.
      </motion.p>

      <motion.div className="mt-8 flex flex-wrap items-center gap-3" {...step(6)}>
        {embedded ? (
          <Button size="lg" onClick={onComplete}>
            {completeLabel}
          </Button>
        ) : (
          <Button href={`/learn/drills/${nextSlug}`} size="lg">
            Next Drill
          </Button>
        )}
        {!embedded && lessonHref && (
          <Button href={lessonHref} variant="secondary" size="lg">
            Related Lesson
          </Button>
        )}
        {!embedded && (
          <Button href="/today" variant="text" size="lg">
            Back to Today
          </Button>
        )}
      </motion.div>
    </section>
  );
}

function Reasoning({
  title,
  r,
  label,
}: {
  title: string;
  r: DrillReasoning;
  label: string;
}) {
  return (
    <div className="rounded-panel border border-hairline bg-paper-raised p-5">
      <h3 className="app-h">{title}</h3>
      <p className="app-small mt-1 text-ink-2">Chose: {label}</p>
      <p className="app-body mt-3">{r.reasoning}</p>
      <p className="app-small mt-3 leading-7">
        Optimizes for <Optimizes>{r.optimizes}</Optimizes>. Gives up{" "}
        <GivesUp>{r.givesUp}</GivesUp>.
      </p>
    </div>
  );
}
