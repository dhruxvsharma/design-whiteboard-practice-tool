"use client";

import Link from "next/link";
import { animate, motion, useReducedMotion } from "motion/react";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import { DotMatrix } from "@/components/dot-matrix";
import { useSprings } from "@/components/surface";
import { tween } from "@/lib/motion";

/**
 * Motion kit for Today. The entrance plays once per browser session, never on
 * a return to the page, and not at all with reduced motion (design.md 10, 11.1).
 */
const KEY = "ddg:today:entered";
const EntranceContext = createContext(false);

export function EntranceProvider({ children }: { children: React.ReactNode }) {
  const reduced = useReducedMotion();
  const [first] = useState(() => {
    try {
      return sessionStorage.getItem(KEY) !== "1";
    } catch {
      return false;
    }
  });
  useEffect(() => {
    try {
      sessionStorage.setItem(KEY, "1");
    } catch {}
  }, []);
  return <EntranceContext.Provider value={first && !reduced}>{children}</EntranceContext.Provider>;
}

export const useEntrance = () => useContext(EntranceContext);

/** Fades and settles a block in. `order` staggers blocks by 60ms. Opacity is a tween, position is a spring. */
export function Reveal({
  order = 0,
  className,
  children,
}: {
  order?: number;
  className?: string;
  children: React.ReactNode;
}) {
  const play = useEntrance();
  const springs = useSprings();
  return (
    <motion.div
      className={className}
      initial={play ? { opacity: 0, y: 14 } : false}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        opacity: { ...tween.slow, delay: order * 0.06 },
        y: { ...springs.soft, delay: order * 0.06 },
      }}
    >
      {children}
    </motion.div>
  );
}

/** A number that counts up on the entrance and eases between values after that. */
export function CountUp({ value, className }: { value: number; className?: string }) {
  const play = useEntrance();
  const ref = useRef<HTMLSpanElement>(null);
  const from = useRef(play ? 0 : value);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (from.current === value) {
      el.textContent = String(value);
      return;
    }
    const controls = animate(from.current, value, {
      duration: 0.9,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (v) => {
        el.textContent = String(Math.round(v));
      },
      onComplete: () => {
        from.current = value;
      },
    });
    return () => controls.stop();
  }, [value]);
  return (
    <span ref={ref} className={`tabular ${className ?? ""}`}>
      {value}
    </span>
  );
}

/** A bar that fills with transform, not width. `axis` picks the direction it grows in. */
export function Fill({
  amount,
  axis = "x",
  delay = 0,
  className,
}: {
  amount: number;
  axis?: "x" | "y";
  delay?: number;
  className?: string;
}) {
  const play = useEntrance();
  const springs = useSprings();
  const v = Math.max(0, Math.min(1, amount));
  const key = axis === "x" ? "scaleX" : "scaleY";
  return (
    <motion.span
      aria-hidden
      className={`block h-full w-full ${axis === "x" ? "origin-left" : "origin-bottom"} ${className ?? ""}`}
      initial={play ? { [key]: 0 } : false}
      animate={{ [key]: v }}
      transition={{ ...springs.soft, delay }}
    />
  );
}

type SpotProps = {
  href?: string;
  className?: string;
  /** A token colour for the glow, for example var(--growth-soft) */
  glow?: string;
  /** Adds the dot matrix on hover, in ink or in the growth green */
  dots?: "dark" | "growth";
  children: React.ReactNode;
  "aria-label"?: string;
};

const MotionLink = motion.create(Link);

/**
 * A card with a pointer-following glow and a small lift on hover. The glow is
 * decoration only: every state it hints at is also written in text.
 */
export function Spot({ href, className = "", glow, dots, children, ...rest }: SpotProps) {
  const springs = useSprings();
  const reduced = useReducedMotion();
  const track = (e: React.PointerEvent<HTMLElement>) => {
    if (reduced) return;
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
    e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
  };
  const style = glow ? ({ "--spot": glow } as React.CSSProperties) : undefined;
  const motionProps = {
    onPointerMove: track,
    whileHover: reduced || !href ? undefined : { y: -2 },
    whileTap: reduced || !href ? undefined : { scale: 0.99 },
    transition: springs.press,
    style,
  };
  const inner = (
    <>
      <span className="spot-glow" aria-hidden />
      {dots && <DotMatrix tone={dots} cell={6} radius={120} />}
      {children}
    </>
  );
  const cls = `spot rounded-panel border border-hairline bg-paper-raised transition-colors hover:border-hairline-strong ${className}`;
  if (href) {
    return (
      <MotionLink href={href} className={cls} aria-label={rest["aria-label"]} {...motionProps}>
        {inner}
      </MotionLink>
    );
  }
  return (
    <motion.div className={cls} aria-label={rest["aria-label"]} {...motionProps}>
      {inner}
    </motion.div>
  );
}
