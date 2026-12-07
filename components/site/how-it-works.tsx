"use client";

import {
  AnimatePresence,
  animate,
  motion,
  useAnimationFrame,
  useInView,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useSpring,
  useTransform,
  type MotionValue,
  type TargetAndTransition,
  type Transition,
} from "motion/react";
import { ArrowRight, Bell, Pause, Play, RotateCcw } from "lucide-react";
import Link from "next/link";
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { Label } from "@/components/site/sheet";

/**
 * How it works: one round on the clock.
 *
 * A whiteboard over a thirty-minute rail. Everything is driven by one value,
 * the time into the round (`t`, in minutes). The round runs the way a real one
 * does, left to right along a board wider than the view:
 *   01 brief   the problem statement goes up, gets labelled, key words underlined
 *   02 ask     questions on stickies, the interviewer's answers under them
 *   03 map     the journey in marker, with the moment that hurts starred
 *   04 sketch  two screens, drawn from the map
 *   05 decide  what it optimizes for and what it gives up, written and boxed
 * A camera follows the work along the board. At the bell it pulls back to the
 * whole board, and the interviewer's red marker traces the weak assumption
 * back to the answer it ignored.
 *
 * Because the board (and the camera) are a function of `t`, the rail is a real
 * scrubber: drag back and the sketch un-draws, the stickies lift off. It plays
 * once when it comes into view, holds while a mouse is over it, and ends on the
 * finished board with a replay. Reduced motion: the finished board, no
 * playback until asked, no springs.
 *
 * The board is a fixed artboard scaled to its column; the world behind it is
 * wider (wide) or taller (compact) than the view. Styles: globals.css,
 * "How it works".
 */

const EASE = [0.22, 1, 0.36, 1] as const;
/** The red marker's ink: the interviewer's */
const RED = "#e5484d";
/** The blue marker, for reading the brief closely */
const BLUE = "#2459d1";

/** Board minutes: the round is 30, the markup after the bell is drawn as 5 more */
/* a yellow highlighter, for what the call is for (blue is kept for the problem) */
const CALL_HIGHLIGHT = "rgba(255, 200, 0, 0.45)";
const BELL = 30;
const END = 36;

const CHAPTERS = [
  { n: "01", name: "Brief", title: "Read the brief.", text: "It leaves things out on purpose. Notice what it doesn’t say.", from: 0, to: 3 },
  { n: "02", name: "Ask", title: "Ask before you draw.", text: "Who pays, who waits, who’s left out. The answers change the design.", from: 3, to: 8 },
  { n: "03", name: "Map", title: "Map the moment.", text: "Walk the journey before any screen, and find where it actually hurts.", from: 8, to: 13 },
  { n: "04", name: "Sketch", title: "Sketch it.", text: "Rough screens are fine. They only have to carry the idea.", from: 13, to: 24 },
  { n: "05", name: "Decide", title: "Make the call.", text: "Name what you’re optimizing for, and what you’re giving up to get it.", from: 24, to: 30 },
  {
    n: "",
    name: "Marked up",
    title: "See it marked up.",
    text: "Your reasoning gets the red pen. Then see how designers from Junior to Lead framed the same brief.",
    from: 30,
    to: 36,
  },
] as const;
const AFTER = CHAPTERS.length - 1;

/** How fast the board clock runs in each chapter, in board minutes per second */
const SPEED = [1.1, 1.7, 1.15, 3.0, 2.0, 0.8];
/** The beat the clock holds on the bell before the camera pulls back, ms */
const BELL_HOLD = 650;

/** When each thing lands on the board, in board minutes */
const AT = {
  brief: 0.1,
  // each phase opens with a dotted line across the board, then its title
  titles: {
    brief: [0.2, 0.65],
    ask: [3.0, 3.45],
    map: [8.3, 8.8],
    sketch: [13.35, 14.0],
    call: [24.25, 24.7],
  },
  rules: {
    ask: [2.55, 2.95],
    map: [8.0, 8.3],
    sketch: [13.0, 13.4],
    call: [23.95, 24.3],
  },
  under1: [1.6, 2.05],
  under2: [2.15, 2.6],
  qa1: 3.5,
  qa2: 5.0,
  qa3: 6.6,
  // each answer is written on its sticky once it's up
  ans1: [3.75, 4.5],
  ans2: [5.35, 6.1],
  ans3: [6.95, 7.45],
  map: [8.85, 12.85],
  // what each screen of the sketch is, once both are drawn
  captions: [
    [23.05, 23.4],
    [23.4, 23.75],
  ],
  assume: 24.8,
  call: [
    [25.2, 25.7],
    [25.75, 26.9],
    [27.45, 27.9],
    [27.95, 28.85],
  ],
  // what it's for gets the highlighter, what it gives up a line through it
  callMark: [26.95, 27.35],
  callStrike: [28.9, 29.2],
  callBox: [29.25, 29.95],
  ring: [30.8, 31.5],
  // the red pen's long line: it gathers speed, runs, and slows into the ring
  link: [31.5, 32.8],
  head: [32.78, 32.95],
  note: [33.0, 33.6],
  tick: [33.65, 33.9],
  // how a senior framed the same brief, written up in green beside the call
  senior: 33.95,
  seniorBox: [33.95, 34.4],
  seniorLabel: [34.3, 34.6],
  seniorStar: [34.6, 34.78],
  seniorLine: [34.78, 35.2],
  seniorItems: [
    [35.22, 35.48],
    [35.48, 35.72],
    [35.72, 35.96],
  ],
} as const;

/** The moments where something appears or the chapter changes. The board only
    re-renders when `t` crosses one; strokes and the camera read `t` directly. */
