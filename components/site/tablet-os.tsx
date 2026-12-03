"use client";

import { motion } from "motion/react";
import { forwardRef, useEffect, useRef, useState, useSyncExternalStore } from "react";

/**
 * The hero tablet's little OS: home screen, app icons and the app window
 * that zooms out of an icon and back into it. Hero (hero.tsx) owns which app
 * is open. Styles: globals.css, "Hero tablet" (.ht-*).
 */

export type AppKey = "board" | "challenges" | "radio" | "readme" | "arcade";

export const APPS: { key: AppKey; label: string; ready: boolean }[] = [
  { key: "board", label: "Whiteboard", ready: true },
  { key: "challenges", label: "Challenges", ready: false },
  { key: "radio", label: "Radio", ready: false },
  { key: "readme", label: "README", ready: false },
  { key: "arcade", label: "Nudge", ready: false },
];

/** Where an icon's face sits, and where the window it closes into sits,
 *  both inside the screen. */
export type IconBox = {
  x: number;
  y: number;
  size: number;
  radius: number;
  wx: number;
  wy: number;
  ww: number;
  wh: number;
};

function offsetWithin(el: HTMLElement, root: HTMLElement) {
  let x = 0;
  let y = 0;
  let n: HTMLElement | null = el;
  while (n && n !== root) {
    x += n.offsetLeft;
    y += n.offsetTop;
    n = n.offsetParent as HTMLElement | null;
  }
  return { x, y };
}

/** Measures an icon face and a window against the screen root. Offsets
 *  ignore transforms (the home screen is scaled while an app is open), so
 *  this always gives resting spots. */
export function measureIcon(face: HTMLElement, win: HTMLElement, root: HTMLElement): IconBox {
  const f = offsetWithin(face, root);
  return {
    x: f.x,
    y: f.y,
    size: face.offsetWidth,
    radius: parseFloat(getComputedStyle(face).borderTopLeftRadius) || 14,
    wx: win.offsetLeft,
    wy: win.offsetTop,
    ww: win.offsetWidth,
    wh: win.offsetHeight,
  };
}

/**
 * The window shrunk into an icon: scaled down uniformly and clipped to a
 * centred square, so that square lands exactly on the icon. The content
 * shrinks with it (a real zoom, not a crop).
 */
function intoIcon(b: IconBox) {
  const m = Math.min(b.ww, b.wh);
  const s = b.size / m;
  const dx = (b.ww - m) / 2;
  const dy = (b.wh - m) / 2;
  return {
    move: { x: b.x - b.wx - dx * s, y: b.y - b.wy - dy * s, scale: s },
    clip: `inset(${dy}px ${dx}px ${dy}px ${dx}px round ${b.radius / s}px)`,
  };
}

/** Full screen (the default): the app runs edge to edge, under the status
 *  bar. Window: inset from the edges so the home screen shows around it. */
const FLOATING = { top: 34, left: 14, right: 14, bottom: 26 };
const FULL_SCREEN = { top: 0, left: 0, right: 0, bottom: 0 };

/**
 * An app's window. Open: a floating window (or full screen). Closed: sits
 * inside its icon, its content faded into the icon's face. Opening springs
 * out with a little overshoot; closing is quicker and lands with less.
 * The shadow lives outside the clipped layer so the clip never cuts it.
 */
export const AppWindow = forwardRef<
  HTMLDivElement,
  {
    app: AppKey;
    open: boolean;
    full: boolean;
    box: IconBox | null;
    reduced: boolean;
    /** Seconds before the window's frame first shows (the boot). */
    appear?: number;
    children: React.ReactNode;
  }
>(function AppWindow({ app, open, full, box, reduced, appear = 0, children }, ref) {
  const radius = full ? 0 : 16;
  const shut = !open && box ? intoIcon(box) : null;
  const transition = reduced
    ? { duration: 0 }
    : open
      ? { type: "spring" as const, duration: 0.52, bounce: 0.16 }
      : { type: "spring" as const, duration: 0.42, bounce: 0.08 };

  return (
    <motion.div
      ref={ref}
      className="ht-window"
      initial={false}
      animate={{ ...(full ? FULL_SCREEN : FLOATING), ...(shut ? shut.move : { x: 0, y: 0, scale: 1 }) }}
      transition={transition}
      inert={!open}
      style={{ pointerEvents: open ? "auto" : "none" }}
    >
      <motion.span
        aria-hidden
        className="ht-window-shadow"
        initial={reduced ? false : { opacity: 0 }}
        animate={{ opacity: open && !full ? 1 : 0, borderRadius: radius }}
        transition={reduced ? { duration: 0 } : { duration: 0.25, delay: open ? appear : 0 }}
      />
      <motion.div
        className="ht-window-clip"
        initial={false}
        animate={{ clipPath: shut ? shut.clip : `inset(0px 0px 0px 0px round ${radius}px)` }}
        transition={transition}
      >
        {children}
        {/* Resize grip, bottom right, only as a window */}
        <motion.svg
          aria-hidden
          viewBox="0 0 20 20"
          className="ht-grip"
          initial={false}
          animate={{ opacity: open && !full ? 1 : 0 }}
          transition={{ duration: 0.2, delay: open && !full ? 0.2 : 0 }}
        >
          <path d="M17 6.5C17 12.3 12.3 17 6.5 17" />
        </motion.svg>
        {/* The icon's face, fading over the content as it lands */}
        <motion.span
          aria-hidden
          className={`ht-window-face ht-face-${app}`}
          initial={false}
          animate={{ opacity: open ? 0 : 1 }}
          transition={reduced ? { duration: 0 } : open ? { duration: 0.18, delay: 0.06 } : { duration: 0.22, delay: 0.1 }}
        >
          <Glyph app={app} />
        </motion.span>
      </motion.div>
    </motion.div>
  );
});

