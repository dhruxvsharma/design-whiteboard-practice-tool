"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Breadcrumb } from "@/components/app/breadcrumb";
import { Dialog } from "@/components/app/dialog";
import { PaidOnly } from "@/components/app/plan";
import { TradeoffMap } from "@/components/app/tradeoff-map";
import { Button } from "@/components/button";
import { GivesUp, Optimizes } from "@/components/highlight";
import { useAttempts, useHydrated } from "@/lib/attempt";
import { buildCalibration, MIN_CALIBRATION_ENTRIES, verdictText } from "@/lib/calibration";
import { useCalibrationEntries } from "@/lib/calibration-data";
import { getChallenge } from "@/lib/challenges";
import type { DecisionCard } from "@/lib/decision-cards";
import { removeCard, useSavedCards } from "@/lib/decision-cards-store";
import { drillStore } from "@/lib/drill-store";
import { chips, type Chip } from "@/lib/drills";
import { levels, perspectiveSets } from "@/lib/perspectives";
import { buildProfile, insight, MIN_PROFILE_DECISIONS } from "@/lib/profile";
import { skillName } from "@/lib/skills";

const lean = (a: number) =>
  a <= -0.7 ? "Strongly toward speed" : a < -0.2 ? "Toward speed" : a <= 0.2 ? "Balanced" : a < 0.7 ? "Toward control" : "Strongly toward control";

function Empty({ text, href, action }: { text: string; href: string; action: string }) {
  return (
    <div className="rounded-panel border border-dashed border-hairline-strong p-8">
      <p className="app-body text-ink-2">{text}</p>
      <Link href={href} className="app-body mt-3 inline-block font-medium underline underline-offset-4">{action}</Link>
    </div>
  );
}

/** Decision Profile (PRG-04): tendencies with evidence from specific Decision Cards. */
export function DecisionProfile() {
  const hydrated = useHydrated();
  const cards = useSavedCards();
  if (!hydrated) return null;
  const p = buildProfile(cards);
  const text = insight(p);
  const evidence = (chip: Chip, side: "optimizedChips" | "gaveUpChips") =>
    cards.filter((c) => c[side].includes(chip)).slice(0, 3);

  if (!p.enough) {
    return (
      <div>
        <Empty
          text={`Your tendencies appear after ${MIN_PROFILE_DECISIONS} decisions with tradeoff chips. You have ${p.decisions}.`}
          href="/today"
          action="Start a Drill"
        />
      </div>
    );
  }

  const max = Math.max(1, ...chips.flatMap((c) => [p.opt[c], p.give[c]]));

  return (
    <div>
      <section aria-labelledby="dp-i">
        <h2 id="dp-i" className="app-h">Your tendencies</h2>
        <div className="mt-4 rounded-panel border-[1.5px] border-ink bg-paper-raised p-6">
          <p className="app-scenario">{text}</p>
          <p className="app-small mt-3 text-ink-2">
            Based on {p.decisions} decisions. These are patterns, not verdicts. Every tradeoff gives something up.
          </p>
        </div>
        <Link href="/progress/decisions/tradeoff-map" className="app-body mt-4 inline-block font-medium underline underline-offset-4">
          See the Tradeoff Map
        </Link>
      </section>

      <section className="mt-12" aria-labelledby="dp-f">
        <h2 id="dp-f" className="app-h">The full picture</h2>
        <div className="mt-4">
          <PaidOnly title="The full Decision Profile is part of the paid plan" description="See every tradeoff you optimize for and give up, with the decisions behind each.">
            <ul className="grid gap-4">
              {chips.map((c) => (
                <li key={c}>
                  <p className="app-body font-medium">{c}</p>
                  <div className="mt-2 grid gap-1.5">
                    {([["Optimized for", p.opt[c], "bg-optimizes"], ["Gave up", p.give[c], "bg-gives-up"]] as const).map(([label, n, color]) => (
                      <div key={label} className="grid grid-cols-[6.5rem_1fr_2rem] items-center gap-3">
                        <span className="app-small text-ink-2">{label}</span>
                        <div className="h-2 overflow-hidden rounded-full bg-paper-sunk">
                          <div className={`h-full rounded-full ${color}`} style={{ width: `${(n / max) * 100}%` }} />
                        </div>
                        <span className="app-small tabular text-right">{n}</span>
                      </div>
                    ))}
                  </div>
                </li>
              ))}
            </ul>

            <h3 className="app-h mt-10">Evidence</h3>
            <div className="mt-4 grid gap-6">
              {p.topOpt && (
                <Evidence title={`Decisions that optimized for ${p.topOpt.chip.toLowerCase()}`} list={evidence(p.topOpt.chip, "optimizedChips")} />
              )}
              {p.topGive && (
                <Evidence title={`Decisions that gave up ${p.topGive.chip.toLowerCase()}`} list={evidence(p.topGive.chip, "gaveUpChips")} />
              )}
            </div>
          </PaidOnly>
        </div>
      </section>
    </div>
  );
}