const EVENTS = [AT.brief, AT.qa1, AT.qa2, AT.qa3, AT.assume, AT.senior, AT.seniorItems[2][1], ...CHAPTERS.map((c) => c.from)].sort((a, b) => a - b);
const quantize = (v: number) => {
  let q = -1;
  for (const e of EVENTS) if (v >= e) q = e;
  return q;
};
const chapterOf = (v: number) => {
  let c = 0;
  CHAPTERS.forEach((ch, i) => {
    if (v >= ch.from) c = i;
  });
  return c;
};
const clamp = (v: number) => Math.min(END, Math.max(0, v));
/** smoothstep on 0..1 */
const smooth = (p: number) => {
  const x = Math.min(1, Math.max(0, p));
  return x * x * (3 - 2 * x);
};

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
  const [focus, setFocus] = useState<number | null>(null);
  const started = useRef(false);
  const dragging = useRef(false);
  const bellWait = useRef(0);
  // the tempo the clock is actually running at, eased toward each chapter's
  const tempo = useRef<number | null>(null);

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
    if (!playing || dragging.current || !inView) {
      tempo.current = null;
      return;
    }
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
    // A chapter's tempo is a target, not a switch: the clock leans into a
    // faster stretch and settles out of it over about a third of a second, so
    // the pen, the cards and the camera never lurch at a chapter line. It
    // also slows into the bell, the way a last line gets written carefully.
    let target = SPEED[chapterOf(v)];
    const toBell = BELL - v;
    if (toBell > 0 && toBell < 0.7) target *= 0.42 + 0.58 * smooth(toBell / 0.7);
    // from rest (a start, a resume, a scrub let go) it picks up, not jumps
    const was = tempo.current ?? target * 0.2;
    const speed = was + (target - was) * (1 - Math.exp(-dt / 320));
    tempo.current = speed;
    let next = v + (speed * dt) / 1000;
    if (v < BELL && next >= BELL) {
      next = BELL;
      bellWait.current = BELL_HOLD;
    }
    t.set(Math.min(END, next));
  });

  const seek = (v: number) => {
    bellWait.current = 0;
    tempo.current = null;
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

/** What's happening on the board at each point of the round, for the rail's
    label: where a scrub would land you, in a few plain words */
const BEATS: [number, string][] = [
  [0, "reading the brief"],
  [1.6, "underlining what it leaves out"],
  [3, "asking who pays"],
  [5, "asking who has the app"],
  [6.6, "asking how fast is fast"],
  [8, "setting out the key"],
  [9.6, "walking the journey as it is"],
  [12.1, "marking where it hurts"],
  [13, "sketching the first screen"],
  [18.6, "sketching the second screen"],
  [23, "naming the screens"],
  [24, "writing down the assumption"],
  [25.2, "naming what it's for"],
  [27.45, "naming what it gives up"],
  [29.2, "boxing the call"],
  [30, "the bell"],
  [30.8, "the red pen on the call"],
  [33, "a question left open"],
  [33.95, "how a senior framed it"],
];
const beatAt = (v: number) => {
  let b = BEATS[0][1];
  for (const [at, text] of BEATS) if (v >= at) b = text;
  return b;
};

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
  // where a pointer is over the rail, or holds it: the label rides there
  // (it keeps its last place as it fades, so it never empties before it's gone)
  const [peek, setPeekState] = useState({ at: 0, on: false });
  const setPeek = (v: number | null) =>
    setPeekState((p) => (v === null ? { ...p, on: false } : { at: Math.min(END, Math.max(0, v)), on: true }));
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
    setPeek(fromX(e.clientX));
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    if (grabbed) seek(fromX(e.clientX));
    if (grabbed || e.pointerType === "mouse") setPeek(fromX(e.clientX));
  };
  const up = (e: PointerEvent<HTMLDivElement>) => {
    setGrabbed(false);
    onRelease();
    if (e.pointerType !== "mouse") setPeek(null);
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
            data-after={i === AFTER || undefined}
            style={{ left: pct(ch.from), width: pct(ch.to - ch.from) }}
            onClick={() => {
              onGrab();
              seek(ch.from + (i === AFTER ? 0 : 0.001));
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
            {i < AFTER && <span className="hw-ch-min">{ch.to - ch.from} min</span>}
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
        onPointerLeave={() => !grabbed && setPeek(null)}
        onKeyDown={key}
      >
        <span className="hw-ruler" aria-hidden />
        {CHAPTERS.map((ch, i) => (
          <Segment key={ch.name} t={t} from={ch.from} to={ch.to} after={i === AFTER} dim={focus !== null && focus !== i} />
        ))}
        <Peek at={peek.at} on={peek.on} />
        <motion.span className="hw-head-at" style={{ left: head }} aria-hidden>
          <span className="hw-knob" />
        </motion.span>
      </div>
    </div>
  );
}

/** The rail's label: the minute, and what the board is doing then */
function Peek({ at, on }: { at: number; on: boolean }) {
  const p = at / END;
  const when = at >= BELL ? "after the bell" : `${Math.floor(at)} min`;
  return (
    <span className="hw-peek" data-on={on || undefined} style={{ left: `${p * 100}%`, transform: `translateX(${-p * 100}%)` }} aria-hidden>
      <b>{when}</b> {beatAt(at)}
    </span>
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
/**
 * The view (w × h) is what the column shows at scale 1; the world (W × H) is
 * the whole board behind it. Wide pans left to right; compact pans down.
 */
const ART = {
  wide: { w: 920, h: 480, W: 1420, H: 480 },
  compact: { w: 340, h: 600, H: 2014, W: 340 },
} as const;
type Pos = { x: number; y: number; w?: number; h?: number; r?: number };
type Place = Record<Layout, Pos>;

const P = {
  // 01 and 02 share the first column: the brief on top, the questions under it
  brief: { wide: { x: 24, y: 46, w: 258 }, compact: { x: 16, y: 42, w: 308 } },
  qa1: { wide: { x: 20, y: 284, w: 142, r: -2 }, compact: { x: 12, y: 272, w: 152, r: -2.5 } },
  qa2: { wide: { x: 174, y: 278, w: 142, r: 1.5 }, compact: { x: 176, y: 280, w: 152, r: 2 } },
  qa3: { wide: { x: 328, y: 286, w: 142, r: -1 }, compact: { x: 84, y: 392, w: 176, r: -1 } },
  map: { wide: { x: 514, y: 52 }, compact: { x: 18, y: 590 } },
  sketch: { wide: { x: 874, y: 62 }, compact: { x: 22, y: 1104 } },
  assume: { wide: { x: 1206, y: 58, w: 186, r: -1.5 }, compact: { x: 26, y: 1496, w: 176, r: -1.5 } },
  ring: { wide: { x: 1191, y: 34, w: 214, h: 146 }, compact: { x: 8, y: 1474, w: 214, h: 152 } },
  call: { wide: { x: 1204, y: 200, w: 186 }, compact: { x: 30, y: 1690, w: 226 } },
  link: { wide: { x: 0, y: 0, w: 1420, h: 480 }, compact: { x: 0, y: 0, w: 340, h: 2014 } },
  note: { wide: { x: 560, y: 428 }, compact: { x: 30, y: 1640 } },
  tick: { wide: { x: 1356, y: 226 }, compact: { x: 178, y: 1716 } },
  senior: { wide: { x: 1204, y: 344, w: 186 }, compact: { x: 16, y: 1830, w: 308 } },
} satisfies Record<string, Place>;

/* The board in sections, one per phase. Each opens with a faint dotted rule
   (the brief has none, it's first) and a title written in the same place. */
type Rule = { x: number; y: number; len: number; dir: "h" | "v" };
const RULES: Record<Layout, Record<"ask" | "map" | "sketch" | "call", Rule>> = {
  wide: {
    ask: { x: 20, y: 236, len: 452, dir: "h" },
    map: { x: 492, y: 20, len: 440, dir: "v" },
    sketch: { x: 852, y: 20, len: 440, dir: "v" },
    call: { x: 1180, y: 20, len: 440, dir: "v" },
  },
  compact: {
    ask: { x: 16, y: 226, len: 308, dir: "h" },
    map: { x: 16, y: 540, len: 308, dir: "h" },
    sketch: { x: 16, y: 1054, len: 308, dir: "h" },
    call: { x: 16, y: 1418, len: 308, dir: "h" },
  },
};
const TITLES: Record<Layout, Record<keyof typeof AT.titles, { x: number; y: number }>> = {
  wide: {
    brief: { x: 24, y: 12 },
    ask: { x: 24, y: 248 },
    map: { x: 514, y: 12 },
    sketch: { x: 874, y: 12 },
    call: { x: 1204, y: 12 },
  },
  compact: {
    brief: { x: 16, y: 10 },
    ask: { x: 16, y: 238 },
    map: { x: 16, y: 552 },
    sketch: { x: 16, y: 1066 },
    call: { x: 16, y: 1430 },
  },
};
const TITLE_TEXT: Record<keyof typeof AT.titles, string> = {
  brief: "the brief",
  ask: "clarifying questions",
  map: "as-is journey",
  sketch: "wireframes",
  call: "the call",
};
const CH: Record<keyof typeof AT.titles, number> = { brief: 0, ask: 1, map: 2, sketch: 3, call: 4 };

/* The interviewer's line from the answer that was given to the assumption that
   ignored it: out of the sticky, along the foot of the board under every
   section, and up into the ring. */
const LINK = {
  wide: {
    line: "M252 404 C256 444 316 462 450 463 C770 466 1030 464 1122 446 C1176 436 1192 318 1200 178",
    head: "M1191.5 188 L1200 176.5 L1207.5 189",
  },
  compact: null,
};

/* ---- The camera: where the view sits on the world at each minute ---- */

type Shot = { t: number; x: number; y: number; z: number };
const SHOTS: Record<Layout, Shot[]> = {
  wide: [
    // brief, questions and map share the first view; sketch and call the second
    { t: 0, x: 0, y: 0, z: 1 },
    { t: 12.4, x: 0, y: 0, z: 1 },
    { t: 13.9, x: 500, y: 0, z: 1 },
    { t: 30.05, x: 500, y: 0, z: 1 },
    // the bell: pull back until the whole board fits
    { t: 30.7, x: 0, y: 0, z: 920 / 1420 },
  ],
  compact: [
    { t: 0, x: 0, y: 0, z: 1 },
    { t: 7.9, x: 0, y: 0, z: 1 },
    // each stop leaves the section's divider a little room under the frame
    { t: 8.8, x: 0, y: 514, z: 1 },
    { t: 12.9, x: 0, y: 514, z: 1 },
    // the sketch sits on its own, a clear stretch of board below the map, so
    // the shot can centre it without the map's foot showing over it
    { t: 13.9, x: 0, y: 915, z: 1 },
    { t: 24, x: 0, y: 915, z: 1 },
    { t: 24.9, x: 0, y: 1392, z: 1 },
  ],
};
const easeInOut = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
function shotAt(layout: Layout, v: number): Shot {
  const keys = SHOTS[layout];
  if (v <= keys[0].t) return keys[0];
  for (let i = 1; i < keys.length; i++) {
    const a = keys[i - 1];
    const b = keys[i];
    if (v <= b.t) {
      const raw = (v - a.t) / (b.t - a.t);
      const p = easeInOut(raw);
      // on a pan the camera eases back a few percent and comes in again as it
      // lands, the way an operator widens to carry the eye across
      const pan = a.z === b.z && (a.x !== b.x || a.y !== b.y);
      const breathe = pan ? 1 - 0.045 * Math.sin(Math.PI * raw) : 1;
      return { t: v, x: a.x + (b.x - a.x) * p, y: a.y + (b.y - a.y) * p, z: (a.z + (b.z - a.z) * p) * breathe };
    }
  }
  return keys[keys.length - 1];
}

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

  // The camera: a zoom about the world's origin, then a pan, centred in the
  // view when the world is smaller than it (the pulled-back shot). The shot
  // list says where it should be; the camera itself follows on a heavy,
  // critically damped spring, so it never starts or stops dead, whatever the
  // clock's speed, and a scrub glides rather than jumps.
  const aimX = useTransform(t, (v) => shotAt(layout, v).x);
  const aimY = useTransform(t, (v) => shotAt(layout, v).y);
  const aimZ = useTransform(t, (v) => shotAt(layout, v).z);
  const cam = { stiffness: 50, damping: 15, mass: 1, restDelta: 0.0005 };
  const camX = useSpring(aimX, cam);
  const camY = useSpring(aimY, cam);
  const camZ = useSpring(aimZ, cam);
  const transform = useTransform(() => {
    const x = reduced ? aimX.get() : camX.get();
    const y = reduced ? aimY.get() : camY.get();
    const z = reduced ? aimZ.get() : camZ.get();
    const k = scale * z;
    const dy = Math.max(0, (art.h - art.H * z) / 2) * scale;
    return `translate(${offset}px, ${dy}px) scale(${k}) translate(${-x}px, ${-y}px)`;
  });

  // The window's reflection slides the other way as you move past the board
  const onLook = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--hw-look", ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
  };

  // Which marker is out of the tray: black while drawing, red while marking up
  const black = q >= 0.5 && q < BELL;
  const red = q >= BELL && q < AT.senior;

  // What the visitor has picked up off the tray, if anything: a marker to
  // write on the board with, or the eraser. Escape puts it back.
  const [tool, setTool] = useState<Tool | null>(null);
  // Once the round's done, a note by the tray says the markers are yours.
  // Pick one up once and it's never written again.
  const [tried, setTried] = useState(() => {
    try {
      return typeof window !== "undefined" && window.localStorage.getItem("hw-tried") === "1";
    } catch {
      return false;
    }
  });
  const cue = q >= AT.seniorItems[2][1] && !tried;
  const pick = (next: Tool) => {
    setTool((was) => (was === next ? null : next));
    if (tried) return;
    setTried(true);
    try {
      window.localStorage.setItem("hw-tried", "1");
    } catch {
      // private browsing: the note just comes back next visit
    }
  };
  useEffect(() => {
    if (!tool) return;
    const onKey = (e: globalThis.KeyboardEvent) => e.key === "Escape" && setTool(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [tool]);

  return (
    <div className="hw-whiteboard">
      <InkFilter />
      <div className="hw-frame" data-layout={layout}>
        <FrameArt f={layout === "wide" ? 14 : 10} />
        <div
          ref={ref}
          className="hw-board"
          style={{ height: art.h * scale }}
          onPointerMove={onLook}
          onPointerLeave={(e) => e.currentTarget.style.setProperty("--hw-look", "0")}
        >
          <motion.div
            className="hw-art"
            data-focus={focus ?? undefined}
            data-layout={layout}
            style={{ width: art.W, height: art.H, transform }}
          >
            {layout === "wide" && <Ghosts />}

            {/* The sections: a rule where each phase starts, and its title */}
            {(Object.keys(RULES[layout]) as (keyof (typeof RULES)["wide"])[]).map((k) => (
              <Divider key={k} t={t} span={AT.rules[k]} rule={RULES[layout][k]} ch={CH[k]} />
            ))}
            {(Object.keys(TITLES[layout]) as (keyof typeof AT.titles)[]).map((k) => (
              <Hand key={k} t={t} span={AT.titles[k]} className="hw-abs hw-hand hw-title" ch={CH[k]} style={{ left: TITLES[layout][k].x, top: TITLES[layout][k].y }}>
                <span className="hw-title-mark">{"//"}</span> {TITLE_TEXT[k]}
              </Hand>
            ))}

            {/* 01: the brief, read closely */}
            <Piece on={on(AT.brief)} style={at(P.brief)} r={-0.8} ch={0} reduced={reduced} kind="paper">
              <span className="hw-magnet" aria-hidden />
              <Paper>
                <span className="hw-brief-meta">Mid level · 30 min</span>
                <span className="hw-brief-title">Split the restaurant bill</span>
                <span className="hw-brief-text">
                  <span>Group dinners end with</span>
                  <span>
                    <Underline t={t} span={AT.under1}>one person paying</Underline>, then
                  </span>
                  <span>
                    <Underline t={t} span={AT.under2}>chasing everyone</Underline> else for days.
                  </span>
                  <span>Design how a group settles up.</span>
                </span>
              </Paper>
            </Piece>
            {/* 02: asking, and what it got */}
            <Piece on={on(AT.qa1)} style={at(P.qa1)} r={rot(P.qa1)} ch={1} reduced={reduced} kind="sticky">
              <Sticky t={t} span={AT.ans1} q="Who usually pays?" a="the organizer" curl="br" />
            </Piece>
            {/* in the order they went up, so a later one lies over an earlier one */}
            <Piece on={on(AT.qa2)} style={at(P.qa2)} r={rot(P.qa2)} ch={1} reduced={reduced} kind="sticky">
              <Sticky t={t} span={AT.ans2} q="Does everyone have the app?" a="1 in 4 don’t" />
            </Piece>
            <Piece on={on(AT.qa3)} style={at(P.qa3)} r={rot(P.qa3)} ch={1} reduced={reduced} kind="sticky">
              <Sticky t={t} span={AT.ans3} q="Paid back how fast?" a="within a week" />
            </Piece>
            {/* 03: the journey, in marker */}
            <div className="hw-abs" data-ch={2} style={at(P.map)}>
              <JourneyMap t={t} layout={layout} />
            </div>

            {/* 04: the sketch, drawn as the clock runs */}
            <div className="hw-abs hw-sketch-place" data-ch={3} data-layout={layout} style={at(P.sketch)}>
              <SketchArt layout={layout} t={t} />
            </div>

            {/* 05: the call, written on the board and boxed */}
            <Piece on={on(AT.assume)} style={at(P.assume)} r={rot(P.assume)} ch={4} reduced={reduced} kind="sticky">
              <StickyNote curl="br">
                <span className="hw-sticky-label">Assumption</span>
                <span className="hw-sticky-q">Design for the person who paid.</span>
              </StickyNote>
            </Piece>
            <div className="hw-abs hw-call" data-ch={4} data-layout={layout} style={at(P.call)}>
              <Hand t={t} span={AT.call[0]} className="hw-hand hw-call-label">
                optimizing for
              </Hand>
              <span className="hw-call-line">
                <svg className="hw-ink hw-call-mark" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
                  <Stroke t={t} span={AT.callMark} d="M-2 62 C30 59 66 60 102 56" width={50} ink={CALL_HIGHLIGHT} cap="butt" ease={easeStroke} />
                </svg>
                <Hand t={t} span={AT.call[1]} className="hw-hand hw-call-text">
                  paid back fast
                </Hand>
              </span>
              <Hand t={t} span={AT.call[2]} className="hw-hand hw-call-label">
                giving up
              </Hand>
              <GivenUp>
                <Hand t={t} span={AT.call[3]} className="hw-hand hw-call-text">
                  splitting by item
                </Hand>
                <svg className="hw-ink hw-call-strike" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
                  <Stroke t={t} span={AT.callStrike} d="M-1 60 C34 57 70 58 101 52" width={7} ink="rgba(29,29,28,0.78)" ease={easeStroke} />
                </svg>
              </GivenUp>
              <CallBox t={t} span={AT.callBox} />
            </div>

            {/* After the bell: the red pen */}
            <svg className="hw-abs hw-ink" data-ch={5} style={at(P.ring)} viewBox={`0 0 ${ring.w} ${ring.h}`} aria-hidden>
              <Stroke t={t} span={AT.ring} d={ringPath(ring.w ?? 0, ring.h ?? 0)} width={2.4} />
            </svg>
            {link && (
              <svg className="hw-abs hw-ink" data-ch={5} style={at(P.link)} viewBox={`0 0 ${art.W} ${art.H}`} aria-hidden>
                <Stroke t={t} span={AT.link} d={link.line} width={2.4} ease={easeStroke} />
                <Stroke t={t} span={AT.head} d={link.head} width={2.4} />
              </svg>
            )}
            <Hand t={t} span={AT.note} className="hw-abs hw-note v2-marker" ch={5} layout={layout} style={at(P.note)}>
              what about the 1 in 4?
            </Hand>
            <svg className="hw-abs hw-ink hw-tick" data-ch={5} style={at(P.tick)} viewBox="0 0 34 30" aria-hidden>
              <Stroke t={t} span={AT.tick} d="M4 16 C8 19 11 23 13 26 C17 17 23 9 31 3" width={2.6} />
            </svg>
            <SeniorTake t={t} style={at(P.senior)} />
          </motion.div>
          <Doodles tool={tool} transform={transform} w={art.W} h={art.H} />
        </div>
        <TryCue on={cue} />
      </div>

      {/* The ledge under the board, and what's lying on it */}
      {/* (a marker the round is using can't be picked up until it's put back) */}
      <div className="hw-tray" data-cue={cue || undefined}>
        <span className="hw-tray-cap" data-side="l" aria-hidden />
        <span className="hw-tray-cap" data-side="r" aria-hidden />
        <TrayPen ink="black" color="#232322" playing={black} held={tool === "black"} onPick={() => pick("black")} />
        <TrayPen ink="red" color={RED} playing={red} held={tool === "red"} onPick={() => pick("red")} />
        <button
          type="button"
          className="hw-tray-item hw-tray-eraser"
          data-out={tool === "eraser" || undefined}
          aria-pressed={tool === "eraser"}
          aria-label={tool === "eraser" ? "Put the eraser back" : "Pick up the eraser and wipe what you drew"}
          onClick={() => pick("eraser")}
        >
          <EraserArt />
        </button>
      </div>
    </div>
  );
}

/** A marker on the ledge. Out (the round's using it, or you are) its cap
    stays behind; once it has been out, coming back plays the pen being
    dropped in and pushed home, never on the page's first paint. */
function TrayPen({ ink, color, playing, held, onPick }: { ink: "black" | "red"; color: string; playing: boolean; held: boolean; onPick: () => void }) {
  const out = playing || held;
  const [been, setBeen] = useState(false);
  if (out && !been) setBeen(true);
  return (
    <button
      type="button"
      className="hw-tray-item hw-tray-pen"
      data-ink={ink}
      data-out={out || undefined}
      data-back={(been && !out) || undefined}
      disabled={playing && !held}
      aria-pressed={held}
      aria-label={held ? `Put the ${ink} marker back` : `Pick up the ${ink} marker and draw on the board`}
      onClick={onPick}
    >
      <TrayMarker ink={color} />
    </button>
  );
}

/** What the call gives up, struck through. Point at it (or tap it) and the
    line comes back off it, the pen running backwards, so you can read what
    was traded away; let it be and it's struck through again. */
function GivenUp({ children }: { children: ReactNode }) {
  const [peek, setPeek] = useState(false);
  return (
    <span
      className="hw-call-line hw-call-given"
      data-peek={peek || undefined}
      onClick={() => setPeek((p) => !p)}
      onPointerLeave={(e) => e.pointerType === "mouse" && setPeek(false)}
    >
      {children}
    </span>
  );
}

/* ---- The visitor's own marks ----
   Picked up off the tray, a marker writes on the board in the board's own ink:
   the same width as the round's strokes, the same dry grain. The marks are
   the visitor's, kept apart from the round's: they sit on a layer that moves
   with the board under the camera, they never touch what the round drew, and
   they dry and fade after a few seconds so the board never gets messy. The
   eraser wipes them sooner. */
type Tool = "black" | "red" | "eraser";
type Doodle = { id: number; ink: string; d: string; pts: number[]; wiped?: boolean };
const DOODLE_INK: Record<Exclude<Tool, "eraser">, string> = { black: "#1d1d1c", red: RED };
const DOODLE_W = 2.8;
/** How wide the eraser wipes, in screen px either side of the pointer */
const WIPE = 15;

/** A pen line through the points, smoothed through the midpoints between them */
function inkPath(p: number[]) {
  const f = (n: number) => n.toFixed(1);
  if (p.length <= 2) return `M${f(p[0])} ${f(p[1])} l0.1 0.1`;
  let d = `M${f(p[0])} ${f(p[1])}`;
  for (let i = 2; i < p.length - 2; i += 2) d += ` Q${f(p[i])} ${f(p[i + 1])} ${f((p[i] + p[i + 2]) / 2)} ${f((p[i + 1] + p[i + 3]) / 2)}`;
  return `${d} L${f(p[p.length - 2])} ${f(p[p.length - 1])}`;
}
const touches = (pts: number[], x: number, y: number, r: number) => {
  for (let i = 0; i < pts.length; i += 2) if ((pts[i] - x) ** 2 + (pts[i + 1] - y) ** 2 < r * r) return true;
  return false;
};

/** Written low on the board by the tray once the round's over, in the faded
    marker of the key: an aside, and an arrow down to the markers */
function TryCue({ on }: { on: boolean }) {
  return (
    <span className="hw-cue" data-on={on || undefined} aria-hidden>
      <svg className="hw-ink hw-cue-arrow" viewBox="0 0 40 34" aria-hidden>
        <path pathLength={1} d="M35 5 C24 2 10 6 8 17 C7 22 8 26 10 30" />
        <path pathLength={1} d="M4.5 24.5 L10 30.5 L14.5 24" />
      </svg>
      <span className="hw-hand hw-cue-text">your turn, pick one up</span>
    </span>
  );
}

/** The cursor is the thing in your hand: the marker by its tip, or the eraser */
const cursorFor = (tool: Tool) => {
  const svg =
    tool === "eraser"
      ? `<svg xmlns='http://www.w3.org/2000/svg' width='34' height='26'><g transform='rotate(-8 17 13)'><rect x='3' y='5' width='28' height='12' rx='2.5' fill='#f4f2ed' stroke='#1d1d1c' stroke-opacity='.45'/><rect x='3.5' y='14' width='27' height='5' rx='1.5' fill='#5e5d59'/><path d='M7 8.5 H27' stroke='#000' stroke-opacity='.12'/></g></svg>`
      : `<svg xmlns='http://www.w3.org/2000/svg' width='32' height='32'><g transform='translate(2 30) rotate(-45) translate(0 -16)'><path d='M0.5 16 L5 13.6 L5 18.4 Z' fill='${DOODLE_INK[tool]}'/><path d='M5 12.6 L10 11 L10 21 L5 19.4 Z' fill='#d9d7d1' stroke='#1d1d1c' stroke-opacity='.35' stroke-width='.6'/><rect x='10' y='10.4' width='22' height='11.2' rx='2' fill='#f2f1ec' stroke='#1d1d1c' stroke-opacity='.4' stroke-width='.7'/><rect x='16' y='10.4' width='9' height='11.2' fill='${DOODLE_INK[tool]}'/></g></svg>`;
  const at = tool === "eraser" ? "17 15" : "2 30";
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}") ${at}, crosshair`;
};

function Doodles({ tool, transform, w, h }: { tool: Tool | null; transform: MotionValue<string>; w: number; h: number }) {
  const [doodles, setDoodles] = useState<Doodle[]>([]);
  const layer = useRef<SVGSVGElement>(null);
  const live = useRef<SVGPathElement>(null);
  const pts = useRef<number[] | null>(null);
  const last = useRef<[number, number] | null>(null);
  const ids = useRef(1);

  // the pointer, in the board's own units: the layer is the board's size,
  // carried by the same camera, so its box on screen says how
  const toBoard = (e: PointerEvent<HTMLElement>) => {
    const r = layer.current!.getBoundingClientRect();
    const k = r.width / w;
    return { x: (e.clientX - r.left) / k, y: (e.clientY - r.top) / k, k };
  };

  const wipe = (x: number, y: number, k: number) => {
    // a fast stroke of the eraser covers the ground between two readings
    const from = last.current ?? [x, y];
    const r = WIPE / k;
    const steps = Math.max(1, Math.ceil(Math.hypot(x - from[0], y - from[1]) / (r * 0.6)));
    setDoodles((ds) => {
      let hit = false;
      const out = ds.map((d) => {
        if (d.wiped) return d;
        for (let i = 1; i <= steps; i++) {
          const px = from[0] + ((x - from[0]) * i) / steps;
          const py = from[1] + ((y - from[1]) * i) / steps;
          if (touches(d.pts, px, py, r)) {
            hit = true;
            return { ...d, wiped: true };
          }
        }
        return d;
      });
      return hit ? out : ds;
    });
    last.current = [x, y];
  };

  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (!tool || (e.pointerType === "mouse" && e.button !== 0)) return;
    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // drawn without capture: the stroke ends if the pointer leaves
    }
    const { x, y, k } = toBoard(e);
    if (tool === "eraser") {
      last.current = null;
      pts.current = [];
      wipe(x, y, k);
      return;
    }
    pts.current = [x, y];
    live.current?.setAttribute("d", inkPath(pts.current));
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const p = pts.current;
    if (!p || !tool) return;
    const { x, y, k } = toBoard(e);
    if (tool === "eraser") return wipe(x, y, k);
    // a point every screen pixel or so: enough to follow the hand, no more
    const lx = p[p.length - 2];
    const ly = p[p.length - 1];
    if ((x - lx) ** 2 + (y - ly) ** 2 < (1.2 / k) ** 2) return;
    p.push(x, y);
    live.current?.setAttribute("d", inkPath(p));
  };
  const up = () => {
    const p = pts.current;
    pts.current = null;
    last.current = null;
    if (!p || !tool || tool === "eraser" || !p.length) return;
    live.current?.setAttribute("d", "");
    const d: Doodle = { id: ids.current++, ink: DOODLE_INK[tool], d: inkPath(p), pts: p };
    // the board only holds so much: the oldest marks go first
    setDoodles((ds) => [...ds.slice(-60), d]);
  };
  const gone = (id: number) => setDoodles((ds) => ds.filter((d) => d.id !== id));

  return (
    <>
      <motion.svg ref={layer} className="hw-ink hw-doodles" width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{ transform }} aria-hidden>
        {doodles.map((d) => (
          <path
            key={d.id}
            className="hw-doodle"
            data-wiped={d.wiped || undefined}
            d={d.d}
            stroke={d.ink}
            strokeWidth={DOODLE_W}
            onAnimationEnd={() => gone(d.id)}
          />
        ))}
        <path ref={live} className="hw-doodle-live" stroke={tool && tool !== "eraser" ? DOODLE_INK[tool] : "none"} strokeWidth={DOODLE_W} />
      </motion.svg>
      {tool && (
        <div
          className="hw-doodle-pad"
          data-tool={tool}
          style={{ cursor: cursorFor(tool) }}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
          onLostPointerCapture={up}
        />
      )}
    </>
  );
}

