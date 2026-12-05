"use client";

import Link from "next/link";
import { AnimatePresence, animate, motion, useInView, useMotionValue, useReducedMotion, useTransform, type MotionValue } from "motion/react";
import { ArrowRight, Camera, Check, Mic, MousePointer2, PenLine, Pencil, RotateCcw, Square, Type } from "lucide-react";
import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Label } from "@/components/site/sheet";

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
 *   Critique     2 × 1   your scores against a level's,     your shape springs open, the level's     point at a criterion: both
 *                       on one web                          grows out of it, the gap is marked       scores; pick who to compare with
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
          <Label n="01">The round</Label>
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
          <Tile area="crit" title="Critique on your reasoning." text="Five criteria, side by side with how each level did on the same brief. Never your pixels.">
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

// The rubric's five criteria (lib/rubric.ts), clockwise from the top: your
// scores on the bill brief, and what the critic wrote beside each.
const CRITERIA = [
  { label: "Communication", you: 4, note: "Answer first. Good." },
  { label: "Framing", you: 4.2, note: "Clear user, clear why." },
  { label: "Tradeoffs", you: 1.8, note: "Say what you gave up." },
  { label: "Feasibility", you: 3, note: "Name what you'd cut." },
  { label: "Priorities", you: 3.4, note: "Sharpen the why." },
];
// How a designer at each level scored on the same brief, in the same order
const PEERS = [
  { name: "Junior", scores: [2.8, 3, 1.6, 2.4, 2.6] },
  { name: "Mid", scores: [3.5, 3.8, 2.9, 3.2, 3.3] },
  { name: "Senior", scores: [4.5, 4.6, 4.4, 4.1, 4.5] },
  { name: "Lead", scores: [4.7, 4.8, 4.8, 4.6, 4.9] },
];
const WEAK = 2; // the one to fix first
const UNIT = 15; // svg units per point; the outer ring is 5
const AXIS = CRITERIA.map((_, i) => {
  const a = ((i * 72 - 90) * Math.PI) / 180;
  return [Math.cos(a), Math.sin(a)] as const;
});
const point = (i: number, v: number) => [AXIS[i][0] * v * UNIT, AXIS[i][1] * v * UNIT] as const;
const floor = (v: number) => Math.max(0.05, v);

/** A closed curve through the five points (Catmull-Rom, eased a little so it
 *  doesn't bulge far past the scores) */
function blob(vals: number[]) {
  const p = vals.map((v, i) => point(i, v));
  const n = p.length;
  const k = 0.8 / 6;
  let d = `M${p[0][0].toFixed(2)} ${p[0][1].toFixed(2)}`;
  for (let i = 0; i < n; i++) {
    const p0 = p[(i - 1 + n) % n];
    const p1 = p[i];
    const p2 = p[(i + 1) % n];
    const p3 = p[(i + 2) % n];
    const c1 = [p1[0] + (p2[0] - p0[0]) * k, p1[1] + (p2[1] - p0[1]) * k];
    const c2 = [p2[0] - (p3[0] - p1[0]) * k, p2[1] - (p3[1] - p1[1]) * k];
    d += ` C${c1[0].toFixed(2)} ${c1[1].toFixed(2)} ${c2[0].toFixed(2)} ${c2[1].toFixed(2)} ${p2[0].toFixed(2)} ${p2[1].toFixed(2)}`;
  }
  return `${d}Z`;
}
const YOU = CRITERIA.map((c) => c.you);

/** The red arrow on the weak axis: out of the marker circle round your score,
 *  up to where the level you're comparing with landed */
