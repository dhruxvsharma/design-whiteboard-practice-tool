"use client";

import { AnimatePresence, motion, useInView, useReducedMotion } from "motion/react";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

/**
 * How it works: one round, start to finish, on one board.
 *
 * Three steps on the left, one whiteboard on the right. Each step adds to the
 * same board, so by the last one the visitor has watched a round take shape:
 *  1. Question the brief: the brief, then two questions answered on stickies.
 *  2. Make the call: an assumption, a marker sketch, and the pair every
 *     decision has (what it optimizes for, what it gives up).
 *  3. See it marked up: the interviewer's red marker over that same work, a
 *     ring round the weak assumption (it ignores what step 1 learned) and a
 *     tick by the clear tradeoff. The hero's red-marker gesture, again.
 *
 * Steps advance on their own while the section is in view, with a thin bar
 * running down under the active one (a nod to the interview clock). Hover or
 * focus pauses; clicking a step jumps to it. Earlier work stays on the board;
 * it clears only when the cycle starts over. Reduced motion: no auto-advance,
 * and each step shows its finished board at once.
 *
 * The board is drawn on a fixed artboard (wide 640 × 460, compact 340 × 540)
 * scaled to its column, so the composition holds at every width.
 * Styles: globals.css, "How it works".
 */

const EASE = [0.22, 1, 0.36, 1] as const;
const MARKER_EASE = [0.65, 0, 0.35, 1] as const;

const STEPS = [
  {
    title: "Question the brief",
    text: "Every brief leaves things out on purpose. Ask the interviewer until you know who you’re designing for.",
    hold: 6.5,
  },
  {
    title: "Make the call",
    text: "Sketch it, then say what you’re optimizing for and what you’re giving up.",
    hold: 7,
  },
  {
    title: "See it marked up",
    text: "Feedback on your reasoning, then how designers from Junior to Lead framed the same problem.",
    hold: 8.5,
  },
] as const;

export function HowItWorks() {
  const section = useRef<HTMLElement>(null);
  const inView = useInView(section, { amount: 0.45 });
  const reduced = useReducedMotion() ?? false;

  // -1 is the cleared board between cycles
  const [step, setStep] = useState(reduced ? 2 : -1);
  const [started, setStarted] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [pinned, setPinned] = useState(false); // a click stops the tour

  useEffect(() => {
    if (inView && !started) {
      setStarted(true);
      if (!reduced && !pinned) setStep(0);
    }
  }, [inView, started, reduced, pinned]);

  const next = useCallback(() => {
    setStep((s) => {
      if (s < STEPS.length - 1) return s + 1;
      // Clear the board, then start over
      window.setTimeout(() => setStep(0), 650);
      return -1;
    });
  }, []);

  const auto = !reduced && !pinned;
  const running = auto && inView && !hovered && !focused && step >= 0;

  return (
    <section
      ref={section}
      id="how-it-works"
      className="hw scroll-mt-24"
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) setFocused(false);
      }}
    >
      <div className="hw-inner">
        <header className="hw-head">
          <h2 className="hw-title">One round, start to finish.</h2>
          <p className="hw-lead">About 30 minutes. Most of it is thinking.</p>
        </header>

        <div className="hw-body">
          <div className="hw-side">
            <div className="hw-steps" role="tablist" aria-orientation="vertical" aria-label="Steps of a round">
              {STEPS.map((s, i) => {
                const on = i === Math.max(step, 0);
                return (
                  <button
                    key={s.title}
                    type="button"
                    role="tab"
                    id={`hw-tab-${i}`}
                    aria-selected={on}
                    aria-controls="hw-board"
                    className="hw-step"
                    data-on={on || undefined}
                    data-done={i < step || undefined}
                    onClick={() => {
                      setPinned(true);
                      setStep(i);
                    }}
                  >
                    <span className="hw-step-title">{s.title}</span>
                    <AnimatePresence initial={false}>
                      {on && (
                        <motion.span
                          key="more"
                          className="hw-step-more"
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{
                            height: { type: "spring", duration: 0.5, bounce: 0 },
                            opacity: { duration: 0.25, ease: EASE },
                          }}
                        >
                          <span className="hw-step-text">{s.text}</span>
                          {auto && (
                            <span className="hw-progress" aria-hidden>
                              <i
                                key={`${i}-${step}`}
                                data-run={running || undefined}
                                style={{ "--hold": `${s.hold}s` } as CSSProperties}
                                onAnimationEnd={next}
                              />
                            </span>
                          )}
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </button>
                );
              })}
            </div>
            <Link href="/challenges/split-the-restaurant-bill" className="hw-try">
              Try the restaurant bill brief
              <ArrowRight size={15} strokeWidth={2.25} aria-hidden />
            </Link>
          </div>

          <Board step={step} reduced={reduced} />
        </div>
      </div>
    </section>
  );
}

