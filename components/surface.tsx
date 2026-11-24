"use client";

import { createContext, useContext, useMemo } from "react";
import { useReducedMotion } from "motion/react";
import { appSpring, spring, tween, type SpringSet } from "@/lib/motion";

export type SurfaceName = "site" | "app";

const SurfaceContext = createContext<SurfaceName>("app");

/** Wraps a region in a surface. The surface picks the motion personality. */
export function Surface({
  value,
  className,
  children,
}: {
  value: SurfaceName;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <SurfaceContext.Provider value={value}>
      <div data-surface={value} className={className}>
        {children}
      </div>
    </SurfaceContext.Provider>
  );
}

export function useSurface() {
  return useContext(SurfaceContext);
}

/**
 * Springs for the current surface. With reduced motion, every spring becomes
 * a short tween (docs/design.md section 10).
 */
export function useSprings(): SpringSet {
  const surface = useSurface();
  const reduced = useReducedMotion();
  return useMemo(() => {
    if (reduced) {
      return {
        press: tween.fast,
        snap: tween.fast,
        settle: tween.fast,
        soft: tween.fast,
      };
    }
    return surface === "site" ? spring : appSpring;
  }, [surface, reduced]);
}
