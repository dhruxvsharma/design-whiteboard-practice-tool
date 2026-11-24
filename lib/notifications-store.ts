"use client";

import { createStore } from "@/lib/local-store";
import { defaultPrefs, mergePrefs, type NotificationPrefs } from "@/lib/notifications";

/** Preferences, dismissed reminders, the weekly-cap log and which browser notifications already fired. */
export type NotifyState = {
  prefs: NotificationPrefs;
  dismissed: Record<string, number>;
  sent: { key: string; at: number }[];
  notified: string[];
};

const empty: NotifyState = { prefs: defaultPrefs, dismissed: {}, sent: [], notified: [] };
export const notifyStore = createStore<NotifyState>("ddg:notify:v1", empty);

/** Preferences with any missing fields filled in. */
export function usePrefs(): NotificationPrefs {
  return mergePrefs(notifyStore.use().prefs);
}

export function setPrefs(update: (p: NotificationPrefs) => NotificationPrefs) {
  notifyStore.set((s) => ({ ...s, prefs: update(mergePrefs(s.prefs)) }));
}

export function dismissReminder(key: string) {
  notifyStore.set((s) => ({ ...s, dismissed: { ...s.dismissed, [key]: Date.now() } }));
}

export function recordSent(keys: string[]) {
  notifyStore.set((s) => {
    const have = new Set(s.sent.map((x) => x.key));
    const fresh = keys.filter((k) => !have.has(k));
    return fresh.length ? { ...s, sent: [...s.sent, ...fresh.map((key) => ({ key, at: Date.now() }))] } : s;
  });
}
