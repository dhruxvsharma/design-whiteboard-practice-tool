import { skillName, type SkillSlug } from "@/lib/skills";

/**
 * Notification preferences and reminder rules (PRD NT-1 to NT-3, RT-5, IA 13).
 * Pure logic. There is no email or push server yet, so for now a "push"
 * reminder appears in the app and as a browser notification while the app is
 * open. Email choices are saved and start working with the backend.
 */
export type NotificationPrefs = {
  critiqueReady: { email: boolean; push: boolean };
  expertReview: { email: boolean; push: boolean };
  streakAtRisk: { push: boolean; /** local hour, 0 to 23 */ hour: number };
  fadingSkill: { push: boolean; email: boolean; afterDays: number; maxPerWeek: number };
  journalRevisit: { push: boolean; email: boolean };
  receipts: { email: boolean };
  quiet: { enabled: boolean; from: number; to: number };
};

export const defaultPrefs: NotificationPrefs = {
  critiqueReady: { email: true, push: true },
  expertReview: { email: true, push: true },
  streakAtRisk: { push: true, hour: 20 },
  fadingSkill: { push: true, email: false, afterDays: 5, maxPerWeek: 2 },
  journalRevisit: { push: true, email: true },
  receipts: { email: true },
  quiet: { enabled: false, from: 22, to: 8 },
};

/** Fill anything missing, so older saved preferences keep working when types are added. */
export function mergePrefs(saved: Partial<NotificationPrefs> | undefined): NotificationPrefs {
  const s = saved ?? {};
  return {
    critiqueReady: { ...defaultPrefs.critiqueReady, ...s.critiqueReady },
    expertReview: { ...defaultPrefs.expertReview, ...s.expertReview },
    streakAtRisk: { ...defaultPrefs.streakAtRisk, ...s.streakAtRisk },
    fadingSkill: { ...defaultPrefs.fadingSkill, ...s.fadingSkill },
    journalRevisit: { ...defaultPrefs.journalRevisit, ...s.journalRevisit },
    receipts: { ...defaultPrefs.receipts, ...s.receipts },
    quiet: { ...defaultPrefs.quiet, ...s.quiet },
  };
}

/** Every channel off (NT-3: each type can be turned off). */
export function allOff(p: NotificationPrefs): NotificationPrefs {
  return {
    critiqueReady: { email: false, push: false },
    expertReview: { email: false, push: false },
    streakAtRisk: { ...p.streakAtRisk, push: false },
    fadingSkill: { ...p.fadingSkill, push: false, email: false },
    journalRevisit: { push: false, email: false },
    receipts: { email: false },
    quiet: p.quiet,
  };
}

export function anyOn(p: NotificationPrefs): boolean {
  return [
    p.critiqueReady.email, p.critiqueReady.push, p.expertReview.email, p.expertReview.push,
    p.streakAtRisk.push, p.fadingSkill.push, p.fadingSkill.email,
    p.journalRevisit.push, p.journalRevisit.email, p.receipts.email,
  ].some(Boolean);
}

/** Quiet hours may wrap midnight, such as 22 to 8. */
export function inQuietHours(hour: number, q: NotificationPrefs["quiet"]): boolean {
  if (!q.enabled || q.from === q.to) return false;
  return q.from < q.to ? hour >= q.from && hour < q.to : hour >= q.from || hour < q.to;
}

const DAY = 86_400_000;

/** When each Skill was last practiced, from any activity that touches it. */
export function lastPracticed(events: readonly { skills: readonly SkillSlug[]; at: number }[]): Partial<Record<SkillSlug, number>> {
  const out: Partial<Record<SkillSlug, number>> = {};
  for (const e of events) {
    if (!e.at) continue;
    for (const s of e.skills) if ((out[s] ?? 0) < e.at) out[s] = e.at;
  }
  return out;
}

export type Reminder = {
  key: string;
  kind: "streak" | "fading" | "journal";
  title: string;
  body: string;
  href: string;
  cta: string;
  /** A fading-Skill reminder that has not been shown before, so it counts toward the weekly cap */
  isNew?: boolean;
};

export type ReminderInput = {
  now: number;
  /** Local hour 0 to 23 and local date YYYY-MM-DD */
  hour: number;
  date: string;
  prefs: NotificationPrefs;
  streak: { count: number; atRisk: boolean };
  journal: { id: string; title: string; status: "open" | "revisited"; revisitAt: number }[];
  lastPracticed: Partial<Record<SkillSlug, number>>;
  dismissed: Record<string, number>;
  /** Fading-Skill reminders already shown, for the weekly cap */
  sent: { key: string; at: number }[];
};

/** The reminders due right now, honoring every preference. Dismissed ones stay gone. */
export function selectReminders(i: ReminderInput): Reminder[] {
  const out: Reminder[] = [];

  if (i.prefs.streakAtRisk.push && i.streak.atRisk && i.hour >= i.prefs.streakAtRisk.hour) {
    out.push({
      key: `streak:${i.date}`,
      kind: "streak",
      title: `Your ${i.streak.count}-day streak is at risk`,
      body: "Finish today's Daily Set to keep it going.",
      href: "/today/set",
      cta: "Start Daily Set",
    });
  }

  if (i.prefs.journalRevisit.push) {
    for (const e of i.journal) {
      if (e.status !== "open" || e.revisitAt > i.now) continue;
      out.push({
        key: `journal:${e.id}`,
        kind: "journal",
        title: `Time to revisit "${e.title}"`,
        body: "See how it turned out against what you expected.",
        href: `/progress/journal/${e.id}`,
        cta: "Revisit",
      });
    }
  }

  if (i.prefs.fadingSkill.push) {
    const cutoff = i.now - i.prefs.fadingSkill.afterDays * DAY;
    const weekAgo = i.now - 7 * DAY;
    let room = i.prefs.fadingSkill.maxPerWeek - i.sent.filter((s) => s.at >= weekAgo).length;
    const known = new Set(i.sent.map((s) => s.key));
    const stale = (Object.entries(i.lastPracticed) as [SkillSlug, number][])
      .filter(([, at]) => at <= cutoff)
      .sort((a, b) => a[1] - b[1]);
    for (const [slug, at] of stale) {
      const key = `fading:${slug}:${at}`;
      const already = known.has(key);
      if (!already && room <= 0) continue;
      if (!already) room--;
      out.push({
        key,
        kind: "fading",
        title: `2 minutes to refresh ${skillName(slug).toLowerCase()}`,
        body: `You last practiced it ${Math.max(1, Math.round((i.now - at) / DAY))} days ago.`,
        href: `/learn/skills/${slug}`,
        cta: "Refresh",
        isNew: !already,
      });
    }
  }

  return out.filter((r) => !i.dismissed[r.key]);
}
