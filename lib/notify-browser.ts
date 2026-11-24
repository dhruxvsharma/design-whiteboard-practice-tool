"use client";

import { inQuietHours, mergePrefs } from "@/lib/notifications";
import { notifyStore } from "@/lib/notifications-store";

export type PermissionState = "granted" | "denied" | "default" | "unsupported";

export function browserPermission(): PermissionState {
  return typeof Notification === "undefined" ? "unsupported" : Notification.permission;
}

/**
 * Show a browser notification if the learner allowed them, it is outside quiet
 * hours, and the page is in the background (when it is in front, in-app
 * reminders already show). Returns whether one was shown.
 */
export function browserNotify(title: string, body: string, tag: string): boolean {
  if (browserPermission() !== "granted") return false;
  if (document.visibilityState !== "hidden") return false;
  const prefs = mergePrefs(notifyStore.get().prefs);
  if (inQuietHours(new Date().getHours(), prefs.quiet)) return false;
  try {
    new Notification(title, { body, tag });
    return true;
  } catch {
    return false;
  }
}
