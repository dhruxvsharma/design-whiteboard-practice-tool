"use client";

import { AnimatePresence, motion, useInView, useReducedMotion } from "motion/react";
import { Check, Snowflake } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";

/**
 * Practice between interviews: the second bento. Same frame as the first
 * (tiles, radius, gap, copy on top), a different shape, so the two never
 * read as one grid repeated.
 *
 *   Tile      Span   Kind        The one thing                           Moves
 *   Daily     1 × 2  Hero UI     today's set: a lesson and three drills  the steps tick off, one by one
 *   Drill     2 × 1  Component   one decision, three options             a pick, then how others called it
 *   Lesson    1 × 1  Component   a sort step, two buckets                a card drops into "Hard to undo"
 *   Streak    1 × 1  Stat        the streak, in days                     11 rolls to 12, the week fills
 *   Profile   3 × 1  Statement   "You tend to trade control for speed."  the pair is marked, gives up then optimizes
 *
 * Content is the app's own (lib/drills.ts, lib/lessons.ts, lib/profile.ts),
 * shortened. No brief or string repeats from the first bento. Each tile plays
 * one beat, once, as the grid scrolls in. Styles: globals.css, "Practice bento".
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
          <p className="fb-lead">A few minutes a day, and a clearer picture of how you decide.</p>
        </header>

        <div ref={grid} className="pb-grid">
          <Tile area="daily" title="Five minutes a day." text="A lesson and three drills, picked for your weakest skill.">
            <Daily go={go} reduced={reduced} delay={LEAD} />
          </Tile>
          <Tile area="drill" title="One decision, three minutes." text="Make the call, then see how others made it." live>
            <Drill go={go} reduced={reduced} delay={LEAD + STEP} />
          </Tile>
          <Tile area="lesson" title="Lessons you do, not read." text="Sort, pick or slide, then see why.">
            <Lesson go={go} reduced={reduced} delay={LEAD + STEP * 2} />
          </Tile>
          <Streak go={go} reduced={reduced} delay={LEAD + STEP * 3} />
          <Profile go={go} reduced={reduced} delay={LEAD + STEP * 4} />
        </div>
      </div>
    </section>
  );
}

function Tile({ area, title, text, live, children }: { area: string; title: string; text: string; live?: boolean; children: ReactNode }) {
  return (
    <article className={`fb-tile pb-tile--${area}`}>
      <p className="fb-copy">
        <b>{title}</b> {text}
      </p>
      <div className="fb-pic" aria-hidden={live ? undefined : true}>
        {children}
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
    if (reduced) {
      setOn(true);
      return;
    }
    const t = window.setTimeout(() => setOn(true), delay * 1000);
    return () => clearTimeout(t);
  }, [go, reduced, delay]);
  return on;
}

/* ---------------- Daily set (hero) ---------------- */

const SET = [
  { kind: "Lesson", name: "Reversible or irreversible?", min: "1 min" },
  { kind: "Drill", min: "1 min", bar: 62 },
  { kind: "Drill", min: "1 min", bar: 48 },
  { kind: "Drill", min: "2 min", bar: 56 },
];

function Daily({ go, reduced, delay }: Beat) {
  const [done, setDone] = useState(reduced ? 3 : 0);
  useEffect(() => {
    if (!go || reduced) return;
    // Ticks off the first three; the last is still to do, so it stays a set in progress
    const timers = [0.5, 1.1, 1.7].map((t, i) => window.setTimeout(() => setDone(i + 1), (delay + t) * 1000));
    return () => timers.forEach(clearTimeout);
  }, [go, reduced, delay]);

  return (
    <div className="pb-daily">
      <div className="pb-daily-top">
        <span className="pb-daily-title">Today’s set</span>
        <span className="pb-daily-meta">
          <motion.span key={done} initial={reduced ? false : { opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25, ease: EASE }}>
            {done}
          </motion.span>{" "}
          of 4
        </span>
      </div>
      <div className="pb-daily-track">
        {SET.map((_, i) => (
          <span key={i} className="pb-daily-seg">
            <motion.i
              initial={false}
              animate={{ scaleX: i < done ? 1 : 0 }}
              transition={{ duration: reduced ? 0 : 0.45, ease: EASE }}
            />
          </span>
        ))}
      </div>
      <ul className="pb-daily-list">
        {SET.map((s, i) => {
          const isDone = i < done;
          const next = i === done;
          return (
            <li key={i} className="pb-daily-row" data-done={isDone || undefined} data-next={next || undefined}>
              <span className="pb-check">
                <AnimatePresence initial={false}>
                  {isDone && (
                    <motion.span
                      key="c"
                      className="pb-check-fill"
                      initial={reduced ? false : { scale: 0.4, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ type: "spring", duration: 0.4, bounce: 0.3 }}
                    >
                      <Check size={12} strokeWidth={3} />
                    </motion.span>
                  )}
                </AnimatePresence>
              </span>
              <span className="pb-daily-text">
                <span className="pb-daily-kind">{s.kind}</span>
                {s.name ? <span className="pb-daily-name">{s.name}</span> : <span className="fb-bar" style={{ width: `${s.bar}%` }} />}
              </span>
              <span className="pb-daily-min">{s.min}</span>
            </li>
          );
        })}
      </ul>
      <div className="pb-daily-cta">Continue</div>
      <div className="pb-daily-later" aria-hidden>
        <span className="fb-bar" style={{ width: "34%" }} />
        <span className="fb-bar" style={{ width: "72%" }} />
        <span className="fb-bar" style={{ width: "58%" }} />
      </div>
    </div>
  );
}

