"use client";

import { AnimatePresence, motion, useInView, useReducedMotion } from "motion/react";
import { ArrowRight, Check, RotateCcw, Snowflake } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";

/**
 * Practice between interviews: the second bento. The same frame as the
 * first (white tiles, one object each, copy at the foot) in a different
 * shape: three columns, the hero across the top left.
 *
 *   Tile       Span   Kind        The object                              Moves                              You can
 *   Today      2 × 1  Hero UI     today's set as a deck; the top card     a call is made, the split fills    pick, then deal the next card
 *                                 is a live drill
 *   Streak     1 × 1  Stat        the one tinted tile: a number over      the weeks fill, today lands,       look
 *                                 five weeks of days                      11 rolls to 12
 *   Lesson     1 × 1  Component   a card and two trays                    the card drops into a tray         move it to the other tray
 *   Profile    2 × 1  Diagram     four weeks of calls, Speed to Control   the weeks fill, the average drifts hover a dot to read the call
 *
 * Content is the app's own (lib/drills.ts, lib/lessons.ts, lib/profile.ts),
 * shortened. No string repeats from the first bento. Each tile plays once as
 * the grid scrolls in, 110ms apart; reduced motion shows every end state.
 * Styles: globals.css, "Practice bento".
 */

const EASE = [0.22, 1, 0.36, 1] as const;
const LEAD = 0.25;
const STEP = 0.11;

export function PracticeBento() {
  const grid = useRef<HTMLDivElement>(null);
  const seen = useInView(grid, { once: true, amount: 0.25 });
  const reduced = useReducedMotion() ?? false;
  const go = seen || reduced;

  return (
    <section id="practice" className="fb pb scroll-mt-24">
      <div className="fb-inner">
        <header className="fb-head">
          <h2 className="fb-title">Stay sharp between interviews.</h2>
          <p className="fb-lead">A few minutes a day, and a clear picture of how you decide.</p>
        </header>

        <div ref={grid} className="pb-grid">
          <Tile area="today" title="Five minutes a day." text="A lesson and three drills, picked for the skill you’re weakest at.">
            <Deck go={go} reduced={reduced} delay={LEAD} />
          </Tile>
          <Streak go={go} reduced={reduced} delay={LEAD + STEP} />
          <Tile area="lesson" title="Lessons you do, not read." text="Sort it, pick it or slide it. Then see why.">
            <Sort go={go} reduced={reduced} delay={LEAD + STEP * 2} />
          </Tile>
          <Tile area="profile" title="Learn how you decide." text="Every drill adds to your profile, so you see your pattern before an interviewer does.">
            <Profile go={go} reduced={reduced} delay={LEAD + STEP * 3} />
          </Tile>
        </div>
      </div>
    </section>
  );
}

function Tile({ area, title, text, children }: { area: string; title: string; text: string; children: ReactNode }) {
  return (
    <article className={`fb-tile pb-tile--${area}`}>
      <div className="fb-pic">{children}</div>
      <div className="fb-foot">
        <h3 className="fb-name">{title}</h3>
        <p className="fb-desc">{text}</p>
      </div>
    </article>
  );
}

type Beat = { go: boolean; reduced: boolean; delay: number };

/** Switches on `delay` seconds after `go`; at once with reduced motion. */
function useAt(go: boolean, reduced: boolean, delay: number) {
  const [on, setOn] = useState(reduced);
  useEffect(() => {
    if (!go) return;
    const t = window.setTimeout(() => setOn(true), reduced ? 0 : delay * 1000);
    return () => clearTimeout(t);
  }, [go, reduced, delay]);
  return on;
}

/* ---------------- Today: a deck of cards ---------------- */

const DRILL = {
  q: "Ship the old address form this week, or build a new picker in four?",
  options: [
    { id: "reuse", label: "Reuse the existing form", peers: 31 },
    { id: "measure", label: "Reuse it, then measure", peers: 22 },
    { id: "build", label: "Build the new picker", peers: 47 },
  ],
};
// The rest of today's set: real titles, filler for the body
const LATER = [
  { kind: "Lesson", min: "1 min", title: "Reversible or irreversible?" },
  { kind: "Drill", min: "2 min", title: "Confirm the delete, or offer undo?" },
  { kind: "Drill", min: "3 min", title: "Two plans, or three?" },
];

// The set as listed beside the deck, in short
const SET = ["Ship or build?", "Reversible or not?", "Confirm or undo?", "Two plans or three?"];

