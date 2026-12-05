"use client";

import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Plus } from "lucide-react";
import { useId, useState, type ReactNode } from "react";
import { Label } from "@/components/site/sheet";

/**
 * FAQ: five questions in the visitor's own words, answered from what the app
 * actually does (critique.ts reads the write-up, not the sketch; local-store.ts
 * keeps work in the browser; account-views.tsx holds the free plan and the
 * privacy notes; stage-sketch.tsx drops to photo upload under 900px).
 * One open at a time; the first starts open. Styles: globals.css, "FAQ".
 */

const QA: { q: string; a: ReactNode }[] = [
  {
    q: "Do I need to be good at drawing?",
    a: (
      <>
        No. The critique never scores how your sketch looks. It reads what you said you were optimizing for, what you gave up and
        why. Boxes and arrows are plenty, and a photo of paper works too.
      </>
    ),
  },
  {
    q: "Do I have to sign up?",
    a: (
      <>
        No. There are no accounts yet, so you can open a brief and start. Your progress is saved in this browser, which means it
        stays on this device for now.
      </>
    ),
  },
  {
    q: "Who sees my answers?",
    a: (
      <>
        Only you. Your work stays in your browser. When you question the interviewer or ask for a critique, that text goes to our
        server and to Anthropic&rsquo;s Claude to write the reply. Nothing is shared with other people, there&rsquo;s no tracking,
        and you can{" "}
        <Link href="/account/privacy" className="fq-link">
          delete everything
        </Link>{" "}
        in one go.
      </>
    ),
  },
  {
    q: "What do I get for free?",
    a: (
      <>
        Lessons, some drills, one brief with a full critique each week, and some of the level comparisons. Paid adds unlimited
        briefs, every level and the full Decision Profile.
      </>
    ),
  },
  {
    q: "Will it work on my iPad?",
    a: (
      <>
        Yes. In landscape you sketch on the canvas with a finger or a pencil. In portrait, or on a phone, sketch on paper and
        upload a photo. Everything else works the same.
      </>
    ),
  },
];

export function Faq() {
  const [open, setOpen] = useState<number | null>(0);
  const reduced = useReducedMotion() ?? false;
  const base = useId();

  return (
    <section id="faq" className="fq scroll-mt-24">
      <div className="fq-inner">
        <header className="fq-head">
          <Label n="05">Questions</Label>
          <h2 className="fb-title">Before you start.</h2>
          <p className="fb-lead">Straight answers to what people ask first.</p>
        </header>

        <ul className="fq-list">
          {QA.map((item, i) => {
            const on = open === i;
            const btn = `${base}-q${i}`;
            const panel = `${base}-a${i}`;
            return (
              <li key={item.q} className="fq-item" data-open={on || undefined}>
                <h3 className="fq-q">
                  <button
                    id={btn}
                    type="button"
                    className="fq-btn"
                    aria-expanded={on}
                    aria-controls={panel}
                    onClick={() => setOpen(on ? null : i)}
                  >
                    <span>{item.q}</span>
                    <span className="fq-icon" aria-hidden>
                      <Plus size={16} strokeWidth={2} />
                    </span>
                  </button>
                </h3>
                <AnimatePresence initial={false}>
                  {on && (
                    <motion.div
                      id={panel}
                      role="region"
                      aria-labelledby={btn}
                      className="fq-panel"
                      initial={reduced ? { opacity: 0 } : { height: 0, opacity: 0 }}
                      animate={reduced ? { opacity: 1 } : { height: "auto", opacity: 1 }}
                      exit={reduced ? { opacity: 0 } : { height: 0, opacity: 0 }}
                      transition={{
                        height: { type: "spring", bounce: 0, duration: 0.42 },
                        opacity: { duration: on ? 0.28 : 0.16, ease: [0.22, 1, 0.36, 1], delay: 0 },
                      }}
                    >
                      <motion.p
                        className="fq-a"
                        initial={reduced ? false : { y: -4, filter: "blur(2px)" }}
                        animate={{ y: 0, filter: "blur(0px)" }}
                        transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1], delay: 0.04 }}
                      >
                        {item.a}
                      </motion.p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
