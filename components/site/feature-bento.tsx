"use client";

import Link from "next/link";
import { AnimatePresence, motion, useInView, useReducedMotion } from "motion/react";
import { ArrowRight, Mic } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";

/**
 * The feature bento, right under the hero: the product as five objects,
 * not five copies of one card. Each tile holds one thing you could pick up,
 * and its copy sits at the foot, as page type.
 *
 *   Tile         Span    The object                         Moves                                   You can
 *   Interviewer  2 × 1   a thread, floating, no window      a spoken question turns to text,         replay it from the mic
 *                                                           the answer streams
 *   Sketch       1 × 1   a taped sheet, a photo behind it   the marker draws a phone screen          hover: the sheets fan
 *   Critique     2 × 1   the rubric as a radar              the shape grows, the dent gets circled   compare with a senior
 *   Clock        1 × 1   the one tinted tile                ticks down while in view                 start a round
 *   Levels       1 × 2   four steps, Junior to Lead         the selection climbs to Senior           hover or tap a step
 *
 * Desktop reads chat, sketch and the stairs, then critique and the clock.
 * Each tile plays its beat once as the grid scrolls in, 110ms after
 * the one before. Reduced motion shows every finished state. Styles:
 * globals.css, "Feature bento".
 */

const EASE = [0.22, 1, 0.36, 1] as const;
const MARKER = [0.65, 0, 0.35, 1] as const;
const LEAD = 0.25; // s, after the grid is in view
const STEP = 0.11; // s, between tiles

export function FeatureBento() {
  const grid = useRef<HTMLDivElement>(null);
  const seen = useInView(grid, { once: true, amount: 0.25 });
  const reduced = useReducedMotion() ?? false;
  // Reduced motion: every tile shows its finished state, nothing plays.
  const go = seen || reduced;

  return (
    <section id="features" className="fb scroll-mt-24">
      <div className="fb-inner">
        <header className="fb-head">
          <h2 className="fb-title">The whole round, not just the drawing.</h2>
          <p className="fb-lead">Ask, sketch and explain under real pressure. Then see how your thinking held up.</p>
        </header>

        <div ref={grid} className="fb-grid">
          <Tile area="chat" title="Ask before you draw." text="The interviewer answers from the brief. Type your question, or just say it.">
            <Interviewer go={go} reduced={reduced} delay={LEAD} />
          </Tile>
          <Tile area="sketch" title="Sketch it your way." text="On the canvas, or on paper with a photo.">
            <Sketch go={go} reduced={reduced} delay={LEAD + STEP} />
          </Tile>
          <Tile area="levels" title="See how every level answers." text="Junior to Lead, on the brief you just did.">
            <Levels go={go} reduced={reduced} delay={LEAD + STEP * 2} />
          </Tile>
          <Tile area="crit" title="Critique on your reasoning." text="Five criteria from the rubric, and the one thing to fix first. Never your pixels.">
            <Critique go={go} reduced={reduced} delay={LEAD + STEP * 3} />
          </Tile>
          <ClockTile go={go} reduced={reduced} delay={LEAD + STEP * 4} />
        </div>
      </div>
    </section>
  );
}

function Tile({ area, title, text, children }: { area: string; title: string; text: string; children: ReactNode }) {
  return (
    <article className={`fb-tile fb-tile--${area}`}>
      <div className="fb-pic">{children}</div>
      <div className="fb-foot">
        <h3 className="fb-name">{title}</h3>
        <p className="fb-desc">{text}</p>
      </div>
    </article>
  );
}

type Beat = { go: boolean; reduced: boolean; delay: number };

/**
 * Runs a list of [seconds, step] once `go` turns on, and again from `start`
 * each time `run` changes. With reduced motion it jumps to the last step.
 */
