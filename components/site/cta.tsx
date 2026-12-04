"use client";

import Link from "next/link";
import { motion, useAnimate, useReducedMotion } from "motion/react";
import { useEffect, useRef, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";

/**
 * The two calls to action on the whiteboard. Styles: globals.css, .ht-btn.
 *
 * InkLink, the primary: a black lacquered key.
 *  - rest: light pools at its base;
 *  - hover: a faint sheen crosses the lacquer once, left to right, and the
 *    pooled light slides along the base to sit under the pointer;
 *  - press: the key sinks a pixel and a soft ring of light spreads from
 *    where it was pressed (from the centre, for Enter or Space).
 *
 * MarkerLink, the secondary: no key at all, just words on the board. Hover
 * or keyboard focus draws a red marker stroke under them, left to right;
 * leaving wipes it off to the right, the way the stroke was going.
 * tone="light" is for a red ground: white words, a white stroke.
 */

type InkProps = { href: string; className?: string; lit?: boolean; children: ReactNode };

export function InkLink({ href, className = "", lit, children }: InkProps) {
  const key = useRef<HTMLAnchorElement>(null);
  const ring = useRef<HTMLSpanElement>(null);

  const local = (e: { clientX: number; clientY: number }) => {
    const r = key.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top, w: r.width, h: r.height };
  };

  const follow = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    const { x, w } = local(e);
    key.current!.style.setProperty("--mx", `${((x / w) * 100).toFixed(1)}%`);
  };

  // Restart the ring's animation at a point, even mid-flight
  const spread = (x: number, y: number) => {
    const el = ring.current;
    if (!el) return;
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    el.classList.remove("is-on");
    void el.offsetWidth;
    el.classList.add("is-on");
  };

  const onDown = (e: PointerEvent) => {
    const { x, y } = local(e);
    spread(x, y);
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    const r = key.current!.getBoundingClientRect();
    spread(r.width / 2, r.height / 2);
  };

  return (
    <Link
      ref={key}
      href={href}
      className={`ht-btn ht-btn-ink ${className}`}
      data-lit={lit ? "" : undefined}
      onPointerMove={follow}
      onPointerLeave={() => key.current?.style.removeProperty("--mx")}
      onPointerDown={onDown}
      onKeyDown={onKey}
    >
      <span ref={ring} className="ht-ring" aria-hidden />
      <span className="ht-btn-label">{children}</span>
    </Link>
  );
}

// A marker stroke, a touch heavier where the nib lands, lifting at the end
const STROKE = "M2 5.4 C 18 4.2, 40 4.6, 62 4.1 S 96 3.4, 110 4.3";

export function MarkerLink({ href, tone = "ink", children }: { href: string; tone?: "ink" | "light"; children: ReactNode }) {
  const reduced = useReducedMotion() ?? false;
  const [scope, animate] = useAnimate<HTMLAnchorElement>();
  const hot = useRef(false);
  const touch = useRef(false);

  // Without hover the words would read as plain text, so a touch screen
  // gets the stroke from the start, a little softer, and keeps it.
  useEffect(() => {
    touch.current = window.matchMedia("(hover: none)").matches;
    if (touch.current) animate("path", { pathLength: 1, pathOffset: 0, opacity: 0.8 }, { duration: 0 });
  }, [animate]);

  // A round cap on a zero-length dash still paints a dot, so the stroke is
  // also shown and hidden outright at either end of its life.
  const draw = () => {
    if (touch.current) return;
    hot.current = true;
    animate(
      "path",
      { pathLength: 1, pathOffset: 0, opacity: 1 },
      reduced ? { duration: 0 } : { duration: 0.42, ease: [0.65, 0, 0.35, 1], opacity: { duration: 0.01 } },
    );
  };
  const wipe = async () => {
    if (touch.current) return;
    hot.current = false;
    if (reduced) {
      animate("path", { pathLength: 0, pathOffset: 0, opacity: 0 }, { duration: 0 });
      return;
    }
    await animate(
      "path",
      { pathOffset: 1, opacity: 0 },
      { duration: 0.3, ease: [0.4, 0, 0.7, 0.2], opacity: { duration: 0.06, delay: 0.24 } },
    );
    // Back to the start, unseen, unless the pointer came back meanwhile
    if (!hot.current) animate("path", { pathLength: 0, pathOffset: 0 }, { duration: 0 });
  };

  return (
    <a
      ref={scope}
      href={href}
      className={`ht-btn ht-link${tone === "light" ? " ht-link--light" : ""}`}
      onPointerEnter={(e) => e.pointerType === "mouse" && draw()}
      onPointerLeave={(e) => e.pointerType === "mouse" && wipe()}
      onFocus={(e) => e.currentTarget.matches(":focus-visible") && draw()}
      onBlur={() => wipe()}
    >
      <span className="ht-link-text">
        {children}
        <svg className="ht-link-mark" viewBox="0 0 112 8" preserveAspectRatio="none" aria-hidden>
          <motion.path
            d={STROKE}
            fill="none"
            stroke={tone === "light" ? "#fff" : "#e5484d"}
            strokeWidth={2.2}
            strokeLinecap="round"
            initial={{ pathLength: 0, pathOffset: 0, opacity: 0 }}
          />
        </svg>
      </span>
    </a>
  );
}
