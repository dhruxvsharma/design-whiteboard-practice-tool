"use client";

import Link from "next/link";
import { X } from "lucide-react";
import { useEffect } from "react";
import { useNow } from "@/hooks/use-now";
import { useDailyState } from "@/lib/daily-set-store";
import { journalStore } from "@/lib/journal";
import { browserNotify } from "@/lib/notify-browser";
import { inQuietHours, selectReminders, type Reminder } from "@/lib/notifications";
import { dismissReminder, notifyStore, recordSent, usePrefs } from "@/lib/notifications-store";
import { useLastPracticed } from "@/lib/practice-data";

/** The reminders due right now, under the learner's preferences. */
export function useReminders(): Reminder[] {
  const now = useNow(true);
  const prefs = usePrefs();
  const { ready, date, streak } = useDailyState();
  const journal = journalStore.use();
  const last = useLastPracticed();
  const state = notifyStore.use();
  if (!ready || !now) return [];
  return selectReminders({
    now,
    hour: new Date(now).getHours(),
    date,
    prefs,
    streak,
    journal,
    lastPracticed: last,
    dismissed: state.dismissed,
    sent: state.sent,
  });
}

/** Reminders on Today (IA 8.1): streak at risk, Journal revisits and fading Skills, each dismissible. */
export function RemindersPanel() {
  const reminders = useReminders();
  const newKeys = reminders.filter((r) => r.isNew).map((r) => r.key).join("|");

  // A fading-Skill reminder counts toward the weekly cap the first time it is shown.
  useEffect(() => {
    if (newKeys) recordSent(newKeys.split("|"));
  }, [newKeys]);

  if (reminders.length === 0) return null;
  return (
    <section aria-labelledby="rem-h">
      <h2 id="rem-h" className="app-h">Reminders</h2>
      <ul className="mt-3 grid gap-3">
        {reminders.map((r) => (
          <li key={r.key} className="flex items-start justify-between gap-3 rounded-panel border border-hairline-strong bg-paper-raised p-4">
            <div>
              <p className="app-body font-medium">{r.title}</p>
              <p className="app-small mt-0.5 text-ink-2">{r.body}</p>
              <Link href={r.href} className="app-body mt-2 inline-block font-medium underline underline-offset-4">{r.cta}</Link>
            </div>
            <button
              type="button"
              aria-label={`Dismiss: ${r.title}`}
              onClick={() => dismissReminder(r.key)}
              className="-mr-1 -mt-1 grid size-10 shrink-0 place-items-center rounded-full text-ink-2 hover:bg-paper-sunk hover:text-ink"
            >
              <X size={18} strokeWidth={1.5} aria-hidden />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

/**
 * Sends due reminders as browser notifications once each, when the learner has
 * allowed them, it is outside quiet hours, and the page is in the background.
 */
export function BrowserNotifier() {
  const reminders = useReminders();
  const prefs = usePrefs();
  const notified = notifyStore.use().notified;
  const due = reminders.map((r) => r.key).join("|");

  useEffect(() => {
    if (!due) return;
    for (const r of reminders) {
      if (notified.includes(r.key)) continue;
      if (inQuietHours(new Date().getHours(), prefs.quiet)) continue;
      if (browserNotify(r.title, r.body, r.key)) {
        notifyStore.set((s) => ({ ...s, notified: [...s.notified, r.key] }));
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [due, notified.length]);

  return null;
}
