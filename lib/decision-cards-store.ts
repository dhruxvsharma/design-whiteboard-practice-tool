"use client";

import { useSyncExternalStore } from "react";
import type { DecisionCard, DraftCard } from "@/lib/decision-cards";
import type { SkillSlug } from "@/lib/skills";

/** Saved Decision Cards live on this device until the backend exists. */
const KEY = "ddg:cards:v1";
const EMPTY: DecisionCard[] = [];
let cacheRaw: string | null = null;
let cacheVal: DecisionCard[] = EMPTY;
const listeners = new Set<() => void>();

function read(): DecisionCard[] {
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
  const onStorage = (e: StorageEvent) => e.key === KEY && cb();
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

export function useSavedCards() {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

/** Replace every saved card from one Attempt with this set. */
export function saveCards(
  attemptId: string,
  challengeSlug: string,
  skills: SkillSlug[],
  drafts: DraftCard[],
) {
  const others = read().filter((c) => c.attemptId !== attemptId);
  const now = Date.now();
  const mine: DecisionCard[] = drafts
    .filter((d) => d.decision.trim())
    .map((d) => ({ ...d, attemptId, challengeSlug, skills, createdAt: now }));
  try {
    localStorage.setItem(KEY, JSON.stringify([...others, ...mine]));
  } catch {
    return false;
  }
  listeners.forEach((l) => l());
  return true;
}

/** Add or replace one card by its source id and card id. */
export function upsertCard(card: DecisionCard) {
  const rest = read().filter((c) => !(c.attemptId === card.attemptId && c.id === card.id));
  try {
    localStorage.setItem(KEY, JSON.stringify([...rest, card]));
  } catch {
    return false;
  }
  listeners.forEach((l) => l());
  return true;
}

export function removeCard(attemptId: string, id: string) {
  try {
    localStorage.setItem(KEY, JSON.stringify(read().filter((c) => !(c.attemptId === attemptId && c.id === id))));
  } catch {
    return false;
  }
  listeners.forEach((l) => l());
  return true;
}
