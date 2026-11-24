"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { DotMatrix } from "@/components/dot-matrix";
import { useSprings } from "@/components/surface";

const MotionLink = motion.create(Link);

type Props = {
  children: React.ReactNode;
  variant?: "primary" | "secondary" | "text";
  /** Use on the green mat */
  onMat?: boolean;
  size?: "md" | "lg";
  href?: string;
  onClick?: () => void;
  disabled?: boolean;
  type?: "button" | "submit";
  className?: string;
  "aria-label"?: string;
};

function classes({
  variant = "primary",
  onMat,
  size = "md",
  disabled,
  className,
}: Props) {
  const base =
    "relative isolate inline-flex items-center justify-center overflow-hidden rounded-pill font-medium whitespace-nowrap select-none transition-[filter,opacity] duration-120 px-5 " +
    (size === "lg" ? "h-12 text-[17px]" : "h-11 text-[15px]");
  const tone = {
    primary: onMat
      ? "bg-paper-raised text-ink hover:brightness-[0.96]"
      : "bg-ink text-paper hover:brightness-[1.18]",
    secondary: onMat
      ? "bg-white/15 text-on-mat hover:bg-white/20"
      : "bg-paper-raised text-ink border border-hairline-strong hover:brightness-[0.97]",
    text: onMat
      ? "text-on-mat px-3 hover:underline underline-offset-4"
      : "text-ink px-3 hover:underline underline-offset-4",
  }[variant];
  const state = disabled ? "opacity-40 pointer-events-none" : "";
  return [base, tone, state, className].filter(Boolean).join(" ");
}

export function Button(props: Props) {
  const springs = useSprings();
  const reduced = useReducedMotion();
  const tap = reduced ? undefined : { scale: 0.97 };
  const cls = classes(props);
  // Dark primary buttons get the dot matrix. Others stay plain.
  const dots = (props.variant ?? "primary") === "primary" && !props.onMat && !props.disabled;
  const content = (
    <>
      {dots && <DotMatrix tone="light" cell={4} radius={90} />}
      {props.children}
    </>
  );

  if (props.href) {
    return (
      <MotionLink
        href={props.href}
        className={cls}
        whileTap={tap}
        transition={springs.press}
        aria-label={props["aria-label"]}
      >
        {content}
      </MotionLink>
    );
  }
  return (
    <motion.button
      type={props.type ?? "button"}
      onClick={props.onClick}
      disabled={props.disabled}
      className={cls}
      whileTap={props.disabled ? undefined : tap}
      transition={springs.press}
      aria-label={props["aria-label"]}
    >
      {content}
    </motion.button>
  );
}
