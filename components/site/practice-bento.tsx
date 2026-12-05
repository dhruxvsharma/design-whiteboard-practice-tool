"use client";

import {
  AnimatePresence,
  animate,
  motion,
  useAnimate,
  useInView,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  useVelocity,
  type MotionValue,
  type PanInfo,
} from "motion/react";
import { ArrowRight, RotateCcw, Snowflake } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { Label } from "@/components/site/sheet";

/**
 * Practice between interviews: the second bento. The same frame as the
 * first (white tiles, one object each, copy at the foot) in a different
 * shape: three columns, the hero across the top left.
 *
 *   Tile       Span   Kind        The object                              Moves                              You can
 *   Today      2 × 1  Hero UI     today's set as a deck; the top card     a call is made, the split fills    pick, then deal the next card
 *                                 is a live drill
 *   Streak     1 × 1  Stat        a number over sixteen weeks of days,    the weeks sweep in, today fills,   tap today; hover a day
 *                                 and the freezes left                    11 drops to 12
 *   Lesson     1 × 1  Component   a card and two trays                    the card drops into a tray         drag it, or tap a tray
 *   Profile    2 × 1  Diagram     four weeks of calls, Speed to Control   the calls drop in, the average     hover a dot to read the call
 *                                                                         drifts
 *
 * Motion. Everything that lands has weight: it squashes on impact and
 * settles back (scaleX up, scaleY down, then a small overshoot). Things that
 * leave wind up first (the dealt card pulls back before it is thrown). One
 * object never swaps for another: the selection ring, the set's ring and
 * the pip slide between places, the next card rises from the pile, the
 * lesson card flies from where it was dropped. Springs stay under 0.45
 * bounce; reduced motion shows every end state at once.
 *
 * Content is the app's own (lib/drills.ts, lib/lessons.ts, lib/profile.ts),
 * shortened. Each tile plays once as the grid scrolls in, 110ms apart.
 * Styles: globals.css, "Practice bento".
 */

const EASE = [0.22, 1, 0.36, 1] as const;
const FALL = [0.5, 0, 0.75, 0] as const; // gravity: slow out of rest, fast into impact
const LEAD = 0.25;
const STEP = 0.11;
// A landing: squash on impact, a little stretch on the rebound, then rest
const LAND = { scaleX: [1, 1.14, 0.97, 1], scaleY: [1, 0.84, 1.04, 1] };
const LAND_T = { duration: 0.42, times: [0, 0.3, 0.66, 1], ease: "easeOut" as const };
// A press: anticipation (shrink), then a pop past full size, then rest
const POP = { scale: [0, 1.28, 0.92, 1] };
const POP_T = { duration: 0.46, times: [0, 0.45, 0.75, 1], ease: "easeOut" as const };

