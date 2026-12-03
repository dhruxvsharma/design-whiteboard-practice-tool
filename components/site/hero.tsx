"use client";

import Link from "next/link";
import {
  AnimatePresence,
  animate,
  motion,
  useAnimate,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useTransform,
  type MotionValue,
} from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { CuttingMat, FadeToPage, Focus, Grade, Props, WindowLight, Wood } from "./desk-scene";
import { AppWindow, HomeScreen, WindowControls, measureIcon, useClock, type AppKey, type IconBox } from "./tablet-os";

const ease = [0.22, 1, 0.36, 1] as const;
/** Marker red. SVG presentation attributes cannot read CSS variables. */
const INK = "#e5484d";

/**
 * Landing hero: a tablet on the desk, with the whiteboard app open.
 *
 * Wake-up, once per load (about 2.5s). The tablet is already lying on the
 * mat, screen off, from the first frame. Then, three beats:
 *  1. tink: the power button presses in;
 *  2. tank: a short haptic buzz runs through the tablet, the backlight comes
 *     up behind the black glass and a soft light sweeps across it;
 *  3. tong: the mark draws itself in marker, then the red dot pops in.
 * After that:
 *  3. the mark draws itself in marker on the black screen, then the red dot
 *     pops in;
 *  4. the whiteboard app opens and the headline settles onto the board;
 *  5. the interviewer's cursor flies in and loops "whiteboard round" in red
 *     marker, then leaves a question beside it.
 * The power button (left edge, near the top) replays it: buzz, wake, boot.
 * The volume pair sits on the top edge, near the left corner.
 * Reduced motion: everything is in place from the start.
 *
 * Styles: globals.css, "Hero tablet" (.ht-*).
 */
/** Wake beats, in seconds from load. */
const PRESS_AT = 0.45;
const BUZZ_AT = PRESS_AT + 0.16;

/**
 * The board's reveal, in seconds after the boot mark starts (`base`). Each
 * layer arrives its own way, in reading order, on one easing curve:
 *  paper   the board's paper lights up where the mark was;
 *  grid    its plus marks ripple out from the middle;
 *  chrome  the app bar drops in from the top, the tool dock rises from the
 *          bottom, so the frame is set before the content;
 *  words   line one, word by word, each rising from behind its own line;
 *  line2   line two rises whole, its grey settling in from a shade darker;
 *  lead    the paragraph reads in, a soft edge sweeping down its lines;
 *  buttons land, a hair apart; the ink key's light then blooms;
 *  stop    the red full stop: the last beat before the interviewer;
 *  keys    the paragraph's two key phrases darken to ink;
 *  cursor  the interviewer flies in and loops the phrase.
 */
const REVEAL = {
  paper: 1.05,
  grid: 1.08,
  chrome: 1.12,
  words: 1.24,
  wordStep: 0.05,
  line2: 1.46,
  lead: 1.58,
  buttons: 1.72,
  stop: 1.8,
  keys: 2.0,
  cursor: 2.05,
} as const;

/** A soft edge that sweeps down the paragraph as --sweep runs 0% → 160%. */
const SWEEP_MASK = "linear-gradient(to bottom, #000 calc(var(--sweep) - 60%), transparent var(--sweep))";

