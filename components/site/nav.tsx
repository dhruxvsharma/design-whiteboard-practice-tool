"use client";

import Link from "next/link";
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
} from "motion/react";
import { useEffect, useId, useRef, useState } from "react";
import { DrillTile, LessonTile } from "@/components/site/learn-tiles";
import { challenges } from "@/lib/challenges";
import { skills } from "@/lib/skills";

/**
 * Landing nav, two states.
 * Both are a tab hanging from the top edge, joined to it by concave shoulders.
 * Stretched (top of page): wide, in a quiet paper tone. Compact (after
 * scrolling): narrower, in liquid glass.
 * Sections follow the product: Challenges, Learn and Progress open one shared
 * panel; How it works jumps down the page. Hovering puts the other links in
 * the shade and draws a red marker stroke under the one you point at.
 */

/*
 * Transition choreography, stretched <-> compact.
 * Compacting happens while the reader is heading into the page, so it is
 * quick and tucked (little bounce). Stretching back happens when they return
 * to the top, so it is slower and more generous, with a visible overshoot.
 * On top of the width spring, three secondary motions sell it as one soft
 * object rather than a resizing box:
 *  - squash and stretch: height dips as the width pulls in (and swells as it
 *    lets out), then settles, so the tab keeps its volume;
 *  - drag: logo and button trail the moving edges, then catch up and
 *    overshoot slightly (overlapping action / follow-through);
 *  - breath: the links shrink a touch with the squash, then settle.
 * The material crossfades paper -> glass, the bottom corners round off, and
 * a glint crosses the glass once as it forms (all in CSS, globals.css).
 */
const springIn = { type: "spring", duration: 0.5, bounce: 0.1 } as const;
const springOut = { type: "spring", duration: 0.68, bounce: 0.24 } as const;
const ease = [0.22, 1, 0.36, 1] as const;

/*
 * Information architecture mirrors the product, in the app's own words:
 * Challenges (the whiteboard round), Learn (drills, lessons, the 8 skills),
 * Progress (what you have built up). One landing anchor stays: How it works.
 */
type MenuKey = "challenges" | "learn" | "progress";
const menus: { key: MenuKey; label: string }[] = [
  { key: "challenges", label: "Challenges" },
  { key: "learn", label: "Learn" },
  { key: "progress", label: "Progress" },
];
const menuIndex = (k: MenuKey) => menus.findIndex((m) => m.key === k);

/** Newest first. The newest one wears the marker "New". */
const NEW_CHALLENGE = "permissions-for-enterprise";
const latestChallenges = [...challenges].reverse().slice(0, 5);

const learnFeatured = [
  { href: "/learn/drills", title: "Daily drills", text: "Five-minute decision reps", Tile: DrillTile },
  { href: "/learn/lessons", title: "Lessons", text: "Short lessons on what you missed", Tile: LessonTile },
] as const;

const progressLinks = [
  { href: "/progress/skills", title: "Skills", text: "Where you stand on each of the 8 skills", glyph: "bars" },
  { href: "/progress/decisions", title: "Decision profile", text: "What you optimize for, and what you give up", glyph: "scale" },
  { href: "/progress/journal", title: "Journal", text: "Notes on the calls you made", glyph: "pen" },
  { href: "/progress/history", title: "History", text: "Every attempt, with its critique", glyph: "clock" },
] as const;

/** Hand-drawn underline strokes, one per link, so no two look stamped. */
const strokes = [
  "M2 5.2 C18 3.6 40 3.4 58 4.2 S74 5.6 78 3.2",
  "M2 4.2 C20 5.6 42 3.2 60 3.9 S73 4.9 78 2.8",
  "M2 5 C16 4 36 4.8 54 3.7 S72 3.3 78 4.7",
  "M2 3.9 C22 4.9 44 4.5 62 3.4 S75 3.6 78 5.1",
];

const anchors = [{ id: "how-it-works", label: "How it works" }] as const;