/* ---------------- Drill (component, interactive) ---------------- */

const OPTIONS = [
  { id: "reuse", label: "Reuse the existing form", peers: 31 },
  { id: "measure", label: "Reuse it, then measure", peers: 22 },
  { id: "build", label: "Build the new picker", peers: 47 },
];

function Drill({ go, reduced, delay }: Beat) {
  const auto = useAt(go, reduced, delay + 0.6);
  const [picked, setPicked] = useState<string | null>(null);
  const choice = picked ?? (auto ? "measure" : null);

  return (
    <div className="pb-drill">
      <p className="pb-drill-q">Checkout needs a shipping step. Reuse the address form this week, or build a picker in four?</p>
      <div className="pb-options" role="radiogroup" aria-label="Your call">
        {OPTIONS.map((o, i) => {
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
                transition={{ duration: reduced ? 0 : 0.7, ease: EASE, delay: choice && !reduced ? 0.25 + i * 0.06 : 0 }}
              />
              <span className="pb-radio" />
              <span className="pb-option-label">{o.label}</span>
              <motion.span
                className="pb-option-pct"
                initial={false}
                animate={{ opacity: choice ? 1 : 0 }}
                transition={{ duration: 0.3, delay: choice && !reduced ? 0.45 + i * 0.06 : 0 }}
              >
                {o.peers}%
              </motion.span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ---------------- Lesson sort (component) ---------------- */

function Lesson({ go, reduced, delay }: Beat) {
  const dropped = useAt(go, reduced, delay + 0.7);
  return (
    <div className="pb-sort">
      <div className="pb-bucket">
        <span className="pb-bucket-name">Easy to undo</span>
        <span className="pb-chip">Button color</span>
        <span className="pb-chip">Onboarding copy</span>
      </div>
      <div className="pb-bucket">
        <span className="pb-bucket-name">Hard to undo</span>
        <span className="pb-chip">Public pricing</span>
        <AnimatePresence>
          {dropped && (
            <motion.span
              key="model"
              layout
              className="pb-chip pb-chip--new"
              initial={reduced ? false : { opacity: 0, y: -46, x: -30, rotate: -6, scale: 1.06 }}
              animate={{ opacity: 1, y: 0, x: 0, rotate: 0, scale: 1 }}
              transition={{ type: "spring", duration: 0.65, bounce: 0.28, opacity: { duration: 0.2 } }}
            >
              The core data model
            </motion.span>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

/* ---------------- Streak (stat) ---------------- */

const WEEK = ["M", "T", "W", "T", "F", "S", "S"];

function Streak({ go, reduced, delay }: Beat) {
  const today = useAt(go, reduced, delay + 0.4);
  const days = today ? 12 : 11;
  return (
    <article className="fb-tile pb-tile--streak">
      <div className="pb-streak">
        <p className="pb-streak-lead">Streak</p>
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
        <div className="pb-week" aria-hidden>
          {WEEK.map((d, i) => {
            const frozen = i === 2;
            const filled = i < 6 || (i === 6 && today);
            return (
              <span key={i} className="pb-day">
                <span className="pb-dot" data-on={filled || undefined} data-frozen={frozen || undefined}>
                  {frozen ? (
                    <Snowflake size={11} strokeWidth={2.4} />
                  ) : i === 6 ? (
                    <motion.i
                      initial={false}
                      animate={{ scale: today ? 1 : 0 }}
                      transition={{ type: "spring", duration: 0.45, bounce: 0.3 }}
                    />
                  ) : (
                    <i />
                  )}
                </span>
                <span className="pb-day-name">{d}</span>
              </span>
            );
          })}
        </div>
        <p className="pb-streak-label">Missed a day? A freeze covers it.</p>
      </div>
    </article>
  );
}

/* ---------------- Decision profile (statement) ---------------- */

// which of the last 20 decisions followed the pattern (14 of them)
const TALLY = [1, 1, 0, 1, 1, 1, 0, 1, 1, 0, 1, 1, 1, 0, 1, 0, 1, 1, 0, 1];

function Profile({ go, reduced, delay }: Beat) {
  const on = useAt(go, reduced, delay + 0.5);
  return (
    <article className="fb-tile pb-tile--profile">
      <div className="pb-profile">
        <p className="fb-copy pb-profile-copy">
          <b>Learn how you decide.</b> Every drill adds to a profile of your habits, so you see your pattern before an interviewer does.
        </p>
        <div className="pb-profile-line">
          <p className="pb-profile-quote">
            You tend to trade{" "}
            <Mark kind="give" on={on} reduced={reduced} delay={0}>
              control
            </Mark>{" "}
            for{" "}
            <Mark kind="opt" on={on} reduced={reduced} delay={0.35}>
              speed
            </Mark>
            .
          </p>
          <div className="pb-tally">
            <div className="pb-tally-bars" aria-hidden>
              {Array.from({ length: 20 }, (_, i) => {
                const hit = TALLY[i] === 1;
                return (
                  <motion.i
                    key={i}
                    data-hit={hit || undefined}
                    initial={reduced ? false : { scaleY: 0.35, opacity: 0 }}
                    animate={on ? { scaleY: 1, opacity: 1 } : { scaleY: 0.35, opacity: 0 }}
                    transition={{ type: "spring", bounce: 0.25, duration: 0.5, delay: reduced ? 0 : 0.6 + i * 0.03 }}
                  />
                );
              })}
            </div>
            <p className="pb-profile-n">14 of your last 20 decisions</p>
          </div>
        </div>
      </div>
    </article>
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