export function Hero() {
  const reduced = !!useReducedMotion();
  const [boot, setBoot] = useState(0);
  const [tablet, animateTablet] = useAnimate();
  const [power, animatePower] = useAnimate();

  // The wake beats. First load: the button presses itself, then the buzz.
  // A replay: the visitor pressed it, so only the buzz.
  useEffect(() => {
    if (reduced) return;
    const first = boot === 0;
    if (first) {
      animatePower(power.current, { x: [0, 2.5, 2.5, 0] }, { duration: 0.24, times: [0, 0.3, 0.6, 1], ease: "easeOut", delay: PRESS_AT });
    }
    animateTablet(
      tablet.current,
      { x: [0, -1.4, 1.4, -1.1, 1.1, -0.6, 0] },
      { duration: 0.26, ease: "linear", delay: first ? BUZZ_AT : 0.05 },
    );
  }, [boot, reduced, animatePower, animateTablet, power, tablet]);

  // A small wink for anyone who switches tabs.
  useEffect(() => {
    const original = document.title;
    const onVis = () => {
      document.title = document.hidden ? "Your interviewer is waiting…" : original;
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      document.title = original;
    };
  }, []);

  return (
    <section className="ht-desk relative overflow-hidden px-4 pb-[220px] pt-24 sm:px-6 md:min-h-[calc(100svh+230px)] md:pb-28 md:pt-[142px]">
      <Wood />

      <div className="ht-stage relative mx-auto">
        <CuttingMat />
        <Props />
        <Focus />
        {/* Already lying on the mat: soft contact underneath, then a tight
            contact line at its edge. */}
        <div aria-hidden className="ht-shadow" />
        <div aria-hidden className="ht-contact" />

        <div ref={tablet} className="ht-tablet">
          <motion.button
            ref={power}
            type="button"
            className="ht-power"
            aria-label="Replay the intro"
            title="Replay"
            whileTap={{ x: 2.5 }}
            onClick={() => setBoot((b) => b + 1)}
          />
          <span aria-hidden className="ht-volume ht-volume-up" />
          <span aria-hidden className="ht-volume ht-volume-down" />
          {/* Antenna breaks in the band, top and bottom centre */}
          <span aria-hidden className="ht-antenna ht-antenna-top" />
          <span aria-hidden className="ht-antenna ht-antenna-bottom" />
          <div className="ht-bezel">
            <span aria-hidden className="ht-camera" />
            <div className="ht-screen">
              <Screen key={boot} first={boot === 0} reduced={reduced} />
            </div>
          </div>
        </div>
      </div>

      <WindowLight />
      <Grade />
      <FadeToPage />
    </section>
  );
}

/**
 * Everything on the glass. Remounts (and so replays) on each boot.
 * The status bar belongs to the OS and stays on top. The whiteboard opens
 * full screen. Its window controls (collapsed to three dots until tapped)
 * close or minimise it into its icon, or turn it into a floating window with
 * the home screen around it; double-clicking its toolbar does the same
 * switch. The home bar also goes home. Tapping the icon zooms it out again.
 * The board stays mounted while closed, so it reopens exactly as it was left.
 */
