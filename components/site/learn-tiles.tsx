"use client";

import { motion, useReducedMotion, type Variants } from "motion/react";

/**
 * Thumbnails for the Learn menu rows. Both share one material (warm paper,
 * a soft marker-red glow, fine grain) so they read as one family; only the
 * object on them differs. Styles and hover choreography: globals.css,
 * "Learn tiles" (.lt-*). Hover comes from the parent row link (.lt-link).
 * Decorative only: the row's text carries the meaning.
 */

type TileProps = { active?: boolean };

/** One week of reps, Monday to Sunday. Earlier days are done; today waits. */
const WEEK = 7;
const TODAY = 5;

const out = [0.22, 1, 0.36, 1] as const;

/**
 * Daily drills. Hierarchy: "5 min" first, "a day" under it, then the week.
 * Hover is one sequence, built on the usual principles:
 *  - stagger (overlapping action): done days hop one after another, left to
 *    right, rising fast and settling slower, with a small overshoot on landing;
 *  - anticipation: the wave reaches today and it squashes down first;
 *  - action: it springs past full size into a red fill and settles;
 *  - secondary action: a white check draws in, a soft ring ripples out once.
 * Leaving undoes it in about 150ms with no wave: exits are faster than entries.
 */
export function DrillTile({ active = false }: TileProps) {
  const reduced = useReducedMotion();
  const on = active ? "on" : "off";
  const wave = 0.055;
  const arrive = TODAY * wave + 0.06;

  return (
    <span aria-hidden className="lt-tile lt-drill">
      <span className="lt-glow" />
      <span className="lt-grain" />

      <span className="lt-stat">
        <span className="lt-stat-main">
          <span className="lt-num">5</span>
          <span className="lt-unit">min</span>
        </span>
        <span className="lt-sub">a day</span>
      </span>

      <span className="lt-week">
        {Array.from({ length: WEEK }, (_, i) => {
          if (i < TODAY) {
            return (
              <motion.span
                key={i}
                className="lt-day lt-day-done"
                initial={false}
                animate={on}
                variants={{
                  off: { y: 0, transition: { duration: 0.15, ease: out } },
                  on: reduced
                    ? { y: 0 }
                    : {
                        y: [0, -3.5, 0.6, 0],
                        transition: { duration: 0.46, times: [0, 0.38, 0.74, 1], ease: ["easeOut", "easeIn", "easeOut"], delay: i * wave },
                      },
                }}
              >
                <Check />
              </motion.span>
            );
          }
          if (i === TODAY) {
            return (
              <motion.span
                key={i}
                className="lt-day lt-day-today"
                initial={false}
                animate={on}
                variants={{
                  off: { scale: 1, transition: { duration: 0.15, ease: out } },
                  on: reduced
                    ? { scale: 1 }
                    : {
                        scale: [1, 0.74, 1.16, 1],
                        transition: { duration: 0.52, times: [0, 0.28, 0.66, 1], ease: ["easeIn", "easeOut", "easeInOut"], delay: arrive },
                      },
                }}
              >
                <motion.span
                  className="lt-day-fill"
                  initial={false}
                  animate={on}
                  variants={{
                    off: { scale: 0, transition: { duration: 0.14, ease: out } },
                    on: { scale: 1, transition: reduced ? { duration: 0 } : { type: "spring", duration: 0.4, bounce: 0.3, delay: arrive + 0.14 } },
                  }}
                />
                <Check
                  draw={{
                    initial: false,
                    animate: on,
                    variants: {
                      off: { pathLength: 0, transition: { duration: 0.1 } },
                      on: { pathLength: 1, transition: reduced ? { duration: 0 } : { duration: 0.22, ease: [0.65, 0, 0.35, 1], delay: arrive + 0.3 } },
                    },
                  }}
                />
                <motion.span
                  className="lt-day-ring"
                  initial={false}
                  animate={on}
                  variants={{
                    off: { scale: 1, opacity: 0, transition: { duration: 0 } },
                    on: reduced
                      ? { opacity: 0 }
                      : {
                          // Starts from its resting values (invisible), so nothing
                          // shows while it waits for its cue.
                          scale: [1, 1.2, 2.3],
                          opacity: [0, 0.55, 0],
                          transition: { duration: 0.6, times: [0, 0.12, 1], ease: out, delay: arrive + 0.26 },
                        },
                  }}
                />
              </motion.span>
            );
          }
          return <span key={i} className="lt-day lt-day-todo" />;
        })}
      </span>
    </span>
  );
}

