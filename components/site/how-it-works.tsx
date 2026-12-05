"use client";

import {
  AnimatePresence,
  motion,
  useAnimationFrame,
  useInView,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useTransform,
  type MotionValue,
} from "motion/react";
import { ArrowRight, Bell, Pause, Play, RotateCcw } from "lucide-react";
import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { Label } from "@/components/site/sheet";

/**
 * How it works: one round on the clock.
 *
 * A whiteboard over a thirty-minute rail. Everything is driven by one value,
 * the time into the round (`t`, in minutes): the board fills in left to right
 * as the clock runs (questions, then the sketch, then the call), the bell goes
 * at 30:00, and after it the interviewer's red marker goes over the same work,
 * tracing the weak assumption back to the answer it ignored.
 *
 * Because the board is a function of `t`, the rail is a real scrubber: drag
 * back and the sketch un-draws, the stickies lift off. It plays once when it
 * comes into view (about 17 seconds), holds while a mouse is over it, and ends
 * on the finished board with a replay. Reduced motion: the finished board,
 * no playback until asked, no springs.
 *
 * The board is a fixed artboard (wide 920 × 440, compact 340 × 750) scaled
 * to its column. Styles: globals.css, "How it works".
 */

const EASE = [0.22, 1, 0.36, 1] as const;

/** Board minutes: the round is 30, the markup after the bell is drawn as 4 more */
const BELL = 30;
const END = 34;

const CHAPTERS = [
  {
    n: "01",
    name: "Question",
    title: "Question the brief.",
    text: "It leaves things out on purpose. Ask until you know who you’re designing for.",
    from: 0,
    to: 5,
  },
  {
    n: "02",
    name: "Sketch",
    title: "Sketch it.",
    text: "Most of the round goes here. Rough screens are fine; they only have to carry the idea.",
    from: 5,
    to: 22,
  },
  {
    n: "03",
    name: "Make the call",
    title: "Make the call.",
    text: "Name what you’re optimizing for, and what you’re giving up to get it.",
    from: 22,
    to: 30,
  },
  {
    n: "",
    name: "Marked up",
    title: "See it marked up.",
    text: "Your reasoning gets the red pen. Then see how designers from Junior to Lead framed the same brief.",
    from: 30,
    to: 34,
  },
] as const;

/** How fast the board clock runs in each chapter, in board minutes per second */
const SPEED = [1.6, 3.2, 2.2, 0.72];
/** The beat the clock holds on the bell before the red pen comes out, ms */
const BELL_HOLD = 650;

/** When each thing lands on the board, in board minutes */
const AT = {
  brief: 0.15,
  qa1: 1.6,
  qa2: 3.4,
  assume: 22.6,
  opt: 25,
  give: 27.2,
  ring: [30.2, 30.95],
  link: [31.0, 31.9],
  head: [31.85, 32.0],
  note: [31.7, 32.45],
  tick: [32.55, 32.9],
  senior: 33.1,
} as const;

/** The moments where something appears or the chapter changes. The board only
    re-renders when `t` crosses one; strokes read `t` directly. */
const EVENTS = [AT.brief, AT.qa1, AT.qa2, 5, 22, AT.assume, AT.opt, AT.give, BELL, AT.senior].sort((a, b) => a - b);
const quantize = (v: number) => {
  let q = -1;
  for (const e of EVENTS) if (v >= e) q = e;
  return q;
};
const chapterOf = (v: number) => (v < 5 ? 0 : v < 22 ? 1 : v < BELL ? 2 : 3);
const clamp = (v: number) => Math.min(END, Math.max(0, v));