function useSteps<T>(go: boolean, reduced: boolean, delay: number, start: T, steps: [number, T][], run = 0) {
  const last = steps[steps.length - 1][1];
  const [step, setStep] = useState<T>(reduced ? last : start);
  useEffect(() => {
    if (!go) return;
    const timers: number[] = [];
    if (reduced) {
      timers.push(window.setTimeout(() => setStep(last), 0));
    } else {
      if (run) timers.push(window.setTimeout(() => setStep(start), 0));
      for (const [at, s] of steps) timers.push(window.setTimeout(() => setStep(s), (delay + at) * 1000));
    }
    return () => timers.forEach(clearTimeout);
    // steps is a literal per call site, stable in meaning
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [go, reduced, delay, run]);
  return step;
}

/* ---------------- Interviewer ---------------- */

const QUESTION = "Who usually pays the bill?";
const ANSWER = "The organizer pays upfront, then chases everyone. A week later, about a third is still unpaid.";
const WORDS = ANSWER.split(" ");

type ChatStep = "idle" | "voice" | "heard" | "typing" | "answer";
const CHAT: [number, ChatStep][] = [
  [0, "voice"],
  [1.5, "heard"],
  [2.05, "typing"],
  [2.9, "answer"],
];

function Interviewer({ go, reduced, delay }: Beat) {
  const [run, setRun] = useState(0);
  // A replay waits for the last exchange to leave before asking again
  const step = useSteps<ChatStep>(go, reduced, run ? 0.4 : delay, "idle", CHAT, run);
  const [shown, setShown] = useState(reduced ? WORDS.length : 0);

  // The answer streams a word at a time, the card growing with it.
  useEffect(() => {
    if (step !== "answer") {
      if (step === "typing") {
        const t = window.setTimeout(() => setShown(0), 0);
        return () => clearTimeout(t);
      }
      return;
    }
    if (reduced) {
      const t = window.setTimeout(() => setShown(WORDS.length), 0);
      return () => clearTimeout(t);
    }
    let n = 0;
    const id = window.setInterval(() => {
      n += 1;
      setShown(n);
      if (n >= WORDS.length) clearInterval(id);
    }, 45);
    return () => clearInterval(id);
  }, [step, reduced]);

  const asked = step !== "idle";
  const heard = step === "heard" || step === "typing" || step === "answer";
  const replying = step === "typing" || step === "answer";
  const done = step === "answer" && shown >= WORDS.length;
  const leave = reduced ? { opacity: 0 } : { opacity: 0, y: -8, filter: "blur(4px)", transition: { duration: 0.22, ease: EASE } };

  return (
    <div className="fb-chat">
      <div className="fb-thread" aria-hidden>
        <AnimatePresence initial={false}>
          {asked && (
            <motion.div
              key={`q${run}`}
              layout="position"
              className="fb-bubble fb-bubble--me"
              initial={{ opacity: 0, y: 10, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={leave}
              transition={{ type: "spring", duration: 0.5, bounce: 0.2 }}
              style={{ originX: 1, originY: 1 }}
            >
              <motion.span layout className="fb-bubble-in" transition={{ type: "spring", duration: 0.42, bounce: 0.1 }}>
                <AnimatePresence mode="popLayout" initial={false}>
                  {heard ? (
                    <motion.span
                      key="text"
                      initial={{ opacity: 0, filter: "blur(4px)" }}
                      animate={{ opacity: 1, filter: "blur(0px)" }}
                      transition={{ duration: 0.3, ease: EASE }}
                    >
                      {QUESTION}
                    </motion.span>
                  ) : (
                    <motion.span key="wave" className="fb-wave" exit={{ opacity: 0, filter: "blur(3px)" }} transition={{ duration: 0.15 }}>
                      {WAVE.map((h, i) => (
                        <motion.i
                          key={i}
                          animate={reduced ? undefined : { scaleY: [h, h * 0.35 + 0.2, h] }}
                          transition={{ duration: 0.5 + (i % 3) * 0.12, repeat: Infinity, ease: "easeInOut", delay: i * 0.04 }}
                          style={{ scaleY: h }}
                        />
                      ))}
                    </motion.span>
                  )}
                </AnimatePresence>
              </motion.span>
            </motion.div>
          )}

          {replying && (
            <motion.div
              key={`a${run}`}
              layout="position"
              className="fb-reply"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={leave}
              transition={{ type: "spring", duration: 0.5, bounce: 0.15 }}
            >
              <span className="fb-who">
                <span className="fb-who-dot" />
                Interviewer
              </span>
              <motion.div layout className="fb-bubble fb-bubble--them" transition={{ type: "spring", duration: 0.4, bounce: 0 }}>
                {step === "typing" ? (
                  <span className="fb-dots">
                    {[0, 1, 2].map((i) => (
                      <motion.i key={i} animate={{ opacity: [0.3, 1, 0.3] }} transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.15 }} />
                    ))}
                  </span>
                ) : (
                  <span>
                    {WORDS.slice(0, shown).map((w, i) => (
                      <motion.span
                        key={i}
                        initial={reduced ? false : { opacity: 0, filter: "blur(3px)" }}
                        animate={{ opacity: 1, filter: "blur(0px)" }}
                        transition={{ duration: 0.25, ease: EASE }}
                      >
                        {w}{" "}
                      </motion.span>
                    ))}
                  </span>
                )}
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="fb-composer">
        <span className="fb-field" aria-hidden>
          Ask the interviewer
        </span>
        <button
          type="button"
          className="fb-mic"
          data-rec={step === "voice" || undefined}
          disabled={!done && !reduced}
          aria-label="Ask the question again"
          title="Ask again"
          onClick={() => setRun((r) => r + 1)}
        >
          <Mic size={15} strokeWidth={2.25} />
        </button>
      </div>
    </div>
  );
}

// A voice note's level, bar by bar (0 to 1)
const WAVE = [0.35, 0.6, 0.9, 0.55, 0.75, 1, 0.65, 0.4, 0.8, 0.95, 0.5, 0.7, 0.45, 0.3];

/* ---------------- Sketch ---------------- */

// A phone screen in marker, the way you'd draw it on paper: frame, title,
// three rows, a button. Then the red note an interviewer would add.
const INK_STROKES = [
  "M58 22 C57 90 58 190 59 262 C59 270 63 274 71 274 L171 273 C179 273 182 269 182 261 L181 30 C181 22 177 19 169 19 L70 19 C62 19 58 22 58 22",
  "M76 46 L132 45",
  "M77 78 C77 72 83 70 87 72 C92 75 90 83 84 84 C79 85 77 81 77 78 M98 76 L162 75 M98 84 L140 84",
  "M77 114 C77 108 83 106 87 108 C92 111 90 119 84 120 C79 121 77 117 77 114 M98 112 L156 111 M98 120 L130 120",
  "M77 150 C77 144 83 142 87 144 C92 147 90 155 84 156 C79 157 77 153 77 150 M98 148 L160 147 M98 156 L136 156",
  "M78 232 C78 226 81 224 87 224 L152 223 C158 223 162 226 162 232 C162 238 158 241 152 241 L87 241 C81 241 78 238 78 232",
];
const RED_STROKES = ["M244 196 C230 207 210 217 180 226", "M188 216 L179 227 L193 230"];

function Sketch({ go, reduced, delay }: Beat) {
  const draw = (at: number, dur: number) => ({
    initial: reduced ? false : { pathLength: 0, opacity: 0 },
    animate: go ? { pathLength: 1, opacity: 1 } : { pathLength: 0, opacity: 0 },
    transition: {
      pathLength: { duration: dur, ease: [0.45, 0, 0.25, 1] as const, delay: reduced ? 0 : delay + at },
      opacity: { duration: 0.01, delay: reduced ? 0 : delay + at },
    },
  });
  const redAt = 0.12 * INK_STROKES.length + 0.5;
  return (
    <div className="fb-desk" aria-hidden>
      {/* the same sketch, photographed: what you'd upload from paper */}
      <div className="fb-sheet fb-sheet--photo" />
      <div className="fb-sheet fb-sheet--top">
        <span className="fb-tape" />
        <svg viewBox="40 6 260 276" className="fb-sheet-art">
          <g fill="none" stroke="#1d1d1c" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
            {INK_STROKES.map((d, i) => (
              <motion.path key={i} d={d} {...draw(i * 0.12, i === 0 ? 0.7 : 0.35)} />
            ))}
          </g>
          <g fill="none" stroke="#e5484d" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
            {RED_STROKES.map((d, i) => (
              <motion.path key={i} d={d} {...draw(redAt + i * 0.3, 0.3)} />
            ))}
          </g>
        </svg>
        <motion.span
          className="fb-sheet-note v2-marker"
          initial={reduced ? false : { opacity: 0, y: 3 }}
          animate={go ? { opacity: 1, y: 0 } : { opacity: 0, y: 3 }}
          transition={{ duration: 0.3, ease: EASE, delay: reduced ? 0 : delay + redAt + 0.6 }}
        >
          who taps this?
        </motion.span>
      </div>
    </div>
  );
}

/* ---------------- Critique ---------------- */

// The rubric's five criteria (lib/rubric.ts), short enough to sit round a
// pentagon. You, and a senior's answer to the same brief, out of 5.
const AXES = [
  { label: "Communication", you: 4, senior: 4.5 },
  { label: "Framing", you: 4.2, senior: 4.6 },
  { label: "Tradeoffs", you: 1.8, senior: 4.4 },
  { label: "Feasibility", you: 3, senior: 4.1 },
  { label: "Priorities", you: 3.4, senior: 4.5 },
];
const WEAK = 2;
const UNIT = 14; // svg units per point
const at = (i: number, v: number) => {
  const a = ((i * 72 - 90) * Math.PI) / 180;
  return [Math.cos(a) * v * UNIT, Math.sin(a) * v * UNIT] as const;
};
const shape = (vals: number[]) => vals.map((v, i) => at(i, v).map((n) => n.toFixed(1)).join(",")).join(" ");
const YOU = shape(AXES.map((a) => a.you));
const SENIOR = shape(AXES.map((a) => a.senior));
const NONE = shape(AXES.map(() => 0.05));

function Critique({ go, reduced, delay }: Beat) {
  const [compare, setCompare] = useState(false);
  const circleAt = delay + 1.0;
  const [wx, wy] = at(WEAK, AXES[WEAK].you);
  const t = (s: number) => (reduced ? 0 : s);

  return (
    <div className="fb-crit" data-compare={compare || undefined}>
      <svg
        className="fb-radar"
        viewBox="-132 -92 264 178"
        role="img"
        aria-label="Critique scores: communication 4, framing 4, tradeoffs 2, feasibility 3, priorities 3. Tradeoffs is the one to fix first."
      >
        {[5, 4, 3, 2, 1].map((k) => (
          <polygon key={k} className="fb-radar-ring" points={shape(AXES.map(() => k))} />
        ))}
        {AXES.map((_, i) => {
          const [x, y] = at(i, 5);
          return <line key={i} className="fb-radar-spoke" x1={0} y1={0} x2={x} y2={y} />;
        })}

        <polygon className="fb-radar-senior" points={SENIOR} />
        <motion.polygon
          className="fb-radar-you"
          initial={reduced ? false : { points: NONE }}
          animate={{ points: go ? YOU : NONE }}
          transition={{ duration: 0.9, ease: EASE, delay: t(delay) }}
        />
        {AXES.map((a, i) => {
          const [x, y] = at(i, a.you);
          return (
            <motion.circle
              key={i}
              className="fb-radar-dot"
              data-weak={i === WEAK || undefined}
              cx={x}
              cy={y}
              r={2.6}
              initial={reduced ? false : { opacity: 0 }}
              animate={{ opacity: go ? 1 : 0 }}
              transition={{ duration: 0.25, delay: t(delay + 0.75 + i * 0.04) }}
            />
          );
        })}

        {AXES.map((a, i) => {
          const [x, y] = at(i, 5.75);
          const anchor = x > 6 ? "start" : x < -6 ? "end" : "middle";
          return (
            <text key={a.label} className="fb-radar-label" data-weak={i === WEAK || undefined} x={x} y={y} dy="0.35em" textAnchor={anchor}>
              {a.label}
            </text>
          );
        })}

        {/* the marker goes round the dent */}
        <g transform={`translate(${wx.toFixed(1)} ${wy.toFixed(1)})`}>
          <motion.path
            d="M-11 -9 C1 -16 16 -9 15 2 C14 13 0 16 -9 13 C-17 9 -16 -4 -9 -9 C-5 -12 1 -13 6 -12"
            fill="none"
            stroke="#e5484d"
            strokeWidth={1.8}
            strokeLinecap="round"
            initial={reduced ? false : { pathLength: 0, opacity: 0 }}
            animate={go ? { pathLength: 1, opacity: 1 } : { pathLength: 0, opacity: 0 }}
            transition={{ pathLength: { duration: 0.55, ease: MARKER, delay: t(circleAt) }, opacity: { duration: 0.01, delay: t(circleAt) } }}
          />
        </g>
      </svg>

      <motion.p
        className="fb-fix"
        initial={reduced ? false : { opacity: 0, y: 6, rotate: -3 }}
        animate={go ? { opacity: 1, y: 0, rotate: -2 } : { opacity: 0, y: 6, rotate: -3 }}
        transition={{ type: "spring", duration: 0.5, bounce: 0.25, delay: t(circleAt + 0.45) }}
      >
        <span className="fb-fix-head">Fix first</span>
        <span className="v2-marker fb-fix-line">Say what you gave up.</span>
      </motion.p>

      {/* A legend that is also the switch: Senior lights up when compared */}
      <button
        type="button"
        className="fb-compare"
        aria-pressed={compare}
        aria-label="Compare with a senior's answer"
        title={compare ? "Hide the senior's answer" : "Compare with a senior's answer"}
        onClick={() => setCompare((c) => !c)}
      >
        <span className="fb-compare-item">
          <span className="fb-compare-key fb-compare-key--you" aria-hidden />
          You
        </span>
        <span className="fb-compare-item fb-compare-item--senior">
          <span className="fb-compare-key fb-compare-key--senior" aria-hidden />
          Senior
        </span>
      </button>
    </div>
  );
}

/* ---------------- Clock (the one tinted tile) ---------------- */

const START = 30 * 60; // a 30-minute round

function ClockTile({ go, reduced, delay }: Beat) {
  const box = useRef<HTMLElement>(null);
  const visible = useInView(box, { amount: 0.4 });
  const [left, setLeft] = useState(START);
  const [armed, setArmed] = useState(false);

  useEffect(() => {
    if (!go || reduced) return;
    const t = window.setTimeout(() => setArmed(true), (delay + 0.5) * 1000);
    return () => clearTimeout(t);
  }, [go, reduced, delay]);

  // It only runs while you can see it.
  useEffect(() => {
    if (!armed || !visible) return;
    const id = window.setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(id);
  }, [armed, visible]);

  const mm = String(Math.floor(left / 60)).padStart(2, "0");
  const ss = String(left % 60).padStart(2, "0");

  return (
    <article ref={box} className="fb-tile fb-tile--clock">
      <div className="fb-clock">
        <p className="fb-clock-lead">
          <span className="fb-clock-live" data-on={armed || undefined} aria-hidden />
          Interview mode
        </p>
        <p className="fb-clock-time" aria-label={`${mm} minutes ${ss} seconds left`}>
          {[...mm].map((d, i) => (
            <Digit key={`m${i}`} d={d} reduced={reduced} />
          ))}
          <span className="fb-clock-colon">:</span>
          {[...ss].map((d, i) => (
            <Digit key={`s${i}`} d={d} reduced={reduced} />
          ))}
        </p>
        <p className="fb-clock-label">No pausing. No hints.</p>
        <Link href="/challenges" className="fb-clock-btn">
          Start a round
          <ArrowRight size={15} strokeWidth={2.25} aria-hidden />
        </Link>
      </div>
    </article>
  );
}

/** One digit, rolling down to the next as the clock counts down */
function Digit({ d, reduced }: { d: string; reduced: boolean }) {
  return (
    <span className="fb-digit" aria-hidden>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={d}
          initial={reduced ? false : { y: "-85%", opacity: 0, filter: "blur(2px)" }}
          animate={{ y: "0%", opacity: 1, filter: "blur(0px)" }}
          exit={reduced ? undefined : { y: "85%", opacity: 0, filter: "blur(2px)" }}
          transition={{ duration: 0.38, ease: EASE }}
        >
          {d}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

/* ---------------- Levels: a staircase ---------------- */

const LEVELS = [
  { level: "Junior", framing: "Let approvers select many reports and approve them at once." },
  { level: "Mid", framing: "Cut time on the 85% that are fine, and save attention for the 15% that aren’t." },
  { level: "Senior", framing: "The real fear is missing something, so the design has to make confidence cheap." },
  { level: "Lead", framing: "Treat approval as a control the company must defend, then make it fast inside that." },
] as const;

function Levels({ go, reduced, delay }: Beat) {
  // On arrival the selection climbs, a step at a time, and stops at Senior
  const auto = useSteps<number>(go, reduced, delay, 0, [
    [0.5, 1],
    [1.05, 2],
  ]);
  const [picked, setPicked] = useState<number | null>(null);
  const on = picked ?? auto;
  const current = LEVELS[on];

  return (
    <div className="fb-levels">
      <div className="fb-quote">
        <p className="fb-quote-brief">Approve expense reports in bulk</p>
        <div className="fb-quote-body" aria-live="polite">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.p
              key={current.level}
              initial={reduced ? { opacity: 0 } : { opacity: 0, y: 8, filter: "blur(4px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, y: -8, filter: "blur(4px)" }}
              transition={{ duration: 0.32, ease: EASE }}
            >
              <span className="fb-quote-who">{current.level}</span>
              {current.framing}
            </motion.p>
          </AnimatePresence>
        </div>
      </div>

      <div className="fb-stairs" role="group" aria-label="Level">
        {LEVELS.map((l, i) => (
          <button
            key={l.level}
            type="button"
            className="fb-step"
            style={{ ["--i" as string]: i }}
            aria-pressed={i === on}
            data-on={i === on || undefined}
            data-below={i < on || undefined}
            onPointerEnter={(e) => e.pointerType === "mouse" && setPicked(i)}
            onFocus={() => setPicked(i)}
            onClick={() => setPicked(i)}
          >
            {/* a marker cap that hops up the stairs with the selection */}
            {i === on && (
              <motion.span
                layoutId="fb-puck"
                className="fb-puck"
                aria-hidden
                transition={reduced ? { duration: 0 } : { type: "spring", duration: 0.5, bounce: 0.3 }}
              />
            )}
            <span className="fb-step-label">{l.level}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