/** The tick inside a day box. Pass `draw` to animate its stroke. */
function Check({ draw }: { draw?: React.ComponentProps<typeof motion.path> }) {
  return (
    <svg viewBox="0 0 10 10" className="lt-check">
      <motion.path d="M2.6 5.2 4.3 6.8 7.4 3.4" {...draw} />
    </svg>
  );
}

/**
 * Lessons. Same hierarchy as the drills tile: the title top left ("Name the
 * tradeoff", a real lesson), then three lesson cards peeking up from the
 * bottom edge, fanned symmetrically and cropped so only their tops show.
 * Hover, one sequence:
 *  - anticipation: the cards squash down into the pocket;
 *  - action: the middle card leads, stretching as it rises, and lands past
 *    its mark; the side cards follow a beat later and fan wider;
 *  - follow-through: the next progress step on the front card fills red;
 *  - secondary action: "tradeoff" gets a quick marker underline.
 * Leaving drops them back in about 160ms, no stagger.
 */
const SIDE = [
  { rest: { x: -16, rotate: -8 }, open: { x: -21, rotate: -14 } },
  { rest: { x: 16, rotate: 8 }, open: { x: 21, rotate: 14 } },
] as const;

export function LessonTile({ active = false }: TileProps) {
  const reduced = useReducedMotion();
  const on = active ? "on" : "off";
  const fold = { duration: 0.16, ease: out };
  const pop = [0.34, 1.56, 0.64, 1] as const;

  const sideCard = (k: 0 | 1): Variants => {
    const { rest, open } = SIDE[k];
    return {
      off: { ...rest, y: 0, scaleY: 1, transition: fold },
      on: reduced
        ? { ...rest, y: 0, scaleY: 1 }
        : {
            x: [rest.x, rest.x, open.x],
            rotate: [rest.rotate, rest.rotate, open.rotate],
            y: [0, 2, -5],
            scaleY: [1, 0.95, 1],
            transition: { duration: 0.6, times: [0, 0.2, 1], ease: ["easeIn", pop], delay: 0.07 },
          },
    };
  };

  const frontCard: Variants = {
    off: { y: 0, scaleY: 1, scaleX: 1, transition: fold },
    on: reduced
      ? { y: 0, scaleY: 1, scaleX: 1 }
      : {
          // squash, stretch on the way up, overshoot, settle
          y: [0, 2.5, -9, -7],
          scaleY: [1, 0.92, 1.06, 1],
          scaleX: [1, 1.04, 0.97, 1],
          transition: { duration: 0.56, times: [0, 0.2, 0.55, 1], ease: ["easeIn", "easeOut", "easeInOut"] },
        },
  };

  return (
    <span aria-hidden className="lt-tile lt-lesson">
      <span className="lt-glow" />
      <span className="lt-grain" />

      <span className="lt-heading">
        Name the{" "}
        <span className="lt-heading-mark">
          tradeoff
          <svg viewBox="0 0 40 6" preserveAspectRatio="none" className="lt-heading-line">
            <motion.path
              d="M1.5 3.8 C12 2 26 2.2 38.5 3"
              initial={false}
              animate={on}
              variants={{
                off: { pathLength: 0, opacity: 0, transition: { duration: 0.1 } },
                on: {
                  pathLength: 1,
                  opacity: 1,
                  transition: reduced
                    ? { duration: 0 }
                    : { pathLength: { duration: 0.28, ease: [0.65, 0, 0.35, 1], delay: 0.34 }, opacity: { duration: 0.01, delay: 0.34 } },
                },
              }}
            />
          </svg>
        </span>
      </span>

      <span className="lt-pocket">
        {([0, 1] as const).map((k) => (
          <motion.span key={k} className="lt-card" initial={false} animate={on} variants={sideCard(k)}>
            <span className="lt-line lt-line-dark" />
            <span className="lt-line lt-line-short" />
          </motion.span>
        ))}
        <motion.span className="lt-card lt-card-front" initial={false} animate={on} variants={frontCard}>
          <span className="lt-progress">
            <span className="lt-seg lt-seg-on" />
            <span className="lt-seg lt-seg-on" />
            <span className="lt-seg">
              <motion.span
                className="lt-seg-fill"
                initial={false}
                animate={on}
                variants={{
                  off: { scaleX: 0, transition: fold },
                  on: { scaleX: 1, transition: reduced ? { duration: 0 } : { duration: 0.3, ease: out, delay: 0.3 } },
                }}
              />
            </span>
            <span className="lt-seg" />
          </span>
          <span className="lt-line lt-line-dark" />
          <span className="lt-line" />
          <span className="lt-line lt-line-short" />
        </motion.span>
      </span>
    </span>
  );
}
