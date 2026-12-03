"use client";

import { AnimatePresence, motion, useInView, useReducedMotion } from "motion/react";
import { Mic } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";

/**
 * The feature bento, right under the hero: the product in five tiles.
 *
 *   Tile         Span   Kind        The one thing                         Moves
 *   Interviewer  2 × 1  Hero UI     a spoken question, answered           voice turns to text, the answer streams
 *   Clock        1 × 1  Statement   the interview clock, on the ink tile  it ticks down while in view
 *   Critique     1 × 1  Component   five reasoning scores                 bars fill, the weakest gets circled
 *   Sketch       1 × 1  Object      a paper sketch                        the marker draws it
 *   Levels       1 × 1  Component   one brief, framed Junior to Lead      the selection moves to Senior
 *
 * One panel with chrome in the whole grid (the interviewer's). Neighbours
 * differ in kind, across and down. Real words only where the story is; no
 * string or brief repeats from tile to tile. Each tile plays one beat once,
 * as the grid scrolls in, 110ms after the one before it in reading order.
 * Copy sits above each picture, as page type. Styles: globals.css, "Feature
 * bento".
 */

const EASE = [0.22, 1, 0.36, 1] as const;
const LEAD = 0.25; // s, after the grid is in view
const STEP = 0.11; // s, between tiles

export function FeatureBento() {
  const grid = useRef<HTMLDivElement>(null);
  const seen = useInView(grid, { once: true, amount: 0.3 });
  const reduced = useReducedMotion() ?? false;
  // Reduced motion: every tile shows its finished state, nothing plays.
  const go = seen || reduced;

  return (
    <section id="features" className="fb scroll-mt-24">
      <div className="fb-inner">
        <header className="fb-head">
          <h2 className="fb-title">The whole round, not just the drawing.</h2>
          <p className="fb-lead">
            Ask, sketch and explain under real pressure. Then see how your thinking held up.
          </p>
        </header>

        <div ref={grid} className="fb-grid">
          <Tile area="chat" title="Ask before you draw." text="The interviewer answers from the brief. Type your question, or just say it.">
            <Interviewer go={go} reduced={reduced} delay={LEAD} />
          </Tile>
          <ClockTile go={go} reduced={reduced} delay={LEAD + STEP} />
          <Tile area="critique" title="Critique on reasoning, not pixels." text="Five criteria, and the one thing to fix first.">
            <Critique go={go} reduced={reduced} delay={LEAD + STEP * 2} />
          </Tile>
          <Tile area="sketch" title="Sketch it your way." text="On the canvas, or on paper and upload a photo.">
            <Sketch go={go} reduced={reduced} delay={LEAD + STEP * 3} />
          </Tile>
          <Tile area="levels" live title="See how every level answers." text="Junior to Lead, once you submit.">
            <Levels go={go} reduced={reduced} delay={LEAD + STEP * 4} />
          </Tile>
        </div>
      </div>
    </section>
  );
}

