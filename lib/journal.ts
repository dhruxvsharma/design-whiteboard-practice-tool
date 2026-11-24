"use client";

import { createStore } from "@/lib/local-store";
import type { Chip } from "@/lib/drills";

/** Journal Entry (IA 10, PRD DM-3): a real-work decision, logged then revisited. */
export type JournalEntry = {
  id: string;
  title: string;
  chose: string;
  rejected: string;
  expected: string;
  /** 1 to 5, rated before the outcome is known (DM-4) */
  confidence: number;
  optimizedChips: Chip[];
  gaveUpChips: Chip[];
  createdAt: number;
  revisitAt: number;
  status: "open" | "revisited";
  /** result is 1 (much worse than expected) to 5 (much better) */
  outcome?: { text: string; result: number; at: number };
};

export const journalStore = createStore<JournalEntry[]>("ddg:journal:v1", []);

export const DAY = 86_400_000;
export const revisitOptions = [
  { label: "In one week", days: 7 },
  { label: "In two weeks", days: 14 },
  { label: "In one month", days: 30 },
  { label: "In three months", days: 90 },
] as const;