/* ---------------- The board ---------------- */

type Layout = "wide" | "compact";
const ART = { wide: { w: 640, h: 492 }, compact: { w: 340, h: 690 } } as const;
type Pos = { x: number; y: number; w?: number; h?: number; r?: number };
type Place = Record<Layout, Pos>;

const P = {
  brief: { wide: { x: 28, y: 28, w: 236 }, compact: { x: 16, y: 16, w: 212 } },
  qa1: { wide: { x: 292, y: 30, w: 152, r: -2.5 }, compact: { x: 14, y: 140, w: 150, r: -2.5 } },
  qa2: { wide: { x: 464, y: 44, w: 148, r: 2 }, compact: { x: 178, y: 150, w: 146, r: 2 } },
  assume: { wide: { x: 30, y: 176, w: 214, r: -1.5 }, compact: { x: 16, y: 270, w: 176, r: -1.5 } },
  ring: { wide: { x: 12, y: 160, w: 250, h: 106 }, compact: { x: 2, y: 254, w: 204, h: 104 } },
  note: { wide: { x: 60, y: 274 }, compact: { x: 18, y: 372 } },
  tags: { wide: { x: 30, y: 312 }, compact: { x: 16, y: 528 } },
  tick: { wide: { x: 270, y: 314 }, compact: { x: 262, y: 528 } },
  senior: { wide: { x: 30, y: 396, w: 290 }, compact: { x: 16, y: 612, w: 308 } },
  sketch: { wide: { x: 318, y: 176 }, compact: { x: 206, y: 266 } },
} satisfies Record<string, Place>;

function useArtboard() {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(640);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => setWidth(el.getBoundingClientRect().width);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const layout: Layout = width < 520 ? "compact" : "wide";
  const art = ART[layout];
  const scale = Math.min(1.12, width / art.w);
  // Centred when the column is wider than the artboard at its largest
  const offset = Math.max(0, (width - art.w * scale) / 2);
  return { ref, layout, art, scale, offset };
}

