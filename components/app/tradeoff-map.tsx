"use client";

import { motion, useReducedMotion } from "motion/react";
import { commitSpring, tween } from "@/lib/motion";
import { useSprings } from "@/components/surface";

type Marker = { id: string; label: string; axis: number; you?: boolean };

/**
 * Tradeoff Map (IA 2): places the user and the sample reasoning on one axis,
 * Speed on the left, Control on the right. Neither side is better.
 * Markers that land on the same spot share one dot and one label.
 */
export function TradeoffMap({ markers }: { markers: Marker[] }) {
  const springs = useSprings();
  const reduced = useReducedMotion();
  const pct = (a: number) => `${((a + 1) / 2) * 100}%`;

  const groups: { axis: number; labels: string[]; you: boolean }[] = [];
  for (const m of markers) {
    const g = groups.find((x) => Math.abs(x.axis - m.axis) < 0.06);
    if (g) {
      g.labels.push(m.label);
      g.you ||= Boolean(m.you);
    } else groups.push({ axis: m.axis, labels: [m.label], you: Boolean(m.you) });
  }
  // Neighbours that would collide get their labels on alternating rows.
  const sorted = [...groups].sort((a, b) => a.axis - b.axis);
  const rowOf = new Map<(typeof groups)[number], number>();
  sorted.forEach((g, i) => {
    const prev = sorted[i - 1];
    rowOf.set(g, prev && g.axis - prev.axis < 0.3 ? 1 - (rowOf.get(prev) ?? 0) : 0);
  });
  const tall = [...rowOf.values()].some((r) => r === 1);

  const text = (labels: string[]) =>
    labels.map((l, i) => (i === 0 ? l : l.toLowerCase())).join(" and ");

  return (
    <div className="px-3 pb-2 pt-4">
      <div className={`relative ${tall ? "h-32" : "h-24"}`}>
        <div className="app-small absolute left-0 top-0 font-medium text-ink-2">Speed</div>
        <div className="app-small absolute right-0 top-0 font-medium text-ink-2">Control</div>
        <div className="absolute inset-x-0 top-12 h-[3px] rounded-full bg-hairline-strong" />

        {groups.map((g, i) => (
          <motion.div
            key={g.labels.join()}
            className="absolute top-0"
            style={{ left: pct(g.axis) }}
            initial={{
              opacity: 0,
              y: reduced ? 0 : g.you ? -20 : 0,
              scale: g.you && !reduced ? 1.3 : 1,
            }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{
              default: g.you ? { ...commitSpring, delay: 0.5 } : { ...springs.soft, delay: 0.1 * i },
              opacity: { ...tween.base, delay: g.you ? 0.5 : 0.1 * i },
            }}
          >
            <div
              className={`absolute -translate-x-1/2 rounded-full ${
                g.you ? "size-[22px] bg-ink" : "size-4 border-2 border-ink-2 bg-paper-raised"
              }`}
              style={{ top: g.you ? "37px" : "40px" }}
            />
            <div
              className="app-small absolute -translate-x-1/2 whitespace-nowrap text-ink"
              style={{ top: `${68 + (rowOf.get(g) ?? 0) * 24}px`, fontWeight: g.you ? 600 : 400 }}
            >
              {text(g.labels)}
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