function Screen({ first, reduced }: { first: boolean; reduced: boolean }) {
  // Seconds from mount: when the mark starts drawing. The first boot waits
  // for the press and the buzz; a replay starts right after its buzz.
  const base = first ? 0.85 : 0.4;

  const root = useRef<HTMLDivElement>(null);
  const faces = useRef<Partial<Record<AppKey, HTMLSpanElement | null>>>({});
  const boardWin = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState<AppKey | null>("board");
  const [full, setFull] = useState(true);
  const [box, setBox] = useState<IconBox | null>(null);
  const [landed, setLanded] = useState<{ app: AppKey; n: number } | null>(null);

  const boxFor = (app: AppKey) => {
    const face = faces.current[app];
    return face && boardWin.current && root.current ? measureIcon(face, boardWin.current, root.current) : null;
  };
  const goHome = () => {
    if (!open) return;
    setBox(boxFor(open));
    setLanded((l) => ({ app: open, n: (l?.n ?? 0) + 1 }));
    setOpen(null);
  };
  const launch = (app: AppKey) => {
    setBox(boxFor(app));
    setOpen(app);
  };
  const faceRef = useCallback(
    (app: AppKey) => (el: HTMLSpanElement | null) => {
      faces.current[app] = el;
    },
    [],
  );

  return (
    <div ref={root} className="ht-root">
      <span aria-hidden className="ht-glass" />
      {/* Backlight: the black glass lifts to a lit black, glowing a little
          more in the middle, the way a panel does as it powers on. */}
      {!reduced && (
        <motion.span
          aria-hidden
          className="ht-backlight"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.35, ease: "easeOut", delay: base - 0.3 }}
        />
      )}
      {!reduced && (
        <motion.span
          aria-hidden
          className="ht-sweep"
          initial={{ x: "-110%" }}
          animate={{ x: "110%" }}
          transition={{ duration: 1.1, ease: [0.45, 0, 0.25, 1], delay: base - 0.3 }}
        />
      )}
      {!reduced && <BootMark base={base} />}

      {/* The home screen. The tablet boots straight into the whiteboard, so
          the home screen stays hidden while the board fills the screen; it
          shows only once the board is closed, minimised or made a window. */}
      <motion.div
        className="ht-layer"
        initial={reduced ? false : { opacity: 0 }}
        animate={{ opacity: open && full ? 0 : 1 }}
        transition={{ duration: 0.2, ease }}
      >
        <HomeScreen away={open !== null} landed={landed} onLaunch={launch} faceRef={faceRef} />
      </motion.div>
      <motion.div
        className="ht-statuslayer"
        initial={reduced ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.4, ease, delay: reduced ? 0 : base + 1.05 }}
      >
        <StatusBar />
      </motion.div>

      <AppWindow ref={boardWin} app="board" open={open === "board"} full={full} box={box} reduced={reduced} appear={base + 1.05}>
        <BoardApp
          base={base}
          reduced={reduced}
          full={full}
          onToggleFull={() => setFull((f) => !f)}
          controls={
            <WindowControls
              label="Whiteboard"
              full={full}
              onClose={goHome}
              onMinimize={goHome}
              onToggleFull={() => setFull((f) => !f)}
            />
          }
        />
      </AppWindow>

      <motion.button
        type="button"
        className="ht-homebar"
        aria-label="Go to the home screen"
        initial={false}
        animate={{ opacity: open ? 1 : 0, scaleX: open ? 1 : 0.6 }}
        transition={{ duration: 0.2 }}
        whileHover={{ scaleX: 1.12 }}
        whileTap={{ scaleX: 0.9, y: 1 }}
        onClick={goHome}
        tabIndex={open ? 0 : -1}
        style={{ pointerEvents: open ? "auto" : "none" }}
      />
    </div>
  );
}

/** The mark, drawn in marker on the black screen: frame first, then the dot. */
function BootMark({ base }: { base: number }) {
  const at = (s: number) => base + s;
  return (
    <motion.div
      aria-hidden
      className="ht-boot"
      initial={{ opacity: 1, scale: 1 }}
      animate={{ opacity: 0, scale: 0.92 }}
      transition={{ duration: 0.22, ease: "easeIn", delay: at(0.95) }}
    >
      <svg viewBox="0 0 64 64" className="ht-boot-mark">
        <motion.path
          d="M22 13 H42 C47.5 13 51 16.5 51 22 V42 C51 47.5 47.5 51 42 51 H22 C16.5 51 13 47.5 13 42 V22 C13 16.5 16.5 13 22 13 Z"
          fill="none"
          stroke="#fff"
          strokeWidth={3}
          strokeLinecap="round"
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ pathLength: { duration: 0.5, ease: [0.65, 0, 0.35, 1], delay: at(0) }, opacity: { duration: 0.01, delay: at(0) } }}
        />
        <motion.circle
          cx={32}
          cy={32}
          r={5.5}
          fill={INK}
          initial={{ scale: 0 }}
          animate={{ scale: [0, 1.3, 1] }}
          transition={{ duration: 0.4, times: [0, 0.6, 1], ease: ["easeOut", "easeInOut"], delay: at(0.45) }}
          style={{ originX: "50%", originY: "50%" }}
        />
      </svg>
    </motion.div>
  );
}

/**
 * Where the interviewer's cursor is, as a share of the "whiteboard round"
 * box, at each point of `progress`:
 *  -1 → 0   flies in from the bottom right,
 *   0 → 1   traces the loop (same points as the Loop path, mapped into the box),
 *   1 → 1.7 lets go and drifts off to rest beside the phrase.
 */
const CURSOR_AT = [-1, 0, 0.32, 0.43, 0.51, 0.74, 1, 1.7];
const CURSOR_X = [150, 11.5, 99.8, 102, 56.9, -3.3, 67.2, 84];
const CURSOR_Y = [210, 6.3, 18.5, 60, 104.8, 55, -2.8, 118];

