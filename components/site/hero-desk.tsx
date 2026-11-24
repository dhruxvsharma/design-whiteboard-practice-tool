"use client";

import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
} from "motion/react";
import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { useSprings } from "@/components/surface";
import { useMediaQuery } from "@/hooks/use-media-query";
import { dragConfig, tween } from "@/lib/motion";
import { deskItems, type DeskItemDef } from "./desk-items";

const SIDE: Record<
  NonNullable<DeskItemDef["note"]>,
  { box: string; tail: string; origin: string; from: { x?: number; y?: number } }
> = {
  top: {
    box: "bottom-full left-1/2 mb-3 -translate-x-1/2",
    tail: "left-1/2 -bottom-[5px] -translate-x-1/2",
    origin: "50% 100%",
    from: { y: 8 },
  },
  bottom: {
    box: "top-full left-1/2 mt-3 -translate-x-1/2",
    tail: "left-1/2 -top-[5px] -translate-x-1/2",
    origin: "50% 0%",
    from: { y: -8 },
  },
  left: {
    box: "right-full top-1/2 mr-3 -translate-y-1/2",
    tail: "top-1/2 -right-[5px] -translate-y-1/2",
    origin: "100% 50%",
    from: { x: 8 },
  },
  right: {
    box: "left-full top-1/2 ml-3 -translate-y-1/2",
    tail: "top-1/2 -left-[5px] -translate-y-1/2",
    origin: "0% 50%",
    from: { x: -8 },
  },
};

const INTRO_KEY = "ddg-desk-intro";
let introSeen: boolean | null = null;
function getIntroSeen() {
  if (introSeen === null) {
    try {
      introSeen = sessionStorage.getItem(INTRO_KEY) === "1";
    } catch {
      introSeen = false;
    }
  }
  return introSeen;
}
function subscribeNone() {
  return () => {};
}