/** Faint traces of earlier rounds, never quite wiped */
function Ghosts() {
  return (
    <svg className="hw-ghosts" viewBox="0 0 1420 480" preserveAspectRatio="none" aria-hidden>
      <g fill="none" stroke="#111" strokeWidth={14} strokeLinecap="round">
        <path d="M1180 412 C1230 400 1290 406 1344 392" />
        <path d="M40 410 C90 402 140 408 196 398" />
        <path d="M700 30 C760 24 820 30 860 22" />
      </g>
      <g fill="none" stroke="#111" strokeWidth={22} strokeLinecap="round" opacity={0.6}>
        <path d="M560 440 C600 420 660 424 690 446 C716 466 650 476 612 462" />
        <path d="M880 392 C920 376 970 380 990 398" />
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

/** A faint dotted rule between two phases, run out as the clock reaches it */
/**
 * Where one phase ends and the next begins: one long, light line in grey
 * marker, drawn freehand. It isn't ruled: it wanders a fraction either side of
 * true and bows a little where the arm swung. The tip touches down softly and
 * lifts off softly, so the line comes out of nothing at one end and goes back
 * to nothing at the other.
 */
function Divider({ t, span, rule, ch }: { t: MotionValue<number>; span: readonly [number, number]; rule: Rule; ch: number }) {
  const v = rule.dir === "v";
  const id = useId();
  const L = rule.len;
  const pad = 4;
  const seed = Math.round(rule.x * 7 + rule.y * 3 + L);
  const d = useMemo(() => {
    const rnd = seeded(seed);
    const bow = (rnd() - 0.5) * 2.2;
    const drift = (rnd() - 0.5) * 1.2;
    // a few gentle waypoints, joined smoothly: never a straight edge
    const n = Math.max(3, Math.round(L / 90));
    const pts: [number, number][] = [];
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * L;
      const c = pad + bow * Math.sin((Math.PI * i) / n) + (drift * i) / n + (i > 0 && i < n ? (rnd() - 0.5) * 0.7 : 0);
      pts.push(v ? [c, a] : [a, c]);
    }
    let path = `M${pts[0][0].toFixed(2)} ${pts[0][1].toFixed(2)}`;
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = pts[i - 1];
      const [x1, y1] = pts[i];
      const mx = (x0 + x1) / 2;
      const my = (y0 + y1) / 2;
      path += i === 1 ? ` L${mx.toFixed(2)} ${my.toFixed(2)}` : ` Q${x0.toFixed(2)} ${y0.toFixed(2)} ${mx.toFixed(2)} ${my.toFixed(2)}`;
      if (i === pts.length - 1) path += ` L${x1.toFixed(2)} ${y1.toFixed(2)}`;
    }
    return path;
  }, [seed, L, v]);
  const w = v ? pad * 2 : L;
  const h = v ? L : pad * 2;
  return (
    <svg
      className="hw-abs hw-rule"
      data-ch={ch}
      aria-hidden
      width={w}
      height={h}
      viewBox={`0 0 ${w} ${h}`}
      style={{ left: v ? rule.x - pad : rule.x, top: v ? rule.y : rule.y - pad }}
    >
      <defs>
        {/* the tip touching down and lifting off: faded in and out at the ends */}
        <linearGradient id={`${id}-fade`} x1="0" y1="0" x2={v ? 0 : 1} y2={v ? 1 : 0}>
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.12" stopColor="#fff" stopOpacity="1" />
          <stop offset="0.88" stopColor="#fff" stopOpacity="1" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <mask id={`${id}-ends`} maskUnits="userSpaceOnUse" x={0} y={0} width={w} height={h}>
          <rect x={0} y={0} width={w} height={h} fill={`url(#${id}-fade)`} />
        </mask>
      </defs>
      <g mask={`url(#${id}-ends)`}>
        <g className="hw-rule-ink">
          <Stroke t={t} span={span} d={d} width={1.15} ink="#9c9b96" />
        </g>
      </g>
    </svg>
  );
}

/** A marker stroke whose length is the clock: drawn between span[0] and span[1] */
function Stroke({
  t,
  span,
  d,
  width,
  ink = RED,
  scaling = false,
  cap = "round",
  ease,
}: {
  t: MotionValue<number>;
  span: readonly [number, number];
  d: string;
  width: number;
  ink?: string;
  /** keep the stroke's width when its svg is stretched (preserveAspectRatio none) */
  scaling?: boolean;
  /** a highlighter's chisel tip is square; a marker's is round */
  cap?: "round" | "butt";
  /** how the hand moves along it; linear unless given */
  ease?: (v: number) => number;
}) {
  const pathLength = useTransform(t, [span[0], span[1]], [0, 1], { clamp: true, ease: ease ?? easePen });
  const opacity = useTransform(t, (v) => (v > span[0] ? 1 : 0));
  return (
    <motion.path
      d={d}
      fill="none"
      stroke={ink}
      strokeWidth={width}
      strokeLinecap={cap}
      strokeLinejoin="round"
      vectorEffect={scaling ? "non-scaling-stroke" : undefined}
      style={{ pathLength, opacity }}
    />
  );
}

/** Any line in marker: a little slower at either end than in the middle */
const easePen = (v: number) => 0.55 * v + 0.45 * (0.5 - Math.cos(Math.PI * v) / 2);

/** A hand drawing a line: it gets going, runs, and eases off at the end */
const easeStroke = (v: number) => (v < 0.5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2) * 0.35 + (0.5 - Math.cos(Math.PI * v) / 2) * 0.65;

/**
 * The box drawn round the call, at the size of what it holds: one stroke from
 * the top left, round the corners a little soft, and past where it started,
 * the way a box drawn in one go closes.
 */
function CallBox({ t, span, ink = "#1d1d1c" }: { t: MotionValue<number>; span: readonly [number, number]; ink?: string }) {
  const [ref, size] = useBoxSize<HTMLSpanElement>();
  const d = useMemo(() => {
    if (!size) return null;
    const { w, h } = size;
    const m = 3;
    return [
      `M${m + 3} ${m + 3}`,
      `C${w * 0.3} ${m} ${w * 0.7} ${m + 1.5} ${w - m - 2} ${m + 1}`,
      `Q${w - m} ${m + 1} ${w - m} ${m + 4}`,
      `C${w - m + 1} ${h * 0.35} ${w - m} ${h * 0.7} ${w - m - 1} ${h - m - 3}`,
      `Q${w - m - 1} ${h - m} ${w - m - 4} ${h - m}`,
      `C${w * 0.66} ${h - m + 1} ${w * 0.34} ${h - m} ${m + 4} ${h - m - 1}`,
      `Q${m + 1} ${h - m - 1} ${m + 1} ${h - m - 4}`,
      `C${m} ${h * 0.66} ${m - 0.5} ${h * 0.34} ${m + 1.5} ${m - 1}`,
      `L${m + 3} ${m - 3}`,
    ].join(" ");
  }, [size]);
  return (
    <span ref={ref} className="hw-call-box" aria-hidden>
      {size && d && (
        <svg className="hw-ink" width={size.w} height={size.h} viewBox={`0 0 ${size.w} ${size.h}`}>
          <Stroke t={t} span={span} d={d} width={2} ink={ink} ease={easeStroke} />
        </svg>
      )}
    </span>
  );
}

/** The green marker: a senior designer's read of the same brief */
const GREEN = "#2e8a57";
const SENIOR_ITEMS = ["send the nudge for them", "pay by link, no app", "split by item, later"];

/**
 * After the markup, how a senior designer framed the same brief, in their own
 * hand and their own green: what they saw the problem to be, starred, then
 * what they'd build, in the order they'd build it. Boxed last, like the call.
 */