function BoardApp({
  base,
  reduced,
  full,
  onToggleFull,
  controls,
}: {
  base: number;
  reduced: boolean;
  full: boolean;
  onToggleFull: () => void;
  controls: React.ReactNode;
}) {
  const at = (s: number) => (reduced ? 0 : base + s);
  const progress = useMotionValue(reduced ? 1.7 : -1);
  const [drawing, setDrawing] = useState(false);
  const [asked, setAsked] = useState(reduced);
  const [aside, setAside] = useState(false);

  useMotionValueEvent(progress, "change", (v) => {
    setDrawing(v > -0.03 && v < 1.02);
    if (v >= 1) setAsked(true);
  });

  // The interviewer's turn: fly in, draw the loop, drift to the note.
  useEffect(() => {
    if (reduced) return;
    let stop = false;
    let current: ReturnType<typeof animate> | undefined;
    const run = async () => {
      await wait(base + REVEAL.cursor);
      if (stop) return;
      current = animate(progress, 0, { duration: 0.6, ease });
      await current;
      await wait(0.12);
      if (stop) return;
      current = animate(progress, 1, { duration: 0.85, ease: [0.45, 0, 0.55, 1] });
      await current;
      await wait(0.1);
      if (stop) return;
      current = animate(progress, 1.7, { duration: 0.7, ease });
    };
    run();
    return () => {
      stop = true;
      current?.stop();
    };
  }, [base, progress, reduced]);

  return (
    <motion.div
      className="ht-app"
      // Boots straight into the board: the paper lights up in place out of
      // the boot mark, full size, no launch zoom. Everything on it then
      // arrives in its own way (REVEAL).
      initial={reduced ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.35, ease, delay: at(REVEAL.paper) }}
    >
      <BoardBackdrop at={at(REVEAL.grid)} reduced={reduced} />

      {/* App toolbar, one row: window controls and the board's name on the
          left, who is on the board on the right. Double-click it to switch
          between full screen and a window. Arrives first, down from the
          top edge, so the frame is set before the content. */}
      <motion.div
        className="ht-appbar"
        data-full={full ? "" : undefined}
        initial={reduced ? false : { opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: "spring", duration: 0.55, bounce: 0.2, delay: at(REVEAL.chrome) }}
        onDoubleClick={(e) => {
          if ((e.target as HTMLElement).closest("button")) return;
          onToggleFull();
        }}
      >
        <span className="ht-appbar-lead">
          {controls}
          <span aria-hidden className="ht-pill ht-pill-title">
            Whiteboard round
            <svg width="9" height="9" viewBox="0 0 10 10" fill="none">
              <path d="M2.5 4 5 6.5 7.5 4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
        </span>
        <span aria-hidden className="ht-pill ht-presence">
          <span className="ht-avatar ht-avatar-interviewer">I</span>
          <span className="ht-avatar ht-avatar-you">You</span>
        </span>
      </motion.div>

      <div className="ht-canvas">
        <div className="ht-content">
          <h1 className="ht-title">
            {/* Line one, word by word: each rises from behind its own line */}
            <span className="block">
              <Word at={at(REVEAL.words)} reduced={reduced}>Practice</Word>{" "}
              <Word at={at(REVEAL.words + REVEAL.wordStep)} reduced={reduced}>the</Word>{" "}
              <span className="v2-phrase">
                <Word at={at(REVEAL.words + REVEAL.wordStep * 2)} reduced={reduced}>whiteboard</Word>{" "}
                <Word at={at(REVEAL.words + REVEAL.wordStep * 3)} reduced={reduced}>round</Word>
                <Loop progress={progress} />
                <Note
                  show={asked}
                  reduced={reduced}
                  className="bottom-[calc(100%+1.2em)] right-[-2%] md:bottom-[96%] md:left-[74%] md:right-auto"
                  rotate={-5}
                  arrow="down-left"
                  lines={["Who’s the user?"]}
                />
                <InterviewerCursor progress={progress} />
              </span>
            </span>
            {/* Line two, the quieter line: rises whole, and its grey settles
                in from a shade darker as it lands */}
            <span className="ht-title-soft block">
              <span
                className="v2-phrase cursor-default"
                onPointerEnter={(e) => e.pointerType === "mouse" && setAside(true)}
                onPointerLeave={() => setAside(false)}
              >
                <span className="ht-word">
                  <motion.span
                    className="ht-word-in ht-soft-text"
                    initial={reduced ? false : { y: "110%", filter: "brightness(0.55)" }}
                    animate={{ y: "0%", filter: "brightness(1)", transitionEnd: { filter: "none" } }}
                    transition={{ y: { duration: 0.75, ease, delay: at(REVEAL.line2) }, filter: { duration: 1, ease, delay: at(REVEAL.line2 + 0.1) } }}
                  >
                    before the real one
                  </motion.span>
                </span>
                <FullStop at={at(REVEAL.stop)} reduced={reduced} />
                <Underline show={aside} reduced={reduced} />
                <Note
                  show={aside}
                  reduced={reduced}
                  className="right-[calc(100%+1.3em)] top-[18%] text-right leading-[1.05]"
                  rotate={-5}
                  arrow="right"
                  delay={0.3}
                  lines={["No pressure.", "Well, some."]}
                />
              </span>
            </span>
          </h1>

          {/* The paragraph reads in top to bottom, a soft edge sweeping down
              its lines; then its two key phrases darken to ink. */}
          <motion.p
            className="ht-lead"
            style={reduced ? undefined : { WebkitMaskImage: SWEEP_MASK, maskImage: SWEEP_MASK }}
            initial={reduced ? false : { opacity: 0, y: 6, "--sweep": "0%" }}
            animate={{ opacity: 1, y: 0, "--sweep": "160%" }}
            transition={{ duration: 0.8, ease, delay: at(REVEAL.lead) }}
          >
            Question an AI interviewer, sketch your answer, and get critique on
            your <Key at={at(REVEAL.keys)} reduced={reduced}>thinking</Key>, not your pixels. Then see how designers from{" "}
            <Key at={at(REVEAL.keys + 0.08)} reduced={reduced}>junior to senior</Key> made the same call.
          </motion.p>

          <div className="ht-actions">
            <HeroButtons at={at(REVEAL.buttons)} reduced={reduced} />
          </div>
        </div>

        <Toolbar drawing={drawing} at={at(REVEAL.chrome)} reduced={reduced} />
      </div>
    </motion.div>
  );
}