export function HeroDesk() {
  const layerRef = useRef<HTMLDivElement>(null);
  const desktop = useMediaQuery("(min-width: 768px)");
  const springs = useSprings();
  const [hoverId, setHoverId] = useState<string | null>(null);
  const [pinnedId, setPinnedId] = useState<string | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [zMap, setZMap] = useState<Record<string, number>>({});
  const zTop = useRef(10);
  const skipIntro = useSyncExternalStore(subscribeNone, getIntroSeen, () => false);

  // Intro plays once per session. The flag is written late so React strict
  // mode's double effect run does not skip it in development.
  useEffect(() => {
    if (getIntroSeen()) return;
    const t = window.setTimeout(() => {
      introSeen = true;
      try {
        sessionStorage.setItem(INTRO_KEY, "1");
      } catch {}
    }, 1800);
    return () => window.clearTimeout(t);
  }, []);

  // Tapping anywhere that is not an object closes a pinned note.
  useEffect(() => {
    const onDown = (e: PointerEvent) => {
      if (!(e.target as Element | null)?.closest("[data-desk-item]")) {
        setPinnedId(null);
      }
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, []);

  const activeId = draggingId ? null : (hoverId ?? pinnedId);
  const dockFact = !desktop
    ? deskItems.find((i) => i.id === activeId)?.fact
    : undefined;

  return (
    <div
      ref={layerRef}
      className="pointer-events-none absolute inset-0 z-20 [--desk-scale:0.8] md:[--desk-scale:0.9] xl:[--desk-scale:1]"
      style={{ fontSize: "calc(var(--desk-scale) * 16px)" }}
    >
      {deskItems.map((item, i) => (
        <DeskPiece
          key={item.id}
          item={item}
          index={i}
          layerRef={layerRef}
          z={zMap[item.id] ?? 10 + i}
          active={activeId === item.id}
          desktop={desktop}
          skipIntro={skipIntro}
          onFront={() => {
            zTop.current += 1;
            setZMap((m) => ({ ...m, [item.id]: zTop.current }));
          }}
          onHover={(on) => setHoverId(on ? item.id : null)}
          onTogglePin={(force) =>
            setPinnedId((p) =>
              force === null ? null : p === item.id ? null : item.id,
            )
          }
          onDragState={(on) => setDraggingId(on ? item.id : null)}
        />
      ))}

      {/* Small screens: one shared note, since there is no hover and little room */}
      <AnimatePresence>
        {dockFact && (
          <motion.div
            key={activeId}
            aria-hidden
            className="pointer-events-none absolute bottom-6 left-1/2 w-[min(20rem,calc(100%-32px))] -translate-x-1/2 rounded-card bg-paper-raised px-4 py-3.5 text-[14px] leading-snug text-ink shadow-float"
            initial={{ opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, transition: tween.fast }}
            transition={{ default: springs.snap, opacity: tween.base }}
          >
            {dockFact}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function DeskPiece({
  item,
  index,
  layerRef,
  z,
  active,
  desktop,
  skipIntro,
  onFront,
  onHover,
  onTogglePin,
  onDragState,
}: {
  item: DeskItemDef;
  index: number;
  layerRef: React.RefObject<HTMLDivElement | null>;
  z: number;
  active: boolean;
  desktop: boolean;
  skipIntro: boolean;
  onFront: () => void;
  onHover: (on: boolean) => void;
  onTogglePin: (force?: null) => void;
  onDragState: (on: boolean) => void;
}) {
  const reduced = useReducedMotion();
  const springs = useSprings();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const elRef = useRef<HTMLDivElement>(null);
  const moved = useRef(false);
  const timer = useRef<number | undefined>(undefined);
  const descId = useId();
  const [hovered, setHovered] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [ready, setReady] = useState(false);

  const interactive = Boolean(item.fact);
  const lifted = hovered || dragging || active;
  const delay = skipIntro ? 0 : 0.2 + index * 0.07;
  const side = SIDE[item.note ?? "top"];

  useEffect(() => {
    const t = window.setTimeout(() => setReady(true), delay * 1000 + 900);
    return () => window.clearTimeout(t);
  }, [delay]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  function nudge(dx: number, dy: number) {
    const layer = layerRef.current?.getBoundingClientRect();
    const el = elRef.current?.getBoundingClientRect();
    if (layer && el) {
      dx = Math.min(Math.max(dx, layer.left - el.left), layer.right - el.right);
      dy = Math.min(Math.max(dy, layer.top - el.top), layer.bottom - el.bottom);
    }
    animate(x, x.get() + dx, springs.press);
    animate(y, y.get() + dy, springs.press);
  }

  function onKeyDown(e: React.KeyboardEvent) {
    const step = e.shiftKey ? 32 : 8;
    if (interactive && (e.key === "Enter" || e.key === " ")) {
      e.preventDefault();
      onTogglePin();
    } else if (e.key === "Escape") {
      onTogglePin(null);
      onHover(false);
    } else if (e.key.startsWith("Arrow")) {
      e.preventDefault();
      nudge(
        e.key === "ArrowLeft" ? -step : e.key === "ArrowRight" ? step : 0,
        e.key === "ArrowUp" ? -step : e.key === "ArrowDown" ? step : 0,
      );
    }
  }

  const rotate = item.rest + (dragging && !reduced ? 2 : 0);

  return (
    <motion.div
      ref={elRef}
      data-desk-item
      drag
      dragConstraints={layerRef}
      dragElastic={dragConfig.elastic}
      dragMomentum={!reduced}
      dragTransition={dragConfig.transition}
      whileDrag={reduced ? undefined : { scale: 1.05 }}
      style={{ x, y, zIndex: z, touchAction: "none", cursor: "grab" }}
      className={`pointer-events-auto absolute ${item.pos}`}
      onPointerDownCapture={() => {
        moved.current = false;
        onFront();
      }}
      onDragStart={() => {
        moved.current = true;
        setDragging(true);
        onDragState(true);
      }}
      onDragEnd={() => {
        setDragging(false);
        onDragState(false);
      }}
      onTap={interactive ? () => !moved.current && onTogglePin() : undefined}
      onHoverStart={() => {
        setHovered(true);
        if (interactive) {
          timer.current = window.setTimeout(() => onHover(true), 80);
        }
      }}
      onHoverEnd={() => {
        window.clearTimeout(timer.current);
        setHovered(false);
        onHover(false);
      }}
      onFocus={interactive ? () => onHover(true) : undefined}
      onBlur={interactive ? () => onHover(false) : undefined}
      onKeyDown={interactive ? onKeyDown : undefined}
      tabIndex={interactive ? 0 : undefined}
      role={interactive ? "button" : undefined}
      aria-label={interactive ? item.label : undefined}
      aria-describedby={interactive ? descId : undefined}
      aria-expanded={interactive ? active : undefined}
      aria-hidden={interactive ? undefined : true}
    >
      <motion.div
        initial={
          reduced
            ? { opacity: 0, rotate: item.rest }
            : { opacity: 0, y: -48, scale: 1.08, rotate: item.rest + 6 }
        }
        animate={{
          opacity: 1,
          y: lifted && !dragging && !reduced ? -3 : 0,
          scale: lifted && !dragging && !reduced ? 1.02 : 1,
          rotate,
        }}
        transition={
          ready
            ? { default: springs.press, opacity: tween.base }
            : {
                default: { ...springs.settle, delay },
                opacity: { ...tween.base, delay },
              }
        }
      >
        <div
          className="relative"
          style={{
            width: `${item.w}em`,
            height: `${item.h}em`,
            borderRadius: item.radius,
            filter: item.id === "tape" ? "drop-shadow(2px 3px 3px rgba(0,0,0,.28))" : item.id === "clip" ? "drop-shadow(3px 5px 4px rgba(0,0,0,.35))" : undefined,
          }}
        >
          {!item.irregular && (
            <>
              <motion.div
                aria-hidden
                className="shadow-object-lift absolute inset-0"
                style={{ borderRadius: item.radius }}
                animate={{ opacity: lifted ? 1 : 0 }}
                transition={tween.base}
              />
              <div
                aria-hidden
                className="shadow-object-rest absolute inset-0"
                style={{ borderRadius: item.radius }}
              />
            </>
          )}
          <div
            className="relative h-full w-full overflow-hidden"
            style={{ borderRadius: item.irregular ? undefined : item.radius, overflow: item.irregular ? "visible" : "hidden" }}
          >
            <item.Art />
          </div>
        </div>
      </motion.div>

      {interactive && (
        <span id={descId} className="sr-only-text">
          {item.fact}
        </span>
      )}

      <AnimatePresence>
        {desktop && active && interactive && !dragging && (
          <motion.div
            key="note"
            aria-hidden
            className={`pointer-events-none absolute z-10 w-60 rounded-card bg-paper-raised px-4 py-3.5 text-[14px] leading-snug text-ink shadow-float ${side.box}`}
            style={{ transformOrigin: side.origin }}
            initial={{ opacity: 0, scale: 0.92, ...(reduced ? {} : side.from) }}
            animate={{ opacity: 1, scale: 1, x: 0, y: 0 }}
            exit={{ opacity: 0, transition: tween.fast }}
            transition={{ default: springs.snap, opacity: tween.base }}
          >
            {item.fact}
            <span
              className={`absolute size-2.5 rotate-45 bg-paper-raised ${side.tail}`}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
