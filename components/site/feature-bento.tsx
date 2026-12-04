"use client";

import Link from "next/link";
import { AnimatePresence, animate, motion, useInView, useMotionValue, useReducedMotion } from "motion/react";
import { ArrowRight, Camera, Check, Mic, MousePointer2, PenLine, Pencil, RotateCcw, Square, Type } from "lucide-react";
import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";

/**
 * The feature bento, right under the hero: the product as five objects,
 * not five copies of one card. Each tile holds one thing you could pick up,
 * and its copy sits at the foot, as page type.
 *
 *   Tile         Span    The object                         Moves                                   You can
 *   Interviewer  2 × 1   a thread, two avatars, no window   a spoken question turns to text,         ask the next question
 *                                                           the answer fades in                      from a chip or the mic
 *   Sketch       1 × 1   one sketch, canvas or paper        two screens and a flow draw in, then     switch canvas / paper
 *                                                           the page is photographed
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
          <Tile area="sketch" title="Sketch it your way." text="Draw on the canvas, or on paper and snap a photo.">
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

// Questions you could ask, answered from the brief (lib/briefs.ts). The
// first is asked out loud as the tile scrolls in; the rest wait as chips.
const QA = [
  { q: "Who usually pays the bill?", a: "The organizer pays upfront, then chases everyone. A week later, about a third is still unpaid." },
  { q: "How long do we have?", a: "Six weeks, with one designer and three engineers." },
  { q: "What's out of scope?", a: "Point-of-sale integration and currency conversion. Neither is in this project." },
  { q: "Does everyone have the app?", a: "About 1 in 4 people at a dinner don't, so they need a way to pay without installing it." },
  { q: "How is success measured?", a: "The share of group bills fully repaid within 24 hours." },
];

type Phase = "voice" | "sent" | "typing" | "answer";
type Exchange = { id: number; q: number; phase: Phase };

const KEEP = 3; // exchanges kept in the thread; older ones have left under the fade
const SIZE = { type: "spring" as const, duration: 0.5, bounce: 0.16 };

function Interviewer({ go, reduced, delay }: Beat) {
  const done = (q: number, id = 0): Exchange => ({ id, q, phase: "answer" });
  const [log, setLog] = useState<Exchange[]>(() => (reduced ? [done(0)] : []));
  const [asked, setAsked] = useState<number[]>(() => (reduced ? [0] : []));
  const [busy, setBusy] = useState(false);
  const timers = useRef<number[]>([]);
  const ids = useRef(1);

  const later = (s: number, fn: () => void) => timers.current.push(window.setTimeout(fn, s * 1000));
  const setPhase = (id: number, phase: Phase) => setLog((l) => l.map((e) => (e.id === id ? { ...e, phase } : e)));

  // One exchange: (a voice note that turns to text) or a sent question,
  // the interviewer typing, then the answer. Nothing else can be asked meanwhile.
  const lock = useRef(false); // set at once, so a double click can't ask twice
  const ask = (q: number, voice: boolean, wait = 0) => {
    if (lock.current) return;
    const id = ids.current++;
    const first: Phase = reduced ? "answer" : voice ? "voice" : "sent";
    if (!reduced) lock.current = true;
    let t = reduced ? 0 : wait;
    later(t, () => {
      setAsked((a) => [...a, q]);
      setBusy(!reduced);
      setLog((l) => [...l, { id, q, phase: first }].slice(-KEEP));
    });
    if (reduced) return;
    if (voice) later((t += 1.5), () => setPhase(id, "sent"));
    later((t += 0.55), () => setPhase(id, "typing"));
    later((t += 0.85), () => setPhase(id, "answer"));
    later((t += 0.35 + QA[q].a.split(" ").length * 0.028), () => {
      lock.current = false;
      setBusy(false);
    });
  };

  const startOver = () => {
    setLog([]);
    setAsked([]);
    ask(0, true, reduced ? 0 : 0.45);
  };

  useEffect(() => {
    if (!go) return;
    const list = timers.current;
    if (reduced) {
      // reduced motion: the finished exchange, if nothing is showing yet
      const t = window.setTimeout(() => {
        setLog((l) => (l.length ? l : [done(0)]));
        setAsked((a) => (a.length ? a : [0]));
      }, 0);
      return () => clearTimeout(t);
    }
    ask(0, true, delay);
    return () => {
      list.forEach(clearTimeout);
      list.length = 0;
      lock.current = false;
    };
    // runs once, when the grid comes into view
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [go, reduced]);

  // The thread only fades at the top once something has scrolled under it
  const threadRef = useRef<HTMLDivElement>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const [full, setFull] = useState(false);
  useEffect(() => {
    const box = threadRef.current;
    const list = logRef.current;
    if (!box || !list) return;
    const ro = new ResizeObserver(() => setFull(list.offsetHeight > box.clientHeight - 4));
    ro.observe(list);
    ro.observe(box);
    return () => ro.disconnect();
  }, []);

  const left = QA.map((_, i) => i).filter((i) => !asked.includes(i));
  const listening = log.some((e) => e.phase === "voice");
  const pop = (side: "me" | "them") =>
    reduced
      ? { initial: false as const }
      : {
          initial: { opacity: 0, y: 14, scale: 0.84 },
          animate: { opacity: 1, y: 0, scale: 1 },
          transition: { type: "spring" as const, duration: 0.55, bounce: 0.36, opacity: { duration: 0.18 } },
          style: { originX: side === "me" ? 1 : 0, originY: 1 },
        };
  const leave = { opacity: 0, transition: { duration: 0.2 } };

  return (
    <div className="fb-chat">
      <div ref={threadRef} className="fb-thread" data-full={full || undefined} role="log" aria-label="Chat with the interviewer">
        <div ref={logRef} className="fb-log">
          <AnimatePresence initial={false}>
            {log.flatMap((e) => {
              const rows = [
                <motion.div key={`q${e.id}`} layout="position" className="fb-row fb-row--me" exit={leave} {...pop("me")}>
                  <Morph className="fb-bubble fb-bubble--me" reduced={reduced}>
                    {e.phase === "voice" ? (
                      <span className="fb-wave" aria-label="Voice note">
                        {WAVE.map((h, i) => (
                          <motion.i
                            key={i}
                            animate={reduced ? undefined : { scaleY: [h, h * 0.35 + 0.2, h] }}
                            transition={{ duration: 0.5 + (i % 3) * 0.12, repeat: Infinity, ease: "easeInOut", delay: i * 0.04 }}
                            style={{ scaleY: h }}
                          />
                        ))}
                      </span>
                    ) : (
                      <motion.span
                        initial={reduced ? false : { opacity: 0, filter: "blur(4px)" }}
                        animate={{ opacity: 1, filter: "blur(0px)" }}
                        transition={{ duration: 0.3, ease: EASE, delay: 0.06 }}
                      >
                        {QA[e.q].q}
                      </motion.span>
                    )}
                  </Morph>
                  <Avatar who="me" />
                </motion.div>,
              ];
              if (e.phase === "typing" || e.phase === "answer")
                rows.push(
                  <motion.div key={`a${e.id}`} layout="position" className="fb-row" exit={leave} {...pop("them")}>
                    <Avatar who="them" />
                    <Morph className="fb-bubble fb-bubble--them" reduced={reduced}>
                      {e.phase === "typing" ? (
                        <span className="fb-dots" aria-label="Interviewer is typing">
                          {[0, 1, 2].map((i) => (
                            <motion.i
                              key={i}
                              animate={reduced ? undefined : { y: [0, -3, 0], opacity: [0.35, 1, 0.35] }}
                              transition={{ duration: 0.8, repeat: Infinity, delay: i * 0.13, ease: "easeInOut" }}
                            />
                          ))}
                        </span>
                      ) : (
                        // The whole answer is laid out at once, so the bubble
                        // grows a single time; the words only fade in.
                        <span>
                          {QA[e.q].a.split(" ").map((w, i) => (
                            <motion.span
                              key={i}
                              initial={reduced ? false : { opacity: 0, filter: "blur(3px)" }}
                              animate={{ opacity: 1, filter: "blur(0px)" }}
                              transition={{ duration: 0.3, ease: EASE, delay: 0.12 + i * 0.028 }}
                            >
                              {i ? " " : ""}
                              {w}
                            </motion.span>
                          ))}
                        </span>
                      )}
                    </Morph>
                  </motion.div>,
                );
              return rows;
            })}
          </AnimatePresence>
        </div>
      </div>

      <div className="fb-chips" aria-label="Questions to ask">
        <AnimatePresence mode="popLayout" initial={false}>
          {(left.length ? left : [-1]).map((i) => (
            <motion.button
              key={i}
              type="button"
              layout="position"
              className="fb-chip"
              data-again={i < 0 || undefined}
              disabled={busy}
              onClick={() => (i < 0 ? startOver() : ask(i, false))}
              initial={reduced ? false : { opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, y: -10, scale: 0.9, transition: { duration: 0.2, ease: EASE } }}
              whileTap={reduced ? undefined : { scale: 0.93 }}
              transition={{ type: "spring", duration: 0.4, bounce: 0.3 }}
            >
              {i < 0 ? (
                <>
                  <RotateCcw size={12} strokeWidth={2.4} aria-hidden />
                  Start the interview again
                </>
              ) : (
                QA[i].q
              )}
            </motion.button>
          ))}
        </AnimatePresence>
      </div>

      <div className="fb-composer">
        <span className="fb-field" aria-hidden>
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={listening ? "on" : "off"}
              className="fb-field-in"
              data-on={listening || undefined}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: EASE }}
            >
              {listening ? "Listening" : "Ask the interviewer"}
            </motion.span>
          </AnimatePresence>
        </span>
        <button
          type="button"
          className="fb-mic"
          data-rec={listening || undefined}
          disabled={busy}
          aria-label={left.length ? `Ask out loud: ${QA[left[0]].q}` : "Start the interview again"}
          title="Ask out loud"
          onClick={() => (left.length ? ask(left[0], true) : startOver())}
        >
          <Mic size={15} strokeWidth={2.25} />
        </button>
      </div>
    </div>
  );
}

/**
 * A bubble that changes size without stretching what's in it. The content
 * is laid out at its final size inside; the bubble's own width and height
 * spring to that size, so text never scales and never reflows mid-move.
 */