/**
 * The two calls to action.
 * A matched pair of compact rounded rectangles: an ink key with a soft light
 * pooling at its base, and a paper key with a hairline edge. Hover lifts the
 * light a little; pressing sinks the key by a pixel.
 * On the reveal they land, a hair apart, settling up from 96% with a small
 * spring; once the ink key is down, its light blooms (data-lit), the cue
 * that it is ready to press.
 * Styles: globals.css, .ht-btn.
 */
function HeroButtons({ at, reduced }: { at: number; reduced: boolean }) {
  const [lit, setLit] = useState(reduced);
  const land = (delay: number) => ({
    initial: reduced ? (false as const) : { opacity: 0, y: 6, scale: 0.96 },
    animate: { opacity: 1, y: 0, scale: 1 },
    transition: { type: "spring" as const, duration: 0.5, bounce: 0.22, delay },
  });
  return (
    <>
      <motion.span className="inline-flex" {...land(at)} onAnimationComplete={() => setLit(true)}>
        <Link href="/challenges" className="ht-btn ht-btn-ink" data-lit={lit ? "" : undefined}>
          Start a practice round
        </Link>
      </motion.span>
      <motion.span className="inline-flex" {...land(at + 0.06)}>
        <a href="#how-it-works" className="ht-btn ht-btn-soft">
          See how it works
        </a>
      </motion.span>
    </>
  );
}

/** One word of the headline, rising into place from behind its own line. */
function Word({ at, reduced, children }: { at: number; reduced: boolean; children: React.ReactNode }) {
  return (
    <span className="ht-word">
      <motion.span
        className="ht-word-in"
        initial={reduced ? false : { y: "110%" }}
        animate={{ y: "0%" }}
        transition={{ duration: 0.7, ease, delay: at }}
      >
        {children}
      </motion.span>
    </span>
  );
}

