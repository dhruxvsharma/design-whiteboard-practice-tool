import type { Transition } from "motion/react";

/**
 * Motion tokens (docs/design.md section 10).
 * Springs for transform. Tweens for opacity and filter. Never spring opacity.
 */
export const spring = {
  press: { type: "spring", duration: 0.28, bounce: 0.15 }, // buttons, chips, toggles
  snap: { type: "spring", duration: 0.4, bounce: 0.25 }, // pill morph, note card
  settle: { type: "spring", duration: 0.6, bounce: 0.3 }, // dropped objects, previews
  soft: { type: "spring", duration: 0.7, bounce: 0.1 }, // layout and reveal
} as const satisfies Record<string, Transition>;

/** App surface: max bounce 0.15 (docs/design.md section 2). */
export const appSpring = {
  press: { type: "spring", duration: 0.28, bounce: 0.15 },
  snap: { type: "spring", duration: 0.4, bounce: 0.15 },
  settle: { type: "spring", duration: 0.6, bounce: 0.15 },
  soft: { type: "spring", duration: 0.7, bounce: 0.1 },
} as const satisfies Record<string, Transition>;

/** The one place bounce reaches 0.25 in the app: committing a Drill answer. */
export const commitSpring = {
  type: "spring",
  duration: 0.5,
  bounce: 0.25,
} as const satisfies Transition;

const ease = [0.22, 1, 0.36, 1] as const;
export const tween = {
  fast: { duration: 0.12, ease },
  base: { duration: 0.2, ease },
  slow: { duration: 0.35, ease },
} as const satisfies Record<string, Transition>;

export const dragConfig = {
  elastic: 0.12,
  transition: { power: 0.2, timeConstant: 220, bounceStiffness: 420, bounceDamping: 24 },
} as const;

export type SpringSet = {
  press: Transition;
  snap: Transition;
  settle: Transition;
  soft: Transition;
};