function Morph({ className, reduced, children }: { className: string; reduced: boolean; children: ReactNode }) {
  const inner = useRef<HTMLDivElement>(null);
  const w = useMotionValue(0);
  const h = useMotionValue(0);
  useLayoutEffect(() => {
    const el = inner.current;
    if (!el) return;
    let first = true;
    const read = () => {
      const W = el.offsetWidth;
      const H = el.offsetHeight;
      if (first || reduced) {
        w.set(W);
        h.set(H);
        first = false;
        return;
      }
      animate(w, W, SIZE);
      animate(h, H, SIZE);
    };
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, [reduced, w, h]);
  return (
    <motion.div className={className} style={{ width: w, height: h }}>
      <div ref={inner} className="fb-bubble-in">
        {children}
      </div>
    </motion.div>
  );
}

// WhatsApp's empty profile picture: a head and shoulders on a flat circle
function Avatar({ who }: { who: "me" | "them" }) {
  return (
    <span className={`fb-ava fb-ava--${who}`} title={who === "me" ? "You" : "Interviewer"}>
      <svg viewBox="0 0 26 26" aria-hidden>
        <circle cx="13" cy="10.4" r="4.7" />
        <path d="M3.6 26.5c.6-5.6 4.4-9.4 9.4-9.4s8.8 3.8 9.4 9.4z" />
      </svg>
    </span>
  );
}

// A voice note's level, bar by bar (0 to 1)
const WAVE = [0.35, 0.6, 0.9, 0.55, 0.75, 1, 0.65, 0.4, 0.8, 0.95, 0.5, 0.7, 0.45, 0.3];

/* ---------------- Sketch ---------------- */

// A whiteboard answer in miniature: a list screen, a red flow arrow, the
// screen it leads to. Drawn by hand, in the order you'd draw it.
// viewBox 0 0 200 128; the tool rail covers x 0 to 34 in canvas mode.
const INK_STROKES = [
  // screen one: a list
  "M46 15 C45 45 45 85 46 112 C46 115 48 117 51 117 L91 116 C94 116 96 114 96 111 L95 17 C95 14 93 12 90 12 L51 12 C48 12 46 13 46 15",
  "M53 23 L76 22.5",
  "M52.8 37 a3.2 3.2 0 1 0 6.4 0 a3.2 3.2 0 1 0 -6.4 0 M63 35.5 L88 35 M63 39.5 L80 39.5",
  "M52.8 52 a3.2 3.2 0 1 0 6.4 0 a3.2 3.2 0 1 0 -6.4 0 M63 50.5 L86 50 M63 54.5 L78 54.5",
  "M52.8 67 a3.2 3.2 0 1 0 6.4 0 a3.2 3.2 0 1 0 -6.4 0 M63 65.5 L88 65 M63 69.5 L76 69.5",
  "M54 100 C54 97 55.5 96 58 96 L84 95.8 C87 95.8 88 97 88 100 C88 103 87 104.5 84 104.5 L58 104.5 C55.5 104.5 54 103 54 100",
  // screen two: who owes what
  "M139 15 C138 45 138 85 139 112 C139 115 141 117 144 117 L183 116 C186 116 188 114 188 111 L187 17 C187 14 185 12 182 12 L144 12 C141 12 139 13 139 15",
  "M146 23 L166 22.5",
  "M147 41 a4.5 4.5 0 1 0 9 0 a4.5 4.5 0 1 0 -9 0 M159 41 a4.5 4.5 0 1 0 9 0 a4.5 4.5 0 1 0 -9 0 M171 41 a4.5 4.5 0 1 0 9 0 a4.5 4.5 0 1 0 -9 0",
  "M147 58 L180 57.5 M147 65 L170 65 M147 76 L178 75.5 M147 83 L166 83",
  "M147 100 C147 97 148.5 96 151 96 L177 95.8 C180 95.8 181 97 181 100 C181 103 180 104.5 177 104.5 L151 104.5 C148.5 104.5 147 103 147 100",
];
// the flow arrow, after screen one's button
const RED_STROKES = ["M100 64 C109 55 121 55 131 62", "M124.5 56.8 L131.6 62.4 L123.9 65.2"];
const RED_AFTER = 5; // index in the drawing order
const STROKE_GAP = 0.15; // s between strokes
const DRAWN = (INK_STROKES.length + RED_STROKES.length) * STROKE_GAP + 0.4;

type SketchMode = "canvas" | "paper";

function Sketch({ go, reduced, delay }: Beat) {
  const [mode, setMode] = useState<SketchMode>(reduced ? "paper" : "canvas");
  const [shot, setShot] = useState(0); // photos taken; each one replays the capture
  const touched = useRef(false);
  const rough = `fb-rough-${useId().replace(/:/g, "")}`;
  const paper = mode === "paper";

  // Once drawn, the same sketch is shown on paper, photographed. After
  // that the switch is yours; a click before then cancels it.
  useEffect(() => {
    if (!go || reduced) return;
    const t = window.setTimeout(() => {
      if (touched.current) return;
      setMode("paper");
      setShot((s) => s + 1);
    }, (delay + DRAWN + 1.2) * 1000);
    return () => clearTimeout(t);
  }, [go, reduced, delay]);

  const pick = (m: SketchMode) => {
    touched.current = true;
    if (m === mode) return;
    setMode(m);
    if (m === "paper") setShot((s) => s + 1);
  };

  // drawing order: ink up to screen one's button, the red arrow, the rest
  const order = (ink: boolean, i: number) => (ink ? (i <= RED_AFTER ? i : i + RED_STROKES.length) : RED_AFTER + 1 + i);
  const draw = (n: number, dur: number) => ({
    initial: reduced ? false : { pathLength: 0, opacity: 0 },
    animate: go ? { pathLength: 1, opacity: 1 } : { pathLength: 0, opacity: 0 },
    transition: {
      pathLength: { duration: dur, ease: [0.45, 0, 0.25, 1] as const, delay: reduced ? 0 : delay + n * STROKE_GAP },
      opacity: { duration: 0.01, delay: reduced ? 0 : delay + n * STROKE_GAP },
    },
  });
  const capture = paper && shot > 0 && !reduced;

  return (
    <div className="fb-sk">
      <div className="fb-sk-seg" role="radiogroup" aria-label="Where you sketch">
        {(["canvas", "paper"] as const).map((m) => (
          <button
            key={m}
            type="button"
            role="radio"
            aria-checked={mode === m}
            className="fb-sk-opt"
            data-on={mode === m || undefined}
            onClick={() => pick(m)}
          >
            {mode === m && (
              <motion.span
                layoutId="fb-sk-thumb"
                className="fb-sk-thumb"
                style={{ borderRadius: 999 }}
                transition={reduced ? { duration: 0 } : { type: "spring", duration: 0.5, bounce: 0.34 }}
              />
            )}
            {m === "canvas" ? <PenLine size={13} strokeWidth={2.2} aria-hidden /> : <Camera size={13} strokeWidth={2.2} aria-hidden />}
            <span>{m === "canvas" ? "Canvas" : "Paper"}</span>
          </button>
        ))}
      </div>

      <div className="fb-sk-stage" aria-hidden>
        <motion.div
          className="fb-sk-card"
          data-mode={mode}
          initial={false}
          animate={paper ? { rotate: -2.5, y: 2, scale: reduced || !shot ? 1 : [1, 1, 0.955, 1.025, 1] } : { rotate: 0, y: 0, scale: 1 }}
          transition={
            reduced
              ? { duration: 0 }
              : {
                  type: "spring",
                  duration: 0.6,
                  bounce: 0.38,
                  // with the flash: the page gives under the shutter, then springs back
                  scale: { duration: 0.55, times: [0, 0.01, 0.3, 0.65, 1], ease: "easeOut", delay: 0.48 },
                }
          }
        >
          <span className="fb-sk-ground fb-sk-ground--canvas" />
          <span className="fb-sk-ground fb-sk-ground--paper" />

          <span className="fb-sk-rail">
            <i><MousePointer2 size={11} strokeWidth={2.2} /></i>
            <i data-on><Pencil size={11} strokeWidth={2.2} /></i>
            <i><Square size={11} strokeWidth={2.2} /></i>
            <i><Type size={11} strokeWidth={2.2} /></i>
          </span>

          <svg viewBox="0 0 200 128" className="fb-sk-art">
            <defs>
              {/* marker on paper: the same strokes, a little rough at the edges */}
              <filter id={rough} x="-5%" y="-5%" width="110%" height="110%">
                <feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves={2} seed={4} />
                <motion.feDisplacementMap
                  in="SourceGraphic"
                  initial={false}
                  animate={{ scale: paper ? 2.2 : 0 }}
                  transition={{ duration: reduced ? 0 : 0.45 }}
                />
              </filter>
            </defs>
            <g filter={`url(#${rough})`}>
              <g className="fb-sk-ink">
                {INK_STROKES.map((d, i) => (
                  <motion.path key={i} d={d} {...draw(order(true, i), i === 0 || i === 6 ? 0.55 : 0.3)} />
                ))}
              </g>
              <g className="fb-sk-red">
                {RED_STROKES.map((d, i) => (
                  <motion.path key={i} d={d} {...draw(order(false, i), 0.3)} />
                ))}
              </g>
            </g>
          </svg>

          {capture && (
            <motion.span
              key={`f${shot}`}
              className="fb-sk-flash"
              initial={{ opacity: 0 }}
              animate={{ opacity: [0, 0.92, 0] }}
              transition={{ duration: 0.55, times: [0, 0.18, 1], ease: "easeOut", delay: 0.5 }}
            />
          )}
        </motion.div>

        {/* the camera's viewfinder: it finds the page, takes it, and goes */}
        {capture && (
          <motion.span
            key={`v${shot}`}
            className="fb-sk-finder"
            initial={{ opacity: 0, scale: 1.14 }}
            animate={{ opacity: [0, 1, 1, 0], scale: [1.14, 1, 1, 1] }}
            transition={{ duration: 1.15, times: [0, 0.3, 0.72, 1], ease: EASE, delay: 0.08 }}
          >
            <i /><i /><i /><i />
          </motion.span>
        )}

        <AnimatePresence initial={false}>
          {paper && (
            <motion.span
              key="added"
              className="fb-sk-added"
              initial={reduced ? false : { opacity: 0, scale: 0.6, y: 4 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.85, transition: { duration: 0.15 } }}
              transition={{ type: "spring", duration: 0.5, bounce: 0.4, delay: reduced || !shot ? 0 : 0.95 }}
            >
              <Check size={11} strokeWidth={3} />
              Photo added
            </motion.span>
          )}
        </AnimatePresence>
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
// the shape overshoots on the way out, then settles back onto the scores
const OVER = shape(AXES.map((a) => a.you * 1.1));
const UNDER = shape(AXES.map((a) => a.you * 0.97));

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
          animate={{ points: go ? (reduced ? YOU : [NONE, OVER, UNDER, YOU]) : NONE }}
          transition={{ duration: 1.05, times: [0, 0.48, 0.76, 1], ease: [[0.3, 0, 0.2, 1], "easeInOut", "easeOut"], delay: t(delay) }}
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
              style={{ transformBox: "fill-box", originX: 0.5, originY: 0.5 }}
              initial={reduced ? false : { opacity: 0, scale: 0 }}
              animate={
                go
                  ? reduced
                    ? { opacity: 1, scale: 1 }
                    : // each dot pops as the shape lands; the weak one pops again when circled
                      { opacity: 1, scale: i === WEAK ? [0, 1.6, 0.85, 1, 1, 2, 0.85, 1] : [0, 1.6, 0.85, 1] }
                  : { opacity: 0, scale: 0 }
              }
              transition={{
                opacity: { duration: 0.12, delay: t(delay + 0.7 + i * 0.05) },
                scale:
                  i === WEAK
                    ? { duration: circleAt - delay - 0.7 + 0.95, times: [0, 0.1, 0.18, 0.26, 0.72, 0.8, 0.9, 1], ease: "easeOut", delay: t(delay + 0.7 + i * 0.05) }
                    : { duration: 0.42, times: [0, 0.4, 0.72, 1], ease: "easeOut", delay: t(delay + 0.7 + i * 0.05) },
              }}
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
          {/* drawn fast, it overshoots a touch and snaps back */}
          <motion.g
            initial={false}
            animate={go && !reduced ? { scale: [1, 1, 1.14, 0.97, 1] } : { scale: 1 }}
            transition={{ duration: 0.5, times: [0, 0.01, 0.4, 0.75, 1], ease: "easeOut", delay: t(circleAt + 0.42) }}
          >
          <motion.path
            d="M-11 -9 C1 -16 16 -9 15 2 C14 13 0 16 -9 13 C-17 9 -16 -4 -9 -9 C-5 -12 1 -13 6 -12"
            fill="none"
            stroke="#e5484d"
            strokeWidth={1.8}
            strokeLinecap="round"
            initial={reduced ? false : { pathLength: 0, opacity: 0 }}
            animate={go ? { pathLength: 1, opacity: 1 } : { pathLength: 0, opacity: 0 }}
            transition={{ pathLength: { duration: 0.5, ease: MARKER, delay: t(circleAt) }, opacity: { duration: 0.01, delay: t(circleAt) } }}
          />
          </motion.g>
        </g>
      </svg>

      {/* the note is slapped down: it falls, flattens on impact, springs back */}
      <motion.p
        className="fb-fix"
        initial={reduced ? false : { opacity: 0, y: -18, rotate: -9, scaleX: 0.96, scaleY: 1.06 }}
        animate={
          go
            ? reduced
              ? { opacity: 1, y: 0, rotate: -2, scaleX: 1, scaleY: 1 }
              : { opacity: 1, y: [-18, 1.5, 0], rotate: [-9, -1, -2], scaleX: [0.96, 1.06, 1], scaleY: [1.06, 0.92, 1] }
            : { opacity: 0, y: -18, rotate: -9 }
        }
        transition={{
          duration: 0.52,
          times: [0, 0.5, 1],
          ease: [[0.5, 0, 0.75, 0], [0.22, 1, 0.36, 1]],
          opacity: { duration: 0.14, delay: t(circleAt + 0.5) },
          delay: t(circleAt + 0.5),
        }}
        style={{ originY: 1 }}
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
          <motion.span
            key={reduced || !armed ? "colon" : left}
            className="fb-clock-colon"
            initial={reduced || !armed ? false : { opacity: 0.75 }}
            animate={{ opacity: 0.28 }}
            transition={{ duration: 0.7, ease: "easeOut" }}
          >
            :
          </motion.span>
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
          // falls out under its own weight
          exit={reduced ? undefined : { y: "85%", opacity: 0, filter: "blur(2px)", transition: { duration: 0.26, ease: [0.5, 0, 0.75, 0] } }}
          // drops in, overshoots its line a hair, settles
          transition={{ type: "spring", duration: 0.48, bounce: 0.24, opacity: { duration: 0.18 }, filter: { duration: 0.18 } }}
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
    [1.15, 2],
  ]);
  const [picked, setPicked] = useState<number | null>(null);
  const on = picked ?? auto;
  const current = LEVELS[on];

  // The marker cap is one ball that hops between treads: it crouches, takes
  // off stretched, arcs, lands squashed and rebounds. The tread gives a little.
  const stairs = useRef<HTMLDivElement>(null);
  const steps = useRef<(HTMLButtonElement | null)[]>([]);
  const at = useRef(on); // the tread the ball is on, or flying to
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useMotionValue(1);
  const sy = useMotionValue(1);
  const shown = useMotionValue(0);
  const flight = useRef<{ stop: () => void }[]>([]);
  const hops = useRef(0);
  const [landed, setLanded] = useState(0);

  const spot = (i: number) => {
    const b = steps.current[i];
    return b ? { x: b.offsetLeft + 16, y: b.offsetTop - 15 } : null;
  };

  // Place it without motion when the stairs first lay out, and on resize
  useLayoutEffect(() => {
    const box = stairs.current;
    if (!box) return;
    const place = () => {
      const s = spot(at.current);
      if (!s) return;
      flight.current.forEach((f) => f.stop());
      x.set(s.x);
      y.set(s.y);
      sx.set(1);
      sy.set(1);
      shown.set(1);
    };
    place();
    const ro = new ResizeObserver(place);
    ro.observe(box);
    return () => ro.disconnect();
  }, [x, y, sx, sy, shown]);

  useLayoutEffect(() => {
    if (at.current === on) return;
    at.current = on;
    const to = spot(on);
    if (!to) return;
    flight.current.forEach((f) => f.stop());
    if (reduced) {
      x.set(to.x);
      y.set(to.y);
      return;
    }
    const fx = x.get();
    const fy = y.get();
    const dist = Math.min(Math.hypot(to.x - fx, to.y - fy), 240);
    const crouch = 0.08;
    const air = 0.3 + (dist / 240) * 0.16;
    const D = crouch + air + 0.42;
    const c = crouch / D;
    const l = (crouch + air) / D;
    const apex = Math.min(fy, to.y) - 12 - dist * 0.09;
    // squash and stretch, keyed to the jump: crouch, take off, float,
    // reach for the tread, hit it, rebound, settle
    const times = [0, c, c + 0.07, c + (l - c) * 0.5, l - 0.03, l + 0.02, l + 0.13, l + 0.24, 1];
    const fall = crouch + air;
    const k = crouch / fall;
    const hop = ++hops.current;
    const drop = animate(y, [fy, fy, apex, to.y], {
      duration: fall,
      times: [0, k, k + (1 - k) * 0.46, 1],
      ease: ["linear", [0.2, 0.7, 0.4, 1], [0.6, 0, 0.85, 0.4]],
    });
    flight.current = [
      drop,
      animate(x, [fx, fx, to.x, to.x], { duration: D, times: [0, c, l, 1], ease: ["linear", [0.42, 0, 0.58, 1], "linear"] }),
      animate(sx, [1, 1.3, 0.82, 0.96, 0.86, 1.4, 0.9, 1.04, 1], { duration: D, times, ease: "easeOut" }),
      animate(sy, [1, 0.7, 1.24, 1.04, 1.18, 0.62, 1.12, 0.97, 1], { duration: D, times, ease: "easeOut" }),
    ];
    // the impact comes from the fall itself, so it can't drift from it
    drop.then(() => {
      if (hop !== hops.current) return;
      setLanded((n) => n + 1);
      const b = steps.current[on];
      if (b) flight.current.push(animate(b, { y: [0, 3, -0.6, 0] }, { duration: 0.45, times: [0, 0.25, 0.65, 1], ease: "easeOut" }));
    });
    // x, y, sx, sy are stable motion values
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [on, reduced]);

  return (
    <div className="fb-levels">
      <div className="fb-quote">
        <p className="fb-quote-brief">Approve expense reports in bulk</p>
        <div className="fb-quote-body" aria-live="polite">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.p
              key={current.level}
              initial={reduced ? { opacity: 0 } : { opacity: 0, y: 10, filter: "blur(4px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, y: -8, filter: "blur(4px)", transition: { duration: 0.18, ease: EASE } }}
              transition={{ type: "spring", duration: 0.5, bounce: 0.28, opacity: { duration: 0.22 }, filter: { duration: 0.22 } }}
            >
              <motion.span
                className="fb-quote-who"
                initial={reduced ? false : { scale: 0.7, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: "spring", duration: 0.45, bounce: 0.5, delay: 0.04 }}
                style={{ originX: 0, originY: 1 }}
              >
                {current.level}
              </motion.span>
              {current.framing}
            </motion.p>
          </AnimatePresence>
        </div>
      </div>

      <div ref={stairs} className="fb-stairs" role="group" aria-label="Level">
        {LEVELS.map((l, i) => (
          <button
            key={l.level}
            ref={(el) => {
              steps.current[i] = el;
            }}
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
            <span className="fb-step-label">{l.level}</span>
          </button>
        ))}

        {/* the marker cap, and the ring it leaves where it lands */}
        <motion.span className="fb-puck-at" style={{ x, y, opacity: shown }} aria-hidden>
          {landed > 0 && !reduced && (
            <motion.span
              key={landed}
              className="fb-puck-ring"
              initial={{ scale: 0.3, opacity: 0.7 }}
              animate={{ scale: 1.8, opacity: 0 }}
              transition={{ duration: 0.55, ease: EASE }}
            />
          )}
          <motion.span className="fb-puck" style={{ scaleX: sx, scaleY: sy, originY: 1 }} />
        </motion.span>
      </div>
    </div>
  );
}