function Evidence({ title, list }: { title: string; list: DecisionCard[] }) {
  return (
    <div>
      <p className="app-small font-medium text-ink-2">{title}</p>
      <ul className="mt-2 grid gap-2">
        {list.map((c) => (
          <li key={`${c.attemptId}-${c.id}`}>
            <Link href={`/progress/decisions/cards/${c.attemptId}--${c.id}`} className="app-body block rounded-panel border border-hairline bg-paper-raised px-4 py-3 lift">
              {c.decision}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Tradeoff Map (PRG-05): the learner's decisions against the Levels. */
export function TradeoffMapPage() {
  const hydrated = useHydrated();
  const drills = drillStore.use();
  const attempts = useAttempts();
  if (!hydrated) return null;

  const levelAxis = levels.map((l) => {
    const sets = Object.values(perspectiveSets);
    return { id: l, label: l, axis: sets.reduce((s, x) => s + x.perspectives[l].axis, 0) / sets.length };
  });

  const points = [
    ...drills.map((d) => ({ id: d.id, label: d.optionLabel, axis: d.axis, at: d.at, kind: "Drill", href: `/learn/drills/${d.slug}` })),
    ...Object.values(attempts)
      .filter((a) => a.tradeoffAxis !== undefined)
      .map((a) => ({
        id: a.id,
        label: getChallenge(a.challengeSlug)?.title ?? "Attempt",
        axis: a.tradeoffAxis as number,
        at: a.submittedAt ?? a.savedAt,
        kind: "Attempt",
        href: `/challenges/${a.challengeSlug}/attempts/${a.id}/compare`,
      })),
  ].sort((a, b) => b.at - a.at);

  if (points.length === 0) {
    return (
      <div>
        <Empty text="Place decisions on the map by answering a Drill, or by placing an Attempt in Compare." href="/today" action="Start a Drill" />
      </div>
    );
  }

  const avg = points.reduce((s, p) => s + p.axis, 0) / points.length;
  const pct = (a: number) => `${((a + 1) / 2) * 100}%`;

  return (
    <div>
      <p className="app-body max-w-[36rem] text-ink-2">
        Where your decisions lean between speed and control, next to the average at each Level.
        Neither side is better. Peers will appear here once there are enough real answers.
      </p>

      <section className="mt-8" aria-labelledby="tm-a">
        <h2 id="tm-a" className="app-h">Your average against the Levels</h2>
        <TradeoffMap markers={[...levelAxis, { id: "you", label: "Your average", axis: avg, you: true }]} />
        <p className="app-small text-ink-2">{lean(avg)}, across {points.length} {points.length === 1 ? "decision" : "decisions"}.</p>
      </section>

      <section className="mt-10" aria-labelledby="tm-d">
        <h2 id="tm-d" className="app-h">Your decisions</h2>
        <div className="relative mt-5 h-16" aria-hidden>
          <div className="absolute inset-x-0 top-8 h-[3px] rounded-full bg-hairline-strong" />
          <span className="app-small absolute left-0 top-0 text-ink-2">Speed</span>
          <span className="app-small absolute right-0 top-0 text-ink-2">Control</span>
          {points.map((p, i) => (
            <span
              key={p.id}
              className="absolute size-3.5 -translate-x-1/2 rounded-full bg-ink/60"
              style={{ left: pct(p.axis), top: `${26 + (i % 3) * 9}px` }}
            />
          ))}
        </div>
        <ul className="mt-4 divide-y divide-hairline rounded-panel border border-hairline bg-paper-raised">
          {points.map((p) => (
            <li key={p.id}>
              <Link href={p.href} className="flex items-center justify-between gap-4 px-5 py-3.5 transition-colors hover:bg-paper-sunk">
                <span className="app-body">
                  {p.label}
                  <span className="app-small ml-2 text-ink-2">{p.kind} · {new Date(p.at).toLocaleDateString()}</span>
                </span>
                <span className="app-small text-ink-2">{lean(p.axis)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

/** Decision Card detail (PRG-07): one decision with its source. */
export function CardDetail({ cardKey }: { cardKey: string }) {
  const hydrated = useHydrated();
  const cards = useSavedCards();
  const router = useRouter();
  const [confirm, setConfirm] = useState(false);
  if (!hydrated) return null;
  const [sourceId, id] = cardKey.split("--");
  const c = cards.find((x) => x.attemptId === sourceId && x.id === id);

  if (!c) {
    return (
      <div className="max-w-[36rem]">
        <h2 className="app-title">We could not find this card</h2>
        <p className="app-body mt-3 text-ink-2">Decision Cards are saved on the device where you made them.</p>
        <div className="mt-6"><Button href="/progress/decisions/cards">Back to Decision Cards</Button></div>
      </div>
    );
  }

  const challenge = getChallenge(c.challengeSlug);
  const source =
    c.source === "drill" && c.drillSlug
      ? { label: "Drill", href: `/learn/drills/${c.drillSlug}` }
      : challenge
        ? { label: challenge.title, href: `/challenges/${c.challengeSlug}/attempts/${c.attemptId}/report` }
        : null;

  return (
    <div className="max-w-[40rem]">
      <Breadcrumb items={[{ label: "Decision Cards", href: "/progress/decisions/cards" }, { label: "Decision" }]} />
      <h2 className="app-scenario mt-6">{c.decision}</h2>
      {(c.optimizedFor || c.gaveUp) && (
        <p className="app-body mt-5 leading-9">
          {c.optimizedFor && <>Optimized for <Optimizes>{c.optimizedFor}</Optimizes>. </>}
          {c.gaveUp && <>Gave up <GivesUp>{c.gaveUp}</GivesUp>.</>}
        </p>
      )}
      {(c.optimizedChips.length > 0 || c.gaveUpChips.length > 0) && (
        <p className="mt-4 flex flex-wrap gap-2">
          {c.optimizedChips.map((x) => <span key={`o${x}`} className="hl-opt app-micro" style={{ padding: "2px 10px" }}>{x}</span>)}
          {c.gaveUpChips.map((x) => <span key={`g${x}`} className="hl-give app-micro" style={{ padding: "2px 10px" }}>{x}</span>)}
        </p>
      )}
      <dl className="mt-8 grid gap-4 border-t border-hairline pt-6 sm:grid-cols-2">
        <div>
          <dt className="app-small text-ink-2">Skills</dt>
          <dd className="app-body">{c.skills.map(skillName).join(", ")}</dd>
        </div>
        <div>
          <dt className="app-small text-ink-2">Saved</dt>
          <dd className="app-body">{new Date(c.createdAt).toLocaleDateString()}</dd>
        </div>
        {source && (
          <div className="sm:col-span-2">
            <dt className="app-small text-ink-2">Source</dt>
            <dd className="app-body"><Link href={source.href} className="underline underline-offset-4">{source.label}</Link></dd>
          </div>
        )}
      </dl>
      <div className="mt-8">
        <Button variant="secondary" onClick={() => setConfirm(true)}>Remove this card</Button>
      </div>
      <Dialog open={confirm} onClose={() => setConfirm(false)} title="Remove this Decision Card?">
        <p className="app-body mt-2 text-ink-2">It leaves your Decision Profile and Tradeoff Map. Your Attempt is not affected.</p>
        <div className="mt-5 flex justify-end gap-3">
          <Button variant="secondary" onClick={() => setConfirm(false)}>Keep it</Button>
          <Button onClick={() => { removeCard(c.attemptId, c.id); router.push("/progress/decisions/cards"); }}>Remove</Button>
        </div>
      </Dialog>
    </div>
  );
}

/** Calibration (PRG-08, paid): stated confidence against the result. */
export function CalibrationView() {
  const hydrated = useHydrated();
  const entries = useCalibrationEntries();
  if (!hydrated) return null;
  const cal = buildCalibration(entries);

  return (
    <div>
      <PaidOnly title="Calibration is part of the paid plan" description="See whether your confidence matches how your answers actually turn out.">
        <p className="app-body max-w-[36rem] text-ink-2">
          Confidence is rated before the result is known. For an Attempt the result is the mean of
          your Rubric scores. For a Journal Entry it is how well the decision turned out.
        </p>

        {!cal.enough ? (
          <div className="mt-6">
            <Empty
              text={`Calibration needs ${MIN_CALIBRATION_ENTRIES} answers with a confidence rating and a result. You have ${cal.n}.`}
              href="/challenges"
              action="Start a Challenge"
            />
          </div>
        ) : (
          <section className="mt-8" aria-labelledby="cal-h">
            <h2 id="cal-h" className="app-scenario">{verdictText[cal.verdict]}</h2>
            <p className="app-small mt-2 text-ink-2">Across {cal.n} answers.</p>
            <ul className="mt-6 grid gap-4">
              {cal.buckets.map((b) => (
                <li key={b.confidence}>
                  <div className="flex items-baseline justify-between">
                    <span className="app-body font-medium">Confidence {b.confidence} of 5</span>
                    <span className="app-small tabular text-ink-2">
                      {b.avgResult === null ? "No answers" : `Results averaged ${b.avgResult.toFixed(1)} (${b.n})`}
                    </span>
                  </div>
                  <div className="relative mt-2 h-2.5 rounded-full bg-paper-sunk" role="img" aria-label={`Confidence ${b.confidence}, average result ${b.avgResult === null ? "none" : b.avgResult.toFixed(1)}`}>
                    {b.avgResult !== null && <div className="h-full rounded-full bg-ink" style={{ width: `${(b.avgResult / 5) * 100}%` }} />}
                    <span className="absolute top-1/2 h-4 w-0.5 -translate-y-1/2 bg-optimizes" style={{ left: `${(b.confidence / 5) * 100}%` }} aria-hidden />
                  </div>
                </li>
              ))}
            </ul>
            <p className="app-small mt-3 text-ink-2">The blue mark is where the result would sit if confidence matched it exactly.</p>
          </section>
        )}

        {entries.length > 0 && (
          <section className="mt-10" aria-labelledby="cal-e">
            <h2 id="cal-e" className="app-h">Answers counted</h2>
            <ul className="mt-4 divide-y divide-hairline rounded-panel border border-hairline bg-paper-raised">
              {entries.map((e) => (
                <li key={e.source + e.id}>
                  <Link href={e.href} className="flex items-center justify-between gap-4 px-5 py-3.5 transition-colors hover:bg-paper-sunk">
                    <span className="app-body">{e.label}<span className="app-small ml-2 text-ink-2">{e.source === "attempt" ? "Attempt" : "Journal"} · {new Date(e.at).toLocaleDateString()}</span></span>
                    <span className="app-small tabular text-ink-2">Confidence {e.confidence} · Result {e.result.toFixed(1)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </PaidOnly>
    </div>
  );
}