function Board({ step, reduced }: { step: number; reduced: boolean }) {
  const { ref, layout, art, scale, offset } = useArtboard();
  const at = (p: Place): CSSProperties => {
    const v = p[layout];
    return { left: v.x, top: v.y, width: v.w, height: v.h, "--r": `${v.r ?? 0}deg` } as CSSProperties;
  };
  const show = (n: number) => step >= n;

  return (
    <div
      ref={ref}
      id="hw-board"
      role="tabpanel"
      aria-labelledby={`hw-tab-${Math.max(step, 0)}`}
      aria-label="The board after this step"
      className="hw-board"
      style={{ height: art.h * scale }}
    >
      <div className="ht-board-grid hw-board-grid" aria-hidden />
      <div className="hw-art" style={{ width: art.w, height: art.h, left: offset, transform: `scale(${scale})` }}>
        <AnimatePresence>
          {show(0) && (
            <Piece key="brief" style={at(P.brief)} delay={0} reduced={reduced} kind="card">
              <div className="hw-brief">
                <span className="hw-brief-title">Split the restaurant bill</span>
                <span className="hw-brief-meta">Mid level · 30 min</span>
                <span className="hw-line" style={{ width: "92%" }} />
                <span className="hw-line" style={{ width: "78%" }} />
                <span className="hw-line" style={{ width: "54%" }} />
              </div>
            </Piece>
          )}
          {show(0) && (
            <Piece key="qa1" style={at(P.qa1)} delay={0.55} reduced={reduced} kind="sticky">
              <Sticky q="Who usually pays?" a="The organizer, upfront." />
            </Piece>
          )}
          {show(0) && (
            <Piece key="qa2" style={at(P.qa2)} delay={0.95} reduced={reduced} kind="sticky">
              <Sticky q="Does everyone have the app?" a="1 in 4 don’t." />
            </Piece>
          )}

          {show(1) && (
            <Piece key="assume" style={at(P.assume)} delay={0} reduced={reduced} kind="sticky">
              <div className="hw-sticky">
                <span className="hw-sticky-label">Assumption</span>
                <span className="hw-sticky-q">Design for the person who paid.</span>
              </div>
            </Piece>
          )}
          {show(1) && (
            <motion.div key="sketch" className="hw-abs" style={at(P.sketch)} exit={{ opacity: 0, transition: { duration: 0.25 } }}>
              <SketchArt layout={layout} reduced={reduced} delay={0.35} />
            </motion.div>
          )}
          {show(1) && (
            <motion.div
              key="tags"
              className="hw-abs hw-tags"
              style={at(P.tags)}
              exit={{ opacity: 0, transition: { duration: 0.25 } }}
            >
              <Tag kind="opt" label="Optimizes for" text="getting paid back fast" delay={1.5} reduced={reduced} />
              <Tag kind="give" label="Gives up" text="splitting by item" delay={1.68} reduced={reduced} />
            </motion.div>
          )}

          {show(2) && (
            <motion.svg
              key="ring"
              className="hw-abs hw-ring"
              style={at(P.ring)}
              viewBox={`0 0 ${P.ring[layout].w} ${P.ring[layout].h}`}
              exit={{ opacity: 0, transition: { duration: 0.25 } }}
              aria-hidden
            >
              <motion.path
                d={ring(P.ring[layout].w, P.ring[layout].h)}
                fill="none"
                stroke="#e5484d"
                strokeWidth={2.4}
                strokeLinecap="round"
                {...drawn(0.25, 0.7, reduced)}
              />
            </motion.svg>
          )}
          {show(2) && (
            <motion.span
              key="note"
              className="hw-abs hw-note v2-marker"
              style={at(P.note)}
              initial={reduced ? false : { opacity: 0, y: 3 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, transition: { duration: 0.25 } }}
              transition={{ duration: 0.35, ease: EASE, delay: reduced ? 0 : 1.0 }}
            >
              what about the 1 in 4?
            </motion.span>
          )}
          {show(2) && (
            <motion.svg
              key="tick"
              className="hw-abs hw-tick"
              style={at(P.tick)}
              viewBox="0 0 34 30"
              exit={{ opacity: 0, transition: { duration: 0.25 } }}
              aria-hidden
            >
              <motion.path
                d="M4 16 C8 19 11 23 13 26 C17 17 23 9 31 3"
                fill="none"
                stroke="#e5484d"
                strokeWidth={2.6}
                strokeLinecap="round"
                strokeLinejoin="round"
                {...drawn(1.65, 0.4, reduced)}
              />
            </motion.svg>
          )}
          {show(2) && (
            <Piece key="senior" style={at(P.senior)} delay={2.1} reduced={reduced} kind="card">
              <div className="hw-compare">
                <span className="hw-compare-level">Senior</span>
                <span className="hw-compare-text">The product is the awkward moment of asking, not the arithmetic.</span>
              </div>
            </Piece>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

/** A loose marker ellipse round a w × h box, overshooting its start like a real one */
function ring(w: number, h: number) {
  const X = (v: number) => ((v / 100) * w).toFixed(1);
  const Y = (v: number) => ((v / 100) * h).toFixed(1);
  return `M${X(30)} ${Y(7)} C${X(62)} ${Y(0)} ${X(96)} ${Y(8)} ${X(97)} ${Y(44)} C${X(98)} ${Y(82)} ${X(70)} ${Y(95)} ${X(40)} ${Y(93)} C${X(12)} ${Y(91)} ${X(2)} ${Y(72)} ${X(3)} ${Y(48)} C${X(4)} ${Y(22)} ${X(22)} ${Y(8)} ${X(52)} ${Y(6)}`;
}

/** A marker stroke being drawn: pen down at `delay`, across `dur` seconds */
function drawn(delay: number, dur: number, reduced: boolean) {
  return {
    initial: reduced ? false : { pathLength: 0, opacity: 0 },
    animate: { pathLength: 1, opacity: 1 },
    transition: {
      pathLength: { duration: dur, ease: MARKER_EASE, delay: reduced ? 0 : delay },
      opacity: { duration: 0.01, delay: reduced ? 0 : delay },
    },
  } as const;
}

/**
 * Something placed on the board: it comes down from just above, a touch
 * larger and more turned, and settles at its own angle.
 */
function Piece({
  style,
  delay,
  reduced,
  kind,
  children,
}: {
  style: CSSProperties;
  delay: number;
  reduced: boolean;
  kind: "card" | "sticky";
  children: ReactNode;
}) {
  const r = parseFloat(String((style as Record<string, string>)["--r"] ?? "0"));
  return (
    <motion.div
      className={`hw-abs hw-piece hw-piece--${kind}`}
      style={style}
      initial={reduced ? false : { opacity: 0, y: -14, scale: 1.05, rotate: r + (r < 0 ? -3 : 3) }}
      animate={{ opacity: 1, y: 0, scale: 1, rotate: r }}
      exit={{ opacity: 0, scale: 0.98, transition: { duration: 0.25, ease: EASE } }}
      transition={{
        default: { type: "spring", duration: 0.6, bounce: 0.25, delay: reduced ? 0 : delay },
        opacity: { duration: 0.2, ease: EASE, delay: reduced ? 0 : delay },
      }}
    >
      {children}
    </motion.div>
  );
}

function Sticky({ q, a }: { q: string; a: string }) {
  return (
    <div className="hw-sticky">
      <span className="hw-sticky-q">{q}</span>
      <span className="hw-sticky-a">{a}</span>
    </div>
  );
}

function Tag({ kind, label, text, delay, reduced }: { kind: "opt" | "give"; label: string; text: string; delay: number; reduced: boolean }) {
  return (
    <motion.span
      className={`hw-tag hw-tag--${kind}`}
      initial={reduced ? false : { opacity: 0, scale: 0.92, x: -6 }}
      animate={{ opacity: 1, scale: 1, x: 0 }}
      transition={{
        default: { type: "spring", duration: 0.45, bounce: 0.2, delay: reduced ? 0 : delay },
        opacity: { duration: 0.2, delay: reduced ? 0 : delay },
      }}
      style={{ originX: 0 }}
    >
      <i aria-hidden />
      <span className="hw-tag-label">{label}</span> {text}
    </motion.span>
  );
}

/* A two-screen flow in marker: who owes what, then the request sent. The
   compact board shows the first screen only. */
const PHONE_1 = [
  "M10 14 C9 70 10 160 11 222 C11 230 15 233 22 233 L106 232 C113 232 116 229 116 221 L115 20 C115 13 112 10 105 10 L22 10 C15 10 10 14 10 14",
  "M26 34 L76 33",
  "M27 64 C27 58 33 56 37 58 C42 61 40 69 34 70 C29 71 27 67 27 64 M48 63 L80 62 M90 63 L101 63",
  "M27 96 C27 90 33 88 37 90 C42 93 40 101 34 102 C29 103 27 99 27 96 M48 95 L76 94 M90 95 L101 95",
  "M27 128 C27 122 33 120 37 122 C42 125 40 133 34 134 C29 135 27 131 27 128 M48 127 L82 126 M90 127 L101 127",
  "M26 202 C26 196 29 194 35 194 L92 193 C98 193 101 196 101 202 C101 208 98 211 92 211 L35 211 C29 211 26 208 26 202",
];
const ARROW = ["M128 118 C142 112 158 112 172 118", "M164 110 L173 118 L163 124"];
const PHONE_2 = [
  "M186 14 C185 70 186 160 187 222 C187 230 191 233 198 233 L282 232 C289 232 292 229 292 221 L291 20 C291 13 288 10 281 10 L198 10 C191 10 186 14 186 14",
  "M239 70 C222 70 214 84 216 96 C218 110 230 118 242 116 C256 114 264 102 262 88 C260 76 252 70 239 70",
  "M228 93 L236 101 L251 84",
  "M210 140 L268 139 M220 152 L258 152",
  "M202 202 C202 196 205 194 211 194 L268 193 C274 193 277 196 277 202 C277 208 274 211 268 211 L211 211 C205 211 202 208 202 202",
];

function SketchArt({ layout, reduced, delay }: { layout: Layout; reduced: boolean; delay: number }) {
  const strokes = layout === "wide" ? [...PHONE_1, ...ARROW, ...PHONE_2] : PHONE_1;
  const w = layout === "wide" ? 302 : 126;
  return (
    <svg className="hw-sketch" width={w} height={244} viewBox={`0 0 ${w} 244`} aria-hidden>
      <g fill="none" stroke="#1d1d1c" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
        {strokes.map((d, i) => (
          <motion.path key={i} d={d} {...drawn(delay + i * 0.07, i === 0 || d === PHONE_2[0] ? 0.55 : 0.28, reduced)} />
        ))}
      </g>
    </svg>
  );
}
