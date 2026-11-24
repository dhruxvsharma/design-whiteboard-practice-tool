"use client";

import { createStore } from "@/lib/local-store";
import type { Chip } from "@/lib/drills";
import type { SkillSlug } from "@/lib/skills";

/** A committed Drill answer. Feeds History, the Decision Profile and the Tradeoff Map. */
export type DrillResponse = {
  id: string;
  slug: string;
  optionId: string;
  optionLabel: string;
  optimized: Chip[];
  gaveUp: Chip[];
  confidence: number;
  /** Position of the chosen option on the Speed (-1) to Control (+1) axis */
  axis: number;
  skills: SkillSlug[];
  at: number;
};

export const drillStore = createStore<DrillResponse[]>("ddg:drills:v1", []);