function Deck({ go, reduced, delay }: Beat) {
  const auto = useAt(go, reduced, delay + 0.7);
  const [picked, setPicked] = useState<string | null>(null);
  const [at, setAt] = useState(0); // 0 is the drill, 1 to 3 the rest, 4 the set done
  const choice = picked ?? (auto ? "measure" : null);
  const mine = DRILL.options.find((o) => o.id === choice);
  const left = 3 - Math.min(at, 3);

  const deal = () => setAt((a) => (a >= 4 ? 0 : a + 1));
  const restart = () => {
    setPicked(null);
    setAt(0);
  };

  return (
    <>
    <ol className="pb-set" aria-label="Today’s set">
      {SET.map((name, i) => {
        const state = i < at ? "done" : i === at ? "on" : "later";
        return (
          <li key={name} className="pb-set-row" data-state={state}>
            <span className="pb-set-mark" aria-hidden>
              <AnimatePresence initial={false} mode="popLayout">
                {state === "done" ? (
                  <motion.span
                    key="tick"
                    className="pb-set-tick"
                    initial={reduced ? false : { scale: 0.4, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: "spring", duration: 0.4, bounce: 0.3 }}
                  >
                    <Check size={10} strokeWidth={3.2} />
                  </motion.span>
                ) : (
                  <motion.span key="n" initial={false} exit={{ opacity: 0, transition: { duration: 0.1 } }}>
                    {i + 1}
                  </motion.span>
                )}
              </AnimatePresence>
            </span>
            <span className="pb-set-name">{name}</span>
          </li>
        );
      })}
    </ol>
    <div className="pb-deck">
      {/* the cards still to come, fanned behind */}
      {[0, 1, 2].slice(0, left).map((i) => (
        <motion.span
          key={`under${i}`}
          layout
          className="pb-under"
          style={{ ["--n" as string]: i + 1 }}
          transition={{ type: "spring", duration: 0.5, bounce: 0.15 }}
          aria-hidden
        />
      ))}

      <AnimatePresence mode="popLayout" initial={false}>
        <motion.div
          key={at}
          className="pb-card"
          initial={reduced ? { opacity: 0 } : { opacity: 0, x: -26, y: -6, rotate: -2.5, scale: 0.97 }}
          animate={{ opacity: 1, x: 0, y: 0, rotate: 0, scale: 1 }}
          exit={reduced ? { opacity: 0 } : { opacity: 0, x: 90, y: 24, rotate: 7, transition: { duration: 0.34, ease: [0.4, 0, 0.7, 0.2] } }}
          transition={{ type: "spring", duration: 0.55, bounce: 0.18 }}
        >
          <div className="pb-card-head">
            <span className="pb-card-kind">{at === 0 ? "Drill" : at < 4 ? LATER[at - 1].kind : "Today"}</span>
            <span className="pb-card-min">{at === 0 ? "3 min" : at < 4 ? LATER[at - 1].min : "Done"}</span>
            <span className="pb-pips" aria-label={`Card ${Math.min(at + 1, 4)} of 4`}>
              {[0, 1, 2, 3].map((i) => (
                <i key={i} data-done={i < at || undefined} data-on={i === at || undefined} />
              ))}
            </span>
          </div>

          {at === 0 && (
            <>
              <p className="pb-card-q">{DRILL.q}</p>
              <div className="pb-options" role="radiogroup" aria-label="Your call">
                {DRILL.options.map((o, i) => {
                  const on = choice === o.id;
                  return (
                    <button
                      key={o.id}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      className="pb-option"
                      data-on={on || undefined}
                      onClick={() => setPicked(o.id)}
                    >
                      <motion.span
                        className="pb-option-fill"
                        initial={false}
                        animate={{ scaleX: choice ? o.peers / 100 : 0 }}
                        transition={{ duration: reduced ? 0 : 0.7, ease: EASE, delay: choice && !reduced ? 0.2 + i * 0.06 : 0 }}
                      />
                      <span className="pb-radio" />
                      <span className="pb-option-label">{o.label}</span>
                      <motion.span
                        className="pb-option-pct"
                        initial={false}
                        animate={{ opacity: choice ? 1 : 0, x: choice ? 0 : -4 }}
                        transition={{ duration: 0.3, ease: EASE, delay: choice && !reduced ? 0.4 + i * 0.06 : 0 }}
                      >
                        {o.peers}%
                      </motion.span>
                    </button>
                  );
                })}
              </div>
              <div className="pb-card-foot">
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.span
                    key={mine?.id ?? "none"}
                    className="pb-card-note"
                    initial={reduced ? false : { opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.25, ease: EASE }}
                  >
                    {mine ? `You and ${mine.peers}% of designers made this call.` : "Make your call."}
                  </motion.span>
                </AnimatePresence>
                <button type="button" className="pb-next" onClick={deal} disabled={!choice}>
                  Next card
                  <ArrowRight size={14} strokeWidth={2.25} aria-hidden />
                </button>
              </div>
            </>
          )}

          {at > 0 && at < 4 && (
            <>
              <p className="pb-card-title">{LATER[at - 1].title}</p>
              <div className="pb-card-filler" aria-hidden>
                <span className="fb-bar" style={{ width: "86%" }} />
                <span className="fb-bar" style={{ width: "64%" }} />
                <span className="pb-filler-row" />
                <span className="pb-filler-row" />
              </div>
              <div className="pb-card-foot">
                <span className="pb-card-note">
                  {left} left today
                </span>
                <button type="button" className="pb-next" onClick={deal}>
                  {at === 3 ? "Finish the set" : "Next card"}
                  <ArrowRight size={14} strokeWidth={2.25} aria-hidden />
                </button>
              </div>
            </>
          )}

          {at === 4 && (
            <div className="pb-card-done">
              <motion.span
                className="pb-done-check"
                initial={reduced ? false : { scale: 0.4, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: "spring", duration: 0.5, bounce: 0.35, delay: 0.1 }}
              >
                <Check size={20} strokeWidth={2.75} />
              </motion.span>
              <p className="pb-card-title">That’s today’s set.</p>
              <p className="pb-card-note">Your profile has four new decisions.</p>
              <button type="button" className="pb-next pb-next--quiet" onClick={restart}>
                <RotateCcw size={13} strokeWidth={2.25} aria-hidden />
                Deal again
              </button>
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
    </>
  );
}

/* ---------------- Streak (stat, the tinted tile) ---------------- */

// Five weeks, Monday first. 1 done, 2 frozen, 0 missed; the last row ends
// today (index 32), with the days after it still to come.
const DAYS = [
  0, 1, 1, 0, 1, 0, 0,
  1, 1, 1, 0, 1, 1, 0,
  0, 1, 1, 1, 1, 1, 1,
  1, 2, 1, 1, 1, 1, 1,
  1, 1, 1, 1, 1, 9, 9,
];
const TODAY = 32;
const WEEK = ["M", "T", "W", "T", "F", "S", "S"];

function Streak({ go, reduced, delay }: Beat) {
  const today = useAt(go, reduced, delay + 1.1);
  const days = today ? 12 : 11;
  return (
    <article className="fb-tile pb-tile--streak">
      <div className="pb-streak">
        <p className="pb-streak-lead">Current streak</p>
        <p className="pb-streak-num" aria-label={`${days} days`}>
          <span className="pb-streak-digits" aria-hidden>
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={days}
                initial={reduced ? false : { y: "-80%", opacity: 0, filter: "blur(2px)" }}
                animate={{ y: "0%", opacity: 1, filter: "blur(0px)" }}
                exit={{ y: "80%", opacity: 0, filter: "blur(2px)" }}
                transition={{ duration: 0.4, ease: EASE }}
              >
                {days}
              </motion.span>
            </AnimatePresence>
          </span>
          <span className="pb-streak-unit">days</span>
        </p>

        <div className="pb-cal" aria-hidden>
          {WEEK.map((d, i) => (
            <span key={`h${i}`} className="pb-cal-head">
              {d}
            </span>
          ))}
          {DAYS.map((v, i) => {
            const isToday = i === TODAY;
            const done = isToday ? today : v === 1;
            return (
              <motion.span
                key={i}
                className="pb-cal-day"
                data-done={done || undefined}
                data-frozen={v === 2 || undefined}
                data-later={v === 9 || undefined}
                data-today={isToday || undefined}
                initial={reduced ? false : { opacity: 0, scale: 0.6 }}
                animate={go ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.6 }}
                transition={{
                  type: "spring",
                  duration: 0.4,
                  bounce: 0.25,
                  delay: reduced ? 0 : delay + (Math.floor(i / 7) + (i % 7)) * 0.025,
                }}
              >
                {v === 2 && <Snowflake size={9} strokeWidth={2.6} />}
                {isToday && (
                  <motion.i
                    initial={false}
                    animate={{ scale: today ? 1 : 0 }}
                    transition={{ type: "spring", duration: 0.45, bounce: 0.35 }}
                  />
                )}
              </motion.span>
            );
          })}
        </div>
        <p className="pb-streak-label">Miss a day and a freeze covers it.</p>
      </div>
    </article>
  );
}

/* ---------------- Lesson: sort a card into a tray ---------------- */

type TrayKey = "easy" | "hard";

function Sort({ go, reduced, delay }: Beat) {
  const auto = useAt(go, reduced, delay + 0.8);
  const [put, setPut] = useState<TrayKey | null>(null);
  const where: TrayKey | null = put ?? (auto ? "hard" : null);
  const right = where === "hard";

  const card = (
    <motion.span
      layoutId="pb-sort-card"
      className="pb-chip pb-chip--new"
      transition={reduced ? { duration: 0 } : { type: "spring", duration: 0.6, bounce: 0.25 }}
    >
      The core data model
    </motion.span>
  );

  return (
    <div className="pb-sort">
      {/* the slot above the trays: the card in hand, then why */}
      <div className="pb-sort-hand" aria-live="polite">
        {!where && card}
        <AnimatePresence initial={false}>
          {where && (
            <motion.p
              key={where}
              className="pb-sort-why"
              data-right={right || undefined}
              initial={reduced ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6, transition: { duration: 0.15 } }}
              transition={{ duration: 0.3, ease: EASE, delay: reduced ? 0 : put ? 0.12 : 0.4 }}
            >
              <b>{right ? "Right." : "Not quite."}</b> Everything is built on it, so it costs the most to change later.
            </motion.p>
          )}
        </AnimatePresence>
      </div>
      <div className="pb-trays">
        {(["easy", "hard"] as const).map((k) => (
          <button
            key={k}
            type="button"
            className="pb-tray"
            data-on={where === k || undefined}
            aria-pressed={where === k}
            onClick={() => setPut(k)}
          >
            <span className="pb-tray-name">{k === "easy" ? "Easy to undo" : "Hard to undo"}</span>
            {k === "easy" ? (
              <>
                <span className="pb-chip">Button color</span>
                <span className="pb-chip">Onboarding copy</span>
              </>
            ) : (
              <span className="pb-chip">Public pricing</span>
            )}
            {where === k && card}
          </button>
        ))}
      </div>
    </div>
  );
}

