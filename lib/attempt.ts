"use client";

import { useSyncExternalStore } from "react";
import type { Challenge, Mode } from "@/lib/challenges";
import type { Critique } from "@/lib/critique";
import type { DraftCard } from "@/lib/decision-cards";

/**
 * Attempt store (IA 10: Attempt). Local only for now: attempts live in this
 * browser's localStorage, so autosave and resume work offline (WB-5).
 * The sketch canvas persists itself in IndexedDB through tldraw.
 * When the backend arrives, this file is the seam to replace.
 */
export type QA = { id: string; q: string; a: string; at: number };

export type Attempt = {
  id: string;
  challengeSlug: string;
  mode: Mode;
  /** IA labels: In progress, Submitted */
  status: "in_progress" | "submitted";
  createdAt: number;
  savedAt: number;
  stage: number;
  /** Set on entering stage 2. The clock runs on wall time. */
  startedAt?: number;
  submittedAt?: number;
  /** Interview mode only: the clock ran out */
  timeUp?: boolean;
  qa: QA[];
  assumptions: string[];
  chosenUser: string;
  chosenUserWhy: string;
  sketchKind: "canvas" | "photo";
  canvasShapes: number;
  writeup: { priorities: string; tradeoffs: string; cut: string; test: string };
  followUps: Record<string, string>;
  hintsUsed: Record<number, number>;
  /** Generated after submit (CR-1). Stored with the Attempt. */
  critique?: Critique;
  /** Compare: where the learner places their own answer, -1 Speed to +1 Control (PE-5) */
  tradeoffAxis?: number;
  /** Session Report: drafted Decision Cards and whether the learner saved them (DM-1) */
  cardDrafts?: DraftCard[];
  cardsSaved?: boolean;
  cardsSource?: "ai" | "basic";
  /** Confidence rated at Submit, before any result is known (DM-4). 1 to 5. */
  confidence?: number;
};

const KEY = "ddg:attempts:v1";
const EMPTY: Record<string, Attempt> = {};

let cacheRaw: string | null = null;
let cacheVal: Record<string, Attempt> = EMPTY;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((l) => l());
}

function read(): Record<string, Attempt> {
  if (typeof window === "undefined") return EMPTY;
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {}
  if (raw !== cacheRaw) {
    cacheRaw = raw;
    try {
      cacheVal = raw ? JSON.parse(raw) : EMPTY;
    } catch {
      cacheVal = EMPTY;
    }
  }
  return cacheVal;
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY || e.key?.startsWith("ddg:photo:")) cb();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

export function useAttempts() {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

export function useAttempt(id: string) {
  return useAttempts()[id] ?? null;
}

const noop = () => () => {};
/** False on the server and during hydration, true afterwards */
export function useHydrated() {
  return useSyncExternalStore(noop, () => true, () => false);
}

export function createAttempt(challenge: Challenge, mode: Mode): Attempt {
  const now = Date.now();
  const attempt: Attempt = {
    id: crypto.randomUUID(),
    challengeSlug: challenge.slug,
    mode,
    status: "in_progress",
    createdAt: now,
    savedAt: now,
    stage: 1,
    qa: [],
    assumptions: [],
    chosenUser: "",
    chosenUserWhy: "",
    sketchKind: "canvas",
    canvasShapes: 0,
    writeup: { priorities: "", tradeoffs: "", cut: "", test: "" },
    followUps: {},
    hintsUsed: {},
  };
  persist({ ...read(), [attempt.id]: attempt });
  return attempt;
}

function persist(all: Record<string, Attempt>) {
  try {
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    // Storage full or blocked. The UI keeps working from memory this session.
  }
  emit();
}

/** Patch an Attempt. Every change is an autosave (WB-5). */
export function updateAttempt(
  id: string,
  patch: Partial<Attempt> | ((a: Attempt) => Partial<Attempt>),
) {
  const all = read();
  const current = all[id];
  if (!current) return;
  const next = typeof patch === "function" ? patch(current) : patch;
  persist({ ...all, [id]: { ...current, ...next, savedAt: Date.now() } });
}

/* Photos live under their own keys so typing never re-serializes an image. */
const photoKey = (id: string) => `ddg:photo:${id}`;
const thumbKey = (id: string) => `ddg:thumb:${id}`;

export function savePhoto(id: string, dataUrl: string | null) {
  try {
    if (dataUrl) localStorage.setItem(photoKey(id), dataUrl);
    else localStorage.removeItem(photoKey(id));
  } catch {
    return false;
  }
  emit();
  return true;
}

export function saveThumb(id: string, dataUrl: string) {
  try {
    localStorage.setItem(thumbKey(id), dataUrl);
  } catch {}
}

export function usePhoto(id: string) {
  return useSyncExternalStore(
    subscribe,
    () => {
      try {
        return localStorage.getItem(photoKey(id));
      } catch {
        return null;
      }
    },
    () => null,
  );
}

export function useThumb(id: string) {
  return useSyncExternalStore(
    subscribe,
    () => {
      try {
        return localStorage.getItem(thumbKey(id));
      } catch {
        return null;
      }
    },
    () => null,
  );
}

/* Timer helpers */
export function totalMs(challenge: Challenge) {
  return challenge.minutes * 60_000;
}

export function remainingMs(a: Attempt, challenge: Challenge, now: number) {
  if (!a.startedAt) return totalMs(challenge);
  const end = a.submittedAt ?? now;
  return totalMs(challenge) - (end - a.startedAt);
}

export function formatClock(ms: number) {
  const neg = ms < 0;
  const s = Math.floor(Math.abs(ms) / 1000);
  const mm = String(Math.floor(s / 60)).padStart(2, "0");
  const ss = String(s % 60).padStart(2, "0");
  return `${neg ? "+" : ""}${mm}:${ss}`;
}