function SeniorTake({ t, style }: { t: MotionValue<number>; style: CSSProperties }) {
  return (
    <div className="hw-abs hw-senior" data-ch={5} style={style}>
      <Hand t={t} span={AT.seniorLabel} className="hw-hand hw-senior-label">
        how a senior framed it
      </Hand>
      <span className="hw-senior-lead">
        <svg className="hw-ink hw-senior-star" viewBox="0 0 20 20" aria-hidden>
          <Stroke
            t={t}
            span={AT.seniorStar}
            d="M10 1.8 L12.3 7.4 L18.2 7.7 L13.6 11.5 L15.2 17.4 L10 14.1 L4.9 17.6 L6.4 11.6 L1.8 7.9 L7.8 7.3 Z"
            width={1.7}
            ink={GREEN}
          />
        </svg>
        <Hand t={t} span={AT.seniorLine} className="hw-hand hw-senior-line">
          asking is the hard part
        </Hand>
      </span>
      <span className="hw-senior-list">
        {SENIOR_ITEMS.map((text, i) => (
          <Hand key={text} t={t} span={AT.seniorItems[i]} className="hw-hand hw-senior-item">
            <span className="hw-senior-n">{i + 1}</span>
            {text}
          </Hand>
        ))}
      </span>
      <CallBox t={t} span={AT.seniorBox} ink={GREEN} />
    </div>
  );
}

/** How many words a line holds, for the pen's rhythm */
function wordsIn(node: ReactNode): number {
  if (typeof node === "string" || typeof node === "number") return String(node).trim().split(/\s+/).filter(Boolean).length;
  if (Array.isArray(node)) return node.reduce((n: number, c: ReactNode) => n + wordsIn(c), 0);
  if (node && typeof node === "object" && "props" in node) return wordsIn((node.props as { children?: ReactNode }).children);
  return 0;
}

/**
 * Words written left to right as the clock runs between span[0] and span[1].
 * A pen doesn't move at one speed: it eases in, slows at the gap between
 * words and runs through them, and eases out. The ink appears behind a soft
 * edge, a few pixels wide, rather than a hard wipe.
 */
function Hand({
  t,
  span,
  className,
  style,
  ch,
  layout,
  lit,
  children,
}: {
  t: MotionValue<number>;
  span: readonly [number, number];
  className: string;
  style?: CSSProperties;
  ch?: number;
  layout?: Layout;
  lit?: boolean;
  children: ReactNode;
}) {
  const n = Math.max(1, wordsIn(children));
  const mask = useTransform(t, (v) => {
    const lin = Math.min(1, Math.max(0, (v - span[0]) / (span[1] - span[0])));
    if (lin <= 0) return "linear-gradient(90deg, transparent, transparent)";
    if (lin >= 1) return "none";
    const eased = easePen(lin);
    const p = n > 1 ? eased - (Math.sin(2 * Math.PI * n * eased) / (2 * Math.PI * n)) * 0.55 : eased;
    const at = (p * 100).toFixed(2);
    return `linear-gradient(90deg, #000 calc(${at}% - ${((1 - p) * 14).toFixed(1)}px), transparent calc(${at}% + ${(p * 14).toFixed(1)}px))`;
  });
  return (
    <motion.span className={className} data-ch={ch} data-layout={layout} data-on={lit || undefined} style={{ ...style, maskImage: mask, WebkitMaskImage: mask }}>
      {children}
    </motion.span>
  );
}

/** Words in the brief underlined in blue marker, one stroke, as the clock runs */
function Underline({ t, span, children }: { t: MotionValue<number>; span: readonly [number, number]; children: ReactNode }) {
  return (
    <span className="hw-under">
      {children}
      <svg className="hw-ink hw-under-ink" viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden>
        <Stroke t={t} span={span} d="M0.5 4.6 C14 3.7 30 4.9 48 4.2 C66 3.6 82 4.6 99.5 3.1" width={1.9} ink={BLUE} scaling />
      </svg>
    </span>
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
  kind: "card" | "sticky" | "paper";
  children: ReactNode;
}) {
  // A sticky can be peeled and put back: it lands a degree or two off where
  // it was, as a hand never puts one back quite square. Taken off the board
  // (a scrub back past it) it forgets, and goes up square next time.
  const [moved, setMoved] = useState<{ from: number; to: number; n: number } | null>(null);
  if (!on && moved) setMoved(null);
  const peel = () => {
    if (kind !== "sticky" || !on) return;
    const from = moved?.to ?? 0;
    const n = (moved?.n ?? 0) + 1;
    const to = (n % 2 ? -1 : 1) * (0.7 + Math.random() * 1.5);
    setMoved({ from, to, n });
  };
  const animate = !on ? LEAVE[kind](r) : moved ? RESTICK(r + moved.from, r + moved.to) : ARRIVE[kind](r);
  const transition = reduced ? { duration: 0 } : !on ? { duration: 0.2, ease: EASE } : moved ? RESTICK_T : ARRIVE_T[kind];
  return (
    <div className="hw-abs" data-ch={ch} style={style}>
      <motion.div className={`hw-piece hw-piece--${kind}`} initial={false} animate={animate} transition={transition}>
        {/* under a pointer it lifts off the board a little, as if touched */}
        <div className="hw-touch" data-peel={kind === "sticky" || undefined} onClick={kind === "sticky" ? peel : undefined}>
          {children}
        </div>
      </motion.div>
    </div>
  );
}

/* Peeled and put back: the foot comes away first and the glue lets go, the
   note lifts clear a few px, turns as the hand repositions it, and is
   pressed back on from the top the way it first went up. */
const RESTICK = (from: number, to: number): TargetAndTransition => {
  const s = to > from ? 1 : -1;
  return {
    opacity: 1,
    transformPerspective: 640,
    x: [0, 0.6, 1.2, 0, 0, 0],
    y: [0, -3, -8, 0, 0, 0],
    scale: [1, 1.01, 1.03, 0.995, 1.001, 1],
    rotate: [from, from + 0.3 * s, (from + to) / 2 + 1.6 * s, to - 0.3 * s, to + 0.08 * s, to],
    rotateX: [0, 18, 26, -3, 1.6, 0],
    "--lift": [0, 0.45, 0.85, 0, 0.12, 0],
  };
};
const RESTICK_T: Transition = {
  duration: 0.95,
  times: [0, 0.16, 0.42, 0.62, 0.8, 1],
  ease: [
    [0.5, 0, 0.75, 0],
    [0.25, 0.6, 0.4, 1],
    [0.45, 0, 0.8, 0.5],
    [0.3, 0, 0.3, 1],
    [0.45, 0, 0.3, 1],
  ],
};

/* How each thing reaches the board.
   A sticky is put up the way a hand does it. It comes in held by its foot,
   tipped toward you and a little turned, its shadow wide and soft. The glue
   strip at the top touches first. Then the thumb runs down it: the note
   flattens onto the board from the top, its foot pressed a touch past flat,
   and the paper springs back off the board a hair before it lies still, its
   shadow pulling in tight under it.
   Paper is offered up and pinned: the magnet stops it, and it swings once
   on the magnet before it hangs still. Cards just arrive. */
type Kind = "card" | "sticky" | "paper";
const ARRIVE: Record<Kind, (r: number) => TargetAndTransition> = {
  sticky: (r) => ({
    opacity: 1,
    transformPerspective: 640,
    x: [7, 1, 0, 0, 0],
    y: [-22, -1, 0, 0, 0],
    scale: [1.07, 1.012, 0.994, 1.002, 1],
    rotate: [r + 7, r + 1.4, r - 0.35, r + 0.1, r],
    rotateX: [34, 24, -3.5, 2.2, 0],
    "--lift": [1, 0.62, 0, 0.14, 0],
  }),
  paper: (r) => ({ opacity: 1, y: 0, scale: 1, rotate: r, "--lift": 0 }),
  card: (r) => ({ opacity: 1, y: 0, scale: 1, rotate: r, filter: "blur(0px)" }),
};
const LEAVE: Record<Kind, (r: number) => TargetAndTransition> = {
  sticky: (r) => ({ opacity: 0, transformPerspective: 640, x: 7, y: -22, scale: 1.07, rotate: r + 7, rotateX: 34, "--lift": 1 }),
  paper: (r) => ({ opacity: 0, y: -14, scale: 1.02, rotate: r + 5, "--lift": 1 }),
  card: (r) => ({ opacity: 0, y: 10, scale: 0.96, rotate: r, filter: "blur(6px)" }),
};
const ARRIVE_T: Record<Kind, Transition> = {
  sticky: {
    duration: 0.82,
    // reach in and touch, the thumb's quick press, the paper's spring back, and rest
    times: [0, 0.34, 0.56, 0.76, 1],
    ease: [
      [0.4, 0, 0.8, 0.5],
      [0.3, 0.6, 0.4, 1],
      [0.3, 0, 0.3, 1],
      [0.45, 0, 0.3, 1],
    ],
    opacity: { duration: 0.14, ease: EASE },
  },
  paper: {
    y: { type: "spring", duration: 0.5, bounce: 0.15 },
    scale: { type: "spring", duration: 0.5, bounce: 0 },
    rotate: { type: "spring", duration: 1.1, bounce: 0.5 },
    "--lift": { duration: 0.7, ease: EASE },
    opacity: { duration: 0.16, ease: EASE },
  },
  card: {
    default: { type: "spring", duration: 0.7, bounce: 0.18 },
    opacity: { duration: 0.3, ease: EASE },
    filter: { duration: 0.4, ease: EASE },
  },
};

/** A question asked in the round, on its own sticky: the question goes up
    already written, and the interviewer's answer is added once it's heard */
function Sticky({ t, span, q, a, curl }: { t: MotionValue<number>; span: readonly [number, number]; q: string; a: string; curl?: Curl }) {
  return (
    <StickyNote pad curl={curl}>
      <span className="hw-sticky-q hw-qa-line">
        <span className="hw-qa">Q:</span>
        {q}
      </span>
      <Hand t={t} span={span} className="hw-hand hw-sticky-a hw-qa-line">
        <span className="hw-qa">A:</span>
        {a}
      </Hand>
    </StickyNote>
  );
}

/** How deep a note's glue strip is: the same on every note, as on a real pad */
const GLUE = 25;
type Curl = "br" | "bl";

/** The note itself, drawn to its box's size (see StickySheet) */
function StickyNote({ pad = false, curl, children }: { pad?: boolean; curl?: Curl; children: ReactNode }) {
  const [ref, size] = useBoxSize<HTMLDivElement>();
  // The curled corner, pressed: it turns down flat under the finger (how far
  // over it is, 1 curled as drawn, -1 flat on the board), is held there a
  // moment, and when let go the paper's memory springs it back up, a little
  // past where it was and back.
  const fold = useMotionValue(1);
  const reduced = useReducedMotion();
  const pressed = useRef<{ at: number; timer: number } | null>(null);
  const press = (e: PointerEvent<HTMLSpanElement>) => {
    e.stopPropagation();
    if (pressed.current) window.clearTimeout(pressed.current.timer);
    pressed.current = { at: performance.now(), timer: 0 };
    animate(fold, -1.22, reduced ? { duration: 0 } : { duration: 0.17, ease: [0.3, 0, 0.2, 1] });
  };
  const release = () => {
    const p = pressed.current;
    if (!p || p.timer) return;
    p.timer = window.setTimeout(
      () => {
        pressed.current = null;
        animate(fold, 1, reduced ? { duration: 0 } : { type: "spring", stiffness: 380, damping: 13, restDelta: 0.002 });
      },
      Math.max(0, 320 - (performance.now() - p.at)),
    );
  };
  return (
    <div ref={ref} className="hw-sticky" data-pad={pad || undefined} data-curl={curl}>
      <span className="hw-sticky-lift" aria-hidden />
      {size && <StickySheet w={size.w} h={size.h} curl={curl} fold={fold} />}
      {children}
      {curl && (
        <span
          className="hw-sticky-corner"
          data-at={curl}
          aria-hidden
          onPointerDown={press}
          onPointerUp={release}
          onPointerCancel={release}
          onPointerLeave={release}
          onClick={(e) => e.stopPropagation()}
        />
      )}
    </div>
  );
}

/**
 * A sticky note, front on.
 * - The glue strip runs across the top, pressed flat to the board: a shade
 *   deeper, and nothing's written on it. It ends in a crisp edge.
 * - Right below that edge the note bends off the board, so there's a band of
 *   shade that fades as the paper turns back toward the light.
 * - The rest floats forward and brightens toward its foot, which stands off
 *   the board a little wider and lower than the top, corners softened.
 * - Some notes have a corner that's curled up: you see its back, a deeper
 *   yellow, and the board shows a shadow where it lifts.
 * The paper has a fine tooth and a faint blotchiness, as real pads do.
 */