/** Time left on the clock, mm:ss */
function left(v: number) {
  const s = Math.max(0, Math.ceil((BELL - v) * 60));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

export function HowItWorks() {
  const reduced = useReducedMotion() ?? false;
  const stage = useRef<HTMLDivElement>(null);
  const inView = useInView(stage, { amount: 0.35 });

  const t = useMotionValue(0);
  const [q, setQ] = useState(-1);
  const [minute, setMinute] = useState(0);
  const [atEnd, setAtEnd] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [held, setHeld] = useState(false);
  const [focus, setFocus] = useState<number | null>(null);
  const started = useRef(false);
  const dragging = useRef(false);
  const bellWait = useRef(0);

  useMotionValueEvent(t, "change", (v) => {
    const nq = quantize(v);
    setQ((p) => (p === nq ? p : nq));
    setMinute((p) => (p === Math.floor(v) ? p : Math.floor(v)));
    setAtEnd(v >= END);
  });

  // Reduced motion opens on the finished board
  useEffect(() => {
    if (reduced && !started.current) {
      started.current = true;
      t.set(END);
    }
  }, [reduced, t]);

  // Plays once, the first time it is properly in view
  useEffect(() => {
    if (!inView || started.current || reduced) return;
    const id = window.setTimeout(() => {
      started.current = true;
      setPlaying(true);
    }, 350);
    return () => window.clearTimeout(id);
  }, [inView, reduced]);

  useAnimationFrame((_, delta) => {
    if (!playing || held || dragging.current || !inView) return;
    const v = t.get();
    if (v >= END) {
      setPlaying(false);
      return;
    }
    const dt = Math.min(delta, 50);
    if (bellWait.current > 0) {
      bellWait.current -= dt;
      return;
    }
    let next = v + (SPEED[chapterOf(v)] * dt) / 1000;
    if (v < BELL && next >= BELL) {
      next = BELL;
      bellWait.current = BELL_HOLD;
    }
    t.set(Math.min(END, next));
  });

  const seek = (v: number) => {
    bellWait.current = 0;
    t.set(clamp(v));
  };
  const toggle = () => {
    if (atEnd) {
      seek(0);
      setPlaying(true);
      return;
    }
    setPlaying((p) => !p);
  };

  const chapter = chapterOf(q);
  const after = q >= BELL;

  return (
    <section id="how-it-works" className="hw scroll-mt-24">
      <div className="hw-inner">
        <header className="hw-head">
          <Label n="02">Thirty minutes</Label>
          <div className="hw-head-copy">
            <h2 className="hw-title">One round, start to finish.</h2>
            <p className="hw-lead">Thirty minutes on the clock. Here’s where they go.</p>
          </div>
          <Link href="/challenges/split-the-restaurant-bill" className="hw-try">
            Try this brief
            <ArrowRight size={15} strokeWidth={2.25} aria-hidden />
          </Link>
        </header>

        <div
          ref={stage}
          className="hw-stage"
          onPointerEnter={(e) => e.pointerType === "mouse" && setHeld(true)}
          onPointerLeave={() => setHeld(false)}
        >
          <Board t={t} q={q} reduced={reduced} focus={focus} />

          <div className="hw-rail">
            <button
              type="button"
              className="hw-play"
              onClick={toggle}
              aria-label={atEnd ? "Replay the round" : playing ? "Pause the round" : "Play the round"}
            >
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span
                  key={atEnd ? "replay" : playing ? "pause" : "play"}
                  className="hw-play-icon"
                  initial={{ opacity: 0, scale: 0.6, filter: "blur(2px)" }}
                  animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                  exit={{ opacity: 0, scale: 0.6, filter: "blur(2px)" }}
                  transition={{ type: "spring", duration: 0.3, bounce: 0.2 }}
                >
                  {atEnd ? (
                    <RotateCcw size={15} strokeWidth={2.4} aria-hidden />
                  ) : playing ? (
                    <Pause size={14} strokeWidth={0} fill="currentColor" aria-hidden />
                  ) : (
                    <Play size={14} strokeWidth={0} fill="currentColor" aria-hidden />
                  )}
                </motion.span>
              </AnimatePresence>
            </button>

            <Scrubber
              t={t}
              minute={minute}
              chapter={chapter}
              focus={focus}
              setFocus={setFocus}
              seek={seek}
              onGrab={() => {
                dragging.current = true;
                setPlaying(false);
              }}
              onRelease={() => (dragging.current = false)}
            />

            <Clock t={t} after={after} />
          </div>

          <div className="hw-cap" aria-live="polite">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.p
                key={chapter}
                initial={{ opacity: 0, y: 6, filter: "blur(3px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                exit={{ opacity: 0, y: -6, filter: "blur(3px)" }}
                transition={{ duration: 0.32, ease: EASE }}
              >
                <b>{CHAPTERS[chapter].title}</b> {CHAPTERS[chapter].text}
              </motion.p>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------------- The rail ---------------- */

const pct = (v: number) => `${(v / END) * 100}%`;

function Scrubber({
  t,
  minute,
  chapter,
  focus,
  setFocus,
  seek,
  onGrab,
  onRelease,
}: {
  t: MotionValue<number>;
  minute: number;
  chapter: number;
  focus: number | null;
  setFocus: (n: number | null) => void;
  seek: (v: number) => void;
  onGrab: () => void;
  onRelease: () => void;
}) {
  const track = useRef<HTMLDivElement>(null);
  const [grabbed, setGrabbed] = useState(false);
  const head = useTransform(t, (v) => pct(v));

  const fromX = (x: number) => {
    const r = track.current?.getBoundingClientRect();
    if (!r) return 0;
    return ((x - r.left) / r.width) * END;
  };
  const down = (e: PointerEvent<HTMLDivElement>) => {
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // a pointer the browser no longer tracks: scrub without capture
    }
    setGrabbed(true);
    onGrab();
    seek(fromX(e.clientX));
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    if (grabbed) seek(fromX(e.clientX));
  };
  const up = () => {
    setGrabbed(false);
    onRelease();
  };
  const key = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? 5 : 1;
    const map: Record<string, number> = {
      ArrowRight: t.get() + step,
      ArrowUp: t.get() + step,
      ArrowLeft: t.get() - step,
      ArrowDown: t.get() - step,
      PageUp: t.get() + 5,
      PageDown: t.get() - 5,
      Home: 0,
      End: END,
    };
    if (!(e.key in map)) return;
    e.preventDefault();
    onGrab();
    seek(Math.round(map[e.key]));
    onRelease();
  };

  const c = CHAPTERS[chapter];
  const valueText = minute >= BELL ? `After the bell: ${c.name.toLowerCase()}` : `${minute} of 30 minutes, ${c.name.toLowerCase()}`;

  return (
    <div className="hw-scrub" data-grabbed={grabbed || undefined}>
      <div className="hw-chapters">
        {CHAPTERS.map((ch, i) => (
          <button
            key={ch.name}
            type="button"
            className="hw-ch"
            data-on={i === chapter || undefined}
            data-after={i === 3 || undefined}
            style={{ left: pct(ch.from), width: pct(ch.to - ch.from) }}
            onClick={() => {
              onGrab();
              seek(ch.from + (i === 3 ? 0 : 0.001));
              onRelease();
            }}
            onPointerEnter={() => setFocus(i)}
            onPointerLeave={() => setFocus(null)}
            onFocus={() => setFocus(i)}
            onBlur={() => setFocus(null)}
            aria-label={`Go to ${ch.title.replace(".", "")}`}
          >
            <span className="hw-ch-n">{ch.n || <Bell size={11} strokeWidth={2.4} aria-hidden />}</span>
            <span className="hw-ch-name">{ch.name}</span>
            {i < 3 && <span className="hw-ch-min">{ch.to - ch.from} min</span>}
          </button>
        ))}
      </div>

      <div
        ref={track}
        className="hw-track"
        role="slider"
        tabIndex={0}
        aria-label="Time into the round"
        aria-valuemin={0}
        aria-valuemax={END}
        aria-valuenow={minute}
        aria-valuetext={valueText}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onKeyDown={key}
      >
        <span className="hw-ruler" aria-hidden />
        {CHAPTERS.map((ch, i) => (
          <Segment key={ch.name} t={t} from={ch.from} to={ch.to} after={i === 3} dim={focus !== null && focus !== i} />
        ))}
        <motion.span className="hw-head-at" style={{ left: head }} aria-hidden>
          <span className="hw-knob" />
        </motion.span>
      </div>
    </div>
  );
}

function Segment({ t, from, to, after, dim }: { t: MotionValue<number>; from: number; to: number; after: boolean; dim: boolean }) {
  const fill = useTransform(t, [from, to], [0, 1], { clamp: true });
  return (
    <span className="hw-seg" data-after={after || undefined} data-dim={dim || undefined} style={{ left: pct(from), width: pct(to - from) }} aria-hidden>
      <motion.i style={{ scaleX: fill }} />
    </span>
  );
}

function Clock({ t, after }: { t: MotionValue<number>; after: boolean }) {
  const text = useTransform(t, left);
  return (
    <div className="hw-clock" data-after={after || undefined} aria-hidden>
      <AnimatePresence mode="popLayout" initial={false}>
        {after ? (
          <motion.span
            key="time"
            className="hw-clock-time"
            initial={{ opacity: 0, scale: 1.5, rotate: -6 }}
            animate={{ opacity: 1, scale: 1, rotate: -3 }}
            exit={{ opacity: 0, scale: 0.8 }}
            transition={{ type: "spring", duration: 0.45, bounce: 0.45 }}
          >
            Time.
          </motion.span>
        ) : (
          <motion.span
            key="left"
            className="hw-clock-left"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            transition={{ duration: 0.25, ease: EASE }}
          >
            <motion.span className="hw-clock-n">{text}</motion.span>
            <span className="hw-clock-unit">left</span>
          </motion.span>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ---------------- The board ---------------- */

type Layout = "wide" | "compact";
const ART = { wide: { w: 920, h: 440 }, compact: { w: 340, h: 760 } } as const;
type Pos = { x: number; y: number; w?: number; h?: number; r?: number };
type Place = Record<Layout, Pos>;

const P = {
  brief: { wide: { x: 26, y: 26, w: 244 }, compact: { x: 16, y: 16, w: 230 } },
  qa1: { wide: { x: 24, y: 166, w: 148, r: -2.5 }, compact: { x: 14, y: 146, w: 150, r: -2.5 } },
  qa2: { wide: { x: 118, y: 252, w: 160, r: 2 }, compact: { x: 176, y: 152, w: 150, r: 2 } },
  sketch: { wide: { x: 322, y: 34 }, compact: { x: 22, y: 270 } },
  assume: { wide: { x: 652, y: 36, w: 214, r: -1.5 }, compact: { x: 168, y: 284, w: 156, r: -1.5 } },
  ring: { wide: { x: 634, y: 16, w: 252, h: 118 }, compact: { x: 150, y: 266, w: 190, h: 134 } },
  link: { wide: { x: 0, y: 0, w: 920, h: 440 }, compact: { x: 0, y: 0, w: 340, h: 760 } },
  note: { wide: { x: 368, y: 380 }, compact: { x: 158, y: 412 } },
  call: { wide: { x: 652, y: 152, w: 214, r: 0.6 }, compact: { x: 16, y: 540, w: 308, r: 0.6 } },
  tick: { wide: { x: 848, y: 158 }, compact: { x: 286, y: 546 } },
  senior: { wide: { x: 640, y: 300, w: 262 }, compact: { x: 16, y: 670, w: 308 } },
} satisfies Record<string, Place>;

/* The interviewer's line from the answer that was given to the assumption that
   ignored it: out of the sticky, under the sketch, up into the ring. */
const LINK = {
  wide: {
    line: "M286 300 C360 374 520 384 590 322 C618 296 628 214 646 132",
    head: "M636 141 L646 131 L651 145",
  },
  compact: null,
};

function useArtboard() {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(920);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    // A zero reading (the element mid-layout) would scale the board to nothing
    const measure = () => {
      const w = el.getBoundingClientRect().width;
      if (w > 0) setWidth(w);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const layout: Layout = width < 600 ? "compact" : "wide";
  const art = ART[layout];
  const scale = Math.min(1.16, width / art.w);
  const offset = Math.max(0, (width - art.w * scale) / 2);
  return { ref, layout, art, scale, offset };
}

function Board({ t, q, reduced, focus }: { t: MotionValue<number>; q: number; reduced: boolean; focus: number | null }) {
  const { ref, layout, art, scale, offset } = useArtboard();
  const at = (p: Place): CSSProperties => {
    const v = p[layout];
    return { left: v.x, top: v.y, width: v.w, height: v.h };
  };
  const rot = (p: Place) => (p[layout] as Pos).r ?? 0;
  const on = (when: number) => q >= when;
  const ring = P.ring[layout];
  const link = LINK[layout];

  // Which marker is out of the tray: black while drawing, red while marking up
  const black = q >= 5 && q < BELL;
  const red = q >= BELL && q < AT.senior;

  return (
    <div className="hw-whiteboard">
      <div className="hw-frame">
        <div ref={ref} className="hw-board" style={{ height: art.h * scale }}>
          {layout === "wide" && <Ghosts />}
          <div
            className="hw-art"
            data-focus={focus ?? undefined}
            style={{ width: art.w, height: art.h, left: offset, transform: `scale(${scale})` }}
          >
            {/* 01: the brief, and what asking it got */}
            <Piece on={on(AT.brief)} style={at(P.brief)} r={0} ch={0} reduced={reduced} kind="card">
              <div className="hw-brief">
                <span className="hw-brief-title">Split the restaurant bill</span>
                <span className="hw-brief-meta">Mid level · 30 min</span>
                <span className="hw-line" style={{ width: "92%" }} />
                <span className="hw-line" style={{ width: "78%" }} />
                <span className="hw-line" style={{ width: "54%" }} />
              </div>
            </Piece>
            <Piece on={on(AT.qa1)} style={at(P.qa1)} r={rot(P.qa1)} ch={0} reduced={reduced} kind="sticky">
              <Sticky q="Who usually pays?" a="The organizer, upfront." />
            </Piece>
            <Piece on={on(AT.qa2)} style={at(P.qa2)} r={rot(P.qa2)} ch={0} reduced={reduced} kind="sticky">
              <Sticky q="Does everyone have the app?" a="1 in 4 don’t." />
            </Piece>

            {/* 02: the sketch, drawn as the clock runs */}
            <div className="hw-abs" data-ch={1} style={at(P.sketch)}>
              <SketchArt layout={layout} t={t} />
            </div>

            {/* 03: the call */}
            <Piece on={on(AT.assume)} style={at(P.assume)} r={rot(P.assume)} ch={2} reduced={reduced} kind="sticky">
              <div className="hw-sticky">
                <span className="hw-sticky-label">Assumption</span>
                <span className="hw-sticky-q">Design for the person who paid.</span>
              </div>
            </Piece>
            <Piece on={on(AT.opt)} style={at(P.call)} r={rot(P.call)} ch={2} reduced={reduced} kind="card">
              <div className="hw-call">
                <span className="hw-call-row hw-call-row--opt">
                  <i aria-hidden />
                  <span className="hw-call-label">Optimizes for</span>
                  <span className="hw-call-text">Getting paid back fast</span>
                </span>
                <motion.span
                  className="hw-call-row hw-call-row--give"
                  initial={false}
                  animate={on(AT.give) ? { opacity: 1, x: 0 } : { opacity: 0, x: -6 }}
                  transition={reduced ? { duration: 0 } : { duration: 0.35, ease: EASE }}
                >
                  <i aria-hidden />
                  <span className="hw-call-label">Gives up</span>
                  <span className="hw-call-text">Splitting by item</span>
                </motion.span>
              </div>
            </Piece>

            {/* After the bell: the red pen */}
            <svg
              className="hw-abs hw-ink"
              data-ch={3}
              style={at(P.ring)}
              viewBox={`0 0 ${ring.w} ${ring.h}`}
              aria-hidden
            >
              <Stroke t={t} span={AT.ring} d={ringPath(ring.w ?? 0, ring.h ?? 0)} width={2.4} />
            </svg>
            {link && (
              <svg className="hw-abs hw-ink" data-ch={3} style={at(P.link)} viewBox={`0 0 ${art.w} ${art.h}`} aria-hidden>
                <Stroke t={t} span={AT.link} d={link.line} width={2.2} />
                <Stroke t={t} span={AT.head} d={link.head} width={2.2} />
              </svg>
            )}
            <Note t={t} style={at(P.note)} layout={layout}>
              what about the 1 in 4?
            </Note>
            <svg className="hw-abs hw-ink hw-tick" data-ch={3} style={at(P.tick)} viewBox="0 0 34 30" aria-hidden>
              <Stroke t={t} span={AT.tick} d="M4 16 C8 19 11 23 13 26 C17 17 23 9 31 3" width={2.6} />
            </svg>
            <Piece on={on(AT.senior)} style={at(P.senior)} r={0} ch={3} reduced={reduced} kind="card">
              <div className="hw-compare">
                <span className="hw-compare-level">Senior</span>
                <span className="hw-compare-text">The product is the awkward moment of asking, not the arithmetic.</span>
              </div>
            </Piece>
          </div>
        </div>
      </div>

      {/* The ledge under the board, and what's lying on it */}
      <div className="hw-tray" aria-hidden>
        <span className="hw-pen hw-pen--black" data-out={black || undefined} />
        <span className="hw-pen hw-pen--red" data-out={red || undefined} />
        <span className="hw-eraser" />
      </div>
    </div>
  );
}

/** Faint traces of earlier rounds, never quite wiped */
function Ghosts() {
  return (
    <svg className="hw-ghosts" viewBox="0 0 920 440" preserveAspectRatio="none" aria-hidden>
      <g fill="none" stroke="#111" strokeWidth={14} strokeLinecap="round">
        <path d="M720 404 C770 392 830 398 884 384" />
        <path d="M40 410 C90 402 140 408 196 398" />
      </g>
    </svg>
  );
}

/** A loose marker ellipse round a w × h box, overshooting its start like a real one */
function ringPath(w: number, h: number) {
  const X = (v: number) => ((v / 100) * w).toFixed(1);
  const Y = (v: number) => ((v / 100) * h).toFixed(1);
  return `M${X(30)} ${Y(7)} C${X(62)} ${Y(0)} ${X(96)} ${Y(8)} ${X(97)} ${Y(44)} C${X(98)} ${Y(82)} ${X(70)} ${Y(95)} ${X(40)} ${Y(93)} C${X(12)} ${Y(91)} ${X(2)} ${Y(72)} ${X(3)} ${Y(48)} C${X(4)} ${Y(22)} ${X(22)} ${Y(8)} ${X(52)} ${Y(6)}`;
}

/** A marker stroke whose length is the clock: drawn between span[0] and span[1] */
function Stroke({
  t,
  span,
  d,
  width,
  ink = "#e5484d",
}: {
  t: MotionValue<number>;
  span: readonly [number, number];
  d: string;
  width: number;
  ink?: string;
}) {
  const pathLength = useTransform(t, [span[0], span[1]], [0, 1], { clamp: true });
  const opacity = useTransform(t, (v) => (v > span[0] ? 1 : 0));
  return (
    <motion.path
      d={d}
      fill="none"
      stroke={ink}
      strokeWidth={width}
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ pathLength, opacity }}
    />
  );
}

/** The interviewer's words, written left to right as the clock runs */
function Note({ t, style, layout, children }: { t: MotionValue<number>; style: CSSProperties; layout: Layout; children: ReactNode }) {
  const clip = useTransform(t, (v) => {
    const p = Math.min(1, Math.max(0, (v - AT.note[0]) / (AT.note[1] - AT.note[0])));
    return `inset(-8px ${((1 - p) * 100).toFixed(1)}% -8px -8px)`;
  });
  return (
    <motion.span className="hw-abs hw-note v2-marker" data-ch={3} data-layout={layout} style={{ ...style, clipPath: clip }}>
      {children}
    </motion.span>
  );
}

/**
 * Something placed on the board: it comes down from just above, a touch larger
 * and more turned, and settles at its own angle. Scrubbing back lifts it off.
 */
function Piece({
  on,
  style,
  r,
  ch,
  reduced,
  kind,
  children,
}: {
  on: boolean;
  style: CSSProperties;
  r: number;
  ch: number;
  reduced: boolean;
  kind: "card" | "sticky";
  children: ReactNode;
}) {
  return (
    <div className="hw-abs" data-ch={ch} style={style}>
      <motion.div
        className={`hw-piece hw-piece--${kind}`}
        initial={false}
        animate={on ? { opacity: 1, y: 0, scale: 1, rotate: r } : { opacity: 0, y: -16, scale: 1.06, rotate: r + (r < 0 ? -4 : 4) }}
        transition={
          reduced
            ? { duration: 0 }
            : on
              ? { default: { type: "spring", duration: 0.6, bounce: 0.32 }, opacity: { duration: 0.18, ease: EASE } }
              : { duration: 0.2, ease: EASE }
        }
      >
        {children}
      </motion.div>
    </div>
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
const OUTLINES = new Set([PHONE_1[0], PHONE_2[0]]);

/** The sketch spans most of chapter 02: pen down at 5:36, done by about 20:00 */
const SKETCH = [5.6, 20.2] as const;

/** Each stroke's span on the clock: outlines take longer than the marks inside them */
function spansFor(strokes: string[]) {
  const weights = strokes.map((d) => (OUTLINES.has(d) ? 2.2 : 1));
  const total = weights.reduce((a, b) => a + b, 0);
  const ends = weights.map((_, i) => weights.slice(0, i + 1).reduce((a, b) => a + b, 0) / total);
  const at = (f: number) => SKETCH[0] + (SKETCH[1] - SKETCH[0]) * f;
  return ends.map((e, i) => [at(i ? ends[i - 1] : 0), at(e)] as [number, number]);
}
const STROKES = { wide: [...PHONE_1, ...ARROW, ...PHONE_2], compact: PHONE_1 };
const SPANS = { wide: spansFor(STROKES.wide), compact: spansFor(STROKES.compact) };

function SketchArt({ layout, t }: { layout: Layout; t: MotionValue<number> }) {
  const strokes = STROKES[layout];
  const spans = SPANS[layout];
  const w = layout === "wide" ? 302 : 126;
  return (
    <svg className="hw-sketch" width={w} height={244} viewBox={`0 0 ${w} 244`} aria-hidden>
      {strokes.map((d, i) => (
        <Stroke key={i} t={t} span={spans[i]} d={d} width={2.2} ink="#1d1d1c" />
      ))}
    </svg>
  );
}