function gapArrow(to: number) {
  const [ux, uy] = AXIS[WEAK];
  const from = YOU[WEAK] + 1.1;
  const end = Math.max(from, to - 0.3);
  const [x1, y1] = point(WEAK, from);
  const [x2, y2] = point(WEAK, end);
  const nx = -uy;
  const ny = ux;
  const h = (s: number) => `${(x2 - ux * 6 + nx * 3.6 * s).toFixed(1)} ${(y2 - uy * 6 + ny * 3.6 * s).toFixed(1)}`;
  return `M${x1.toFixed(1)} ${y1.toFixed(1)} L${x2.toFixed(1)} ${y2.toFixed(1)} M${h(1)} L${x2.toFixed(1)} ${y2.toFixed(1)} L${h(-1)}`;
}

function Critique({ go, reduced, delay }: Beat) {
  const [peer, setPeer] = useState(2); // Senior
  const [active, setActive] = useState(WEAK);
  const [shown, setShown] = useState(reduced); // the level's shape is on the web
  const t = (s: number) => (reduced ? 0 : s);

  // grow: your shape opens out from the centre, past its scores and back.
  // l0–l4: the level's scores, which start on yours and grow out of it.
  const grow = useMotionValue(reduced ? 1 : 0);
  const l = [useMotionValue(YOU[0]), useMotionValue(YOU[1]), useMotionValue(YOU[2]), useMotionValue(YOU[3]), useMotionValue(YOU[4])];

  useEffect(() => {
    if (!go) return;
    if (reduced) {
      grow.set(1);
      const id = window.setTimeout(() => setShown(true), 0);
      return () => clearTimeout(id);
    }
    const a = animate(grow, 1, { type: "spring", duration: 1.1, bounce: 0.38, delay: delay + 0.35 });
    const id = window.setTimeout(() => setShown(true), (delay + 1.55) * 1000);
    return () => {
      a.stop();
      clearTimeout(id);
    };
  }, [go, reduced, delay, grow]);

  useEffect(() => {
    if (!shown) return;
    const target = PEERS[peer].scores;
    if (reduced) {
      l.forEach((m, i) => m.set(target[i]));
      return;
    }
    const runs = l.map((m, i) => animate(m, target[i], { type: "spring", duration: 0.8, bounce: 0.3, delay: i * 0.035 }));
    return () => runs.forEach((a) => a.stop());
    // l is five stable motion values
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shown, peer, reduced]);

  const youPath = useTransform(grow, (g) => blob(YOU.map((v) => floor(v * g))));
  const peerPath = useTransform([grow, ...l], ([g, ...v]: number[]) => blob(v.map((x) => floor(x * g))));
  const gapPath = useTransform(l[WEAK], gapArrow);

  const pick = (i: number) => {
    setPeer(i);
    setShown(true);
  };

  const c = CRITERIA[active];
  const weak = active === WEAK;
  const theirs = PEERS[peer].scores[active];
  const behind = PEERS[peer].scores[WEAK] - YOU[WEAK] > 0.6;
  const circleAt = delay + 1.2;

  return (
    <div className="fb-crit">
      {/* the readout: one criterion, you against the level, the critic's line */}
      <motion.div
        className="fb-read"
        aria-live="polite"
        initial={reduced ? false : { opacity: 0, y: 8 }}
        animate={go ? { opacity: 1, y: 0 } : { opacity: 0, y: 8 }}
        transition={{ duration: 0.45, ease: EASE, delay: t(delay + 0.3) }}
      >
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={active}
            className="fb-read-head"
            data-weak={weak || undefined}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4, transition: { duration: 0.12 } }}
            transition={{ duration: 0.24, ease: EASE }}
          >
            {weak && <span className="fb-read-flag" aria-hidden />}
            {weak ? `Fix first · ${c.label}` : c.label}
          </motion.span>
        </AnimatePresence>

        <div className="fb-read-nums">
          <span className="fb-read-num">
            <Num to={c.you} from={0} go={go} reduced={reduced} delay={delay + 0.4} />
            <span className="fb-read-who">
              <i className="fb-key" aria-hidden />
              You
            </span>
          </span>
          <motion.span
            className="fb-read-num fb-read-num--peer"
            initial={false}
            animate={shown ? { opacity: 1, x: 0 } : { opacity: 0, x: -10 }}
            transition={reduced ? { duration: 0 } : { type: "spring", duration: 0.5, bounce: 0.3 }}
          >
            <Num to={theirs} from={c.you} go={shown} reduced={reduced} delay={0.05} />
            <span className="fb-read-who">
              <i className="fb-key fb-key--peer" aria-hidden />
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span
                  key={peer}
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -5 }}
                  transition={{ duration: 0.2, ease: EASE }}
                >
                  {PEERS[peer].name}
                </motion.span>
              </AnimatePresence>
            </span>
          </motion.span>
        </div>

        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={active}
            className="v2-marker fb-read-note"
            data-weak={weak || undefined}
            initial={{ opacity: 0, y: 4, rotate: -1.5 }}
            animate={{ opacity: 1, y: 0, rotate: -1.5 }}
            exit={{ opacity: 0, transition: { duration: 0.1 } }}
            transition={{ type: "spring", duration: 0.4, bounce: 0.35 }}
          >
            {c.note}
          </motion.span>
        </AnimatePresence>
      </motion.div>

      <div className="fb-crit-chart">
        <svg
          className="fb-web"
          viewBox="-133 -93 260 172"
          role="group"
          aria-label="Your scores and a level's on the same brief. Point at a criterion to read its scores."
          onPointerLeave={(e) => e.pointerType === "mouse" && setActive(WEAK)}
        >
          <defs>
            <linearGradient id="fb-web-you" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#1d1d1c" stopOpacity="0.16" />
              <stop offset="1" stopColor="#1d1d1c" stopOpacity="0.05" />
            </linearGradient>
            <linearGradient id="fb-web-peer" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#2f6fe4" stopOpacity="0.14" />
              <stop offset="1" stopColor="#2f6fe4" stopOpacity="0.03" />
            </linearGradient>
          </defs>

          {/* rings: tinted bands that deepen toward the centre, rippling out on arrival */}
          {[5, 4, 3, 2, 1].map((k) => (
            <motion.circle
              key={k}
              className="fb-web-ring"
              r={k * UNIT}
              initial={reduced ? false : { opacity: 0, scale: 0.7 }}
              animate={go ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.7 }}
              transition={{ type: "spring", duration: 0.7, bounce: 0.3, delay: t(delay + 0.05 + (k - 1) * 0.05) }}
            />
          ))}
          {AXIS.map((_, i) => {
            const [x, y] = point(i, 5);
            return (
              <g key={i} className="fb-web-axis" data-on={active === i || undefined}>
                <motion.line
                  x1={0}
                  y1={0}
                  x2={x}
                  y2={y}
                  initial={reduced ? false : { pathLength: 0 }}
                  animate={{ pathLength: go ? 1 : 0 }}
                  transition={{ duration: 0.5, ease: EASE, delay: t(delay + 0.3 + i * 0.04) }}
                />
              </g>
            );
          })}

          {/* the level's shape, then yours on top of it */}
          <motion.path
            className="fb-web-peer"
            d={peerPath}
            initial={false}
            animate={{ opacity: shown ? 1 : 0 }}
            transition={{ duration: reduced ? 0 : 0.2 }}
          />
          <motion.path className="fb-web-you" d={youPath} />

          {/* the marker: round the score to fix, then an arrow to where the level got */}
          <g transform={`translate(${point(WEAK, YOU[WEAK])[0].toFixed(1)} ${point(WEAK, YOU[WEAK])[1].toFixed(1)})`}>
            <motion.path
              className="fb-web-mark"
              d="M-10 -9 C1 -16 16 -9 15 2 C14 13 0 16 -9 13 C-17 9 -16 -4 -9 -9 C-5 -12 1 -13 6 -12"
              initial={reduced ? false : { pathLength: 0, opacity: 0 }}
              animate={go ? { pathLength: 1, opacity: 1 } : { pathLength: 0, opacity: 0 }}
              transition={{ pathLength: { duration: 0.5, ease: MARKER, delay: t(circleAt) }, opacity: { duration: 0.01, delay: t(circleAt) } }}
            />
          </g>
          <motion.path
            className="fb-web-mark"
            d={gapPath}
            initial={false}
            animate={shown && behind ? { pathLength: 1, opacity: 1 } : { pathLength: 0, opacity: 0 }}
            transition={
              reduced
                ? { duration: 0 }
                : shown && behind
                  ? { pathLength: { duration: 0.45, ease: MARKER, delay: 0.55 }, opacity: { duration: 0.01, delay: 0.55 } }
                  : { duration: 0.15 }
            }
          />

          {CRITERIA.map((cr, i) => (
            <Vertex key={cr.label} i={i} grow={grow} level={l[i]} go={go} reduced={reduced} delay={delay + 0.9 + i * 0.05} on={active === i} shown={shown} />
          ))}

          {/* each criterion: its label and a wedge you can point at */}
          {CRITERIA.map((cr, i) => {
            const [lx, ly] = point(i, 5.55);
            const anchor = lx > 8 ? "start" : lx < -8 ? "end" : "middle";
            const a0 = ((i * 72 - 126) * Math.PI) / 180;
            const a1 = ((i * 72 - 54) * Math.PI) / 180;
            const R = 6.6 * UNIT;
            return (
              <g
                key={cr.label}
                className="fb-web-hit"
                role="button"
                tabIndex={0}
                aria-label={`${cr.label}: you ${cr.you}, ${PEERS[peer].name} ${PEERS[peer].scores[i]}. ${cr.note}`}
                aria-pressed={active === i}
                onPointerEnter={(e) => e.pointerType === "mouse" && setActive(i)}
                onFocus={() => setActive(i)}
                onClick={() => setActive(i)}
              >
                <path d={`M0 0 L${(Math.cos(a0) * R).toFixed(1)} ${(Math.sin(a0) * R).toFixed(1)} A${R} ${R} 0 0 1 ${(Math.cos(a1) * R).toFixed(1)} ${(Math.sin(a1) * R).toFixed(1)}Z`} fill="transparent" />
                <text className="fb-web-label" data-on={active === i || undefined} data-weak={i === WEAK || undefined} x={lx} y={ly} dy="0.35em" textAnchor={anchor}>
                  {cr.label}
                </text>
              </g>
            );
          })}
        </svg>

        {/* what the chart is compared against: the control sits under what it drives */}
        <div className="fb-cmp">
          <span className="fb-cmp-label" id="fb-cmp-label">
            Compare with
          </span>
          <div className="fb-sk-seg fb-cmp-seg" role="radiogroup" aria-labelledby="fb-cmp-label">
            {PEERS.map((p, i) => (
              <button
                key={p.name}
                type="button"
                role="radio"
                aria-checked={peer === i}
                className="fb-sk-opt fb-cmp-opt"
                data-on={peer === i || undefined}
                onClick={() => pick(i)}
              >
                {peer === i && (
                  <motion.span
                    layoutId="fb-cmp-thumb"
                    className="fb-sk-thumb"
                    style={{ borderRadius: 999 }}
                    transition={reduced ? { duration: 0 } : { type: "spring", duration: 0.5, bounce: 0.34 }}
                  />
                )}
                <span>{p.name}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/** One score on the web: your dot, and the level's riding its shape */
function Vertex({
  i,
  grow,
  level,
  go,
  reduced,
  delay,
  on,
  shown,
}: {
  i: number;
  grow: MotionValue<number>;
  level: MotionValue<number>;
  go: boolean;
  reduced: boolean;
  delay: number;
  on: boolean;
  shown: boolean;
}) {
  const you = YOU[i];
  const x = useTransform(grow, (g) => AXIS[i][0] * floor(you * g) * UNIT);
  const y = useTransform(grow, (g) => AXIS[i][1] * floor(you * g) * UNIT);
  const px = useTransform([grow, level], ([g, v]: number[]) => AXIS[i][0] * floor(v * g) * UNIT);
  const py = useTransform([grow, level], ([g, v]: number[]) => AXIS[i][1] * floor(v * g) * UNIT);
  const weak = i === WEAK;

  return (
    <>
      <motion.g style={{ x: px, y: py }}>
        <motion.circle
          className="fb-web-dot fb-web-dot--peer"
          r={2.8}
          initial={false}
          animate={shown ? { scale: on ? 1.45 : 1, opacity: 1 } : { scale: 0, opacity: 0 }}
          transition={reduced ? { duration: 0 } : { type: "spring", duration: 0.45, bounce: 0.5, delay: on ? 0 : 0.3 + i * 0.04 }}
        />
      </motion.g>
      <motion.g style={{ x, y }}>
        {weak && !reduced && go && <circle className="fb-web-halo" r={7} />}
        <motion.circle
          className="fb-web-dot"
          data-weak={weak || undefined}
          r={3.2}
          initial={reduced ? false : { scale: 0 }}
          animate={go ? { scale: on ? 1.35 : 1 } : { scale: 0 }}
          transition={{ type: "spring", duration: 0.45, bounce: 0.5, delay: reduced || shown ? 0 : delay }}
        />
      </motion.g>
    </>
  );
}

/** A score that counts to its value on arrival, then rolls when it changes */
function Num({ to, from, go, reduced, delay }: { to: number; from: number; go: boolean; reduced: boolean; delay: number }) {
  const v = useMotionValue(reduced ? to : from);
  const text = useTransform(v, (n) => n.toFixed(1));
  const arrived = useRef(false);
  useEffect(() => {
    if (!go) return;
    if (reduced) {
      v.set(to);
      return;
    }
    const a = animate(
      v,
      to,
      arrived.current
        ? { duration: 0.4, ease: EASE }
        : { duration: 0.8, ease: EASE, delay, onComplete: () => (arrived.current = true) },
    );
    return () => a.stop();
  }, [go, reduced, delay, to, v]);
  return <motion.span className="fb-num">{text}</motion.span>;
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

  // The marker cap is one ball with weight. A hop is one ballistic arc under
  // constant gravity: the higher it has to clear, the longer it's in the air.
  // It crouches (deeper for a longer jump), stretches along its direction of
  // travel, lands squashed in proportion to how hard it hit, bounces once
  // more after a big drop, and kicks up a little dust each time. Asked to go
  // somewhere else mid-hop, it finishes this one and then goes.
  const stairs = useRef<HTMLDivElement>(null);
  const steps = useRef<(HTMLButtonElement | null)[]>([]);
  const at = useRef(on); // the tread the ball is on
  const want = useRef(on); // where it has been asked to be
  const busy = useRef(false);
  const run = useRef(0);
  const live = useRef<{ stop: () => void }[]>([]);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const gx = useMotionValue(1); // squash against the tread, from its foot
  const gy = useMotionValue(1);
  const st = useMotionValue(1); // stretch along the flight
  const th = useMotionValue(0); // direction of flight, deg
  const shown = useMotionValue(0);
  const shape = useTransform([gx, gy, st, th], ([a, b, s, t]: number[]) =>
    `translateY(${((1 - b) * 6.5).toFixed(2)}px) scale(${a.toFixed(3)}, ${b.toFixed(3)}) rotate(${t.toFixed(1)}deg) scale(${(1 / s).toFixed(3)}, ${s.toFixed(3)}) rotate(${(-t).toFixed(1)}deg)`,
  );
  const [puffs, setPuffs] = useState<Puff[]>([]);
  const puffId = useRef(0);

  const spot = (i: number) => {
    const b = steps.current[i];
    return b ? { x: b.offsetLeft + 16, y: b.offsetTop - 15 } : null;
  };
  const halt = () => {
    run.current++;
    live.current.forEach((a) => a.stop());
    live.current = [];
    busy.current = false;
  };
  const puff = (px: number, py: number, power: number, kind: Puff["kind"]) => {
    const id = ++puffId.current;
    setPuffs((p) => [...p.slice(-4), { id, x: px + 6.5, y: py + 13, power, kind }]);
    window.setTimeout(() => setPuffs((p) => p.filter((q) => q.id !== id)), 700);
  };

  // Place it without motion when the stairs first lay out, and on resize
  useLayoutEffect(() => {
    const box = stairs.current;
    if (!box) return;
    const place = () => {
      halt();
      at.current = want.current;
      const s = spot(at.current);
      if (!s) return;
      x.set(s.x);
      y.set(s.y);
      gx.set(1);
      gy.set(1);
      st.set(1);
      shown.set(1);
    };
    place();
    const ro = new ResizeObserver(place);
    ro.observe(box);
    return () => ro.disconnect();
    // motion values are stable
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function travel() {
    busy.current = true;
    const token = run.current;
    const go = <T,>(a: T & { stop: () => void }) => {
      live.current.push(a);
      return a;
    };
    const alive = () => token === run.current;

    while (at.current !== want.current) {
      const target = want.current;
      const to = spot(target);
      if (!to) break;
      const x0 = x.get();
      const y0 = y.get();
      const dx = to.x - x0;
      const n = Math.min(1, Math.abs(target - at.current) / 3); // 1 = across all four

      // the arc: clear the higher tread by more the farther it goes
      const apex = Math.min(y0, to.y) - (16 + Math.abs(dx) * 0.11 + n * 10);
      const rise = y0 - apex;
      const fall = to.y - apex;
      const tUp = Math.sqrt((2 * rise) / G);
      const tDown = Math.sqrt((2 * fall) / G);
      const T = tUp + tDown;
      const v0 = G * tUp;
      const vx = dx / T;

      // 1. anticipation: sink into the tread, deeper for a longer jump
      const crouch = 0.07 + n * 0.09;
      await Promise.all([
        go(animate(gy, 0.8 - n * 0.14, { duration: crouch, ease: [0.3, 0, 0.6, 1] })),
        go(animate(gx, 1.16 + n * 0.12, { duration: crouch, ease: [0.3, 0, 0.6, 1] })),
      ]);
      if (!alive()) return;

      // 2. the flight: one parabola, stretched along its velocity
      puff(x0, y0, 0.35 + n * 0.3, "off");
      go(animate(gx, 1, { type: "spring", duration: 0.18, bounce: 0 }));
      go(animate(gy, 1, { type: "spring", duration: 0.18, bounce: 0 }));
      await go(
        animate(0, T, {
          duration: T,
          ease: "linear",
          onUpdate: (t) => {
            const vy = -v0 + G * t;
            x.set(x0 + vx * t);
            y.set(y0 - v0 * t + 0.5 * G * t * t);
            const speed = Math.hypot(vx, vy);
            st.set(1 + Math.min(0.42, speed * 0.00034));
            th.set((Math.atan2(vy, vx) * 180) / Math.PI - 90);
          },
        }),
      );
      if (!alive()) return;
      x.set(to.x);
      y.set(to.y);
      st.set(1);
      at.current = target;

      // 3. impact: squash by how hard it hit, the tread gives, dust
      const hit = G * tDown;
      const a = Math.min(0.5, Math.max(0.2, 0.12 + hit / 2600));
      const tread = steps.current[target];
      if (tread) go(animate(tread, { y: [0, 2 + a * 9, -1, 0] }, { duration: 0.5, times: [0, 0.22, 0.62, 1], ease: "easeOut" }));
      puff(to.x, to.y, a, "land");

      // a big drop has one more small bounce in it
      const extra = fall > 70 ? Math.min(15, fall * 0.13) : 0;
      if (extra && want.current === target) {
        await Promise.all([
          go(animate(gy, [1 - a, 1 - a * 0.5], { duration: 0.07, ease: "easeOut" })),
          go(animate(gx, [1 + a * 0.85, 1 + a * 0.4], { duration: 0.07, ease: "easeOut" })),
        ]);
        if (!alive()) return;
        const tb = Math.sqrt((2 * extra) / G);
        go(animate(gy, 1.08, { duration: tb * 0.6, ease: "easeOut" }));
        go(animate(gx, 0.94, { duration: tb * 0.6, ease: "easeOut" }));
        await go(animate(y, [to.y, to.y - extra, to.y], { duration: tb * 2, times: [0, 0.5, 1], ease: [[0.33, 0.66, 0.66, 1], [0.33, 0, 0.66, 0.33]] }));
        if (!alive()) return;
        const b = a * 0.55;
        go(animate(gy, [1 - b, 1 + b * 0.3, 1], { duration: 0.32, times: [0, 0.4, 1], ease: "easeOut" }));
        go(animate(gx, [1 + b * 0.8, 1 - b * 0.2, 1], { duration: 0.32, times: [0, 0.4, 1], ease: "easeOut" }));
        puff(to.x, to.y, b * 0.7, "land");
        await new Promise((r) => window.setTimeout(r, 90));
      } else {
        // settle: squash, overshoot tall, a smaller squash, rest
        go(animate(gy, [1 - a, 1 + a * 0.32, 1 - a * 0.1, 1], { duration: 0.46, times: [0, 0.3, 0.62, 1], ease: "easeOut" }));
        go(animate(gx, [1 + a * 0.85, 1 - a * 0.22, 1 + a * 0.06, 1], { duration: 0.46, times: [0, 0.3, 0.62, 1], ease: "easeOut" }));
        // asked to go on: push off from the rebound, not from rest
        await new Promise((r) => window.setTimeout(r, want.current === target ? 0 : 140));
      }
      if (!alive()) return;
    }
    busy.current = false;
  }

  useLayoutEffect(() => {
    want.current = on;
    if (reduced) {
      halt();
      at.current = on;
      const s = spot(on);
      if (s) {
        x.set(s.x);
        y.set(s.y);
      }
      return;
    }
    if (!busy.current && at.current !== on) void travel();
    // travel reads refs; motion values are stable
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

        {/* the marker cap, and the dust it kicks up */}
        {puffs.map((p) => (
          <Dust key={p.id} {...p} />
        ))}
        <motion.span className="fb-puck-at" style={{ x, y, opacity: shown }} aria-hidden>
          <motion.span className="fb-puck" style={{ transform: shape }} />
        </motion.span>
      </div>
    </div>
  );
}

/** Gravity for the ball, px/s²: a one-step hop is about a third of a second */
const G = 2600;

type Puff = { id: number; x: number; y: number; power: number; kind: "off" | "land" };

/** A puff on the tread where the ball took off or landed: a flattened ring
 *  and a few specks thrown sideways, bigger for a harder hit */
function Dust({ x, y, power, kind }: Puff) {
  const specks = kind === "land" ? [-1, -0.45, 0.45, 1] : [-1, 1];
  const reach = 9 + power * 26;
  return (
    <span className="fb-dust" style={{ left: x, top: y }} aria-hidden>
      {kind === "land" && (
        <motion.span
          className="fb-dust-ring"
          initial={{ scale: 0.3, opacity: 0.75 }}
          animate={{ scale: 1 + power * 2.2, opacity: 0 }}
          transition={{ duration: 0.5 + power * 0.2, ease: EASE }}
        />
      )}
      {specks.map((d, i) => (
        <motion.i
          key={i}
          className="fb-dust-speck"
          initial={{ x: 0, y: 0, scale: 1, opacity: 0.85 }}
          animate={{ x: d * reach, y: [0, -(4 + power * 12) * (1 - Math.abs(d) * 0.35), 1], scale: 0.3, opacity: 0 }}
          transition={{ duration: 0.42 + power * 0.18, ease: [0.2, 0.7, 0.4, 1], y: { duration: 0.42 + power * 0.18, ease: "easeOut" } }}
        />
      ))}
    </span>
  );
}
