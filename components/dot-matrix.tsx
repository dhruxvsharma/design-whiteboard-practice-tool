"use client";

import { useEffect, useRef } from "react";
import { useReducedMotion } from "motion/react";

type Tone = "light" | "dark" | "growth";

/** Cell colour and strongest opacity per tone. Colours are existing tokens (paper, ink, growth). */
const TONES: Record<Tone, { rgb: string; max: number; base: number }> = {
  light: { rgb: "255,255,255", max: 0.45, base: 0.05 },
  dark: { rgb: "26,26,26", max: 0.16, base: 0.015 },
  growth: { rgb: "46,155,99", max: 0.3, base: 0.04 },
};

function rand(i: number, j: number, step: number) {
  const n = Math.sin(i * 12.9898 + j * 78.233 + step * 37.719) * 43758.5453;
  return n - Math.floor(n);
}

/**
 * A mosaic of small square cells that lights up around the pointer, trails it
 * and shimmers. It lives inside its parent (or the nearest `trigger` ancestor
 * that listens for the pointer), sits under the content, and does nothing
 * until the pointer arrives. With reduced motion the cells hold still.
 * Decoration only: nothing is communicated by it.
 */
export function DotMatrix({
  tone = "dark",
  cell = 5,
  gap = 1,
  radius = 120,
  trigger,
}: {
  tone?: Tone;
  cell?: number;
  gap?: number;
  radius?: number;
  /** CSS selector of an ancestor to listen on instead of the parent, for example ".group" */
  trigger?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const canvas = ref.current;
    const host = (trigger ? canvas?.closest(trigger) : canvas?.parentElement) as HTMLElement | null | undefined;
    if (!canvas || !host) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const { rgb, max, base } = TONES[tone];
    const pitch = cell + gap;

    let raf = 0;
    let w = 0;
    let h = 0;
    let active = false;
    let level = 0;
    const target = { x: 0, y: 0 };
    const pos = { x: 0, y: 0 };

    const size = () => {
      const r = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = r.width;
      h = r.height;
      canvas.width = Math.max(1, Math.round(w * dpr));
      canvas.height = Math.max(1, Math.round(h * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const draw = (t: number) => {
      ctx.clearRect(0, 0, w, h);
      const step = reduced ? 0 : Math.floor(t / 110);
      const cols = Math.ceil(w / pitch);
      const rows = Math.ceil(h / pitch);
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) {
          const cx = i * pitch + cell / 2;
          const cy = j * pitch + cell / 2;
          const d = Math.hypot(cx - pos.x, cy - pos.y);
          const f = Math.max(0, 1 - d / radius) ** 1.7;
          // Each cell re-rolls on its own beat so the shimmer never moves in lockstep.
          const r = rand(i, j, step + ((i * 7 + j * 13) % 5));
          const a = level * (base * r + max * f * (0.2 + 0.8 * r));
          if (a < 0.012) continue;
          ctx.fillStyle = `rgba(${rgb},${a.toFixed(3)})`;
          ctx.fillRect(i * pitch, j * pitch, cell, cell);
        }
      }
    };

    const frame = (t: number) => {
      level += ((active ? 1 : 0) - level) * (active ? 0.18 : 0.1);
      pos.x += (target.x - pos.x) * (reduced ? 1 : 0.2);
      pos.y += (target.y - pos.y) * (reduced ? 1 : 0.2);
      draw(t);
      if (active || level > 0.01) raf = requestAnimationFrame(frame);
      else {
        ctx.clearRect(0, 0, w, h);
        raf = 0;
      }
    };
    const run = () => {
      if (!raf) raf = requestAnimationFrame(frame);
    };
    const move = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      target.x = e.clientX - r.left;
      target.y = e.clientY - r.top;
    };
    const enter = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      size();
      move(e);
      pos.x = target.x;
      pos.y = target.y;
      active = true;
      run();
    };
    const leave = () => {
      active = false;
      run();
    };

    host.addEventListener("pointerenter", enter);
    host.addEventListener("pointermove", move);
    host.addEventListener("pointerleave", leave);
    return () => {
      host.removeEventListener("pointerenter", enter);
      host.removeEventListener("pointermove", move);
      host.removeEventListener("pointerleave", leave);
      cancelAnimationFrame(raf);
    };
  }, [tone, cell, gap, radius, trigger, reduced]);

  return <canvas ref={ref} aria-hidden className="pointer-events-none absolute inset-0 -z-10 size-full" />;
}