function StickySheet({ w, h, curl, fold: over }: { w: number; h: number; curl?: Curl; fold: MotionValue<number> }) {
  const id = useId();
  const f = (n: number) => n.toFixed(2);
  const g = GLUE;
  const c = Math.min(17, w * 0.12);
  const side = `${f(w)} ${f(g + (h - g) * 0.45)} ${f(w + 0.5)} ${f(h - 8)} ${f(w + 0.8)} ${f(h - 2.4)}`;

  // the corner that's curled folds along A–B; its tip lands at C
  const fold = (corner: { x: number; y: number }, A: { x: number; y: number }, B: { x: number; y: number }) => {
    const dx = B.x - A.x;
    const dy = B.y - A.y;
    const k = ((corner.x - A.x) * dx + (corner.y - A.y) * dy) / (dx * dx + dy * dy);
    const px = A.x + dx * k;
    const py = A.y + dy * k;
    const C = { x: 2 * px - corner.x, y: 2 * py - corner.y };
    const toward = { x: (corner.x - px) * 0.32, y: (corner.y - py) * 0.32 };
    const mid = { x: (A.x + B.x) / 2 + toward.x, y: (A.y + B.y) / 2 + toward.y };
    // pull the tip back a little: it's rolled, not folded flat
    const tip = { x: C.x + (px - C.x) * 0.22, y: C.y + (py - C.y) * 0.22 };
    return { A, B, mid, tip, corner };
  };
  const br = curl === "br" ? fold({ x: w + 0.8, y: h + 0.7 }, { x: w + 0.7, y: h - c }, { x: w - c * 1.15, y: h + 0.9 }) : null;
  const bl = curl === "bl" ? fold({ x: -0.8, y: h + 0.7 }, { x: c * 1.15, y: h + 0.9 }, { x: -0.7, y: h - c }) : null;

  let outline = `M0 0 L${w} 0 L${w} ${g} `;
  if (br) outline += `C${f(w)} ${f(g + (h - g) * 0.45)} ${f(w + 0.5)} ${f(br.A.y - 6)} ${f(br.A.x)} ${f(br.A.y)} Q${f(br.mid.x)} ${f(br.mid.y)} ${f(br.B.x)} ${f(br.B.y)} `;
  else outline += `C${side} Q${f(w + 0.9)} ${f(h + 0.6)} ${f(w - 2.2)} ${f(h + 0.7)} `;
  if (bl) outline += `Q${f(w / 2)} ${f(h + 1.5)} ${f(bl.A.x)} ${f(bl.A.y)} Q${f(bl.mid.x)} ${f(bl.mid.y)} ${f(bl.B.x)} ${f(bl.B.y)} `;
  else outline += `Q${f(w / 2)} ${f(h + 1.5)} ${f(1.4)} ${f(h + 0.7)} Q${f(-0.9)} ${f(h + 0.6)} ${f(-0.8)} ${f(h - 2.4)} `;
  outline += `C${f(-0.5)} ${f(bl ? bl.B.y - 6 : h - 8)} 0 ${f(g + (h - g) * 0.45)} 0 ${g} Z`;

  const flap = (q: NonNullable<typeof br>) =>
    `M${f(q.A.x)} ${f(q.A.y)} Q${f(q.mid.x)} ${f(q.mid.y)} ${f(q.B.x)} ${f(q.B.y)} Q${f((q.B.x + q.tip.x) / 2)} ${f((q.B.y + q.tip.y) / 2 + 1)} ${f(q.tip.x)} ${f(q.tip.y)} Q${f((q.A.x + q.tip.x) / 2 + 1)} ${f((q.A.y + q.tip.y) / 2)} ${f(q.A.x)} ${f(q.A.y)} Z`;
  const lifted = (q: NonNullable<typeof br>) =>
    `M${f(q.A.x)} ${f(q.A.y - 3)} L${f(q.corner.x + (q.corner.x > w / 2 ? 2.5 : -2.5))} ${f(q.corner.y + 3.5)} L${f(q.B.x + (q.corner.x > w / 2 ? -3 : 3))} ${f(q.B.y + 1)} Z`;
  const roll = (q: NonNullable<typeof br>) => `M${f(q.A.x)} ${f(q.A.y)} Q${f(q.mid.x)} ${f(q.mid.y)} ${f(q.B.x)} ${f(q.B.y)}`;
  const curled = br ?? bl;
  // Turning the flap about its fold, seen front on, is a squash across the
  // fold line: everything on it moves along the fold's normal by (fold - 1)
  // times its distance from the line. As a matrix, I + (fold - 1)·n·nᵀ.
  const turn = (() => {
    if (!curled) return undefined;
    const dx = curled.B.x - curled.A.x;
    const dy = curled.B.y - curled.A.y;
    const len = Math.hypot(dx, dy);
    const nx = -dy / len;
    const ny = dx / len;
    const an = curled.A.x * nx + curled.A.y * ny;
    return { "--nxx": nx * nx, "--nxy": nx * ny, "--nyy": ny * ny, "--tx": -an * nx, "--ty": -an * ny } as CSSProperties;
  })();

  const foot = curled
    ? curl === "br"
      ? `M${f(1.6)} ${f(h + 0.1)} Q${f(w / 2)} ${f(h + 0.9)} ${f(curled.B.x - 1)} ${f(curled.B.y - 0.6)}`
      : `M${f(curled.A.x + 1)} ${f(curled.A.y - 0.6)} Q${f(w / 2)} ${f(h + 0.9)} ${f(w - 2.4)} ${f(h + 0.1)}`
    : `M${f(1.6)} ${f(h + 0.1)} Q${f(w / 2)} ${f(h + 0.9)} ${f(w - 2.4)} ${f(h + 0.1)}`;

  const tooth = `${id}-tooth`;
  const face = `${id}-face`;
  const bend = `${id}-bend`;
  const back = `${id}-back`;
  const blur = `${id}-blur`;
  const clip = `${id}-clip`;
  const gk = g / h;
  return (
    <motion.svg className="hw-sticky-sheet" width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{ "--fold": over } as unknown as CSSProperties} aria-hidden>
      <defs>
        <filter id={tooth} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="1.4" numOctaves="2" seed="21" result="n" />
          <feDiffuseLighting in="n" surfaceScale="0.7" lightingColor="#fff" result="lit">
            <feDistantLight azimuth="225" elevation="60" />
          </feDiffuseLighting>
          <feComponentTransfer in="lit" result="grain">
            <feFuncR type="linear" slope="0.26" intercept="0.79" />
            <feFuncG type="linear" slope="0.26" intercept="0.79" />
            <feFuncB type="linear" slope="0.26" intercept="0.78" />
          </feComponentTransfer>
          {/* a faint blotchiness: pads are never one flat colour */}
          <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="3" seed="8" result="m" />
          <feColorMatrix in="m" type="matrix" values="0 0 0 0 0.93  0 0 0 0 0.86  0 0 0 0 0.55  0 0 0 0.9 -0.35" result="blotch" />
          <feBlend in="grain" in2="SourceGraphic" mode="multiply" result="toothed" />
          <feBlend in="blotch" in2="toothed" mode="multiply" result="blotched" />
          <feComposite in="blotched" in2="SourceAlpha" operator="in" />
        </filter>
        <linearGradient id={face} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f4d45c" />
          <stop offset={f(gk)} stopColor="#f6d861" />
          <stop offset={f(gk + 0.01)} stopColor="#f9de6c" />
          <stop offset="0.6" stopColor="#fbe377" />
          <stop offset="1" stopColor="#fde98c" />
        </linearGradient>
        {/* the bend: shade right under the glue's edge, turning back to light */}
        <linearGradient id={bend} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7a5600" stopOpacity="0.16" />
          <stop offset="0.35" stopColor="#7a5600" stopOpacity="0.07" />
          <stop offset="1" stopColor="#7a5600" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={back} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f7dc6f" />
          <stop offset="0.35" stopColor="#e6c24a" />
          <stop offset="1" stopColor="#d2aa33" />
        </linearGradient>
        <filter id={blur} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="2.4" />
        </filter>
        <clipPath id={clip}>
          <path d={outline} />
        </clipPath>
      </defs>

      {curled && <path className="hw-curl-lifted" d={lifted(curled)} fill="rgb(60 44 0)" filter={`url(#${blur})`} />}
      <path d={outline} fill={`url(#${face})`} filter={`url(#${tooth})`} />
      <g clipPath={`url(#${clip})`}>
        {/* the glue strip, pressed flat: a shade deeper */}
        <rect x="-2" y="-2" width={w + 4} height={g + 2} fill="#a07400" opacity="0.07" />
        {/* the bend under its edge */}
        <rect x="-2" y={g} width={w + 4} height="16" fill={`url(#${bend})`} />
        {/* the strip's edge: a dark hairline, then light catching the turn */}
        <path d={`M0 ${g - 0.25} L${w} ${g - 0.25}`} stroke="#6e4e00" strokeOpacity="0.2" strokeWidth="0.6" />
        <path d={`M0 ${g + 0.7} L${w} ${g + 0.7}`} stroke="#fff" strokeOpacity="0.32" strokeWidth="0.8" />
      </g>
      <path d={outline} fill="none" stroke="rgb(120 88 0)" strokeOpacity="0.2" strokeWidth="0.5" />
      <path d={foot} fill="none" stroke="#fff" strokeOpacity="0.45" strokeWidth="0.8" strokeLinecap="round" />
      {curled && (
        <g className="hw-curl" style={turn}>
          <g className="hw-curl-shade">
            <path d={flap(curled)} fill="rgb(60 44 0)" opacity="0.2" filter={`url(#${blur})`} transform={curl === "br" ? "translate(-1.4 -0.8)" : "translate(1.4 -0.8)"} />
          </g>
          <path className="hw-curl-back" d={flap(curled)} fill={`url(#${back})`} />
          {/* pressed flat, the flap shows its face again: the pad's own yellow */}
          <path className="hw-curl-front" d={flap(curled)} fill="#fce581" filter={`url(#${tooth})`} />
          <path className="hw-curl-roll" d={roll(curled)} fill="none" stroke="#fff3bf" strokeOpacity="0.95" strokeWidth="1" strokeLinecap="round" />
          <path d={flap(curled)} fill="none" stroke="rgb(110 78 0)" strokeOpacity="0.22" strokeWidth="0.5" />
        </g>
      )}
    </motion.svg>
  );
}

/** A box's layout size (unaffected by the camera's scale or the piece's tilt) */
function useBoxSize<E extends HTMLElement>() {
  const ref = useRef<E>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => setSize((s) => (s && s.w === el.offsetWidth && s.h === el.offsetHeight ? s : { w: el.offsetWidth, h: el.offsetHeight }));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, size] as const;
}

/* ---- The frame ---- */

/** Satin anodised aluminium, read from the frame's outer edge in to the
    board: the rounded outer edge in shade then catching light, a broad flat
    face, a short bevel down, a lip that catches light, the groove */
const PROFILE: [number, string][] = [
  [0, "#8a8e92"],
  [0.06, "#bfc2c6"],
  [0.15, "#dadcdf"],
  [0.3, "#d4d7da"],
  [0.62, "#c9ccd0"],
  [0.8, "#bdc1c5"],
  [0.87, "#a9adb2"],
  [0.93, "#d9dbde"],
  [1, "#80848a"],
];
const K = 0.5523;
type Corner = "tl" | "tr" | "bl" | "br";

/**
 * A whiteboard frame as it's built: four lengths of satin aluminium, their
 * mitres hidden under moulded grey corner caps. The aluminium is shaded
 * across its profile and faintly grained along its length; the room's light
 * comes from above, so the top length is a touch brighter and the bottom a
 * touch darker. The caps sit proud: domed, catching light at the corner,
 * and each throws a small shadow onto the metal where its arms end.
 */
