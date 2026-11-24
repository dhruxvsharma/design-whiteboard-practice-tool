"use client";

import { createStore } from "@/lib/local-store";

/**
 * Plan (IA 4 access table). There is no billing yet, so the plan is a local
 * switch for the prototype. It defaults to paid so every page can be seen.
 */
export type Plan = "free" | "paid";
export const planStore = createStore<Plan>("ddg:plan:v1", "paid");