/* ---------------- Profile: four weeks of calls, Speed to Control ---------------- */

// Your last 20 calls from the drills (lib/drills.ts), five a week, oldest
// first: where each choice sits between Speed (-1) and Control (+1). The
// weekly average drifts toward Speed.
const WEEKS: { label: string; calls: [string, number][] }[] = [
  {
    label: "4 wks ago",
    calls: [["Opt-in beta, switch later", 0.3], ["Five interviews, then build", 0.45], ["Roles and permissions", 0.8], ["Simple link sharing", -0.7], ["Three now, ask the rest in context", -0.1]],
  },
  {
    label: "3 wks ago",
    calls: [["Keep deleted projects for 30 days", 0.68], ["Test both before deciding", 0.5], ["Design for managers", -0.3], ["Show high or low labels", -0.12], ["Cut to two plans", -0.52]],
  },
  {
    label: "Last week",
    calls: [["Ask after the first useful moment", 0.2], ["Show an undo message", -0.38], ["Rewrite the error message", -0.58], ["Leave both, document the difference", -0.76], ["Cut cursors, ship presence", -0.95]],
  },
  {
    label: "This week",
    calls: [["Reuse the existing form", -0.66], ["Reuse it, then measure", -0.28], ["Three fields only", -0.84], ["Start building now", -0.98], ["One recommendation", -0.47]],
  },
];
const pct = (v: number) => ((v + 1) / 2) * 100;
const ROWS = WEEKS.length;
const rowY = (w: number) => ((w + 0.5) / ROWS) * 100;
const DOTS = WEEKS.flatMap((wk, w) => wk.calls.map(([label, v], k) => ({ id: `${w}-${k}`, w, k, label, x: pct(v), side: v < 0 ? "speed" : "control" })));
const MEANS = WEEKS.map((wk) => pct(wk.calls.reduce((s, [, v]) => s + v, 0) / wk.calls.length));
const TREND = MEANS.map((x, w) => `${x.toFixed(2)},${rowY(w).toFixed(2)}`).join(" ");