/** A key phrase in the paragraph: arrives grey with the rest, then darkens to ink. */
function Key({ at, reduced, children }: { at: number; reduced: boolean; children: React.ReactNode }) {
  return (
    <motion.strong
      initial={reduced ? false : { color: "#85847f" }}
      animate={{ color: "#111111" }}
      transition={{ duration: 0.5, ease, delay: at }}
    >
      {children}
    </motion.strong>
  );
}

/**
 * The headline's full stop, written by the interviewer: a red marker dot,
 * slightly uneven, that lands after the sentence settles. Screen readers get
 * a normal full stop.
 */
function FullStop({ at, reduced }: { at: number; reduced: boolean }) {
  return (
    <>
      <span className="sr-only">.</span>
      <motion.svg
        aria-hidden
        viewBox="0 0 20 20"
        className="ht-stop"
        initial={reduced ? false : { scale: 0, rotate: -20 }}
        animate={{ scale: [0, 1.25, 1], rotate: 0 }}
        transition={reduced ? { duration: 0 } : { duration: 0.42, times: [0, 0.6, 1], ease: ["easeOut", "easeInOut"], delay: at }}
      >
        <path d="M10.4 2.6c4.3.3 7.3 3.6 6.9 7.6-.4 4.2-3.9 7.4-7.9 7.1C5.3 17 2.4 13.6 2.8 9.6 3.2 5.4 6.4 2.3 10.4 2.6Z" />
      </motion.svg>
    </>
  );
}

/**
 * The board itself: fine graph paper that fades out under the words, and
 * grain. Decorative and very faint. On the reveal its marks ripple out from
 * the middle: a soft-edged ellipse (--ripple) grows until it clears the
 * corners, the way a surface wakes rather than a picture fading in.
 */
const RIPPLE_MASK = "radial-gradient(ellipse var(--ripple) var(--ripple) at 50% 46%, #000 55%, transparent 100%)";
function BoardBackdrop({ at, reduced }: { at: number; reduced: boolean }) {
  return (
    <motion.span
      aria-hidden
      className="ht-board"
      style={reduced ? undefined : { WebkitMaskImage: RIPPLE_MASK, maskImage: RIPPLE_MASK }}
      initial={reduced ? false : { "--ripple": "1%" }}
      animate={{ "--ripple": "170%" }}
      transition={{ duration: 0.9, ease, delay: at }}
    >
      <span className="ht-board-blur" />
      <span className="ht-board-grid" />
      <span className="ht-board-grain" />
    </motion.span>
  );
}

function wait(s: number) {
  return new Promise((r) => window.setTimeout(r, s * 1000));
}

/** The interviewer's loop, drawn as their cursor moves along it. */
function Loop({ progress }: { progress: MotionValue<number> }) {
  const pathLength = useTransform(progress, [0, 1], [0, 1], { clamp: true });
  const opacity = useTransform(progress, [-0.01, 0], [0, 1], { clamp: true });
  return (
    <svg
      aria-hidden
      viewBox="0 0 640 130"
      preserveAspectRatio="none"
      className="pointer-events-none absolute left-[-5%] top-[-16%] h-[132%] w-[110%] overflow-visible"
    >
      <motion.path
        d="M96 22 C230 4 540 2 610 34 C646 54 614 112 360 119 C170 124 18 108 10 70 C4 36 150 12 420 13"
        fill="none"
        stroke={INK}
        strokeWidth={4}
        strokeLinecap="round"
        style={{ pathLength, opacity }}
      />
    </svg>
  );
}

/**
 * The interviewer's cursor. It presses in slightly while it draws (the
 * marker is down) and lifts when it lets go.
 */