/**
 * Window controls, as iPadOS does them: they rest collapsed as three small
 * grey dots at the top left of the app. Tapping the dots opens them into
 * close, minimise and full screen (red, amber, green), one after another on
 * a spring. They fold back after an action, a tap elsewhere or a few idle
 * seconds. Marks show on hover, as on the desktop.
 */
export function WindowControls({
  label,
  full,
  onClose,
  onMinimize,
  onToggleFull,
}: {
  label: string;
  full: boolean;
  onClose: () => void;
  onMinimize: () => void;
  onToggleFull: () => void;
}) {
  const [shown, setShown] = useState(false);
  const wrap = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!shown) return;
    const away = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setShown(false);
    };
    const idle = window.setTimeout(() => setShown(false), 4000);
    document.addEventListener("pointerdown", away);
    return () => {
      document.removeEventListener("pointerdown", away);
      window.clearTimeout(idle);
    };
  }, [shown]);

  const lights = [
    { key: "close", color: "#ff5f57", name: `Close ${label}`, act: onClose, mark: "M2 2l4 4M6 2 2 6" },
    { key: "min", color: "#febc2e", name: `Minimise ${label}`, act: onMinimize, mark: "M1.6 4h4.8" },
    {
      key: "full",
      color: "#28c840",
      name: full ? "Open as a window" : "Enter full screen",
      act: onToggleFull,
      mark: full ? "M4.6 1.4v2h2M3.4 6.6v-2h-2" : "M2 4.6V2h2.6M6 3.4V6H3.4",
    },
  ];

  return (
    <span ref={wrap} className="ht-lights" data-shown={shown ? "" : undefined}>
      {lights.map((l, i) => (
        <motion.button
          key={l.key}
          type="button"
          className="ht-light"
          aria-label={shown ? l.name : "Show window controls"}
          aria-expanded={i === 0 ? shown : undefined}
          tabIndex={shown || i === 0 ? 0 : -1}
          initial={false}
          animate={
            shown
              ? { width: 12, height: 12, marginLeft: i ? 8 : 0, backgroundColor: l.color }
              : { width: 5, height: 5, marginLeft: i ? 3 : 0, backgroundColor: "#9a9993" }
          }
          transition={{ type: "spring", duration: 0.38, bounce: 0.32, delay: shown ? i * 0.04 : (2 - i) * 0.02 }}
          whileTap={{ scale: 0.85 }}
          onClick={(e) => {
            e.stopPropagation();
            if (!shown) return setShown(true);
            setShown(false);
            l.act();
          }}
        >
          <svg viewBox="0 0 8 8" aria-hidden>
            <path d={l.mark} />
          </svg>
        </motion.button>
      ))}
    </span>
  );
}

/* Home screen -------------------------------------------------------------- */

const subscribeTick = (cb: () => void) => {
  const id = window.setInterval(cb, 15_000);
  return () => window.clearInterval(id);
};
const readTime = () =>
  new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }).replace(/\s?[AP]M$/i, "");
const readDate = () => new Date().toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" });

export function useClock() {
  const time = useSyncExternalStore(subscribeTick, readTime, () => "");
  const date = useSyncExternalStore(subscribeTick, readDate, () => "");
  return { time, date };
}

export function HomeScreen({
  away,
  landed,
  onLaunch,
  faceRef,
}: {
  /** An app is open: the home screen sits back, slightly zoomed and soft. */
  away: boolean;
  /** Which icon an app last closed into, and a counter to replay its bounce. */
  landed: { app: AppKey; n: number } | null;
  onLaunch: (app: AppKey) => void;
  faceRef: (app: AppKey) => (el: HTMLSpanElement | null) => void;
}) {
  const { time, date } = useClock();
  return (
    <motion.div
      className="ht-home"
      initial={false}
      animate={away ? { scale: 1.03, filter: "brightness(0.95) blur(1.5px)" } : { scale: 1, filter: "brightness(1) blur(0px)" }}
      transition={{ type: "spring", duration: 0.5, bounce: 0.1 }}
      inert={away}
    >
      <Wallpaper />
      <div className="ht-home-body">
        <div className="ht-clock" aria-hidden>
          <span className="ht-clock-time">{time}</span>
          <span className="ht-clock-date">{date}</span>
        </div>
        <ul className="ht-icons">
          {APPS.map((a) => (
            <li key={a.key}>
              <AppIcon
                app={a.key}
                label={a.label}
                ready={a.ready}
                landedN={landed?.app === a.key ? landed.n : 0}
                onLaunch={() => onLaunch(a.key)}
                ref={faceRef(a.key)}
              />
            </li>
          ))}
        </ul>
      </div>
    </motion.div>
  );
}

