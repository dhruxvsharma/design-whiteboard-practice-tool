"use client";

import Link from "next/link";
import { motion, useInView, useReducedMotion } from "motion/react";
import { ArrowRight, ArrowUp, Clock3 } from "lucide-react";
import { useRef, useState } from "react";
import { challenges, type Level } from "@/lib/challenges";
import { InkLink, MarkerLink } from "@/components/site/cta";
import { Mark } from "@/components/site/nav";
import { Band } from "@/components/site/sheet";

/**
 * Closing call to action and footer.
 *
 * The CTA is one slab of marker red, lit from the top left, with a paper
 * grain so it reads as a surface rather than a fill. The copy sits left; on
 * the right, a hand of real briefs (lib/challenges.ts) fanned from a pivot
 * below the slab, cut off by its bottom edge. The hand is dealt in as the
 * slab scrolls in; pointing at it spreads the fan, pointing at a card pulls
 * it up out of the hand, and a click opens that brief. The headline's
 * underline is drawn in white marker. Styles: globals.css, "Closing".
 */

const LEVELS: Level[] = ["Junior", "Mid", "Senior", "Lead"];
// The hand, back to front: the front card is the one the round starts on
const HAND = [challenges[2], challenges[1], challenges[0]];
// Each card's angle at rest and when the hand is spread, around a pivot far below
const REST = [-13, -3.5, 7];
const SPREAD = [-19, -4.5, 11];

const FOOTER: { title: string; links: [string, string][] }[] = [
  {
    title: "Practice",
    links: [
      ["Briefs", "/challenges"],
      ["Today’s set", "/today"],
      ["Lessons", "/learn/lessons"],
      ["Drills", "/learn/drills"],
    ],
  },
  {
    title: "Progress",
    links: [
      ["Decision Profile", "/progress/decisions"],
      ["History", "/progress/history"],
    ],
  },
  {
    title: "Support",
    links: [
      ["Help", "/account/help"],
      ["Privacy and your data", "/account/privacy"],
    ],
  },
];

export function Closing() {
  const card = useRef<HTMLDivElement>(null);
  const seen = useInView(card, { once: true, amount: 0.45 });
  const reduced = useReducedMotion() ?? false;
  const draw = seen || reduced;
  const [spread, setSpread] = useState(false);
  const [pulled, setPulled] = useState<number | null>(null);

  return (
    <>
      <section className="cl" aria-labelledby="cl-title">
        <div ref={card} className="cl-card">
          <div className="cl-copy">
            <h2 id="cl-title" className="cl-title">
              Try one brief{" "}
              <span className="cl-word">
                tonight.
                <svg className="cl-underline" viewBox="0 0 200 18" preserveAspectRatio="none" aria-hidden>
                  <motion.path
                    d="M4 11 C 46 5, 104 4, 196 8 M 18 15 C 70 11, 130 11, 168 13"
                    initial={reduced ? false : { pathLength: 0, opacity: 0 }}
                    animate={{ pathLength: draw ? 1 : 0, opacity: draw ? 1 : 0 }}
                    transition={{
                      duration: reduced ? 0 : 0.8,
                      ease: [0.65, 0, 0.35, 1],
                      delay: reduced ? 0 : 0.5,
                      opacity: { duration: 0.01, delay: reduced ? 0 : 0.5 },
                    }}
                  />
                </svg>
              </span>
            </h2>
            <p className="cl-lead">Thirty minutes, no account. See how your thinking holds up.</p>
            <div className="cl-actions">
              <InkLink href="/challenges" lit>
                Start a practice round
              </InkLink>
              <MarkerLink href="#briefs" tone="light">
                Browse the briefs
              </MarkerLink>
            </div>
          </div>

          {/* the hand: spreads when pointed at, a card lifts when pointed at */}
          <div
            className="cl-hand"
            onPointerEnter={(e) => e.pointerType === "mouse" && setSpread(true)}
            onPointerLeave={() => {
              setSpread(false);
              setPulled(null);
            }}
          >
            {HAND.map((c, i) => {
              const lvl = LEVELS.indexOf(c.targetLevel);
              const up = pulled === i;
              const angle = (spread ? SPREAD : REST)[i] * (up ? 0.55 : 1);
              return (
                <motion.div
                  key={c.slug}
                  className="cl-hand-card"
                  style={{ zIndex: up ? 5 : i }}
                  initial={reduced ? false : { y: 300, rotate: 0, opacity: 0 }}
                  animate={draw ? { y: up ? -26 : 0, rotate: angle, opacity: 1 } : { y: 300, rotate: 0, opacity: 0 }}
                  transition={
                    reduced
                      ? { duration: 0 }
                      : seen && (spread || pulled !== null)
                        ? { type: "spring", duration: 0.5, bounce: 0.32 }
                        : { type: "spring", duration: 0.8, bounce: 0.3, delay: 0.15 + i * 0.12, opacity: { duration: 0.2, delay: 0.15 + i * 0.12 } }
                  }
                  onPointerEnter={(e) => e.pointerType === "mouse" && setPulled(i)}
                  onPointerLeave={() => setPulled((p) => (p === i ? null : p))}
                >
                  <Link href={`/challenges/${c.slug}`} className="cl-brief" tabIndex={i === HAND.length - 1 ? 0 : -1} aria-hidden={i !== HAND.length - 1 || undefined}>
                    <span className="bl-card-top">
                      <span className="cl-brief-meta">
                        {c.track}
                        <i aria-hidden />
                        <Clock3 size={12} strokeWidth={2} aria-hidden />
                        {c.minutes} min
                      </span>
                      <span className="bl-level" aria-label={`Level: ${c.targetLevel}`}>
                        <span className="bl-pips" aria-hidden>
                          {LEVELS.map((_, k) => (
                            <i key={k} data-on={k <= lvl || undefined} />
                          ))}
                        </span>
                        {c.targetLevel}
                      </span>
                    </span>
                    <span className="cl-brief-title">{c.title}</span>
                    <span className="cl-brief-prompt">{c.prompt}</span>
                    <span className="cl-brief-open" aria-hidden>
                      Open the brief
                      <ArrowRight size={13} strokeWidth={2.2} />
                    </span>
                  </Link>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      <Band />
      <footer className="ft">
        <div className="ft-inner">
          <div className="ft-brand">
            <Link href="/" className="ft-logo" aria-label="Decision Gym, home">
              <Mark />
              <span>Decision Gym</span>
            </Link>
            <p className="ft-tag">Practice for the whiteboard round.</p>
          </div>
          <nav className="ft-cols" aria-label="Footer">
            {FOOTER.map((col) => (
              <div key={col.title} className="ft-col">
                <p className="ft-col-title">{col.title}</p>
                <ul>
                  {col.links.map(([label, href]) => (
                    <li key={href}>
                      <Link href={href} className="ft-link">
                        {label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>
        <div className="ft-inner ft-base">
          <span>© 2026 Design Decision Gym</span>
          <a href="#top" className="ft-link ft-top" onClick={(e) => { e.preventDefault(); window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" }); }}>
            Back to top
            <ArrowUp size={13} strokeWidth={2} aria-hidden />
          </a>
        </div>
      </footer>
    </>
  );
}