export function PracticeBento() {
  const grid = useRef<HTMLDivElement>(null);
  const seen = useInView(grid, { once: true, amount: 0.25 });
  const reduced = useReducedMotion() ?? false;
  const go = seen || reduced;

  return (
    <section id="practice" className="fb pb scroll-mt-24">
      <div className="fb-inner">
        <header className="fb-head">
          <Label n="03">Between interviews</Label>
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

/** A number that counts up to its value, rather than appearing. */
function Count({ to, on, reduced, delay, suffix = "" }: { to: number; on: boolean; reduced: boolean; delay: number; suffix?: string }) {
  const v = useMotionValue(0);
  const text = useTransform(v, (n) => `${Math.round(n)}${suffix}`);
  useEffect(() => {
    const c = animate(v, on ? to : 0, reduced ? { duration: 0 } : { duration: on ? 0.8 : 0.2, ease: EASE, delay: on ? delay : 0 });
    return () => c.stop();
  }, [v, to, on, reduced, delay]);
  return <motion.span>{text}</motion.span>;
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
const PIP = 18; // a pip and its gap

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
  const press = reduced ? undefined : { scaleX: 1.04, scaleY: 0.9 };
  const pressT = { type: "spring", duration: 0.3, bounce: 0.45 } as const;

  return (
    <>
      <ol className="pb-set" aria-label="Today’s set">
        {SET.map((name, i) => {
          const state = i < at ? "done" : i === at ? "on" : "later";
          return (
            <li key={name} className="pb-set-row" data-state={state} aria-current={state === "on" ? "step" : undefined}>
              <motion.span
                className="pb-set-mark"
                aria-hidden
                initial={false}
                animate={state === "done" && !reduced ? { scale: [1, 0.78, 1.14, 1] } : { scale: 1 }}
                transition={{ duration: 0.42, times: [0, 0.3, 0.68, 1], ease: "easeOut" }}
              >
                {/* the current card's ring slides down the list as you deal */}
                {state === "on" && (
                  <motion.span
                    layoutId="pb-set-ring"
                    className="pb-set-ring"
                    transition={reduced ? { duration: 0 } : { type: "spring", duration: 0.5, bounce: 0.3 }}
                  />
                )}
                {state === "done" ? (
                  <svg viewBox="0 0 12 12" className="pb-set-tick">
                    <motion.path
                      d="M2.6 6.3 4.9 8.6 9.4 3.6"
                      initial={reduced ? false : { pathLength: 0 }}
                      animate={{ pathLength: 1 }}
                      transition={{ duration: 0.26, ease: EASE, delay: 0.14 }}
                    />
                  </svg>
                ) : (
                  i + 1
                )}
              </motion.span>
              <span className="pb-set-name">{name}</span>
            </li>
          );
        })}
      </ol>

      <div className="pb-deck">
        {/* the cards still to come, fanned behind; keyed by card, so the
            front one becomes the next top card and the rest step forward */}
        {Array.from({ length: left }, (_, i) => (
          <motion.span
            key={`u${at + 1 + i}`}
            className="pb-under"
            style={{ ["--n" as string]: i + 1 }}
            initial={reduced ? false : { opacity: 0 }}
            animate={{ opacity: 1 - (i + 1) * 0.18 }}
            transition={{ duration: 0.3, delay: at === 0 && !reduced ? 0.05 * i : 0 }}
            aria-hidden
          />
        ))}

        <AnimatePresence mode="popLayout" initial={false}>
          <motion.div
            key={at}
            className="pb-card"
            style={{ transformOrigin: "50% 0" }}
            // rises from the pile: it starts where the front card behind sat
            initial={reduced ? { opacity: 0 } : { y: -7, scale: 0.965 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            // thrown off: a short pull back, then away on an arc
            exit={
              reduced
                ? { opacity: 0, transition: { duration: 0.15 } }
                : {
                    zIndex: 3,
                    x: [0, -10, 300],
                    y: [0, 3, 70],
                    rotate: [0, -1.8, 15],
                    // stays solid: the tile's edge takes it, like a card off the table
                    opacity: [1, 1, 1, 0],
                    transition: {
                      duration: 0.5,
                      times: [0, 0.26, 1],
                      ease: ["easeOut", [0.45, 0, 0.8, 0.3]],
                      opacity: { duration: 0.5, times: [0, 0.26, 0.85, 1] },
                    },
                  }
            }
            transition={{ type: "spring", duration: 0.55, bounce: 0.32, delay: 0.06 }}
          >
            <div className="pb-card-head">
              <span className="pb-card-kind">{at === 0 ? "Drill" : at < 4 ? LATER[at - 1].kind : "Today"}</span>
              <span className="pb-card-min">{at === 0 ? "3 min" : at < 4 ? LATER[at - 1].min : "Done"}</span>
              <span className="pb-pips" aria-label={`Card ${Math.min(at + 1, 4)} of 4`}>
                {[0, 1, 2, 3].map((i) => (
                  <i key={i} data-done={i < at || undefined} />
                ))}
                {/* the red pip stretches as it travels to the next card */}
                {at < 4 && (
                  <motion.b
                    className="pb-pip-now"
                    initial={reduced || at === 0 ? false : { x: (at - 1) * PIP }}
                    animate={reduced || at === 0 ? { x: at * PIP } : { x: at * PIP, width: [14, 24, 14] }}
                    transition={{ x: { type: "spring", duration: 0.45, bounce: 0.25, delay: 0.12 }, width: { duration: 0.45, times: [0, 0.4, 1], delay: 0.12 } }}
                  />
                )}
              </span>
            </div>

            {at === 0 && (
              <>
                <p className="pb-card-q">{DRILL.q}</p>
                <div className="pb-options" role="radiogroup" aria-label="Your call">
                  {DRILL.options.map((o, i) => {
                    const on = choice === o.id;
                    return (
                      <motion.button
                        key={o.id}
                        type="button"
                        role="radio"
                        aria-checked={on}
                        className="pb-option"
                        data-on={on || undefined}
                        onClick={() => setPicked(o.id)}
                        whileTap={reduced ? undefined : { scaleX: 0.985, scaleY: 0.93 }}
                        transition={{ type: "spring", duration: 0.35, bounce: 0.5 }}
                      >
                        <span className="pb-option-bg">
                          <motion.span
                            className="pb-option-fill"
                            initial={false}
                            animate={{ scaleX: choice ? o.peers / 100 : 0 }}
                            transition={reduced ? { duration: 0 } : { type: "spring", duration: 0.8, bounce: 0.18, delay: choice ? 0.15 + i * 0.07 : 0 }}
                          />
                        </span>
                        {/* one ring for the whole group: it slides to the new call */}
                        {on && (
                          <motion.span
                            layoutId="pb-option-ring"
                            className="pb-option-ring"
                            transition={reduced ? { duration: 0 } : { type: "spring", duration: 0.45, bounce: 0.28 }}
                          />
                        )}
                        <span className="pb-radio">
                          <motion.i
                            initial={false}
                            animate={on ? (reduced ? { scale: 1 } : POP) : { scale: 0 }}
                            transition={on ? POP_T : { duration: 0.15 }}
                          />
                        </span>
                        <span className="pb-option-label">{o.label}</span>
                        <motion.span
                          className="pb-option-pct"
                          initial={false}
                          animate={{ opacity: choice ? 1 : 0, x: choice ? 0 : -4 }}
                          transition={{ duration: 0.3, ease: EASE, delay: choice && !reduced ? 0.3 + i * 0.07 : 0 }}
                        >
                          <Count to={o.peers} on={!!choice} reduced={reduced} delay={0.3 + i * 0.07} suffix="%" />
                        </motion.span>
                      </motion.button>
                    );
                  })}
                </div>
                <div className="pb-card-foot">
                  <AnimatePresence mode="popLayout" initial={false}>
                    <motion.span
                      key={mine?.id ?? "none"}
                      className="pb-card-note"
                      initial={reduced ? false : { opacity: 0, y: 5, filter: "blur(2px)" }}
                      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                      exit={{ opacity: 0, y: -5, filter: "blur(2px)", transition: { duration: 0.14 } }}
                      transition={{ duration: 0.3, ease: EASE, delay: reduced ? 0 : 0.12 }}
                    >
                      {mine ? `You and ${mine.peers}% of designers made this call.` : "Make your call."}
                    </motion.span>
                  </AnimatePresence>
                  <motion.button
                    type="button"
                    className="pb-next"
                    onClick={deal}
                    disabled={!choice}
                    whileTap={choice ? press : undefined}
                    transition={{ ...pressT, y: { duration: 0.42, times: [0, 0.4, 1], ease: "easeOut", delay: 0.5 } }}
                    // wakes once a call is made: a small hop, to say it is ready
                    animate={choice && !reduced ? { y: [0, -3, 0] } : { y: 0 }}
                  >
                    Next card
                    <ArrowRight size={14} strokeWidth={2.25} aria-hidden />
                  </motion.button>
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
                  <span className="pb-card-note">{left === 0 ? "Last one today" : `${left} left today`}</span>
                  <motion.button type="button" className="pb-next" onClick={deal} whileTap={press} transition={pressT}>
                    {at === 3 ? "Finish the set" : "Next card"}
                    <ArrowRight size={14} strokeWidth={2.25} aria-hidden />
                  </motion.button>
                </div>
              </>
            )}

            {at === 4 && (
              <div className="pb-card-done">
                <Burst reduced={reduced} />
                <p className="pb-card-title">That’s today’s set.</p>
                <p className="pb-card-note">Your profile has four new decisions.</p>
                <motion.button type="button" className="pb-next pb-next--quiet" onClick={restart} whileTap={press} transition={pressT}>
                  <RotateCcw size={13} strokeWidth={2.25} aria-hidden />
                  Deal again
                </motion.button>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </>
  );
}

// The set done: the check lands with a squash, a ring spreads, a few flecks fly
const FLECKS = ["#e5484d", "#2f6fe4", "#e2a33a", "#3f8a5f", "#e5484d", "#2f6fe4", "#e2a33a", "#3f8a5f"];

function Burst({ reduced }: { reduced: boolean }) {
  return (
    <span className="pb-done">
      {!reduced && (
        <>
          <motion.i
            className="pb-done-ring"
            initial={{ scale: 0.6, opacity: 0.5 }}
            animate={{ scale: 2.1, opacity: 0 }}
            transition={{ duration: 0.7, ease: EASE, delay: 0.32 }}
          />
          {FLECKS.map((c, i) => {
            const a = (i / FLECKS.length) * Math.PI * 2 - Math.PI / 2 + (i % 2 ? 0.2 : 0);
            const r = i % 2 ? 30 : 38;
            return (
              <motion.i
                key={i}
                className="pb-fleck"
                style={{ background: c }}
                initial={{ x: 0, y: 0, scale: 0 }}
                animate={{ x: Math.cos(a) * r, y: Math.sin(a) * r, scale: [0, 1, 0] }}
                transition={{ duration: 0.62, ease: EASE, delay: 0.32, scale: { duration: 0.62, times: [0, 0.3, 1], delay: 0.32 } }}
              />
            );
          })}
        </>
      )}
      <motion.span
        className="pb-done-check"
        initial={reduced ? false : { y: -26, opacity: 0, scaleX: 1, scaleY: 1 }}
        animate={reduced ? { opacity: 1 } : { y: 0, opacity: 1, ...LAND }}
        transition={{
          y: { duration: 0.3, ease: FALL, delay: 0.08 },
          opacity: { duration: 0.1, delay: 0.08 },
          scaleX: { ...LAND_T, delay: 0.32 },
          scaleY: { ...LAND_T, delay: 0.32 },
        }}
        style={{ transformOrigin: "50% 100%" }}
      >
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden>
          <motion.path
            d="M5.5 12.5 10 17 18.5 7.5"
            initial={reduced ? false : { pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.3, ease: EASE, delay: 0.42 }}
          />
        </svg>
      </motion.span>
    </span>
  );
}

/* ---------------- Streak (stat): sixteen weeks of practice ---------------- */

// Sixteen weeks, Monday first, a column a week; the last column ends today
// (a Thursday). Each day is how much of the set you did: 0 none, 1 a drill,
// 2 two, 3 the full set. The current streak is the last 11 days plus today,
// one of them kept by a freeze; an older run of 18 is the best so far.
const COLS = 16;
const NOW = (COLS - 1) * 7 + 3; // today's index
const FROZEN = NOW - 5;
const hash = (i: number) => (Math.imul(i + 7, 2654435761) >>> 0) / 4294967296;
type Day = { i: number; ago: number; level: 0 | 1 | 2 | 3; frozen?: boolean };
const HEAT: Day[] = Array.from({ length: NOW + 1 }, (_, i) => {
  const ago = NOW - i;
  const h = hash(i);
  if (ago === 0) return { i, ago, level: 0 };
  if (i === FROZEN) return { i, ago, level: 0, frozen: true };
  if (ago <= 11 || (ago >= 60 && ago <= 77)) return { i, ago, level: (h < 0.3 ? 1 : h < 0.62 ? 2 : 3) as Day["level"] };
  if (ago === 12 || ago === 59 || ago === 78) return { i, ago, level: 0 };
  // further back: patchier, and thinner the further back it goes
  const odds = ago > 85 ? 0.52 : 0.38;
  return { i, ago, level: (h < odds ? 0 : h < odds + 0.2 ? 1 : h < odds + 0.4 ? 2 : 3) as Day["level"] };
});
const WHAT = ["Missed", "1 drill", "2 drills", "The full set"];
const when = (ago: number) => (ago === 0 ? "Today" : ago === 1 ? "Yesterday" : `${ago} days ago`);
const ROW_LABELS = ["M", "", "W", "", "F", "", ""];

function Streak({ go, reduced, delay }: Beat) {
  const auto = useAt(go, reduced, delay + 1.25);
  const [mine, setMine] = useState<boolean | null>(null);
  const today = mine ?? auto;
  const days = today ? 12 : 11;
  const [taps, setTaps] = useState(0); // replays the ripple
  const [hover, setHover] = useState<number | null>(null);
  const tip = hover === null ? null : HEAT[hover];

  const checkIn = () => {
    setMine(!today);
    setTaps((t) => t + 1);
  };

  return (
    <article className="fb-tile pb-tile--streak" data-lit={today || undefined}>
      <div className="pb-streak">
        <div className="pb-streak-top">
          <p className="pb-streak-lead">Current streak</p>
          <p className="pb-streak-best">
            Best <b>18</b>
          </p>
        </div>
        <p className="pb-streak-num" aria-live="polite" aria-label={`${days} days`}>
          <span className="pb-streak-digits" aria-hidden>
            <AnimatePresence mode="popLayout" initial={false}>
              {/* the new number drops in and lands: squash, then settle */}
              <motion.span
                key={days}
                style={{ transformOrigin: "50% 100%" }}
                initial={reduced ? false : { y: today ? "-95%" : "95%", opacity: 0, scaleY: 1.18, scaleX: 0.94 }}
                animate={{ y: "0%", opacity: 1, scaleY: [1.18, 0.86, 1.03, 1], scaleX: [0.94, 1.08, 0.99, 1] }}
                exit={{ y: today ? "90%" : "-90%", opacity: 0, transition: { duration: 0.22, ease: [0.5, 0, 0.75, 0] } }}
                transition={
                  reduced
                    ? { duration: 0 }
                    : {
                        y: { duration: 0.3, ease: today ? FALL : EASE },
                        opacity: { duration: 0.12 },
                        scaleY: { duration: 0.56, times: [0, 0.54, 0.8, 1] },
                        scaleX: { duration: 0.56, times: [0, 0.54, 0.8, 1] },
                      }
                }
              >
                {days}
              </motion.span>
            </AnimatePresence>
          </span>
          <span className="pb-streak-unit">days</span>
        </p>

        <div className="pb-heat">
          <div className="pb-heat-rows" aria-hidden>
            {ROW_LABELS.map((d, r) => (
              <span key={r}>{d}</span>
            ))}
          </div>
          <div className="pb-heat-grid" style={{ ["--cols" as string]: COLS }} onPointerLeave={() => setHover(null)}>
            {HEAT.map((d) => {
              const col = Math.floor(d.i / 7);
              // the weeks sweep in left to right, each column top to bottom
              const enter = { type: "spring", duration: 0.4, bounce: 0.3, delay: reduced ? 0 : delay + col * 0.03 + (d.i % 7) * 0.012 } as const;
              const cell = {
                className: "pb-heat-day",
                "data-level": d.level,
                "data-frozen": d.frozen || undefined,
                "data-hot": hover === d.i || undefined,
                onPointerEnter: () => setHover(d.i),
                initial: reduced ? false : { opacity: 0, scale: 0.3 },
              } as const;

              if (d.ago > 0)
                return (
                  <motion.span key={d.i} {...cell} aria-hidden animate={go ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.3 }} transition={enter} />
                );

              // Today: a button. Checking in winds up (a dip), then pops past size
              return (
                <motion.button
                  key={d.i}
                  type="button"
                  {...cell}
                  data-today
                  data-level={today ? 3 : 0}
                  aria-pressed={today}
                  aria-label={today ? "Today, checked in" : "Check in for today"}
                  onClick={checkIn}
                  animate={go ? { opacity: 1, scale: today && !reduced ? [1, 0.7, 1.3, 0.94, 1] : 1 } : { opacity: 0, scale: 0.3 }}
                  transition={today && go ? { duration: 0.5, times: [0, 0.22, 0.55, 0.8, 1], ease: "easeOut", opacity: enter } : enter}
                  whileTap={reduced ? undefined : { scale: 0.8 }}
                >
                  {!reduced && today && (
                    <motion.b
                      key={taps}
                      className="pb-heat-ripple"
                      initial={{ scale: 1, opacity: 0.6 }}
                      animate={{ scale: 2.8, opacity: 0 }}
                      transition={{ duration: 0.7, ease: EASE, delay: 0.12 }}
                    />
                  )}
                </motion.button>
              );
            })}

            {/* one tooltip, which travels from day to day */}
            <AnimatePresence>
              {tip && (
                <motion.span
                  key="tip"
                  className="pb-tip pb-heat-tip"
                  data-edge={Math.floor(tip.i / 7) > COLS - 5 ? "end" : Math.floor(tip.i / 7) < 4 ? "start" : undefined}
                  initial={{ opacity: 0, scale: 0.9, left: `${((Math.floor(tip.i / 7) + 0.5) / COLS) * 100}%`, top: `${((tip.i % 7) / 7) * 100}%` }}
                  animate={{ opacity: 1, scale: 1, left: `${((Math.floor(tip.i / 7) + 0.5) / COLS) * 100}%`, top: `${((tip.i % 7) / 7) * 100}%` }}
                  exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.1 } }}
                  transition={
                    reduced
                      ? { duration: 0 }
                      : { left: { type: "spring", stiffness: 560, damping: 40 }, top: { type: "spring", stiffness: 560, damping: 40 }, default: { duration: 0.16, ease: EASE } }
                  }
                  style={{ transformOrigin: "50% 100%" }}
                >
                  <b>{when(tip.ago)}</b> · {tip.frozen ? "Freeze used" : tip.ago === 0 ? (today ? "The full set" : "Not yet") : WHAT[tip.level]}
                </motion.span>
              )}
            </AnimatePresence>
          </div>
        </div>

        <div className="pb-freeze">
          <p className="pb-streak-label">Miss a day and a freeze covers it.</p>
          <span className="pb-freeze-tokens" role="img" aria-label="Two freezes left, one used">
            {[0, 1, 2].map((k) => (
              <motion.span
                key={k}
                className="pb-freeze-token"
                data-used={k === 0 || undefined}
                data-hot={(k === 0 && tip?.frozen) || undefined}
                initial={reduced ? false : { opacity: 0, y: 6 }}
                animate={go ? { opacity: 1, y: 0 } : { opacity: 0, y: 6 }}
                transition={{ type: "spring", duration: 0.45, bounce: 0.4, delay: reduced ? 0 : delay + 0.9 + k * 0.07 }}
              >
                <Snowflake size={11} strokeWidth={2.4} />
              </motion.span>
            ))}
          </span>
        </div>
      </div>
    </article>
  );
}

/* ---------------- Lesson: sort a card into a tray ---------------- */

type TrayKey = "easy" | "hard";

/** The tray under a point on screen, if any */
function trayAt(x: number, y: number): TrayKey | null {
  for (const el of document.elementsFromPoint(x, y)) {
    // the dragged card sits inside its old tray: look past it
    if (el.closest(".pb-chip--new")) continue;
    const k = (el as HTMLElement).closest?.<HTMLElement>(".pb-tray")?.dataset.k;
    if (k === "easy" || k === "hard") return k;
  }
  return null;
}

function Sort({ go, reduced, delay }: Beat) {
  const [scope, animateIn] = useAnimate<HTMLDivElement>();
  const [where, setWhere] = useState<TrayKey | null>(null);
  const [hot, setHot] = useState<TrayKey | null>(null);
  const from = useRef<DOMRect | null>(null); // where the card was, for its flight
  const card = useRef<HTMLSpanElement | null>(null);
  const touched = useRef(false);
  const right = where === "hard";

  const put = (k: TrayKey) => {
    setHot(null);
    if (k === where) return;
    from.current = card.current?.getBoundingClientRect() ?? null;
    setWhere(k);
    if (reduced) return;
    // the tray takes the weight as the card lands; the wrong one shakes its head
    const tray = `[data-k="${k}"]`;
    animateIn(tray, { scaleY: [1, 0.965, 1.012, 1], scaleX: [1, 1.012, 0.996, 1] }, { duration: 0.42, delay: 0.26, ease: "easeOut" });
    if (k === "easy") animateIn(tray, { x: [0, -6, 5, -3, 2, 0] }, { duration: 0.42, delay: 0.62, ease: "easeInOut" });
  };

  // The tile's own beat: with no one touching it, the card sorts itself
  useEffect(() => {
    if (!go) return;
    const t = window.setTimeout(() => {
      if (touched.current) return;
      from.current = card.current?.getBoundingClientRect() ?? null;
      setWhere((w) => w ?? "hard");
    }, reduced ? 0 : (delay + 0.9) * 1000);
    return () => clearTimeout(t);
  }, [go, reduced, delay]);

  const onPick = (k: TrayKey) => {
    touched.current = true;
    put(k);
  };

  const theCard = (
    <SortCard
      key={where ?? "hand"}
      fromRef={from}
      cardRef={card}
      reduced={reduced}
      onGrab={() => (touched.current = true)}
      onMove={(x, y) => setHot(trayAt(x, y))}
      onDrop={(x, y) => {
        const k = trayAt(x, y);
        setHot(null);
        if (k) put(k);
      }}
    />
  );

  return (
    <div ref={scope} className="pb-sort">
      {/* the slot above the trays: the card in hand, then why */}
      <div className="pb-sort-hand" aria-live="polite">
        {!where && theCard}
        <AnimatePresence initial={false}>
          {where && (
            <motion.p
              key={where}
              className="pb-sort-why"
              data-right={right || undefined}
              initial={reduced ? false : { opacity: 0, y: 6, filter: "blur(2px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              exit={{ opacity: 0, y: -6, filter: "blur(2px)", transition: { duration: 0.15 } }}
              transition={{ duration: 0.32, ease: EASE, delay: reduced ? 0 : 0.42 }}
            >
              <motion.b
                style={{ display: "inline-block", transformOrigin: "0 70%" }}
                initial={reduced ? false : { scale: 0.6 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", duration: 0.45, bounce: 0.45, delay: reduced ? 0 : 0.46 }}
              >
                {right ? "Right." : "Not quite."}
              </motion.b>{" "}
              Everything is built on it, so it costs the most to change later.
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
            data-k={k}
            data-on={where === k || undefined}
            data-hot={hot === k || undefined}
            aria-pressed={where === k}
            onClick={() => onPick(k)}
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
            {where === k && theCard}
          </button>
        ))}
      </div>
    </div>
  );
}

type SortCardProps = {
  fromRef: RefObject<DOMRect | null>;
  cardRef: RefObject<HTMLSpanElement | null>;
  reduced: boolean;
  onGrab: () => void;
  onMove: (x: number, y: number) => void;
  onDrop: (x: number, y: number) => void;
};

/**
 * The card being sorted. Mounted fresh in each place it goes; on mount it
 * flies in from where it last was, on an arc, and lands with a squash. When
 * dragged it lifts, and leans into the way it is moving.
 */
function SortCard({ fromRef, cardRef, reduced, onGrab, onMove, onDrop }: SortCardProps) {
  const [scope, animateCard] = useAnimate<HTMLSpanElement>();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const lean = useLean(x, reduced);

  useLayoutEffect(() => {
    const el = scope.current;
    cardRef.current = el;
    const f = fromRef.current;
    fromRef.current = null;
    if (!f || reduced) return;
    const own = el.getBoundingClientRect();
    x.set(f.left - own.left);
    y.set(f.top - own.top);
    // x and y on different springs, so the flight is an arc, not a slide
    animate(x, 0, { type: "spring", duration: 0.48, bounce: 0.12 });
    animate(y, 0, { type: "spring", duration: 0.56, bounce: 0.22 });
    animateCard(el, LAND, { ...LAND_T, delay: 0.24 });
  }, [scope, cardRef, fromRef, reduced, x, y, animateCard]);

  const point = (e: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) =>
    "clientX" in e ? [e.clientX, e.clientY] : [info.point.x - window.scrollX, info.point.y - window.scrollY];

  return (
    <motion.span
      ref={scope}
      className="pb-chip pb-chip--new"
      style={{ x, y, rotate: lean }}
      drag={!reduced}
      dragSnapToOrigin
      dragElastic={1}
      dragTransition={{ bounceStiffness: 520, bounceDamping: 24 }}
      whileDrag={{ scale: 1.07, boxShadow: "0 0 0 1.5px #111, 0 18px 30px -12px rgba(17,17,17,0.4)" }}
      whileHover={reduced ? undefined : { y: -2 }}
      onDragStart={onGrab}
      onDrag={(e, info) => onMove(...(point(e, info) as [number, number]))}
      onDragEnd={(e, info) => onDrop(...(point(e, info) as [number, number]))}
    >
      The core data model
    </motion.span>
  );
}

/** A tilt that follows horizontal speed: a dragged thing leans into its motion */
function useLean(x: MotionValue<number>, reduced: boolean) {
  const vx = useVelocity(x);
  const tilt = useTransform(vx, [-1200, 0, 1200], reduced ? [0, 0, 0] : [-10, 0, 10], { clamp: true });
  return useSpring(tilt, { stiffness: 420, damping: 28 });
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
// When each week's row lands, and when the averages follow
const ROW_AT = (w: number) => w * 0.16;
const AVG_AT = 0.95;

function Profile({ go, reduced, delay }: Beat) {
  const on = useAt(go, reduced, delay + 0.2);
  const [hover, setHover] = useState<string | null>(null);
  const tip = DOTS.find((d) => d.id === hover);
  const last = ROWS - 1;
  const youAt = AVG_AT + last * 0.2;

  return (
    <div className="pb-profile">
      <p className="pb-profile-quote">
        You tend to trade{" "}
        <Mark kind="give" on={on} reduced={reduced} delay={youAt + 0.35}>
          control
        </Mark>{" "}
        for{" "}
        <Mark kind="opt" on={on} reduced={reduced} delay={youAt + 0.6}>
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

        <div className="pb-plot" data-hovering={hover ? "" : undefined} onPointerLeave={() => setHover(null)}>
          {WEEKS.map((wk, w) => (
            <span key={wk.label} className="pb-track" style={{ top: `${rowY(w)}%` }} aria-hidden />
          ))}
          <span className="pb-even" aria-hidden />

          {/* the weekly average, joined week to week, drawn down as each lands */}
          <motion.svg
            className="pb-trend"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            aria-hidden
            initial={reduced ? false : { clipPath: "inset(0 0 100% 0)" }}
            animate={{ clipPath: on ? "inset(0 0 0% 0)" : "inset(0 0 100% 0)" }}
            transition={{ duration: reduced ? 0 : last * 0.2 + 0.1, ease: "linear", delay: reduced ? 0 : AVG_AT + 0.05 }}
          >
            <polyline points={TREND} fill="none" stroke="#111" strokeWidth={1.5} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
          </motion.svg>

          {/* each call drops onto its week and lands with a squash */}
          {DOTS.map((d) => {
            const at = ROW_AT(d.w) + d.k * 0.045;
            return (
              <motion.span
                key={d.id}
                className="pb-dot"
                data-side={d.side}
                data-hot={hover === d.id || undefined}
                style={{ left: `${d.x}%`, top: `${rowY(d.w)}%`, transformOrigin: "50% 100%" }}
                onPointerEnter={() => setHover(d.id)}
                initial={reduced ? false : { opacity: 0, y: -18, scaleX: 0.82, scaleY: 1.22 }}
                animate={on ? { opacity: 1, y: 0, scaleX: [0.82, 1.32, 0.94, 1], scaleY: [1.22, 0.68, 1.06, 1] } : { opacity: 0, y: -18 }}
                transition={
                  reduced
                    ? { duration: 0 }
                    : {
                        y: { duration: 0.28, ease: FALL, delay: at },
                        opacity: { duration: 0.08, delay: at },
                        scaleX: { duration: 0.5, times: [0, 0.56, 0.8, 1], delay: at },
                        scaleY: { duration: 0.5, times: [0, 0.56, 0.8, 1], delay: at },
                      }
                }
              />
            );
          })}

          {MEANS.map((x, w) => {
            const at = AVG_AT + w * 0.2;
            const now = w === last;
            return (
              <motion.span
                key={w}
                className="pb-avg"
                data-now={now || undefined}
                style={{ left: `${x}%`, top: `${rowY(w)}%` }}
                initial={reduced ? false : { opacity: 0, scale: 0 }}
                animate={on ? { opacity: 1, ...(reduced ? { scale: 1 } : POP) } : { opacity: 0, scale: 0 }}
                transition={reduced ? { duration: 0 } : { ...POP_T, delay: at, opacity: { duration: 0.05, delay: at } }}
              >
                {now && !reduced && (
                  <motion.i
                    className="pb-avg-ripple"
                    initial={{ scale: 1, opacity: 0 }}
                    animate={on ? { scale: [1, 2.6], opacity: [0.45, 0] } : {}}
                    transition={{ duration: 0.8, ease: EASE, delay: at + 0.18 }}
                  />
                )}
                {now && (
                  <motion.span
                    className="pb-avg-label"
                    initial={reduced ? false : { opacity: 0, y: 6, scale: 0.8 }}
                    animate={on ? { opacity: 1, y: 0, scale: 1 } : { opacity: 0, y: 6, scale: 0.8 }}
                    transition={{ type: "spring", duration: 0.45, bounce: 0.45, delay: reduced ? 0 : at + 0.22 }}
                    style={{ transformOrigin: "50% 100%" }}
                  >
                    You
                  </motion.span>
                )}
              </motion.span>
            );
          })}

          {/* one tooltip, which travels from dot to dot rather than blinking */}
          <AnimatePresence>
            {tip && (
              <motion.span
                key="tip"
                className="pb-tip"
                data-edge={tip.x > 70 ? "end" : tip.x < 22 ? "start" : undefined}
                initial={{ opacity: 0, scale: 0.9, left: `${tip.x}%`, top: `${rowY(tip.w)}%` }}
                animate={{ opacity: 1, scale: 1, left: `${tip.x}%`, top: `${rowY(tip.w)}%` }}
                exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.1 } }}
                transition={
                  reduced
                    ? { duration: 0 }
                    : { left: { type: "spring", stiffness: 520, damping: 38 }, top: { type: "spring", stiffness: 520, damping: 38 }, default: { duration: 0.16, ease: EASE } }
                }
                style={{ transformOrigin: "50% 100%" }}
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