/** A big marker loop, drawn once onto the wallpaper. */
function Wallpaper() {
  return (
    <span aria-hidden className="ht-wallpaper">
      <svg viewBox="0 0 600 400" preserveAspectRatio="xMaxYMax slice">
        <path
          d="M610 120 C520 96 380 110 330 170 C280 232 340 330 450 344 C540 356 610 300 600 240 C590 180 500 150 420 176"
          fill="none"
          stroke="#e5484d"
          strokeWidth="9"
          strokeLinecap="round"
        />
      </svg>
    </span>
  );
}

/**
 * One app icon. Press squeezes it; an app closing into it makes it give a
 * small bounce when the window lands. Apps that are not built yet shake
 * their head.
 */
const AppIcon = forwardRef<
  HTMLSpanElement,
  { app: AppKey; label: string; ready: boolean; landedN: number; onLaunch: () => void }
>(function AppIcon({ app, label, ready, landedN, onLaunch }, ref) {
  const [nope, setNope] = useState(0);
  const bounce = landedN > 0 ? { scale: [1, 0.9, 1.06, 1], transition: { duration: 0.42, times: [0, 0.35, 0.7, 1], delay: 0.3 } } : undefined;
  const shake = nope > 0 ? { x: [0, -4, 4, -3, 2, 0], transition: { duration: 0.36 } } : undefined;

  return (
    <motion.button
      type="button"
      className="ht-icon"
      aria-label={ready ? `Open ${label}` : `${label}, coming soon`}
      whileTap={{ scale: 0.92 }}
      onClick={() => (ready ? onLaunch() : setNope((n) => n + 1))}
    >
      <motion.span key={`${landedN}-${nope}`} ref={ref} className={`ht-icon-face ht-face-${app}`} animate={bounce ?? shake}>
        <Glyph app={app} />
      </motion.span>
      <span className="ht-icon-label">{label}</span>
    </motion.button>
  );
});

/** Icon artwork: drawn like the rest of the site, ink and red marker. */
function Glyph({ app }: { app: AppKey }) {
  const common = { fill: "none", strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <svg viewBox="0 0 48 48" className="ht-glyph" aria-hidden>
      {app === "board" && (
        <>
          <path d="M14 30h20" stroke="#111" strokeWidth="2.6" {...common} />
          <path d="M14 23h12" stroke="#c9c8c3" strokeWidth="2.6" {...common} />
          <path d="M12.5 17.5C17 13.6 33 13 35.5 18.5 38 24 32 34 22 34.5 13 35 9.5 29 11 25" stroke="#e5484d" strokeWidth="2.4" {...common} />
        </>
      )}
      {app === "challenges" && (
        <>
          <rect x="15" y="12" width="18" height="22" rx="3.5" stroke="#fff" strokeOpacity=".35" strokeWidth="2.2" transform="rotate(-9 24 23)" {...common} />
          <rect x="15" y="14" width="18" height="22" rx="3.5" fill="#fff" />
          <path d="M19 20h10M19 25h6" stroke="#111" strokeWidth="2.2" {...common} />
          <circle cx="29" cy="31" r="2.2" fill="#e5484d" />
        </>
      )}
      {app === "radio" && (
        <>
          <circle cx="24" cy="25" r="9.5" stroke="#fff" strokeWidth="2.4" {...common} />
          <circle cx="24" cy="25" r="2.6" fill="#fff" />
          <path d="M17 13.5 29.5 11" stroke="#fff" strokeWidth="2.4" {...common} />
        </>
      )}
      {app === "readme" && (
        <>
          <path d="M15 12h13l6 6v18H15Z" stroke="#111" strokeWidth="2.2" {...common} fill="#fff" />
          <path d="M28 12v6h6" stroke="#111" strokeWidth="2.2" {...common} />
          <path d="M19 24h10M19 29h7" stroke="#111" strokeWidth="2.2" {...common} />
        </>
      )}
      {app === "arcade" && (
        <>
          <rect x="14" y="14" width="13" height="13" rx="2.5" stroke="#111" strokeWidth="2.2" {...common} />
          <rect x="21" y="21" width="13" height="13" rx="2.5" fill="#e5484d" />
          <path d="M24 9v4M24 35v4M9 24h4M35 24h4" stroke="#111" strokeOpacity=".4" strokeWidth="2" {...common} />
        </>
      )}
    </svg>
  );
}
