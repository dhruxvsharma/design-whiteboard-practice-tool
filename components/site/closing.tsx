"use client";

import Link from "next/link";
import { motion, useInView, useReducedMotion } from "motion/react";
import { ArrowUp } from "lucide-react";
import { useRef } from "react";
import { InkLink } from "@/components/site/cta";
import { Mark } from "@/components/site/nav";

/**
 * Closing call to action and footer. The CTA sits on the hero's whiteboard
 * (the same dot grid), so the page ends where it began; one marker stroke
 * underlines the ask as it scrolls in. Styles: globals.css, "Closing".
 */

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
  const seen = useInView(card, { once: true, amount: 0.5 });
  const reduced = useReducedMotion() ?? false;
  const draw = seen || reduced;

  return (
    <>
      <section className="cl" aria-labelledby="cl-title">
        <div ref={card} className="cl-card">
          <div className="ht-board-grid cl-grid" aria-hidden />
          <h2 id="cl-title" className="cl-title">
            Try one brief{" "}
            <span className="cl-word">
              tonight.
              <svg className="cl-underline" viewBox="0 0 200 18" preserveAspectRatio="none" aria-hidden>
                <motion.path
                  d="M4 11 C 46 5, 104 4, 196 8 M 18 15 C 70 11, 130 11, 168 13"
                  initial={reduced ? false : { pathLength: 0 }}
                  animate={{ pathLength: draw ? 1 : 0 }}
                  transition={{ duration: reduced ? 0 : 0.8, ease: [0.65, 0, 0.35, 1], delay: reduced ? 0 : 0.35 }}
                />
              </svg>
            </span>
          </h2>
          <p className="cl-lead">Thirty minutes, no account. See how your thinking holds up.</p>
          <div className="cl-actions">
            <InkLink href="/challenges" lit>
              Start a practice round
            </InkLink>
            <Link href="#briefs" className="ht-btn ht-btn-soft">
              Browse the briefs
            </Link>
          </div>
        </div>
      </section>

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