function Tile({ area, title, text, live, children }: { area: string; title: string; text: string; live?: boolean; children: ReactNode }) {
  return (
    <article className={`fb-tile fb-tile--${area}`}>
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

/** Runs a list of [seconds, step] once `go` turns on; with reduced motion it jumps to the last step. */
function useSteps<T>(go: boolean, reduced: boolean, delay: number, start: T, steps: [number, T][]) {
  const [step, setStep] = useState<T>(reduced ? steps[steps.length - 1][1] : start);
  useEffect(() => {
    if (!go) return;
    if (reduced) {
      setStep(steps[steps.length - 1][1]);
      return;
    }
    const timers = steps.map(([at, s]) => window.setTimeout(() => setStep(s), (delay + at) * 1000));
    return () => timers.forEach(clearTimeout);
    // steps is a literal per call site, stable in meaning
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [go, reduced, delay]);
  return step;
}

/* ---------------- Interviewer (hero) ---------------- */

const QUESTION = "Who usually pays the bill?";
const ANSWER =
  "The organizer pays upfront, then chases everyone. A week later, about a third of the shared amount is still unpaid.";

type ChatStep = "idle" | "voice" | "heard" | "typing" | "answer";

function Interviewer({ go, reduced, delay }: Beat) {
  const step = useSteps<ChatStep>(go, reduced, delay, "idle", [
    [0, "voice"],
    [1.5, "heard"],
    [2.05, "typing"],
    [3.0, "answer"],
  ]);
  const words = ANSWER.split(" ");
  const [shown, setShown] = useState(reduced ? words.length : 0);

  // The answer streams a word at a time, the bubble growing with it.
  useEffect(() => {
    if (step !== "answer") return;
    if (reduced) {
      setShown(words.length);
      return;
    }
    let n = 0;
    const id = window.setInterval(() => {
      n += 1;
      setShown(n);
      if (n >= words.length) clearInterval(id);
    }, 42);
    return () => clearInterval(id);
  }, [step, reduced, words.length]);

  const asked = step !== "idle";
  const heard = step === "heard" || step === "typing" || step === "answer";
  const replying = step === "typing" || step === "answer";

  return (
    <div className="fb-chat">
      <div className="fb-chat-bar">
        <span className="fb-chat-title">Split the restaurant bill</span>
        <span className="fb-chat-stage">Clarify</span>
      </div>
      <div className="fb-thread">
        {/* An earlier exchange, filler, fading out at the top */}
        <div className="fb-past">
          <span className="fb-bar" style={{ width: "46%" }} />
          <span className="fb-bar" style={{ width: "30%" }} />
        </div>

        <AnimatePresence initial={false}>
          {asked && (
            <motion.div
              key="q"
              layout
              className="fb-bubble fb-bubble--me"
              initial={{ opacity: 0, y: 10, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ type: "spring", duration: 0.5, bounce: 0.2, layout: { type: "spring", duration: 0.45, bounce: 0.1 } }}
              style={{ originX: 1, originY: 1 }}
            >
              <AnimatePresence mode="popLayout" initial={false}>
                {heard ? (
                  <motion.span
                    key="text"
                    layout="position"
                    initial={{ opacity: 0, filter: "blur(4px)" }}
                    animate={{ opacity: 1, filter: "blur(0px)" }}
                    transition={{ duration: 0.3, ease: EASE }}
                  >
                    {QUESTION}
                  </motion.span>
                ) : (
                  <motion.span
                    key="wave"
                    className="fb-wave"
                    exit={{ opacity: 0, filter: "blur(3px)" }}
                    transition={{ duration: 0.15 }}
                  >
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
            </motion.div>
          )}

          {replying && (
            <motion.div
              key="a"
              layout
              className="fb-reply"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ type: "spring", duration: 0.5, bounce: 0.15, layout: { type: "spring", duration: 0.4, bounce: 0 } }}
            >
              <span className="fb-who">Interviewer</span>
              <motion.div layout className="fb-bubble fb-bubble--them" transition={{ type: "spring", duration: 0.4, bounce: 0 }}>
                {step === "typing" ? (
                  <span className="fb-dots">
                    {[0, 1, 2].map((i) => (
                      <motion.i
                        key={i}
                        animate={{ opacity: [0.3, 1, 0.3] }}
                        transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.15 }}
                      />
                    ))}
                  </span>
                ) : (
                  <span>
                    {words.slice(0, shown).map((w, i) => (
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
        <span className="fb-field">Ask the interviewer</span>
        <span className="fb-mic-btn" data-rec={step === "voice" || undefined}>
          <Mic size={15} strokeWidth={2.25} />
        </span>
      </div>
    </div>
  );
}

// A voice note's level, bar by bar (0 to 1)
const WAVE = [0.35, 0.6, 0.9, 0.55, 0.75, 1, 0.65, 0.4, 0.8, 0.95, 0.5, 0.7, 0.45, 0.3];

/* ---------------- Clock (statement, ink tile) ---------------- */

const START = 30 * 60; // a 30-minute round

function ClockTile({ go, reduced, delay }: Beat) {
  const box = useRef<HTMLElement>(null);
  const visible = useInView(box, { amount: 0.4 });
  const [left, setLeft] = useState(START);
  const [armed, setArmed] = useState(false);

  useEffect(() => {
    if (!go) return;
    const t = window.setTimeout(() => setArmed(true), (delay + 0.5) * 1000);
    return () => clearTimeout(t);
  }, [go, delay]);

  // It only runs while you can see it, and never pauses otherwise.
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
        <p className="fb-clock-lead">Interview mode</p>
        <p className="fb-clock-time" aria-label={`${mm} minutes ${ss} seconds left`}>
          {[...mm].map((d, i) => (
            <Digit key={`m${i}`} d={d} reduced={reduced} />
          ))}
          <span className="fb-clock-colon">:</span>
          {[...ss].map((d, i) => (
            <Digit key={`s${i}`} d={d} reduced={reduced} />
          ))}
        </p>
        <p className="fb-clock-label">No pausing and no hints. Just you, the brief and the clock.</p>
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

/* ---------------- Critique (component) ---------------- */

const SCORES = [
  { label: "Problem framing", score: 4 },
  { label: "Prioritization", score: 3 },
  { label: "Tradeoffs", score: 2, weakest: true },
  { label: "Communication", score: 4 },
  { label: "Feasibility awareness", score: 3 },
];

function Critique({ go, reduced, delay }: Beat) {
  const on = go;
  const circleAt = delay + 0.95;
  return (
    <div className="fb-crit">
      {SCORES.map((row, r) => (
        <div key={row.label} className="fb-crit-row" data-weak={row.weakest || undefined}>
          <span className="fb-crit-label">{row.label}</span>
          <span className="fb-meter">
            {[0, 1, 2, 3, 4].map((i) => (
              <span key={i} className="fb-seg">
                {i < row.score && (
                  <motion.i
                    initial={reduced ? false : { scaleX: 0 }}
                    animate={on ? { scaleX: 1 } : { scaleX: 0 }}
                    transition={{ duration: 0.32, ease: EASE, delay: reduced ? 0 : delay + r * 0.07 + i * 0.05 }}
                  />
                )}
              </span>
            ))}
          </span>
          <span className="fb-crit-score">
            {row.score}
            {row.weakest && (
              <svg className="fb-crit-ring" viewBox="0 0 40 30" aria-hidden>
                <motion.path
                  d="M8 6 C20 1 36 4 37 14 C38 25 22 29 12 26 C3 23 1 13 9 7 C14 4 22 4 27 5"
                  fill="none"
                  stroke="#e5484d"
                  strokeWidth={2}
                  strokeLinecap="round"
                  initial={reduced ? false : { pathLength: 0, opacity: 0 }}
                  animate={on ? { pathLength: 1, opacity: 1 } : { pathLength: 0, opacity: 0 }}
                  transition={{
                    pathLength: { duration: 0.55, ease: [0.65, 0, 0.35, 1], delay: reduced ? 0 : circleAt },
                    opacity: { duration: 0.01, delay: reduced ? 0 : circleAt },
                  }}
                />
              </svg>
            )}
          </span>
        </div>
      ))}
      <motion.p
        className="fb-crit-fix"
        initial={reduced ? false : { opacity: 0, y: 4 }}
        animate={on ? { opacity: 1, y: 0 } : { opacity: 0, y: 4 }}
        transition={{ duration: 0.35, ease: EASE, delay: reduced ? 0 : circleAt + 0.4 }}
      >
        Fix first: say what you gave up.
      </motion.p>
    </div>
  );
}

/* ---------------- Sketch (object) ---------------- */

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
const RED_STROKES = ["M234 196 C222 206 204 216 176 226", "M184 216 L175 227 L189 230"];

function Sketch({ go, reduced, delay }: Beat) {
  const draw = (i: number, dur: number) => ({
    initial: reduced ? false : { pathLength: 0, opacity: 0 },
    animate: go ? { pathLength: 1, opacity: 1 } : { pathLength: 0, opacity: 0 },
    transition: {
      pathLength: { duration: dur, ease: [0.45, 0, 0.25, 1] as const, delay: reduced ? 0 : delay + i },
      opacity: { duration: 0.01, delay: reduced ? 0 : delay + i },
    },
  });
  const redAt = 0.12 * INK_STROKES.length + 0.5;
  return (
    <div className="fb-paper">
      <svg viewBox="24 0 300 300" className="fb-paper-art">
        <g fill="none" stroke="#1d1d1c" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
          {INK_STROKES.map((d, i) => (
            <motion.path key={i} d={d} {...draw(i * 0.12, i === 0 ? 0.7 : 0.35)} />
          ))}
        </g>
        <g fill="none" stroke="#e5484d" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
          {RED_STROKES.map((d, i) => (
            <motion.path key={i} d={d} {...draw(redAt + i * 0.3, 0.3)} />
          ))}
        </g>
      </svg>
      <motion.span
        className="fb-paper-note v2-marker"
        initial={reduced ? false : { opacity: 0 }}
        animate={go ? { opacity: 1 } : { opacity: 0 }}
        transition={{ duration: 0.3, delay: reduced ? 0 : delay + redAt + 0.6 }}
      >
        who taps this?
      </motion.span>
    </div>
  );
}

/* ---------------- Levels (component) ---------------- */

const LEVELS = [
  { level: "Junior", framing: "Let approvers select many reports and approve them at once." },
  { level: "Mid", framing: "Cut time on the 85% that are fine, and save attention for the 15% that aren’t." },
  { level: "Senior", framing: "The real fear is missing something, so the design has to make confidence cheap." },
  { level: "Lead", framing: "Treat approval as a control the company must defend, then make it fast inside that." },
] as const;

function Levels({ go, reduced, delay }: Beat) {
  const auto = useSteps<number>(go, reduced, delay, 0, [[0.9, 2]]);
  const [picked, setPicked] = useState<number | null>(null);
  const at = picked ?? auto;
  const current = LEVELS[at];

  return (
    <div className="fb-levels">
      <p className="fb-levels-brief">Approve expense reports in bulk</p>
      <div className="fb-seg-ctl" role="tablist" aria-label="Level">
        {LEVELS.map((l, i) => (
          <button
            key={l.level}
            type="button"
            role="tab"
            aria-selected={i === at}
            className="fb-seg-btn"
            data-on={i === at || undefined}
            onClick={() => setPicked(i)}
          >
            {i === at && (
              <motion.span
                layoutId="fb-seg-pill"
                className="fb-seg-pill"
                transition={reduced ? { duration: 0 } : { type: "spring", duration: 0.45, bounce: 0.18 }}
              />
            )}
            <span className="fb-seg-text">{l.level}</span>
          </button>
        ))}
      </div>
      <div className="fb-framing">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.p
            key={current.level}
            initial={reduced ? { opacity: 0 } : { opacity: 0, y: 8, filter: "blur(4px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, y: -8, filter: "blur(4px)" }}
            transition={{ duration: 0.32, ease: EASE }}
          >
            “{current.framing}”
          </motion.p>
        </AnimatePresence>
        {/* The rest of their answer, filler */}
        <div className="fb-framing-rest">
          <span className="fb-bar" style={{ width: "88%" }} />
          <span className="fb-bar" style={{ width: "72%" }} />
          <span className="fb-bar" style={{ width: "80%" }} />
        </div>
      </div>
    </div>
  );
}
