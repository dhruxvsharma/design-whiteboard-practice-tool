"use client";

import Link from "next/link";
import { useState } from "react";
import { PlaceholderBanner } from "@/components/app/placeholder-banner";
import { LessonCard } from "@/components/app/lesson-card";
import { ResultsShell } from "@/components/app/results-shell";
import { TradeoffMap } from "@/components/app/tradeoff-map";
import { Button } from "@/components/button";
import { GivesUp, Optimizes } from "@/components/highlight";
import { formatClock, updateAttempt, type Attempt } from "@/lib/attempt";
import type { Challenge, Level } from "@/lib/challenges";
import { weakest } from "@/lib/critique";
import { drills } from "@/lib/drills";
import { getPerspectives, levels } from "@/lib/perspectives";
import { rubricByKey } from "@/lib/rubric";
import { skillName } from "@/lib/skills";

const stops = [-1, -0.5, 0, 0.5, 1];
const stopWords = [
  "Strongly toward speed",
  "Toward speed",
  "Balanced",
  "Toward control",
  "Strongly toward control",
];

export function CompareView({ challenge, attemptId }: { challenge: Challenge; attemptId: string }) {
  return (
    <ResultsShell challenge={challenge} attemptId={attemptId} page="Compare">
      {(attempt) => <Content challenge={challenge} attempt={attempt} />}
    </ResultsShell>
  );
}