function InterviewerCursor({ progress }: { progress: MotionValue<number> }) {
  const left = useTransform(progress, CURSOR_AT, CURSOR_X.map((v) => `${v}%`));
  const top = useTransform(progress, CURSOR_AT, CURSOR_Y.map((v) => `${v}%`));
  const scale = useTransform(progress, [-0.12, 0, 1, 1.12], [1, 0.86, 0.86, 1]);
  const opacity = useTransform(progress, [-1, -0.75], [0, 1]);
  return (
    <motion.span aria-hidden className="ht-cursor" style={{ left, top, scale, opacity }}>
      <svg width="18" height="18" viewBox="0 0 18 18">
        <path d="M2.5 1.8 15 8.6 9.3 10 6.6 15.6Z" fill={INK} stroke="#fff" strokeWidth="1.4" strokeLinejoin="round" />
      </svg>
      <span className="ht-cursor-label">Interviewer</span>
    </motion.span>
  );
}

/** A quick scribbled underline for the hover note. */
function Underline({ show, reduced }: { show: boolean; reduced: boolean }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 600 30"
      preserveAspectRatio="none"
      className="pointer-events-none absolute -bottom-[0.14em] left-0 h-[0.3em] w-full overflow-visible"
    >
      <motion.path
        d="M6 14 C150 6 330 4 594 11 M50 24 C220 17 400 17 540 20"
        fill="none"
        stroke={INK}
        strokeWidth={3.4}
        strokeLinecap="round"
        initial={false}
        animate={show ? { pathLength: 1, opacity: 1 } : { pathLength: 0, opacity: 0 }}
        transition={
          reduced
            ? { duration: 0 }
            : show
              ? { pathLength: { duration: 0.4, ease: [0.65, 0, 0.35, 1] }, opacity: { duration: 0.01 } }
              : { opacity: { duration: 0.15 }, pathLength: { duration: 0, delay: 0.15 } }
        }
      />
    </svg>
  );
}

/**
 * Arrows are two strokes, like a hand draws them: the shaft, then the head
 * as one quick flick (barb, tip, barb).
 */
const ARROWS = {
  // Below-left of the note, curving back to the phrase.
  // Hidden on small screens, where the note sits above the headline and an arrow would cross it.
  "down-left": {
    box: "hidden md:block left-[-34px] top-[78%]",
    shaft: "M34 4 C24 10 12 20 8 34",
    head: "M3.6 25.4 L8 34 L15.8 28.6",
    origin: "0% 100%",
  },
  // From the note's right end, curving up into the phrase.
  right: {
    box: "right-[-1.35em] top-[0.15em]",
    shaft: "M3 28 C12 30 24 24 33 13",
    head: "M24.6 16.2 L33 13 L31.6 21.9",
    origin: "100% 50%",
  },
} as const;

const WRITE = [0.45, 0, 0.25, 1] as const; // steady hand: quick start, gentle finish
const DRAW = [0.65, 0, 0.35, 1] as const;

/**
 * A handwritten note, played as one gesture by one hand:
 *  1. each line is written left to right (a clip wipe), the next line a beat later;
 *  2. the pen moves on and draws the arrow's shaft toward what it points at;
 *  3. the head lands as a quick flick, the fastest stroke, which ends the gesture.
 * Nothing scales or springs: ink appears where it is written. Leaving fades it
 * all out together in 150ms.
 */
