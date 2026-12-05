"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, useInView, useReducedMotion } from "motion/react";
import { ArrowLeft, ArrowRight, Clock3, Shuffle } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { challenges, type Level } from "@/lib/challenges";
import { Label } from "@/components/site/sheet";

/**
 * Brief library: the real prompts (lib/challenges.ts) as a row of cards that
 * runs off the right edge of the page. Each card: track, level, title, the
 * prompt as the candidate reads it, a rough time.
 *
 * "Deal me one" picks a brief at random, scrolls the row to it, lifts it with
 * a red ring so you see what you were dealt, then opens it. Reduced motion
 * skips the show and opens it straight away.
 * Styles: globals.css, "Brief library".
 */

const LEVELS: Level[] = ["Junior", "Mid", "Senior", "Lead"];

export function BriefLibrary() {
  const router = useRouter();
  const reduced = useReducedMotion() ?? false;
  const row = useRef<HTMLDivElement>(null);
  const seen = useInView(row, { once: true, amount: 0.2 });
  const [edge, setEdge] = useState({ start: true, end: false });
  const [dealt, setDealt] = useState<number | null>(null);
  const [box, setBox] = useState({ w: 300, h: 270 });
  const last = useRef<number | null>(null);

  const measure = useCallback(() => {
    const el = row.current;
    if (!el) return;
    setEdge({ start: el.scrollLeft < 4, end: el.scrollLeft + el.clientWidth > el.scrollWidth - 4 });
  }, []);

  useEffect(() => {
    const el = row.current;
    if (!el) return;
    measure();
    el.addEventListener("scroll", measure, { passive: true });
    window.addEventListener("resize", measure);
    return () => {
      el.removeEventListener("scroll", measure);
      window.removeEventListener("resize", measure);
    };
  }, [measure]);

  const cards = () => Array.from(row.current?.querySelectorAll<HTMLElement>(".bl-card") ?? []);

  // One card's width plus the gap, so the arrows move a card at a time
  const page = (dir: 1 | -1) => {
    const el = row.current;
    const first = cards()[0];
    if (!el || !first) return;
    const step = first.offsetWidth + 12;
    const by = Math.max(step, Math.floor(el.clientWidth / step) * step - step);
    el.scrollBy({ left: dir * by, behavior: reduced ? "auto" : "smooth" });
  };

  const deal = () => {
    if (dealt !== null) return;
    let i = Math.floor(Math.random() * challenges.length);
    if (i === last.current) i = (i + 1) % challenges.length;
    last.current = i;
    const slug = challenges[i].slug;
    if (reduced) {
      router.push(`/challenges/${slug}`);
      return;
    }
    router.prefetch(`/challenges/${slug}`);
    const el = row.current;
    const card = cards()[i];
    if (card) setBox({ w: card.offsetWidth, h: card.offsetHeight });
    setDealt(i);
    if (el && card) {
      // position within the row, measured on screen (the card's offsetParent
      // is its lift wrapper). Next frame, once data-dealing has turned snap off.
      const left = el.scrollLeft + card.getBoundingClientRect().left - el.getBoundingClientRect().left - (el.clientWidth - card.offsetWidth) / 2;
      requestAnimationFrame(() => el.scrollTo({ left: Math.max(0, left), behavior: "smooth" }));
    }
    window.setTimeout(() => router.push(`/challenges/${slug}`), 1250);
  };

  return (
    <section id="briefs" className="bl scroll-mt-24">
      <div className="bl-inner">
        <header className="bl-head">
          <Label n="04">The briefs</Label>
          <div className="bl-head-text">
            <h2 className="fb-title">Real briefs, not riddles.</h2>
            <p className="fb-lead">Each one is written like an interview round, and leaves things out until you ask.</p>
          </div>
          <div className="bl-controls">
            <button type="button" className="ht-btn ht-btn-ink bl-deal" data-lit onClick={deal} aria-busy={dealt !== null || undefined}>
              <Shuffle size={14} strokeWidth={2.2} aria-hidden />
              <span>Deal me one</span>
            </button>
            <div className="bl-arrows">
              <button type="button" className="bl-arrow" onClick={() => page(-1)} disabled={edge.start} aria-label="Previous briefs">
                <ArrowLeft size={16} strokeWidth={2} aria-hidden />
              </button>
              <button type="button" className="bl-arrow" onClick={() => page(1)} disabled={edge.end} aria-label="More briefs">
                <ArrowRight size={16} strokeWidth={2} aria-hidden />
              </button>
            </div>
          </div>
        </header>
      </div>

      <div ref={row} className="bl-row" role="list" aria-label="Briefs" data-dealing={dealt !== null || undefined}>
        {challenges.map((c, i) => {
          const lvl = LEVELS.indexOf(c.targetLevel);
          const isDealt = dealt === i;
          return (
            <motion.div
              key={c.slug}
              role="listitem"
              className="bl-cell"
              initial={reduced ? false : { opacity: 0, x: 24 }}
              animate={seen || reduced ? { opacity: 1, x: 0 } : { opacity: 0, x: 24 }}
              transition={{ type: "spring", bounce: 0.15, duration: 0.7, delay: reduced ? 0 : Math.min(i, 5) * 0.06 }}
            >
              <motion.div
                className="bl-lift"
                animate={isDealt ? { y: -10, scale: 1.02 } : { y: 0, scale: 1 }}
                transition={{ type: "spring", bounce: 0.3, duration: 0.55, delay: isDealt ? 0.35 : 0 }}
              >
                <Link href={`/challenges/${c.slug}`} className="bl-card" data-dealt={isDealt || undefined}>
                  <span className="bl-card-top">
                    <span className="bl-track">{c.track}</span>
                    <span className="bl-level" aria-label={`Level: ${c.targetLevel}`}>
                      <span className="bl-pips" aria-hidden>
                        {LEVELS.map((_, k) => (
                          <i key={k} data-on={k <= lvl || undefined} />
                        ))}
                      </span>
                      {c.targetLevel}
                    </span>
                  </span>
                  <span className="bl-card-title">{c.title}</span>
                  <span className="bl-card-prompt">{c.prompt}</span>
                  <span className="bl-card-foot">
                    <span className="bl-time">
                      <Clock3 size={13} strokeWidth={2} aria-hidden />
                      About {c.minutes} min
                    </span>
                    <span className="bl-open" aria-hidden>
                      Open
                      <ArrowRight size={13} strokeWidth={2.2} />
                    </span>
                  </span>
                </Link>
                {/* the dealt card is ringed in marker, like the critique's weakest line */}
                <svg className="bl-ring" viewBox={`-6 -6 ${box.w + 12} ${box.h + 12}`} aria-hidden>
                  <motion.path
                    d={ring(box.w, box.h)}
                    pathLength={1}
                    initial={false}
                    animate={{ pathLength: isDealt ? 1 : 0, opacity: isDealt ? 1 : 0 }}
                    transition={{ pathLength: { duration: 0.55, ease: [0.65, 0, 0.35, 1], delay: 0.45 }, opacity: { duration: 0.1, delay: isDealt ? 0.45 : 0 } }}
                  />
                </svg>
              </motion.div>
            </motion.div>
          );
        })}
      </div>

      <div className="bl-inner">
        <Link href="/challenges" className="hw-try bl-all">
          Browse every brief
          <ArrowRight size={14} strokeWidth={2} aria-hidden />
        </Link>
      </div>
      <span className="sr-only" aria-live="polite">
        {dealt !== null ? `Dealt: ${challenges[dealt].title}. Opening it.` : ""}
      </span>
    </section>
  );
}

/** A marker loop round the card: drawn in one stroke that overshoots its start, a little loose */
function ring(w: number, h: number) {
  const r = 18;
  return [
    `M ${r + 10} -1`,
    `L ${w - r} -2`,
    `Q ${w + 2} -2 ${w + 2} ${r}`,
    `L ${w + 1} ${h - r}`,
    `Q ${w + 1} ${h + 2} ${w - r} ${h + 2}`,
    `L ${r} ${h + 1}`,
    `Q -2 ${h + 1} -2 ${h - r}`,
    `L -1 ${r}`,
    `Q -1 -3 ${r + 4} -3`,
    `L ${r + 40} -4`,
  ].join(" ");
}