export function SiteNav() {
  const reduced = useReducedMotion();
  const { scrollY } = useScroll();
  const [compact, setCompact] = useState(false);
  const [hover, setHover] = useState<string | null>(null);
  const [section, setSection] = useState<string | null>(null);
  // Open menu and the direction we arrived from (-1 left, 1 right, 0 fresh),
  // so the panel content slides the way the pointer travelled.
  const [open, setOpen] = useState<{ key: MenuKey; dir: number } | null>(null);
  const menu = open?.key ?? null;
  const [mobile, setMobile] = useState(false);
  const [size, setSize] = useState<{ wide: number; tight: number } | null>(null);
  const closeTimer = useRef<number | undefined>(undefined);
  const navRef = useRef<HTMLElement>(null);
  const logoRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const rightRef = useRef<HTMLDivElement>(null);
  const panelId = useId();

  // Hysteresis: compact past 56px, stretch again only under 24px, so slow
  // scrolling near the threshold never makes the tab flutter.
  useMotionValueEvent(scrollY, "change", (v) => {
    if (!compact && v > 56) setCompact(true);
    else if (compact && v < 24) setCompact(false);
  });

  // Secondary motion, run once per state change (see choreography above).
  // Height lives in a motion value so React re-renders never reset it mid-squash.
  const height = useMotionValue(60);
  const settled = useRef(false);
  useEffect(() => {
    if (!settled.current || reduced) {
      settled.current = true;
      height.set(compact ? 52 : 60);
      return;
    }
    const d = compact ? 1 : -1;
    const run = [
      animate(
        height,
        compact ? [height.get(), 48.5, 52.8, 52] : [height.get(), 63.5, 59.6, 60],
        { duration: compact ? 0.6 : 0.78, times: [0, 0.34, 0.7, 1], ease: ["easeOut", "easeInOut", "easeInOut"] },
      ),
      logoRef.current &&
        animate(
          logoRef.current,
          { x: [null, -6 * d, 1.6 * d, 0] },
          { duration: compact ? 0.58 : 0.74, times: [0, 0.26, 0.64, 1], ease: ["easeOut", "easeInOut", "easeInOut"] },
        ),
      rightRef.current &&
        animate(
          rightRef.current,
          { x: [null, 6 * d, -1.6 * d, 0] },
          { duration: compact ? 0.58 : 0.74, times: [0, 0.26, 0.64, 1], ease: ["easeOut", "easeInOut", "easeInOut"] },
        ),
      listRef.current &&
        animate(
          listRef.current,
          { scale: compact ? [null, 0.97, 1.006, 1] : [null, 1.02, 0.996, 1] },
          { duration: compact ? 0.56 : 0.72, times: [0, 0.34, 0.7, 1], ease: ["easeOut", "easeInOut", "easeInOut"] },
        ),
    ];
    return () => run.forEach((c) => c && c.stop());
  }, [compact, reduced, height]);

  // Real widths for both states, so the tab animates its actual width (not a
  // scale transform) and the shoulders stay crisp mid-transition.
  useEffect(() => {
    const measure = () => {
      const md = window.matchMedia("(min-width: 768px)").matches;
      const parts = [logoRef, listRef, rightRef]
        .map((r) => r.current?.offsetWidth ?? 0)
        .filter((w) => w > 0);
      const gap = md ? 28 : 10;
      const wide = Math.min(1024, window.innerWidth - 52);
      const tight = parts.reduce((a, b) => a + b, 0) + gap * (parts.length - 1) + 16 + 6;
      setSize({ wide, tight: Math.min(tight, wide) });
    };
    measure();
    document.fonts?.ready.then(measure);
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  // Edge refraction needs SVG filters in backdrop-filter, which only Chromium
  // draws. Flagged on the element directly; React never renders this attribute.
  useEffect(() => {
    const ua = navigator.userAgent;
    const ok =
      /Chrome\/|Edg\//.test(ua) &&
      !/Firefox\//.test(ua) &&
      CSS.supports?.("backdrop-filter", "url(#a)") === true;
    if (ok) navRef.current?.setAttribute("data-refract", "");
  }, []);

  // Rest the squiggle under the section in view.
  useEffect(() => {
    const els = anchors
      .map((a) => document.getElementById(a.id))
      .filter((e): e is HTMLElement => !!e);
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) setSection(e.target.id);
          else setSection((s) => (s === e.target.id ? null : s));
        }
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  // Escape closes any open menu.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(null);
        setMobile(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const keepMenu = () => window.clearTimeout(closeTimer.current);
  const showMenu = (key: MenuKey) => {
    keepMenu();
    setOpen((o) =>
      o?.key === key ? o : { key, dir: o ? Math.sign(menuIndex(key) - menuIndex(o.key)) : 0 },
    );
  };
  const toggleMenu = (key: MenuKey) => {
    keepMenu();
    setOpen((o) => (o?.key === key ? null : { key, dir: 0 }));
  };
  const closeMenuSoon = () => {
    keepMenu();
    closeTimer.current = window.setTimeout(() => setOpen(null), 160);
  };

  // The light on the glass follows the cursor.
  const onGlassMove = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse" || !navRef.current) return;
    const r = navRef.current.getBoundingClientRect();
    navRef.current.style.setProperty("--mx", `${e.clientX - r.left + SHOULDER}px`);
    navRef.current.style.setProperty("--my", `${e.clientY - r.top}px`);
  };

  const squiggleAt = hover ?? menu ?? section;
  const t = reduced ? { duration: 0 } : compact ? springIn : springOut;
  const box = compact
    ? { width: size?.tight, paddingLeft: 16, paddingRight: 6 }
    : { width: size?.wide, paddingLeft: 20, paddingRight: 8 };

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-50 flex justify-center">
      <RefractFilter />
      <div
        className="pointer-events-auto relative"
        onPointerLeave={(e) => e.pointerType === "mouse" && closeMenuSoon()}
      >
        <motion.nav
          ref={navRef}
          aria-label="Main"
          data-compact={compact || undefined}
          // Classes hold the stretched size until the real widths are measured,
          // so the tab never depends on an inline style React may remove.
          className="nav-tab relative isolate flex w-[min(64rem,calc(100vw-52px))] items-center justify-between pl-5 pr-2"
          initial={false}
          animate={size ? box : undefined}
          style={{ height }}
          transition={t}
          onPointerMove={onGlassMove}
        >
          <TabShape navRef={navRef} />

          <div ref={logoRef} className="shrink-0">
            <Link
              href="/"
              aria-label="Decision Gym, home"
              className="flex items-center gap-2 text-[15px] font-semibold tracking-[-0.02em] text-[#111]"
            >
              <Mark />
              <span className="whitespace-nowrap max-sm:hidden">Decision Gym</span>
            </Link>
          </div>

          <ul
            ref={listRef}
            className="nav-spot hidden shrink-0 origin-center items-center text-[14px] text-[#5c5c5c] md:flex"
            onPointerLeave={() => setHover(null)}
          >
            {menus.map((m, i) => (
              <li key={m.key} className="nav-spot-item">
                <button
                  type="button"
                  aria-expanded={menu === m.key}
                  aria-controls={panelId}
                  onClick={() => toggleMenu(m.key)}
                  onPointerEnter={(e) => {
                    if (e.pointerType !== "mouse") return;
                    setHover(m.key);
                    showMenu(m.key);
                  }}
                  onFocus={() => setHover(m.key)}
                  onBlur={() => setHover(null)}
                  className={`relative flex h-9 items-center gap-1 px-3 transition-colors duration-150 hover:text-[#111] ${menu === m.key ? "text-[#111]" : ""}`}
                >
                  {m.label}
                  <motion.svg
                    width="10"
                    height="10"
                    viewBox="0 0 10 10"
                    aria-hidden
                    animate={{ rotate: menu === m.key ? 180 : 0 }}
                    transition={reduced ? { duration: 0 } : { type: "spring", duration: 0.35, bounce: 0.3 }}
                  >
                    <path d="M2 3.75 5 6.75l3-3" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
                  </motion.svg>
                  <Stroke show={squiggleAt === m.key} d={strokes[i]} tilt={i % 2 ? -1.2 : 0.8} reduced={!!reduced} />
                </button>
              </li>
            ))}
            {anchors.map((a) => (
              <li key={a.id} className="nav-spot-item">
                <a
                  href={`#${a.id}`}
                  onPointerEnter={() => {
                    setHover(a.id);
                    closeMenuSoon();
                  }}
                  onFocus={() => setHover(a.id)}
                  onBlur={() => setHover(null)}
                  className={`relative flex h-9 items-center px-3 transition-colors duration-150 hover:text-[#111] ${section === a.id ? "text-[#111]" : ""}`}
                >
                  {a.label}
                  <Stroke show={squiggleAt === a.id} d={strokes[3]} tilt={-0.6} reduced={!!reduced} />
                </a>
              </li>
            ))}
          </ul>

          <div ref={rightRef} className="flex shrink-0 items-center gap-1.5">
            <NavCta />
            <button
              type="button"
              aria-label={mobile ? "Close menu" : "Open menu"}
              aria-expanded={mobile}
              onClick={() => setMobile((m) => !m)}
              className="grid size-10 place-items-center rounded-full text-[#111] md:hidden"
            >
              <Burger open={mobile} reduced={!!reduced} />
            </button>
          </div>
        </motion.nav>

        <AnimatePresence>
          {open && (
            <motion.div
              key="menu"
              id={panelId}
              onPointerEnter={(e) => e.pointerType === "mouse" && keepMenu()}
              className="absolute left-1/2 top-full hidden -translate-x-1/2 pt-3 md:block"
              initial={reduced ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.96, filter: "blur(6px)" }}
              animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, y: -4, scale: 0.98, filter: "blur(3px)", transition: { duration: 0.16, ease } }}
              transition={reduced ? { duration: 0.12 } : { type: "spring", duration: 0.45, bounce: 0.22, opacity: { duration: 0.2, ease }, filter: { duration: 0.22, ease } }}
              style={{ transformOrigin: "50% 0%" }}
            >
              <MenuPanel open={open} reduced={!!reduced} onPick={() => setOpen(null)} />
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {mobile && (
            <motion.div
              key="mobile"
              className="fixed inset-x-3 top-[72px] md:hidden"
              initial={reduced ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -4, transition: { duration: 0.14, ease } }}
              transition={reduced ? { duration: 0.12 } : { type: "spring", duration: 0.4, bounce: 0.12, opacity: { duration: 0.18 } }}
              style={{ transformOrigin: "50% 0%" }}
            >
              <MobilePanel onPick={() => setMobile(false)} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
}

/** Radius of the concave shoulders that join the tab to the top edge. */
const SHOULDER = 18;

/**
 * The tab's outline as one path: left shoulder, side, bottom corners, side,
 * right shoulder. Bottom corners round off as the tab squashes (rounder when
 * short and condensed, tighter when it swells), so the corner rides the same
 * squash and stretch as the height.
 */
function tabPath(w: number, h: number, open = false) {
  const S = SHOULDER;
  const T = w + 2 * S;
  const r = Math.max(10, Math.min(22 + (60 - h) * 0.5, h - S, w / 2));
  const d =
    `M0 0A${S} ${S} 0 0 1 ${S} ${S}V${h - r}A${r} ${r} 0 0 0 ${S + r} ${h}` +
    `H${S + w - r}A${r} ${r} 0 0 0 ${S + w} ${h - r}V${S}A${S} ${S} 0 0 1 ${T} 0`;
  return open ? d : `${d}Z`;
}

/**
 * Material and outline of the tab, drawn from a single path that is
 * re-traced from the tab's live size every frame it changes. Fill layers are
 * clipped to the path; the hairline, inner rim and shadow are strokes of the
 * same path. One shape, so shoulders and body can never come apart.
 */
function TabShape({ navRef }: { navRef: React.RefObject<HTMLElement | null> }) {
  const root = useRef<HTMLSpanElement>(null);
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");

  useEffect(() => {
    const nav = navRef.current;
    const el = root.current;
    if (!nav || !el) return;
    const shapes = el.querySelectorAll<SVGPathElement>("[data-shape]");
    const edges = el.querySelectorAll<SVGPathElement>("[data-edge]");
    const fills = el.querySelectorAll<HTMLElement>("[data-fill]");
    let last = "";
    const trace = () => {
      const w = nav.offsetWidth;
      const h = nav.offsetHeight;
      const key = `${w}x${h}`;
      if (key === last || !w || !h) return;
      last = key;
      const closed = tabPath(w, h);
      const open = tabPath(w, h, true);
      shapes.forEach((p) => p.setAttribute("d", closed));
      edges.forEach((p) => p.setAttribute("d", open));
      fills.forEach((f) => (f.style.clipPath = `path("${closed}")`));
    };
    trace();
    const ro = new ResizeObserver(trace);
    ro.observe(nav);
    return () => ro.disconnect();
  }, [navRef]);

  return (
    <span ref={root} aria-hidden className="nav-shape">
      <span data-fill className="nav-glass" />
      <span data-fill className="nav-paper" />
      <span data-fill className="nav-sheen" />
      <span data-fill className="nav-glint" />
      <svg className="nav-outline" width="100%" height="100%">
        <defs>
          <mask id={`${uid}-out`} maskUnits="userSpaceOnUse" x="-200" y="-200" width="4000" height="600">
            <rect x="-200" y="-200" width="4000" height="600" fill="#fff" />
            <path data-shape fill="#000" />
          </mask>
          <clipPath id={`${uid}-in`}>
            <path data-shape />
          </clipPath>
          <filter id={`${uid}-contact`} x="-5%" y="-20%" width="110%" height="160%">
            <feGaussianBlur stdDeviation="1.2" />
          </filter>
          <filter id={`${uid}-ambient`} x="-10%" y="-60%" width="120%" height="320%">
            <feGaussianBlur stdDeviation="9" />
          </filter>
        </defs>
        <g mask={`url(#${uid}-out)`}>
          {/* Two light shadows instead of one heavy one: a crisp contact
              shadow that seats the edge, and a faint wide one for lift. */}
          <path data-shape className="nav-drop nav-drop-contact" filter={`url(#${uid}-contact)`} transform="translate(0 1)" />
          <path data-shape className="nav-drop nav-drop-ambient" filter={`url(#${uid}-ambient)`} transform="translate(0 6)" />
          <path data-edge className="nav-hairline" fill="none" strokeWidth="2" />
        </g>
        <path data-edge className="nav-inner-rim" fill="none" strokeWidth="2" clipPath={`url(#${uid}-in)`} />
      </svg>
    </span>
  );
}

/** Edge refraction for the compact glass (Chromium only; elsewhere it is plain frosted glass). */
function RefractFilter() {
  return (
    <svg width="0" height="0" className="absolute" aria-hidden>
      <filter id="nav-refract" x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
        <feTurbulence type="fractalNoise" baseFrequency="0.008 0.03" numOctaves="2" seed="7" result="noise" />
        <feGaussianBlur in="noise" stdDeviation="2" result="soft" />
        <feDisplacementMap in="SourceGraphic" in2="soft" scale="28" xChannelSelector="R" yChannelSelector="G" />
      </filter>
    </svg>
  );
}

/**
 * Red marker stroke under a link. Each hover draws it fresh, fast at the start
 * and easing out like a flick of the wrist; leaving lifts it off rather than
 * wiping it. Strokes differ per link and sit at a slight tilt, so it reads as
 * a hand, not a component.
 */
function Stroke({ show, d, tilt, reduced }: { show: boolean; d: string; tilt: number; reduced: boolean }) {
  return (
    <AnimatePresence>
      {show && (
        <motion.svg
          aria-hidden
          viewBox="0 0 80 8"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-x-2.5 bottom-[2px] h-[7px] w-[calc(100%-20px)] overflow-visible"
          style={{ rotate: tilt }}
          initial={{ opacity: 1 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduced ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, y: -1.5, transition: { duration: 0.22, ease } }}
        >
          <motion.path
            d={d}
            fill="none"
            stroke="#e5484d"
            strokeWidth={1.9}
            strokeLinecap="round"
            initial={{ pathLength: reduced ? 1 : 0 }}
            animate={{ pathLength: 1 }}
            transition={reduced ? { duration: 0 } : { duration: 0.32, ease: [0.25, 0.9, 0.3, 1] }}
          />
        </motion.svg>
      )}
    </AnimatePresence>
  );
}

const panelWidth: Record<MenuKey, string> = {
  challenges: "41rem",
  learn: "44rem",
  progress: "31rem",
};

/**
 * One panel for all three menus. Moving between triggers morphs its size and
 * slides the content in the direction the pointer travelled, so the menus
 * feel like one surface instead of three popovers.
 */
function MenuPanel({ open, reduced, onPick }: { open: { key: MenuKey; dir: number }; reduced: boolean; onPick: () => void }) {
  const inner = useRef<HTMLDivElement>(null);
  const [h, setH] = useState<number | null>(null);

  useEffect(() => {
    const el = inner.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setH(el.offsetHeight));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const shift = 28 * open.dir;
  const Body = { challenges: ChallengesBody, learn: LearnBody, progress: ProgressBody }[open.key];

  return (
    <motion.div
      className="relative overflow-hidden rounded-[22px] bg-white text-[#111] shadow-[inset_0_0_0_1px_rgba(17,17,17,0.07),0_2px_4px_rgba(17,17,17,0.04),0_24px_48px_-12px_rgba(17,17,17,0.22)]"
      initial={false}
      animate={{ width: panelWidth[open.key], height: h ?? "auto" }}
      transition={reduced ? { duration: 0 } : { type: "spring", duration: 0.42, bounce: 0.16 }}
    >
      <div ref={inner} className="w-max">
        <AnimatePresence mode="popLayout" initial={false} custom={shift}>
          <motion.div
            key={open.key}
            custom={shift}
            variants={{
              enter: (x: number) => (reduced ? { opacity: 0 } : { opacity: 0, x, filter: "blur(4px)" }),
              center: { opacity: 1, x: 0, filter: "blur(0px)" },
              exit: (x: number) => (reduced ? { opacity: 0 } : { opacity: 0, x: -x, filter: "blur(4px)" }),
            }}
            initial="enter"
            animate="center"
            exit="exit"
            transition={reduced ? { duration: 0.1 } : { type: "spring", duration: 0.38, bounce: 0.1, opacity: { duration: 0.18 } }}
            style={{ width: panelWidth[open.key] }}
          >
            <Body onPick={onPick} reduced={reduced} />
          </motion.div>
        </AnimatePresence>
      </div>
    </motion.div>
  );
}

/** Rows settle in one after another, a few frames apart. */
const rowIn = (i: number, reduced: boolean) =>
  reduced
    ? {}
    : {
        initial: { opacity: 0, y: 5 },
        animate: { opacity: 1, y: 0 },
        transition: { duration: 0.32, ease, delay: 0.03 + i * 0.03 },
      };

function Arrow() {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden className="nav-row-arrow shrink-0">
      <path d="M2.5 6h7M6.5 3 9.5 6l-3 3" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

type BodyProps = { onPick: () => void; reduced: boolean };

function ChallengesBody({ onPick, reduced }: BodyProps) {
  return (
    <div>
      <div className="flex items-baseline justify-between px-5 pb-1 pt-4">
        <p className="v2-mono text-[#8f8f8a]">Latest whiteboard rounds</p>
        <p className="v2-mono text-[#b5b5b0]">Junior to Senior</p>
      </div>
      <ul className="nav-spot px-2 pb-2">
        {latestChallenges.map((c, i) => (
          <motion.li key={c.slug} className="nav-spot-item" {...rowIn(i, reduced)}>
            <Link
              href={`/challenges/${c.slug}`}
              onClick={onPick}
              className="nav-row group/row flex items-center gap-3 rounded-[12px] px-3 py-[11px]"
            >
              <span className="flex min-w-0 items-center gap-2.5 text-[15px] font-medium tracking-[-0.01em]">
                <span className="truncate">{c.title}</span>
                {c.slug === NEW_CHALLENGE && <NewMark reduced={reduced} />}
              </span>
              <span className="ml-auto shrink-0 whitespace-nowrap text-[13px] text-[#8f8f8a]">
                {c.track} · {c.targetLevel} · {c.minutes} min
              </span>
              <Arrow />
            </Link>
          </motion.li>
        ))}
      </ul>
      <div className="flex items-center justify-between gap-4 border-t border-[#efefec] bg-[#fafaf9] px-5 py-3.5">
        <p className="text-[13px] text-[#5c5c5c]">
          Not sure where to start?{" "}
          <Link href="/onboarding/goal" onClick={onPick} className="v2-link font-medium text-[#111]">
            Take the skill check
          </Link>
        </p>
        <Link href="/challenges" onClick={onPick} className="v2-link shrink-0 text-[13px] font-medium text-[#111]">
          All {challenges.length} challenges
        </Link>
      </div>
    </div>
  );
}

function LearnBody({ onPick, reduced }: BodyProps) {
  // The row being pointed at or focused drives its thumbnail's animation.
  const [hot, setHot] = useState<string | null>(null);
  return (
    <div className="grid grid-cols-[17rem_1fr]">
      <ul className="flex flex-col gap-1 p-1.5">
        {learnFeatured.map((p, i) => (
          <motion.li key={p.href} {...rowIn(i, reduced)}>
            <Link
              href={p.href}
              onClick={onPick}
              onPointerEnter={() => setHot(p.href)}
              onPointerLeave={() => setHot((h) => (h === p.href ? null : h))}
              onFocus={() => setHot(p.href)}
              onBlur={() => setHot((h) => (h === p.href ? null : h))}
              className="lt-link flex items-center gap-3 rounded-[17px] p-1.5 outline-none transition-colors duration-200 hover:bg-[#f5f5f3] focus-visible:bg-[#f5f5f3] focus-visible:ring-2 focus-visible:ring-[#111]"
            >
              <p.Tile active={hot === p.href} />
              <span className="min-w-0">
                <span className="block text-[14px] font-medium tracking-[-0.01em]">{p.title}</span>
                <span className="mt-0.5 block text-[13px] leading-snug text-[#8f8f8a]">{p.text}</span>
              </span>
            </Link>
          </motion.li>
        ))}
      </ul>
      <div className="border-l border-[#efefec] py-3 pl-2 pr-2">
        <p className="v2-mono px-3 pb-1.5 pt-1 text-[#8f8f8a]">The 8 skills</p>
        <ul className="nav-spot grid grid-cols-2">
          {skills.map((sk, i) => (
            <motion.li key={sk.slug} className="nav-spot-item" {...rowIn(i * 0.5 + 1, reduced)}>
              <Link
                href={`/learn/skills/${sk.slug}`}
                onClick={onPick}
                className="nav-row flex items-center gap-1 rounded-[10px] px-2.5 py-[7px] text-[13px]"
              >
                <span className="truncate">{sk.name}</span>
                <Arrow />
              </Link>
            </motion.li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function ProgressBody({ onPick, reduced }: BodyProps) {
  return (
    <div>
      <ul className="nav-spot p-2">
        {progressLinks.map((p, i) => (
          <motion.li key={p.href} className="nav-spot-item" {...rowIn(i, reduced)}>
            <Link href={p.href} onClick={onPick} className="nav-row flex items-center gap-3 rounded-[14px] p-2">
              <span className="nav-glyph grid size-9 shrink-0 place-items-center rounded-[10px] bg-[#f2f2f0] text-[#111]">
                <Glyph name={p.glyph} />
              </span>
              <span className="min-w-0">
                <span className="block text-[14px] font-medium tracking-[-0.01em]">{p.title}</span>
                <span className="block text-[13px] text-[#8f8f8a]">{p.text}</span>
              </span>
              <Arrow />
            </Link>
          </motion.li>
        ))}
      </ul>
      <p className="border-t border-[#efefec] bg-[#fafaf9] px-5 py-3 text-[13px] text-[#8f8f8a]">
        Saved on this device. No account needed.
      </p>
    </div>
  );
}

/** "New", circled in marker: the loop overshoots its start like a real one. */
function NewMark({ reduced }: { reduced: boolean }) {
  return (
    <span className="nav-new relative inline-block shrink-0 px-1.5 text-[16px] leading-none text-[#e5484d]">
      <span className="v2-marker relative">New</span>
      <svg aria-hidden viewBox="0 0 60 28" preserveAspectRatio="none" className="pointer-events-none absolute -inset-x-1 -inset-y-[7px] h-[calc(100%+14px)] w-[calc(100%+8px)] overflow-visible">
        <motion.path
          d="M44 4.5 C30 1.5 8 3.5 4 13 C0.5 22 22 26.5 38 25 C54 23.5 60 14 53 7.5 C47 2.5 31 2 21 5"
          fill="none"
          stroke="#e5484d"
          strokeWidth={1.7}
          strokeLinecap="round"
          initial={{ pathLength: reduced ? 1 : 0 }}
          animate={{ pathLength: 1 }}
          transition={reduced ? { duration: 0 } : { duration: 0.6, ease: [0.55, 0, 0.3, 1], delay: 0.28 }}
        />
      </svg>
    </span>
  );
}

function Glyph({ name }: { name: "bars" | "scale" | "pen" | "clock" }) {
  const common = { fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden>
      {name === "bars" && <path {...common} d="M3 13V9M8 13V4M13 13V7" />}
      {name === "scale" && <path {...common} d="M8 2.5v11M4 13.5h8M3 5h10M3 5l-1.5 4h3L3 5Zm10 0-1.5 4h3L13 5Z" />}
      {name === "pen" && <path {...common} d="M10.5 2.5l3 3-7.5 7.5H3v-3l7.5-7.5Z" />}
      {name === "clock" && (
        <>
          <circle {...common} cx="8" cy="8" r="5.5" />
          <path {...common} d="M8 5v3l2 1.5" />
        </>
      )}
    </svg>
  );
}

function MobilePanel({ onPick }: { onPick: () => void }) {
  const row = "flex items-center justify-between gap-3 rounded-[14px] px-3 py-2.5 text-[15px] active:bg-[#f5f5f3]";
  return (
    <div className="max-h-[calc(100dvh-96px)] overflow-y-auto rounded-[22px] bg-white p-2 text-[#111] shadow-[inset_0_0_0_1px_rgba(17,17,17,0.07),0_24px_48px_-12px_rgba(17,17,17,0.25)]">
      <p className="v2-mono px-3 pb-1 pt-2 text-[#8f8f8a]">Challenges</p>
      {latestChallenges.slice(0, 3).map((c) => (
        <Link key={c.slug} href={`/challenges/${c.slug}`} onClick={onPick} className={row}>
          <span className="flex min-w-0 items-center gap-2">
            <span className="truncate font-medium">{c.title}</span>
            {c.slug === NEW_CHALLENGE && <span className="v2-marker shrink-0 text-[15px] text-[#e5484d]">New</span>}
          </span>
          <span className="shrink-0 text-[13px] text-[#8f8f8a]">{c.minutes} min</span>
        </Link>
      ))}
      <Link href="/challenges" onClick={onPick} className={`${row} text-[#5c5c5c]`}>
        All {challenges.length} challenges
      </Link>
      <div className="my-2 h-px bg-[#efefec]" />
      <p className="v2-mono px-3 pb-1 pt-1 text-[#8f8f8a]">Learn</p>
      {learnFeatured.map((p) => (
        <Link key={p.href} href={p.href} onClick={onPick} className={row}>
          <span className="font-medium">{p.title}</span>
          <span className="text-[13px] text-[#8f8f8a]">{p.text}</span>
        </Link>
      ))}
      <Link href="/learn" onClick={onPick} className={`${row} text-[#5c5c5c]`}>
        The 8 skills
      </Link>
      <div className="my-2 h-px bg-[#efefec]" />
      <Link href="/progress" onClick={onPick} className={`${row} font-medium`}>
        Progress
      </Link>
      {anchors.map((a) => (
        <a key={a.id} href={`#${a.id}`} onClick={onPick} className={`${row} font-medium`}>
          {a.label}
        </a>
      ))}
    </div>
  );
}

function Burger({ open, reduced }: { open: boolean; reduced: boolean }) {
  const tr = reduced ? { duration: 0 } : { type: "spring" as const, duration: 0.35, bounce: 0.2 };
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden>
      <motion.line x1="3" x2="15" y1="6.5" y2="6.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" style={{ originX: "50%", originY: "50%" }} animate={open ? { y: 2.5, rotate: 45 } : { y: 0, rotate: 0 }} transition={tr} />
      <motion.line x1="3" x2="15" y1="11.5" y2="11.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" style={{ originX: "50%", originY: "50%" }} animate={open ? { y: -2.5, rotate: -45 } : { y: 0, rotate: 0 }} transition={tr} />
    </svg>
  );
}

/**
 * The nav's call to action. The chip carries the logo's red marker dot,
 * breathing like a recording light (your interviewer is ready). On hover the
 * dot gives way to an arrow that draws itself in, the label rolls over letter
 * by letter, and a highlight crosses the gloss. Pressing squeezes the chip.
 * All of it is CSS (globals.css, .nav-cta).
 */
function NavCta() {
  const label = "Start practicing";
  return (
    <Link href="/today" className="nav-cta" aria-label={label}>
      <span className="nav-cta-label" aria-hidden>
        {[...label].map((ch, i) => (
          <span key={i} className="nav-cta-char" style={{ "--i": i } as React.CSSProperties}>
            <span>{ch === " " ? " " : ch}</span>
            <span>{ch === " " ? " " : ch}</span>
          </span>
        ))}
      </span>
      <span className="nav-cta-chip" aria-hidden>
        <svg viewBox="0 0 16 16" width="16" height="16">
          <circle className="nav-cta-dot" cx="8" cy="8" r="3.2" />
          <path className="nav-cta-arrow" d="M3.5 8h8.6M8.6 4.4 12.2 8l-3.6 3.6" pathLength={1} />
        </svg>
      </span>
    </Link>
  );
}

/** A whiteboard square with a marker dot. */
export function Mark() {
  return (
    <span aria-hidden className="relative grid size-6 place-items-center rounded-[7px] bg-[#111]">
      <span className="absolute inset-[5px] rounded-[3px] border border-white/30" />
      <span className="relative size-[6px] rounded-full bg-[#e5484d]" />
    </span>
  );
}