function Note({
  show,
  reduced,
  className,
  rotate,
  arrow,
  lines,
  delay = 0,
}: {
  show: boolean;
  reduced: boolean;
  className: string;
  rotate: number;
  arrow: keyof typeof ARROWS;
  lines: readonly string[];
  delay?: number;
}) {
  const a = ARROWS[arrow];
  const line = 0.32; // time to write one line
  const gap = 0.12; // pen lifts, moves to the next line
  const shaftAt = delay + lines.length * line + (lines.length - 1) * gap + 0.06;
  const shaft = 0.26;
  const headAt = shaftAt + shaft + 0.02;
  const at = (t: number) => (reduced ? { duration: 0 } : { delay: t });

  return (
    <AnimatePresence>
      {show && (
        <motion.span
          aria-hidden
          className={`v2-marker ht-note pointer-events-none absolute z-10 block whitespace-nowrap ${className}`}
          style={{ rotate, transformOrigin: a.origin }}
          initial={{ opacity: 1 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.15, ease: "easeOut" } }}
        >
          <svg aria-hidden viewBox="0 0 40 40" className={`absolute size-[1.3em] overflow-visible ${a.box}`}>
            <motion.path
              d={a.shaft}
              fill="none"
              stroke={INK}
              strokeWidth={2.4}
              strokeLinecap="round"
              initial={{ pathLength: reduced ? 1 : 0, opacity: reduced ? 1 : 0 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{ pathLength: { duration: shaft, ease: DRAW, ...at(shaftAt) }, opacity: { duration: 0.01, ...at(shaftAt) } }}
            />
            <motion.path
              d={a.head}
              fill="none"
              stroke={INK}
              strokeWidth={2.4}
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={{ pathLength: reduced ? 1 : 0, opacity: reduced ? 1 : 0 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{ pathLength: { duration: 0.14, ease: "easeOut", ...at(headAt) }, opacity: { duration: 0.01, ...at(headAt) } }}
            />
          </svg>
          {lines.map((text, i) => (
            <motion.span
              key={text}
              className="block"
              initial={reduced ? false : { clipPath: "inset(-20% 100% -20% 0)" }}
              animate={{ clipPath: "inset(-20% 0% -20% 0)" }}
              transition={{ duration: line, ease: WRITE, ...at(delay + i * (line + gap)) }}
            >
              {text}
            </motion.span>
          ))}
        </motion.span>
      )}
    </AnimatePresence>
  );
}

/* Tablet chrome ----------------------------------------------------------- */

/** The tablet's own status bar: the visitor's real time, wifi, battery. */
function StatusBar() {
  const { time } = useClock();
  return (
    <div aria-hidden className="ht-status">
      <span className="tabular-nums">{time}</span>
      <span className="flex items-center gap-1.5">
        <svg width="14" height="10" viewBox="0 0 14 10" fill="currentColor">
          <path d="M7 9.4 4.9 7.2a3 3 0 0 1 4.2 0Z" />
          <path d="M2.8 5.1a6 6 0 0 1 8.4 0l-1 1a4.6 4.6 0 0 0-6.4 0Z" opacity=".9" />
          <path d="M.7 3a9 9 0 0 1 12.6 0l-1 1a7.6 7.6 0 0 0-10.6 0Z" opacity=".9" />
        </svg>
        <span className="ht-battery">
          <span />
        </span>
      </span>
    </div>
  );
}

/**
 * The board's tool dock. Decorative: it shows the app is a whiteboard. While
 * the interviewer draws, the marker is the active tool.
 */
const TOOLS = [
  { key: "select", d: "M4 3.2 13 8l-4 1.2L7.1 13Z" },
  { key: "marker", d: "M11.6 2.8 13.2 4.4 6.4 11.2 4 12l.8-2.4Z" },
  { key: "sticky", d: "M3.5 3.5h9v6l-3 3h-6Z M9.5 12.5v-3h3" },
  { key: "text", d: "M4 4.2h8 M8 4.2V12.5" },
  { key: "shape", d: "M8 3.2a4.8 4.8 0 1 1 0 9.6 4.8 4.8 0 0 1 0-9.6Z" },
] as const;

function Toolbar({ drawing, at, reduced }: { drawing: boolean; at: number; reduced: boolean }) {
  const active = drawing ? "marker" : "select";
  return (
    // Rises from the bottom edge as the app bar drops in from the top. It is
    // centred with translateX(-50%), so x stays in Motion's transform.
    <motion.div
      aria-hidden
      className="ht-dock"
      initial={reduced ? false : { x: "-50%", y: 14, opacity: 0 }}
      animate={{ x: "-50%", y: 0, opacity: 1 }}
      transition={{ type: "spring", duration: 0.55, bounce: 0.2, delay: at }}
    >
      {TOOLS.map((t) => (
        <span key={t.key} className="ht-tool" data-active={t.key === active ? "" : undefined}>
          {t.key === active && (
            <motion.span layoutId="ht-tool-active" className="ht-tool-bg" transition={{ type: "spring", duration: 0.35, bounce: 0.25 }} />
          )}
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="relative">
            <path d={t.d} stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
      ))}
      <span className="ht-dock-sep" />
      <span className="ht-swatch" />
    </motion.div>
  );
}