function Profile({ go, reduced, delay }: Beat) {
  const on = useAt(go, reduced, delay + 0.2);
  const [hover, setHover] = useState<string | null>(null);
  const tip = DOTS.find((d) => d.id === hover);
  const last = ROWS - 1;

  return (
    <div className="pb-profile">
      <p className="pb-profile-quote">
        You tend to trade{" "}
        <Mark kind="give" on={on} reduced={reduced} delay={1.5}>
          control
        </Mark>{" "}
        for{" "}
        <Mark kind="opt" on={on} reduced={reduced} delay={1.8}>
          speed
        </Mark>
        .
      </p>

      <div
        className="pb-chart"
        role="img"
        aria-label="Your last 20 decisions, five a week, on a line from Speed to Control. Each week leans further to Speed."
      >
        <div className="pb-weeks" aria-hidden>
          {WEEKS.map((wk, w) => (
            <span key={wk.label} data-now={w === last || undefined}>
              {wk.label}
            </span>
          ))}
        </div>

        <div className="pb-plot" onPointerLeave={() => setHover(null)}>
          {WEEKS.map((wk, w) => (
            <span key={wk.label} className="pb-track" style={{ top: `${rowY(w)}%` }} aria-hidden />
          ))}
          <span className="pb-even" aria-hidden />

          {/* the weekly average, joined week to week */}
          <motion.svg
            className="pb-trend"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            aria-hidden
            initial={reduced ? false : { clipPath: "inset(0 0 100% 0)" }}
            animate={{ clipPath: on ? "inset(0 0 0% 0)" : "inset(0 0 100% 0)" }}
            transition={{ duration: reduced ? 0 : 0.9, ease: [0.65, 0, 0.35, 1], delay: reduced ? 0 : 0.9 }}
          >
            <polyline points={TREND} fill="none" stroke="#111" strokeWidth={1.5} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
          </motion.svg>

          {DOTS.map((d) => (
            <motion.span
              key={d.id}
              className="pb-dot"
              data-side={d.side}
              data-hot={hover === d.id || undefined}
              style={{ left: `${d.x}%`, top: `${rowY(d.w)}%` }}
              onPointerEnter={() => setHover(d.id)}
              initial={reduced ? false : { opacity: 0, scale: 0.3 }}
              animate={on ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.3 }}
              transition={{ type: "spring", duration: 0.45, bounce: 0.3, delay: reduced ? 0 : d.w * 0.16 + d.k * 0.04 }}
            />
          ))}

          {MEANS.map((x, w) => (
            <motion.span
              key={w}
              className="pb-avg"
              data-now={w === last || undefined}
              style={{ left: `${x}%`, top: `${rowY(w)}%` }}
              initial={reduced ? false : { opacity: 0, scale: 0.4 }}
              animate={on ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.4 }}
              transition={{ type: "spring", duration: 0.4, bounce: 0.35, delay: reduced ? 0 : 0.85 + w * 0.22 }}
            >
              {w === last && <span className="pb-avg-label">You</span>}
            </motion.span>
          ))}

          <AnimatePresence>
            {tip && (
              <motion.span
                key={tip.id}
                className="pb-tip"
                data-edge={tip.x > 70 ? "end" : tip.x < 22 ? "start" : undefined}
                style={{ left: `${tip.x}%`, top: `${rowY(tip.w)}%` }}
                initial={{ opacity: 0, y: 4, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, transition: { duration: 0.1 } }}
                transition={{ duration: 0.18, ease: EASE }}
              >
                {tip.label}
              </motion.span>
            )}
          </AnimatePresence>
        </div>

        <div className="pb-axis" aria-hidden>
          <span className="pb-axis-end--speed">Speed</span>
          <span className="pb-axis-end--control">Control</span>
        </div>
      </div>
    </div>
  );
}

/** A word marked like a highlighter pass: the wash sweeps in from the left */
function Mark({ kind, on, reduced, delay, children }: { kind: "opt" | "give"; on: boolean; reduced: boolean; delay: number; children: ReactNode }) {
  return (
    <span className={`pb-mark pb-mark--${kind}`}>
      <motion.span
        className="pb-mark-wash"
        aria-hidden
        initial={false}
        animate={{ scaleX: on ? 1 : 0 }}
        transition={{ duration: reduced ? 0 : 0.5, ease: [0.65, 0, 0.35, 1], delay: reduced ? 0 : delay }}
      />
      <span className="pb-mark-text">{children}</span>
    </span>
  );
}