function FrameArt({ f }: { f: number }) {
  const [ref, size] = useBoxSize<HTMLSpanElement>();
  const id = useId().replace(/:/g, "");
  const w = size?.w ?? 0;
  const h = size?.h ?? 0;
  const sides = {
    top: { pts: `0,0 ${w},0 ${w - f},${f} ${f},${f}`, g: [0, 0, 0, f], light: "rgba(255,255,255,0.1)" },
    bottom: { pts: `0,${h} ${w},${h} ${w - f},${h - f} ${f},${h - f}`, g: [0, h, 0, h - f], light: "rgba(40,44,50,0.1)" },
    left: { pts: `0,0 ${f},${f} ${f},${h - f} 0,${h}`, g: [0, 0, f, 0], light: "rgba(255,255,255,0.03)" },
    right: { pts: `${w},0 ${w - f},${f} ${w - f},${h - f} ${w},${h}`, g: [w, 0, w - f, 0], light: "rgba(40,44,50,0.05)" },
  } as const;

  // the cap, drawn for the top-left corner and mirrored into each of the others
  const c = f + 1.5; // across an arm: the frame's width and a little onto the board
  const A = Math.round(f * 2.7); // along an arm
  const R = f * 0.95; // the outer corner
  const ri = f * 0.4; // the inner corner
  const capPath = (corner: Corner) => {
    const fx = corner === "tr" || corner === "br";
    const fy = corner === "bl" || corner === "br";
    const X = (x: number) => (fx ? w - x : x).toFixed(2);
    const Y = (y: number) => (fy ? h - y : y).toFixed(2);
    const P = (x: number, y: number) => `${X(x)} ${Y(y)}`;
    return [
      `M${P(R, 0)}`,
      `L${P(A - 1.5, 0)}`,
      `Q${P(A, 0)} ${P(A, 1.5)}`,
      `L${P(A, c - 1.5)}`,
      `Q${P(A, c)} ${P(A - 1.5, c)}`,
      `L${P(c + ri, c)}`,
      `C${P(c + ri * (1 - K), c)} ${P(c, c + ri * (1 - K))} ${P(c, c + ri)}`,
      `L${P(c, A - 1.5)}`,
      `Q${P(c, A)} ${P(c - 1.5, A)}`,
      `L${P(1.5, A)}`,
      `Q${P(0, A)} ${P(0, A - 1.5)}`,
      `L${P(0, R)}`,
      `C${P(0, R * (1 - K))} ${P(R * (1 - K), 0)} ${P(R, 0)}`,
      "Z",
    ].join(" ");
  };
  const corners: Corner[] = ["tl", "tr", "bl", "br"];
  const at = (corner: Corner, x: number, y: number) => ({
    x: corner === "tr" || corner === "br" ? w - x : x,
    y: corner === "bl" || corner === "br" ? h - y : y,
  });

  return (
    <span ref={ref} className="hw-frame-art" aria-hidden>
      {size && (
        <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
          <defs>
            {(Object.keys(sides) as (keyof typeof sides)[]).map((k) => {
              const [x1, y1, x2, y2] = sides[k].g;
              return (
                <linearGradient key={k} id={`${id}-${k}`} gradientUnits="userSpaceOnUse" x1={x1} y1={y1} x2={x2} y2={y2}>
                  {PROFILE.map(([o, col]) => (
                    <stop key={o} offset={o} stopColor={col} />
                  ))}
                </linearGradient>
              );
            })}
            {/* anodised grain: fine, long, barely there */}
            <filter id={`${id}-gh`} x="0" y="0" width="100%" height="100%">
              <feTurbulence type="fractalNoise" baseFrequency="0.004 1.2" numOctaves="2" seed="7" />
              <feColorMatrix type="matrix" values="0 0 0 0 0.4  0 0 0 0 0.42  0 0 0 0 0.45  0 0 0 -1.2 1" />
            </filter>
            <filter id={`${id}-gv`} x="0" y="0" width="100%" height="100%">
              <feTurbulence type="fractalNoise" baseFrequency="1.2 0.004" numOctaves="2" seed="11" />
              <feColorMatrix type="matrix" values="0 0 0 0 0.4  0 0 0 0 0.42  0 0 0 0 0.45  0 0 0 -1.2 1" />
            </filter>
            <clipPath id={`${id}-h`}>
              <polygon points={sides.top.pts} />
              <polygon points={sides.bottom.pts} />
            </clipPath>
            <clipPath id={`${id}-v`}>
              <polygon points={sides.left.pts} />
              <polygon points={sides.right.pts} />
            </clipPath>
            {/* the caps' moulded plastic: lit from above */}
            <linearGradient id={`${id}-capT`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#9a9da1" />
              <stop offset="1" stopColor="#7a7d82" />
            </linearGradient>
            <linearGradient id={`${id}-capB`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#85888c" />
              <stop offset="1" stopColor="#64676b" />
            </linearGradient>
            <radialGradient id={`${id}-dome`}>
              <stop offset="0" stopColor="#ffffff" stopOpacity="0.42" />
              <stop offset="0.55" stopColor="#ffffff" stopOpacity="0.12" />
              <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
            </radialGradient>
            <filter id={`${id}-cs`} x="-30%" y="-30%" width="160%" height="160%">
              <feDropShadow dx="0" dy="0.9" stdDeviation="0.9" floodColor="#1c1f24" floodOpacity="0.42" />
            </filter>
            {corners.map((k) => (
              <clipPath key={k} id={`${id}-c${k}`}>
                <path d={capPath(k)} />
              </clipPath>
            ))}
          </defs>

          {/* the aluminium */}
          {(Object.keys(sides) as (keyof typeof sides)[]).map((k) => (
            <polygon key={k} points={sides[k].pts} fill={`url(#${id}-${k})`} />
          ))}
          <g opacity={0.16} style={{ mixBlendMode: "multiply" }}>
            <rect width={w} height={h} filter={`url(#${id}-gh)`} clipPath={`url(#${id}-h)`} />
            <rect width={w} height={h} filter={`url(#${id}-gv)`} clipPath={`url(#${id}-v)`} />
          </g>
          {(Object.keys(sides) as (keyof typeof sides)[]).map((k) => (
            <polygon key={`l${k}`} points={sides[k].pts} fill={sides[k].light} />
          ))}
          <rect x={0.25} y={0.25} width={w - 0.5} height={h - 0.5} rx={2} fill="none" stroke="rgba(28,31,36,0.32)" strokeWidth={0.5} />
          <rect x={f - 0.4} y={f - 0.4} width={w - 2 * f + 0.8} height={h - 2 * f + 0.8} fill="none" stroke="rgba(28,31,36,0.4)" strokeWidth={0.8} />

          {/* the caps */}
          {corners.map((k) => {
            const d = capPath(k);
            const dome = at(k, R * 0.8, R * 0.8);
            const lit = k === "tl" || k === "tr";
            return (
              <g key={k}>
                <path d={d} fill={`url(#${id}-cap${lit ? "T" : "B"})`} filter={`url(#${id}-cs)`} />
                <g clipPath={`url(#${id}-c${k})`}>
                  <circle cx={dome.x} cy={dome.y} r={f * 1.9} fill={`url(#${id}-dome)`} />
                  {/* the rounded top edge: light along it, then the side in shade */}
                  <path d={d} fill="none" stroke="rgba(255,255,255,0.34)" strokeWidth={2.2} />
                  <path d={d} fill="none" stroke="rgba(28,31,36,0.18)" strokeWidth={0.8} transform={`translate(0 ${lit ? 0.6 : -0.6})`} />
                </g>
                <path d={d} fill="none" stroke="rgba(28,31,36,0.5)" strokeWidth={0.5} />
              </g>
            );
          })}
        </svg>
      )}
    </span>
  );
}

/* ---- 03: the journey map ---- */

/* The journey as it goes today, drawn as a user flow and drawn the way a
   careful designer does on a board: a dot where it starts, a pill for the
   event that sets it off, a box for each step, a diamond for the question
   that decides what happens next, a ringed dot where it ends. A small key in
   the corner says so. The designer's own mark on it, the pain point, is in
   the brief's blue highlighter; red stays the interviewer's.
   One geometry; the phone draws it a little smaller. */
type Shape = "pill" | "box" | "diamond";
type FlowNode = { key: string; x: number; y: number; w: number; h: number; label: string; shape: Shape };
type FlowLink = { key: string; d: string; head: string; label?: { x: number; y: number; text: string } };

const FLOW_W = 330;
const FLOW_H = 380;
const SPINE = 236;
const NODES: FlowNode[] = [
  { key: "dinner", x: 166, y: 40, w: 140, h: 34, label: "dinner ends", shape: "pill" },
  { key: "bill", x: 166, y: 102, w: 140, h: 38, label: "bill arrives", shape: "box" },
  { key: "pays", x: 166, y: 168, w: 140, h: 38, label: "one person pays", shape: "box" },
  { key: "paid", x: 166, y: 234, w: 140, h: 76, label: "all paid back?", shape: "diamond" },
  { key: "chase", x: 0, y: 252, w: 128, h: 40, label: "chases everyone", shape: "box" },
];
/** Straight down the spine; the loop is the one curve */
const down = (key: string, from: number, to: number): FlowLink => ({
  key,
  d: `M${SPINE} ${from} L${SPINE} ${to}`,
  head: `M${SPINE - 5} ${to - 7} L${SPINE} ${to} L${SPINE + 5} ${to - 7}`,
});
const LINKS: FlowLink[] = [
  down("toDinner", 20, 37),
  down("toBill", 77, 99),
  down("toPays", 143, 165),
  down("toPaid", 209, 231),
  { key: "no", d: "M162 272 L132 272", head: "M139 267 L132 272 L139 277", label: { x: 139, y: 249, text: "no" } },
  { key: "loop", d: "M64 249 C64 212 150 210 196 251", head: "M193 242 L197 253 L186 251", label: { x: 76, y: 194, text: "days later" } },
  { key: "yes", d: `M${SPINE} 313 L${SPINE} 333`, head: `M${SPINE - 5} 326 L${SPINE} 333 L${SPINE + 5} 326`, label: { x: 244, y: 311, text: "yes" } },
];
const START = { x: SPINE, y: 11 };
const FINISH = { x: SPINE, y: 348, label: { x: 256, y: 337, text: "settled" } };
/** The highlighter swipe across the pain point, and what it's called */
const PAIN = { d: "M-7 276 C34 273 92 272 137 268", label: { x: 4, y: 298 } };
type KeyShape = Shape | "start" | "end";
/** The key: one row per shape, top left of the section */
const KEY_ROWS: { shape: KeyShape; text: string }[] = [
  { shape: "start", text: "start" },
  { shape: "pill", text: "event" },
  { shape: "box", text: "step" },
  { shape: "diamond", text: "decision" },
  { shape: "end", text: "end" },
];
const KEY = { x: 0, y: 2, row: 21 };

/** A drawn outline for a node: steady lines, the pen closing a touch past where it started */
function shapePath({ x, y, w, h, shape }: { x: number; y: number; w: number; h: number; shape: Shape }) {
  if (shape === "diamond") {
    const cx = x + w / 2;
    const cy = y + h / 2;
    return `M${cx} ${y} L${x + w} ${cy} L${cx} ${y + h} L${x} ${cy} L${cx + 3} ${y - 0.5}`;
  }
  if (shape === "pill") {
    const r = h / 2;
    const k = r * 1.33;
    return `M${x + r} ${y} L${x + w - r} ${y} C${x + w - r + k} ${y} ${x + w - r + k} ${y + h} ${x + w - r} ${y + h} L${x + r} ${y + h} C${x + r - k} ${y + h} ${x + r - k} ${y} ${x + r + 4} ${y}`;
  }
  const c = 4;
  return `M${x + c} ${y} L${x + w - c} ${y} Q${x + w} ${y} ${x + w} ${y + c} L${x + w} ${y + h - c} Q${x + w} ${y + h} ${x + w - c} ${y + h} L${x + c} ${y + h} Q${x} ${y + h} ${x} ${y + h - c} L${x} ${y + c} Q${x} ${y} ${x + c + 4} ${y}`;
}
const circlePath = (cx: number, cy: number, r: number) =>
  `M${cx + r} ${cy} A${r} ${r} 0 1 1 ${cx - r} ${cy} A${r} ${r} 0 1 1 ${cx + r + 0.5} ${cy - 1}`;

/* The map's pieces in drawing order, each with a weight for its share of the
   chapter: down the spine, out along the no branch and its loop, on to the
   end, then the pain point marked. The key goes up first, as a designer
   sets out the notation before using it, so each shape is already explained
   by the time it appears in the flow */
const MAP_ORDER: [string, number][] = [
  ["key", 1.6],
  ["start", 0.5],
  ["link:toDinner", 0.35],
  ["shape:dinner", 1],
  ["text:dinner", 0.8],
  ["link:toBill", 0.35],
  ["shape:bill", 1],
  ["text:bill", 0.8],
  ["link:toPays", 0.35],
  ["shape:pays", 1],
  ["text:pays", 0.9],
  ["link:toPaid", 0.35],
  ["shape:paid", 1.1],
  ["text:paid", 0.9],
  ["link:no", 0.35],
  ["label:no", 0.25],
  ["shape:chase", 1],
  ["text:chase", 0.9],
  ["link:loop", 0.8],
  ["label:loop", 0.5],
  ["link:yes", 0.35],
  ["label:yes", 0.25],
  ["finish", 0.6],
  ["text:finish", 0.5],
  ["pain", 0.7],
  ["text:pain", 0.8],
];
const MAP_SPAN: Record<string, [number, number]> = (() => {
  const total = MAP_ORDER.reduce((a, [, w]) => a + w, 0);
  const [a, b] = AT.map;
  let acc = 0;
  const out: Record<string, [number, number]> = {};
  for (const [k, w] of MAP_ORDER) {
    const from = a + ((b - a) * acc) / total;
    acc += w;
    out[k] = [from, a + ((b - a) * acc) / total];
  }
  return out;
})();
const INK = "#1d1d1c";
const KEY_INK = "#9a9993";
/** The brief's blue, as a highlighter: see-through, so the ink shows under it */
const HIGHLIGHT = "rgba(36, 89, 209, 0.2)";

/** A filled dot of ink, there once the pen has made it */
function InkDot({ t, span, cx, cy, r, fill }: { t: MotionValue<number>; span: readonly [number, number]; cx: number; cy: number; r: number; fill: string }) {
  const opacity = useTransform(t, [span[0], span[1]], [0, 1], { clamp: true });
  return <motion.circle cx={cx} cy={cy} r={r} fill={fill} style={{ opacity }} />;
}

/** A pass of highlighter round a shape in the flow, only once it's drawn */
function KeyGlow({ t, done, d, on, delay }: { t: MotionValue<number>; done: number; d: string; on: boolean; delay: number }) {
  const drawn = useTransform(t, (v) => (v >= done ? 1 : 0));
  return (
    <g className="hw-key-glow" data-on={on || undefined} style={{ transitionDelay: `${delay}ms` }}>
      <motion.path d={d} style={{ opacity: drawn }} fill="none" stroke={CALL_HIGHLIGHT} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
}

function JourneyMap({ t, layout }: { t: MotionValue<number>; layout: Layout }) {
  const k = layout === "wide" ? 1 : 304 / FLOW_W;
  const keySpan = MAP_SPAN.key;
  // each row of the key: its symbol drawn, then its name written beside it
  const keyRow = (i: number): [number, number] => {
    const d = (keySpan[1] - keySpan[0]) / KEY_ROWS.length;
    return [keySpan[0] + d * i, keySpan[0] + d * (i + 0.4)];
  };
  const keyText = (i: number): [number, number] => {
    const d = (keySpan[1] - keySpan[0]) / KEY_ROWS.length;
    return [keySpan[0] + d * (i + 0.4), keySpan[0] + d * (i + 1)];
  };
  // Point at a row of the key, or at a shape in the flow, and every shape of
  // that kind gets a pass of highlighter: the notation, read back
  const [hot, setHot] = useState<KeyShape | null>(null);
  const lights = (shape: KeyShape) => ({
    onPointerEnter: (e: PointerEvent<HTMLElement>) => e.pointerType === "mouse" && setHot(shape),
    onPointerLeave: (e: PointerEvent<HTMLElement>) => e.pointerType === "mouse" && setHot(null),
    onClick: () => setHot((h) => (h === shape ? null : shape)),
  });
  let glow = 0;
  const glowFor = (shape: KeyShape, key: string, d: string) => (
    <KeyGlow key={`glow:${key}`} t={t} done={MAP_SPAN[key][1]} d={d} on={hot === shape} delay={hot === shape ? glow++ * 45 : 0} />
  );
  return (
    <div className="hw-map" style={{ width: FLOW_W * k, height: FLOW_H * k }}>
      <div className="hw-flow" style={{ width: FLOW_W, height: FLOW_H, transform: k === 1 ? undefined : `scale(${k})` }}>
        <svg className="hw-ink hw-flow-ink" width={FLOW_W} height={FLOW_H} viewBox={`0 0 ${FLOW_W} ${FLOW_H}`} aria-hidden>
          {/* under everything, so the outline and the words sit on top of it */}
          <Stroke t={t} span={MAP_SPAN.pain} d={PAIN.d} width={21} ink={HIGHLIGHT} cap="butt" />
          {glowFor("start", "start", circlePath(START.x, START.y, 8))}
          {NODES.map((n) => glowFor(n.shape, `shape:${n.key}`, shapePath(n)))}
          {glowFor("end", "finish", circlePath(FINISH.x, FINISH.y, 12))}
          <InkDot t={t} span={MAP_SPAN.start} cx={START.x} cy={START.y} r={7} fill={INK} />
          {NODES.map((n) => (
            <Stroke key={n.key} t={t} span={MAP_SPAN[`shape:${n.key}`]} d={shapePath(n)} width={1.9} ink={INK} />
          ))}
          {LINKS.map((l) => {
            const s = MAP_SPAN[`link:${l.key}`];
            return (
              <g key={l.key}>
                <Stroke t={t} span={s} d={l.d} width={1.8} ink={INK} />
                <Stroke t={t} span={[s[1] - 0.03, s[1] + 0.09]} d={l.head} width={1.8} ink={INK} />
              </g>
            );
          })}
          <Stroke t={t} span={MAP_SPAN.finish} d={circlePath(FINISH.x, FINISH.y, 12)} width={1.9} ink={INK} />
          <InkDot t={t} span={[MAP_SPAN.finish[1] - 0.05, MAP_SPAN.finish[1]]} cx={FINISH.x} cy={FINISH.y} r={6.5} fill={INK} />
          {/* the key */}
          {KEY_ROWS.map((r, i) => {
            const cy = KEY.y + 8 + i * KEY.row;
            const span = keyRow(i);
            const d =
              r.shape === "start"
                ? circlePath(9, cy, 4)
                : r.shape === "end"
                  ? circlePath(9, cy, 6)
                  : shapePath({ x: 0, y: cy - (r.shape === "diamond" ? 7 : 5.5), w: 18, h: r.shape === "diamond" ? 14 : 11, shape: r.shape });
            return (
              <g key={r.text}>
                <Stroke t={t} span={span} d={d} width={1.3} ink={KEY_INK} />
                {(r.shape === "start" || r.shape === "end") && (
                  <InkDot t={t} span={span} cx={9} cy={cy} r={r.shape === "start" ? 4 : 3} fill={KEY_INK} />
                )}
              </g>
            );
          })}
        </svg>
        {NODES.map((n) => (
          <Hand
            key={n.key}
            t={t}
            span={MAP_SPAN[`text:${n.key}`]}
            className="hw-hand hw-map-node"
            style={{ left: n.x, top: n.y, width: n.w, height: n.h }}
          >
            {n.label}
          </Hand>
        ))}
        {LINKS.map((l) =>
          l.label ? (
            <Hand key={l.key} t={t} span={MAP_SPAN[`label:${l.key}`]} className="hw-hand hw-map-label" style={{ left: l.label.x, top: l.label.y }}>
              {l.label.text}
            </Hand>
          ) : null,
        )}
        <Hand t={t} span={MAP_SPAN["text:finish"]} className="hw-hand hw-map-node hw-map-end" style={{ left: FINISH.label.x, top: FINISH.label.y }}>
          {FINISH.label.text}
        </Hand>
        <Hand t={t} span={MAP_SPAN["text:pain"]} className="hw-hand hw-map-pain" style={{ left: PAIN.label.x, top: PAIN.label.y }}>
          pain point
        </Hand>
        {KEY_ROWS.map((r, i) => (
          <Hand key={r.text} t={t} span={keyText(i)} className="hw-hand hw-map-key" lit={hot === r.shape} style={{ left: 26, top: KEY.y + i * KEY.row }}>
            {r.text}
          </Hand>
        ))}
        {/* where a pointer can find them: each row of the key, each shape */}
        {KEY_ROWS.map((r, i) => (
          <span key={`hit:${r.text}`} className="hw-key-hit" style={{ left: -4, top: KEY.y + i * KEY.row - 2, width: 96, height: KEY.row }} {...lights(r.shape)} />
        ))}
        {NODES.map((n) => (
          <span key={`hit:${n.key}`} className="hw-key-hit" style={{ left: n.x, top: n.y, width: n.w, height: n.h }} {...lights(n.shape)} />
        ))}
        <span className="hw-key-hit" style={{ left: START.x - 10, top: START.y - 10, width: 20, height: 20 }} {...lights("start")} />
        <span className="hw-key-hit" style={{ left: FINISH.x - 14, top: FINISH.y - 14, width: 28, height: 28 }} {...lights("end")} />
      </div>
    </div>
  );
}

/* ---- 04: the sketch ---- */

/* A two-screen flow in marker: who owes what, then the request sent */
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
/** What each screen is for, written under it: centred on the phone's outline */
const CAPTIONS = [
  { x: 10, text: "who owes what" },
  { x: 186, text: "request sent" },
];

/** The sketch spans most of chapter 04: pen down just after it opens, done before the call */
const SKETCH = [14.0, 23.0] as const;

/** Each stroke's span on the clock: outlines take longer than the marks inside them */
function spansFor(strokes: string[]) {
  const weights = strokes.map((d) => (OUTLINES.has(d) ? 2.2 : 1));
  const total = weights.reduce((a, b) => a + b, 0);
  const ends = weights.map((_, i) => weights.slice(0, i + 1).reduce((a, b) => a + b, 0) / total);
  const at = (f: number) => SKETCH[0] + (SKETCH[1] - SKETCH[0]) * f;
  return ends.map((e, i) => [at(i ? ends[i - 1] : 0), at(e)] as [number, number]);
}
const STROKES = { wide: [...PHONE_1, ...ARROW, ...PHONE_2], compact: [...PHONE_1, ...ARROW, ...PHONE_2] };
const SPANS = { wide: spansFor(STROKES.wide), compact: spansFor(STROKES.compact) };

/** Where the first screen's button is, and the toast the second screen shows */
const SKETCH_BUTTON = PHONE_1[5];
const TOAST = [
  "M203 24 C199.5 24 198 25.8 198 29.5 L198.4 38.5 C198.4 42 200 43.4 203.4 43.4 L275 43 C278.4 43 280 41.6 280 38 L279.6 29 C279.6 25.6 278 24.2 274.6 24.2 L203 24",
  "M205.5 33.6 L208.6 36.8 L214 30.4",
  "M220 33.8 L263 33.2",
];

function SketchArt({ layout, t }: { layout: Layout; t: MotionValue<number> }) {
  const strokes = STROKES[layout];
  const spans = SPANS[layout];
  const w = 302;
  const captions = CAPTIONS;
  // Once both screens are drawn, the first one's button works: it presses
  // in, the arrow between the screens is drawn again as you're taken across,
  // and the second screen inks a toast, holds it, and lets it go.
  const [ready, setReady] = useState(false);
  useMotionValueEvent(t, "change", (v) => setReady(v >= SKETCH[1]));
  const reduced = useReducedMotion();
  const btn = useRef<SVGGElement>(null);
  const press = useRef<SVGPathElement>(null);
  const arrow = useRef<SVGGElement>(null);
  const redraw = useRef<SVGGElement>(null);
  const toast = useRef<SVGGElement>(null);
  const running = useRef<Animation[]>([]);
  const tap = () => {
    if (!btn.current || !press.current || !arrow.current || !redraw.current || !toast.current) return;
    running.current.forEach((a) => a.cancel());
    const all: Animation[] = [];
    const go = (el: Element, k: Keyframe[], o: KeyframeAnimationOptions) => all.push(el.animate(k, { fill: "both", ...o }));
    const draw = (el: Element, delay: number, duration: number) =>
      go(el, [{ strokeDashoffset: 1.01 }, { strokeDashoffset: 0 }], { delay, duration: reduced ? 0 : duration, easing: "cubic-bezier(0.45, 0, 0.3, 1)" });
    if (!reduced) {
      go(btn.current, [{ transform: "none" }, { transform: "scale(0.94)", offset: 0.3 }, { transform: "scale(1.012)", offset: 0.7 }, { transform: "none" }], {
        duration: 400,
        easing: "cubic-bezier(0.3, 0, 0.3, 1)",
        fill: "none",
      });
    }
    go(press.current, [{ opacity: 0 }, { opacity: 0.14, offset: 0.2 }, { opacity: 0 }], { duration: 560, fill: "none" });
    // the arrow: the old one comes off, and it's drawn again, shaft then head
    go(arrow.current, [{ opacity: 0 }, { opacity: 0 }], { delay: 160, duration: reduced ? 0 : 620, fill: "none" });
    go(redraw.current, [{ opacity: 1 }, { opacity: 1 }], { delay: 160, duration: reduced ? 0 : 620, fill: "none" });
    const [shaft, head] = Array.from(redraw.current.children);
    draw(shaft, 160, 400);
    draw(head, 580, 180);
    // the toast: box, tick, line; held, then wiped
    const at = reduced ? 0 : 760;
    const [box, tick, line] = Array.from(toast.current.children);
    draw(box, at, 440);
    draw(tick, at + 460, 160);
    draw(line, at + 640, 260);
    go(toast.current, [{ opacity: 1 }, { opacity: 1, offset: 0.86 }, { opacity: 0 }], { delay: at, duration: 2900, fill: "none" });
    running.current = all;
  };
  return (
    <div className="hw-sketch-wrap" style={{ width: w, height: 276 }}>
      <svg className="hw-sketch" width={w} height={244} viewBox={`0 0 ${w} 244`} aria-hidden>
        {strokes.map((d, i) =>
          d === SKETCH_BUTTON ? (
            <g key={i} ref={btn} className="hw-sk-btn">
              <path ref={press} d={d} fill="#1d1d1c" opacity={0} />
              <Stroke t={t} span={spans[i]} d={d} width={2.2} ink="#1d1d1c" />
            </g>
          ) : d === ARROW[0] ? (
            <g key={i} ref={arrow}>
              <Stroke t={t} span={spans[i]} d={d} width={2.2} ink="#1d1d1c" />
              <Stroke t={t} span={spans[i + 1]} d={ARROW[1]} width={2.2} ink="#1d1d1c" />
            </g>
          ) : d === ARROW[1] ? null : (
            <Stroke key={i} t={t} span={spans[i]} d={d} width={2.2} ink="#1d1d1c" />
          ),
        )}
        <g ref={redraw} className="hw-sk-tap" opacity={0}>
          {ARROW.map((d) => (
            <path key={d} d={d} pathLength={1} />
          ))}
        </g>
        <g ref={toast} className="hw-sk-tap" opacity={0}>
          {TOAST.map((d) => (
            <path key={d} d={d} pathLength={1} />
          ))}
        </g>
      </svg>
      {ready && <span className="hw-sk-hit" aria-hidden onClick={tap} />}
      {captions.map((c, i) => (
        <Hand key={c.text} t={t} span={AT.captions[i]} className="hw-hand hw-sketch-cap" style={{ left: c.x, width: 106 }}>
          {c.text}
        </Hand>
      ))}
    </div>
  );
}

/* ---- The ink ---- */

/** Marker ink isn't vector-clean: edges a little ragged, the ink a little
    uneven where the felt drags. One filter, used by every mark. */
function InkFilter() {
  return (
    <svg className="hw-defs" width="0" height="0" aria-hidden focusable="false">
      {/* Marker ink on a board is never solid: it goes on dry in places, so the
          white shows through it in a fine grain. (Only the grain: a displaced,
          ragged edge looked a shade more real but cost every moving stroke a
          full-resolution filter pass each frame, and the motion stuttered.) */}
      <filter id="hw-ink" x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
        <feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves="2" seed="9" result="grain" />
        <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -0.9 1.34" result="dry" />
        <feComposite in="SourceGraphic" in2="dry" operator="in" />
      </filter>
      {/* the same ink, drawn slowly and lighter: less of it dry */}
      <filter id="hw-ink-calm" x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
        <feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves="2" seed="9" result="grain" />
        <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -0.7 1.3" result="dry" />
        <feComposite in="SourceGraphic" in2="dry" operator="in" />
      </filter>
    </svg>
  );
}

/* ---- What's on the ledge ---- */

/** The light along anything round lying on the ledge: a soft top falloff, a
    highlight a fifth of the way down, the shadow side, and a little light
    bounced back up off the shelf along the underside */
function RoundShade({ id, gloss = 0.55 }: { id: string; gloss?: number }) {
  return (
    <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#000" stopOpacity="0.2" />
      <stop offset="0.1" stopColor="#fff" stopOpacity="0" />
      <stop offset="0.21" stopColor="#fff" stopOpacity={gloss} />
      <stop offset="0.3" stopColor="#fff" stopOpacity={gloss * 0.18} />
      <stop offset="0.5" stopColor="#000" stopOpacity="0" />
      <stop offset="0.78" stopColor="#000" stopOpacity="0.3" />
      <stop offset="0.9" stopColor="#000" stopOpacity="0.16" />
      <stop offset="1" stopColor="#000" stopOpacity="0.46" />
    </linearGradient>
  );
}

/**
 * A capped whiteboard marker lying on its side, cap to the right. Drawn to a
 * real marker's proportions (about seven and a half times as long as it is
 * round): a matt off-white barrel that narrows a touch toward its end plug, a
 * printed band in the ink's colour, a collar, and a glossier cap with grip
 * ribs, a domed end and a clip standing proud of it.
 */
function TrayMarker({ ink }: { ink: string }) {
  const id = useId();
  const barrel = `${id}-barrel`;
  const matt = `${id}-matt`;
  const gloss = `${id}-gloss`;
  const grain = `${id}-grain`;
  const clip = `${id}-clip`;
  return (
    <svg viewBox="0 0 120 17" aria-hidden>
      <defs>
        <linearGradient id={barrel} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#e2e0da" />
          <stop offset="0.5" stopColor="#efeee9" />
          <stop offset="1" stopColor="#f2f1ec" />
        </linearGradient>
        <RoundShade id={matt} gloss={0.5} />
        <RoundShade id={gloss} gloss={0.85} />
        <linearGradient id={clip} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.5" />
          <stop offset="1" stopColor="#000" stopOpacity="0.25" />
        </linearGradient>
        {/* moulded plastic is never smooth: a fine grain over all of it */}
        <filter id={grain} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="1.3" numOctaves="2" seed="3" result="n" />
          <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.07 -0.02" result="g" />
          <feComposite in="g" in2="SourceAlpha" operator="in" result="gi" />
          <feMerge>
            <feMergeNode in="SourceGraphic" />
            <feMergeNode in="gi" />
          </feMerge>
        </filter>
      </defs>
      {/* Picked up, the hand pulls the pen out of its cap, which stays on the
          ledge; put back, the pen drops in beside it and is pushed home. */}
      <g className="hw-pen-body">
        {/* the nib, hidden in the cap until it's pulled: a short cone, then the felt */}
        <path d="M79.6 3.4 L83.6 5.6 L83.6 11.4 L79.6 13.6 Z" fill="#d5d3cd" />
        <path d="M79.6 3.4 L83.6 5.6 L83.6 11.4 L79.6 13.6 Z" fill={`url(#${matt})`} />
        <path d="M83.4 6.4 L86.5 7.2 C87.3 7.4 87.6 7.9 87.6 8.5 C87.6 9.1 87.3 9.6 86.5 9.8 L83.4 10.6 Z" fill={ink} />
        <g filter={`url(#${grain})`}>
          {/* the end plug, in the ink's colour, a little narrower than the barrel */}
          <rect x="0.4" y="3.3" width="5" height="11.4" rx="2.2" fill={ink} />
          <rect x="0.4" y="3.3" width="5" height="11.4" rx="2.2" fill={`url(#${gloss})`} />
          {/* the barrel, narrowing toward the plug */}
          <path d="M4 2.6 L78 2 L78 15 L4 14.4 C3 14.4 2.6 13.6 2.6 12.6 L2.6 4.4 C2.6 3.4 3 2.6 4 2.6 Z" fill={`url(#${barrel})`} />
          {/* the printed band, a hairline either side, and a short white rule */}
          <path d="M17 2.5 L49 2.25 L49 14.75 L17 14.5 Z" fill={ink} />
          <path d="M14.6 2.52 L15.4 2.51 L15.4 14.49 L14.6 14.48 Z M50.6 2.24 L51.4 2.23 L51.4 14.77 L50.6 14.76 Z" fill={ink} opacity="0.85" />
          <g className="hw-pen-print">
            <rect x="22" y="8.1" width="15" height="1.1" rx="0.55" fill="#fff" opacity="0.7" />
            <rect x="39" y="8.1" width="5" height="1.1" rx="0.55" fill="#fff" opacity="0.45" />
          </g>
          <path d="M4 2.6 L78 2 L78 15 L4 14.4 C3 14.4 2.6 13.6 2.6 12.6 L2.6 4.4 C2.6 3.4 3 2.6 4 2.6 Z" fill={`url(#${matt})`} />
          {/* the collar the cap pushes onto */}
          <rect x="76.5" y="1.5" width="3.6" height="14" rx="0.8" fill="#d9d7d1" />
          <rect x="76.5" y="1.5" width="3.6" height="14" rx="0.8" fill={`url(#${matt})`} />
        </g>
        <path d="M5 5 L75 4.5" stroke="#fff" strokeOpacity="0.7" strokeWidth="0.7" strokeLinecap="round" />
      </g>
      <g className="hw-pen-cap">
        <g filter={`url(#${grain})`}>
          {/* the cap: a seam ring, grip ribs, a domed end */}
          <path d="M80 0.9 L114 0.9 C117.4 0.9 119.4 4.4 119.4 8.5 C119.4 12.6 117.4 16.1 114 16.1 L80 16.1 Z" fill={ink} />
          <g stroke="#000" strokeOpacity="0.22" strokeWidth="0.6">
            <path d="M84.5 1.2 V15.8 M86.5 1.2 V15.8 M88.5 1.2 V15.8 M90.5 1.2 V15.8 M92.5 1.2 V15.8" />
          </g>
          <g stroke="#fff" strokeOpacity="0.16" strokeWidth="0.6">
            <path d="M85.2 1.2 V15.8 M87.2 1.2 V15.8 M89.2 1.2 V15.8 M91.2 1.2 V15.8 M93.2 1.2 V15.8" />
          </g>
          <path d="M80 0.9 L114 0.9 C117.4 0.9 119.4 4.4 119.4 8.5 C119.4 12.6 117.4 16.1 114 16.1 L80 16.1 Z" fill={`url(#${gloss})`} />
          <rect x="80" y="0.9" width="1.4" height="15.2" fill="#000" opacity="0.28" />
          {/* the end of the cap catches the light as a dome */}
          <ellipse cx="116.2" cy="5.2" rx="1.6" ry="2.4" fill="#fff" opacity="0.22" />
        </g>
        {/* the clip, standing proud along the top, and its shadow on the cap.
            Touched, the pen rolls a little toward you against the lip and back:
            the clip turns down to face you, the print slides round the barrel,
            and the light along the top stays where it is. */}
        <g className="hw-pen-clip">
          <path d="M97 2.6 L112 2.6 C113.2 2.6 113.4 3.4 112.6 3.8" fill="none" stroke="#000" strokeOpacity="0.28" strokeWidth="1.4" strokeLinecap="round" />
          <path d="M95 0.9 L95 -0.8 C95 -1.4 95.4 -1.7 96 -1.7 L111.5 -1.7 C112.6 -1.7 113.2 -1 113 0 L112.6 1.6 L97 1.6 Z" fill={ink} />
          <path d="M95 0.9 L95 -0.8 C95 -1.4 95.4 -1.7 96 -1.7 L111.5 -1.7 C112.6 -1.7 113.2 -1 113 0 L112.6 1.6 L97 1.6 Z" fill={`url(#${clip})`} />
          <path d="M96.2 -1.1 L111.4 -1.1" stroke="#fff" strokeOpacity="0.55" strokeWidth="0.5" strokeLinecap="round" />
        </g>
        {/* the sharpest line of light, along the top of the cap (the barrel has its own) */}
        <path d="M82 4 L112 4" stroke="#fff" strokeOpacity="0.7" strokeWidth="0.7" strokeLinecap="round" />
      </g>
    </svg>
  );
}

/**
 * A board eraser, seen from the front as it sits on the ledge: a moulded
 * graphite body with a rounded grip and a finger groove along it, a flange at
 * its foot, and under that the felt, fuzzy at its edge and stained from every
 * board it has wiped.
 */
function EraserArt() {
  const id = useId();
  const body = `${id}-body`;
  const hump = `${id}-hump`;
  const sheen = `${id}-sheen`;
  const felt = `${id}-felt`;
  const fuzz = `${id}-fuzz`;
  const grain = `${id}-grain`;
  const stain = `${id}-stain`;
  const GRIP = "M12 21 L12 13 C12 6.2 17 3 26 3 L110 3 C119 3 124 6.2 124 13 L124 21 Z";
  return (
    <svg viewBox="0 0 136 36" aria-hidden>
      <defs>
        <linearGradient id={body} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5d5f62" />
          <stop offset="0.35" stopColor="#434548" />
          <stop offset="0.8" stopColor="#2c2d30" />
          <stop offset="1" stopColor="#36383b" />
        </linearGradient>
        {/* the grip turns away from the light at both ends */}
        <linearGradient id={hump} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#000" stopOpacity="0.4" />
          <stop offset="0.1" stopColor="#000" stopOpacity="0" />
          <stop offset="0.86" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.5" />
        </linearGradient>
        <radialGradient id={sheen} cx="0.42" cy="0.1" r="0.55" gradientTransform="scale(1 0.35)">
          <stop offset="0" stopColor="#fff" stopOpacity="0.3" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={felt} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4a4a48" />
          <stop offset="0.3" stopColor="#6d6c68" />
          <stop offset="1" stopColor="#5e5d59" />
        </linearGradient>
        {/* felt has no hard edge: its fibres stand out from it */}
        <filter id={fuzz} x="-2%" y="-20%" width="104%" height="140%">
          <feTurbulence type="fractalNoise" baseFrequency="1.1 0.6" numOctaves="2" seed="7" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="1.6" xChannelSelector="R" yChannelSelector="G" result="d" />
          <feTurbulence type="fractalNoise" baseFrequency="2.2" numOctaves="1" seed="2" result="f" />
          <feColorMatrix in="f" type="matrix" values="0 0 0 0 0.85  0 0 0 0 0.85  0 0 0 0 0.82  0 0 0 0.3 -0.14" result="fw" />
          <feComposite in="fw" in2="d" operator="in" result="fibres" />
          <feMerge>
            <feMergeNode in="d" />
            <feMergeNode in="fibres" />
          </feMerge>
        </filter>
        <filter id={grain} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="1.6" numOctaves="2" seed="5" result="n" />
          <feColorMatrix in="n" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.05 -0.015" result="g" />
          <feComposite in="g" in2="SourceAlpha" operator="in" result="gi" />
          <feMerge>
            <feMergeNode in="SourceGraphic" />
            <feMergeNode in="gi" />
          </feMerge>
        </filter>
        <filter id={stain} x="-20%" y="-50%" width="140%" height="200%">
          <feGaussianBlur stdDeviation="1.4" />
        </filter>
      </defs>

      {/* the felt, a little proud of the body all round */}
      <g filter={`url(#${fuzz})`}>
        <rect x="3" y="27" width="130" height="8" rx="1" fill={`url(#${felt})`} />
        {/* what it has wiped: black and a little red, worked into the fibres */}
        <g filter={`url(#${stain})`} opacity="0.7">
          <ellipse cx="38" cy="31.5" rx="20" ry="2.6" fill="#1c1c1b" opacity="0.55" />
          <ellipse cx="84" cy="32" rx="16" ry="2.2" fill="#1c1c1b" opacity="0.4" />
          <ellipse cx="104" cy="31" rx="9" ry="2" fill="#b8373c" opacity="0.5" />
        </g>
        <path d="M5 29.2 H131" stroke="#000" strokeOpacity="0.25" strokeWidth="0.6" />
      </g>

      <g filter={`url(#${grain})`}>
        {/* the flange at the foot of the body */}
        <path d="M3 27.6 L3 22.4 C3 21 4 20 5.6 20 L130.4 20 C132 20 133 21 133 22.4 L133 27.6 Z" fill={`url(#${body})`} />
        <path d="M3 27.6 L3 22.4 C3 21 4 20 5.6 20 L130.4 20 C132 20 133 21 133 22.4 L133 27.6 Z" fill={`url(#${hump})`} />
        {/* the grip */}
        <path d={GRIP} fill={`url(#${body})`} />
        <path d={GRIP} fill={`url(#${hump})`} />
        <path d={GRIP} fill={`url(#${sheen})`} />
        {/* the finger groove running along it: a shadowed upper edge, a lit lower one */}
        <path d="M18 12.2 C30 11.4 106 11.4 118 12.2" fill="none" stroke="#141516" strokeOpacity="0.75" strokeWidth="1.2" strokeLinecap="round" />
        <path d="M18 13.6 C30 12.8 106 12.8 118 13.6" fill="none" stroke="#fff" strokeOpacity="0.16" strokeWidth="0.8" strokeLinecap="round" />
      </g>
      {/* where the grip meets the flange, and the light along the top edges */}
      <path d="M12 20.4 H124" stroke="#000" strokeOpacity="0.45" strokeWidth="0.9" />
      <path d="M26 3.6 L110 3.6" stroke="#fff" strokeOpacity="0.42" strokeWidth="0.8" strokeLinecap="round" />
      <path d="M5.4 20.7 H11.4 M124.6 20.7 H130.6" stroke="#fff" strokeOpacity="0.3" strokeWidth="0.7" strokeLinecap="round" />
    </svg>
  );
}

/* ---- The brief's sheet ---- */

/** A small seeded random, so the paper's edges are the same on every render */
function seeded(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Printed matter on a sheet of paper; the sheet is drawn to the box's size */
function Paper({ children }: { children: ReactNode }) {
  const [ref, size] = useBoxSize<HTMLDivElement>();
  return (
    <div ref={ref} className="hw-brief">
      {size && <PaperSheet w={size.w} h={size.h} />}
      {children}
    </div>
  );
}

/**
 * The sheet: torn off a pad along its top, so that edge is ragged; the other
 * edges guillotine-cut but never ruler-straight. Its bottom-right corner has
 * curled up off the board, showing a sliver of the sheet's back, and throws a
 * small shadow where it lifts. A fine tooth is lit from the top left.
 */
function PaperSheet({ w, h }: { w: number; h: number }) {
  const id = useId();
  const { sheet, flap, fold, under } = useMemo(() => {
    const r = seeded(Math.round(w * 31 + h));
    const f = (n: number) => n.toFixed(2);
    // a run of points along an edge, wandering a little off the line
    const edge = (x0: number, y0: number, x1: number, y1: number, step: number, amp: number, drift: number) => {
      const len = Math.hypot(x1 - x0, y1 - y0);
      const n = Math.max(2, Math.round(len / step));
      const nx = -(y1 - y0) / len;
      const ny = (x1 - x0) / len;
      const pts: string[] = [];
      let wander = 0;
      for (let i = 1; i <= n; i++) {
        const k = i / n;
        wander = wander * drift + (r() - 0.5) * amp;
        const off = i === n ? 0 : wander;
        pts.push(`L${f(x0 + (x1 - x0) * k + nx * off)} ${f(y0 + (y1 - y0) * k + ny * off)}`);
      }
      return pts.join(" ");
    };
    // the curl: the corner folds up along the line from A to B
    const c = Math.min(15, h * 0.11);
    const A = { x: w, y: h - c * 1.05 };
    const B = { x: w - c * 1.2, y: h };
    // the corner, reflected over the fold, is where the curled tip sits
    const dx = B.x - A.x;
    const dy = B.y - A.y;
    const t0 = ((w - A.x) * dx + (h - A.y) * dy) / (dx * dx + dy * dy);
    const px = A.x + dx * t0;
    const py = A.y + dy * t0;
    const C = { x: 2 * px - w + 2.5, y: 2 * py - h + 1.5 };
    // the fold isn't a crease, it's a roll: bow it toward the corner
    const mid = { x: (A.x + B.x) / 2 + 3, y: (A.y + B.y) / 2 + 3 };

    const sheet =
      `M0.4 0.6 ` +
      edge(0.4, 0.6, w - 0.3, 0.2, 2.6, 1.15, 0.35) + // torn
      edge(w - 0.3, 0.2, A.x, A.y, 14, 0.45, 0.6) +
      ` Q${f(mid.x)} ${f(mid.y)} ${f(B.x)} ${f(B.y)} ` +
      edge(B.x, B.y, 0.5, h - 0.3, 14, 0.45, 0.6) +
      edge(0.5, h - 0.3, 0.4, 0.6, 14, 0.45, 0.6) +
      " Z";
    const flap = `M${f(A.x)} ${f(A.y)} Q${f(mid.x)} ${f(mid.y)} ${f(B.x)} ${f(B.y)} Q${f(C.x + 4)} ${f(C.y + 6)} ${f(C.x)} ${f(C.y)} Q${f(C.x + 7)} ${f(C.y + 2)} ${f(A.x)} ${f(A.y)} Z`;
    const fold = `M${f(A.x)} ${f(A.y)} Q${f(mid.x)} ${f(mid.y)} ${f(B.x)} ${f(B.y)}`;
    // where the curled corner lifts off, the board shows a soft shadow
    const under = `M${f(A.x - 4)} ${f(A.y - 2)} L${f(w + 3)} ${f(h + 4)} L${f(B.x - 2)} ${f(B.y + 1)} Z`;
    return { sheet, flap, fold, under };
  }, [w, h]);

  const tooth = `${id}-tooth`;
  const face = `${id}-face`;
  const back = `${id}-back`;
  const blur = `${id}-blur`;
  return (
    <svg className="hw-sheet" width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden>
      <defs>
        {/* paper tooth: fine noise used as a height map, lit from the top left,
            then folded back toward white so it reads as grain, not grey */}
        <filter id={tooth} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="1.3" numOctaves="2" seed="11" result="n" />
          <feDiffuseLighting in="n" surfaceScale="0.55" lightingColor="#fff" result="lit">
            <feDistantLight azimuth="225" elevation="62" />
          </feDiffuseLighting>
          <feComponentTransfer in="lit" result="grain">
            <feFuncR type="linear" slope="0.2" intercept="0.83" />
            <feFuncG type="linear" slope="0.2" intercept="0.83" />
            <feFuncB type="linear" slope="0.2" intercept="0.825" />
          </feComponentTransfer>
          <feTurbulence type="fractalNoise" baseFrequency="0.018" numOctaves="2" seed="5" result="m" />
          <feColorMatrix in="m" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.12 0" result="mottle" />
          <feBlend in="grain" in2="SourceGraphic" mode="multiply" result="toothed" />
          <feComposite in="mottle" in2="toothed" operator="atop" result="mottled" />
          <feComposite in="mottled" in2="SourceAlpha" operator="in" />
        </filter>
        <linearGradient id={face} x1="0" y1="0" x2="0.25" y2="1">
          <stop offset="0" stopColor="#fefdfa" />
          <stop offset="0.7" stopColor="#fbfaf5" />
          <stop offset="1" stopColor="#f5f3ec" />
        </linearGradient>
        {/* the back of the sheet where it rolls over: lit along the roll, in its own shade at the tip */}
        <linearGradient id={back} x1="1" y1="0.3" x2="0.2" y2="0.9">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.45" stopColor="#f1efe8" />
          <stop offset="1" stopColor="#dcd9cf" />
        </linearGradient>
        <filter id={blur} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="2.2" />
        </filter>
      </defs>

      <path d={under} fill="rgb(45 36 16)" opacity="0.22" filter={`url(#${blur})`} />
      <path d={sheet} fill={`url(#${face})`} filter={`url(#${tooth})`} />
      {/* a hairline where light catches the cut edge */}
      <path d={sheet} fill="none" stroke="rgb(60 50 30)" strokeOpacity="0.1" strokeWidth="0.6" />
      {/* the roll's own shadow on the sheet, then the curled corner on top */}
      <path d={flap} fill="rgb(45 36 16)" opacity="0.16" filter={`url(#${blur})`} transform="translate(-1.2 -0.6)" />
      <path d={flap} fill={`url(#${back})`} />
      <path d={fold} fill="none" stroke="#fff" strokeOpacity="0.9" strokeWidth="0.8" />
      <path d={flap} fill="none" stroke="rgb(60 50 30)" strokeOpacity="0.14" strokeWidth="0.5" />
    </svg>
  );
}