function Content({ challenge, attempt }: { challenge: Challenge; attempt: Attempt }) {
  const set = getPerspectives(challenge.slug);
  const [level, setLevel] = useState<Level>("Senior");
  const [draft, setDraft] = useState(
    attempt.tradeoffAxis === undefined ? 3 : stops.indexOf(attempt.tradeoffAxis) + 1 || 3,
  );

  if (!set) return <p className="app-body text-ink-2">There are no Perspectives for this Challenge yet.</p>;
  const p = set.perspectives[level];
  const w = attempt.writeup;
  const used = attempt.startedAt ? (attempt.submittedAt ?? attempt.savedAt) - attempt.startedAt : 0;

  const weakKey = attempt.critique ? weakest(attempt.critique.scores) : null;
  const skill = weakKey ? rubricByKey[weakKey].skill : null;
  const drill = skill ? drills.find((d) => d.skills.includes(skill)) : undefined;

  const markers = [
    ...levels.map((l) => ({ id: l, label: l, axis: set.perspectives[l].axis })),
    ...(attempt.tradeoffAxis === undefined
      ? []
      : [{ id: "you", label: "You", axis: attempt.tradeoffAxis, you: true }]),
  ];

  const rows: { title: string; you: React.ReactNode; them: React.ReactNode }[] = [
    {
      title: "How you framed it",
      you: attempt.chosenUser.trim() ? (
        <>
          <p className="font-medium">{attempt.chosenUser}</p>
          {attempt.chosenUserWhy && <p className="mt-1 text-ink-2">{attempt.chosenUserWhy}</p>}
        </>
      ) : (
        <Muted>Not added</Muted>
      ),
      them: <p>{p.framing}</p>,
    },
    {
      title: "Questions",
      you:
        attempt.qa.length === 0 ? (
          <Muted>No questions asked</Muted>
        ) : (
          <List items={attempt.qa.slice(0, 6).map((t) => t.q)} more={attempt.qa.length - 6} />
        ),
      them: <List items={p.questions} />,
    },
    {
      title: "Priorities and cuts",
      you: w.priorities.trim() || w.cut.trim() ? (
        <>
          {w.priorities.trim() && <p className="whitespace-pre-wrap">{w.priorities}</p>}
          {w.cut.trim() && (
            <p className="mt-3 whitespace-pre-wrap text-ink-2">
              <span className="font-medium text-ink">Cut:</span> {w.cut}
            </p>
          )}
        </>
      ) : (
        <Muted>Not added</Muted>
      ),
      them: (
        <>
          <List items={p.priorities} />
          <p className="mt-3 font-medium">Cuts</p>
          <List items={p.cuts} />
        </>
      ),
    },
    {
      title: "Tradeoff accepted",
      you: w.tradeoffs.trim() ? <p className="whitespace-pre-wrap">{w.tradeoffs}</p> : <Muted>Not added</Muted>,
      them: (
        <>
          <p className="leading-9">
            Optimizes for <Optimizes>{p.tradeoff.optimizes}</Optimizes>. Gives up{" "}
            <GivesUp>{p.tradeoff.givesUp}</GivesUp>.
          </p>
          <p className="mt-2 text-ink-2">{p.tradeoff.note}</p>
        </>
      ),
    },
    {
      title: "Success measures and tests",
      you: w.test.trim() ? <p className="whitespace-pre-wrap">{w.test}</p> : <Muted>Not added</Muted>,
      them: <List items={p.success} />,
    },
    {
      title: "What you would refuse",
      you: <Muted>Not captured in this round</Muted>,
      them: p.refuses.length ? <List items={p.refuses} /> : <Muted>Nothing in particular</Muted>,
    },
    {
      title: "Time",
      you: (
        <>
          <p className="tabular font-medium">{formatClock(used)} in total</p>
          <Muted>Time per stage is not tracked yet</Muted>
        </>
      ),
      them: <p className="tabular">{p.timeSplit.map((t) => `${t.label} ${t.pct}%`).join(", ")}</p>,
    },
  ];

  return (
    <div>
      <PlaceholderBanner />

      <section className="mt-10" aria-labelledby="cmp-h">
        <h2 id="cmp-h" className="app-h">Your answer beside a level</h2>
        <div role="tablist" aria-label="Compare with level" className="mt-4 inline-flex flex-wrap gap-1 rounded-pill border border-hairline bg-paper-raised p-1">
          {levels.map((l) => (
            <button
              key={l}
              role="tab"
              aria-selected={l === level}
              onClick={() => setLevel(l)}
              className={`rounded-pill px-5 py-2 text-[15px] font-medium transition-colors duration-150 ${
                l === level ? "bg-ink text-paper" : "text-ink-2 hover:text-ink"
              }`}
            >
              {l}
            </button>
          ))}
        </div>

        <div className="mt-6 grid gap-6">
          {rows.map((r) => (
            <div key={r.title}>
              <h3 className="app-small font-medium text-ink-2">{r.title}</h3>
              <div className="mt-2 grid gap-3 md:grid-cols-2">
                <div className="app-body rounded-panel border-[1.5px] border-ink bg-paper-raised p-5">
                  <p className="app-small mb-2 font-medium text-ink-2">You</p>
                  {r.you}
                </div>
                <div className="app-body rounded-panel border border-hairline bg-paper-raised p-5">
                  <p className="app-small mb-2 font-medium text-ink-2">
                    {level} <span className="app-micro ml-1 rounded-pill border border-hairline-strong px-2 py-0.5 text-ink">AI-written placeholder</span>
                  </p>
                  {r.them}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-16" aria-labelledby="chg-h">
        <h2 id="chg-h" className="app-h">What changes between levels</h2>
        <ul className="app-body mt-4 grid max-w-[44rem] list-disc gap-2 pl-5">
          {set.shifts.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
        <div className="mt-6 overflow-x-auto">
          <table className="app-small w-full min-w-[40rem] border-collapse text-left">
            <caption className="sr-only-text">Tradeoff accepted at each level</caption>
            <thead>
              <tr className="border-b border-hairline">
                <th scope="col" className="py-2 pr-4 font-medium text-ink-2"><span className="sr-only-text">Row</span></th>
                {levels.map((l) => (
                  <th key={l} scope="col" className="px-3 py-2 font-medium">{l}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr className="border-b border-hairline align-top">
                <th scope="row" className="py-3 pr-4 font-medium text-ink-2">Optimizes for</th>
                {levels.map((l) => (
                  <td key={l} className="px-3 py-3 leading-8"><Optimizes>{set.perspectives[l].tradeoff.optimizes}</Optimizes></td>
                ))}
              </tr>
              <tr className="align-top">
                <th scope="row" className="py-3 pr-4 font-medium text-ink-2">Gives up</th>
                {levels.map((l) => (
                  <td key={l} className="px-3 py-3 leading-8"><GivesUp>{set.perspectives[l].tradeoff.givesUp}</GivesUp></td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className="mt-16" aria-labelledby="map-h">
        <h2 id="map-h" className="app-h">Tradeoff Map</h2>
        <p className="app-small mt-1 text-ink-2">
          Neither side is better. It shows where each answer leans. Peers will appear here once
          there are enough real answers.
        </p>
        <div className="mt-4 max-w-[40rem]">
          <label htmlFor="lean" className="app-body block font-medium">
            Where does your answer lean?
          </label>
          <input
            id="lean"
            type="range"
            min={1}
            max={5}
            step={1}
            value={draft}
            onChange={(e) => setDraft(Number(e.target.value))}
            aria-valuetext={stopWords[draft - 1]}
            className="confidence mt-1"
            style={{ ["--fill" as string]: `${((draft - 1) / 4) * 100}%` }}
          />
          <div className="app-small flex justify-between text-ink-2" aria-hidden>
            <span>Speed</span>
            <span>Control</span>
          </div>
          <div className="mt-4 flex items-center gap-4">
            <Button variant="secondary" onClick={() => updateAttempt(attempt.id, { tradeoffAxis: stops[draft - 1] })}>
              {attempt.tradeoffAxis === undefined ? "Place my answer" : "Update my placement"}
            </Button>
            <span className="app-small text-ink-2">{stopWords[draft - 1]}</span>
          </div>
        </div>
        <div className="mt-6 max-w-[48rem]">
          <TradeoffMap markers={markers} />
        </div>
      </section>

      <section className="mt-16" aria-labelledby="diff-h">
        <h2 id="diff-h" className="app-h">Where to work next</h2>
        {weakKey && skill ? (
          <>
            <p className="app-body mt-2 max-w-[40rem] text-ink-2">
              Real peer and expert comparisons are not available yet, so this follows your Critique&apos;s
              lowest score: {rubricByKey[weakKey].label.toLowerCase()}, which builds the {skillName(skill)} Skill.
            </p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <LessonCard skill={skill} />
              <Link
                href={drill ? `/learn/drills/${drill.slug}` : "/today"}
                className="block rounded-panel border border-hairline bg-paper-raised p-5 lift"
              >
                <p className="app-small text-ink-2">Drill</p>
                <p className="app-body mt-1 font-medium">
                  {drill ? `${drill.scenario.split(". ")[0]}.` : `No Drill for ${skillName(skill)} yet`}
                </p>
              </Link>
            </div>
          </>
        ) : (
          <p className="app-body mt-2 max-w-[40rem] text-ink-2">
            Read your Critique to see which Skill to work on next.{" "}
            <Link
              href={`/challenges/${challenge.slug}/attempts/${attempt.id}/critique`}
              className="font-medium text-ink underline underline-offset-4"
            >
              Go to Critique
            </Link>
          </p>
        )}
      </section>

      <div className="mt-14 flex flex-wrap items-center gap-3">
        <Button href={`/challenges/${challenge.slug}/attempts/${attempt.id}/report`} size="lg">
          See your Session Report
        </Button>
        <Button href={`/challenges/${challenge.slug}/attempts/${attempt.id}/perspectives`} variant="secondary" size="lg">
          Back to Perspectives
        </Button>
        <Button href="/challenges" variant="text" size="lg">
          Back to Challenges
        </Button>
      </div>
    </div>
  );
}

function Muted({ children }: { children: React.ReactNode }) {
  return <p className="text-ink-2">{children}</p>;
}

function List({ items, more = 0 }: { items: string[]; more?: number }) {
  return (
    <ul className="grid list-disc gap-1.5 pl-5">
      {items.map((x) => (
        <li key={x}>{x}</li>
      ))}
      {more > 0 && <li className="list-none text-ink-2">and {more} more</li>}
    </ul>
  );
}
