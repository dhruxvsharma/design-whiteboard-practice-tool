"use client";

import { useState } from "react";
import { Switch } from "@/components/app/switch";
import { Button } from "@/components/button";
import { useHydrated } from "@/lib/attempt";
import { allOff, anyOn, defaultPrefs, type NotificationPrefs } from "@/lib/notifications";
import { browserPermission } from "@/lib/notify-browser";
import { setPrefs, usePrefs } from "@/lib/notifications-store";

const select = "app-body h-11 rounded-input border border-hairline-strong bg-paper-raised px-3 focus:border-ink";
const hours = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
const label12 = (h: number) => `${h % 12 === 0 ? 12 : h % 12} ${h < 12 ? "am" : "pm"}`;

function Row({ title, text, children }: { title: string; text: string; children: React.ReactNode }) {
  return (
    <li className="rounded-panel border border-hairline bg-paper-raised p-5">
      <p className="app-body font-medium">{title}</p>
      <p className="app-small mt-1 text-ink-2">{text}</p>
      <div className="mt-4 flex flex-wrap items-center gap-x-8 gap-y-4">{children}</div>
    </li>
  );
}

/** Notifications (ACC-03, NT-3): email and push by type, with frequency and an off switch for each. */
export function NotificationsSettings() {
  const hydrated = useHydrated();
  const p = usePrefs();
  const [, tick] = useState(0);
  if (!hydrated) return null;

  const set = <K extends keyof NotificationPrefs>(k: K, v: Partial<NotificationPrefs[K]>) =>
    setPrefs((cur) => ({ ...cur, [k]: { ...cur[k], ...v } }));
  const perm = browserPermission();

  return (
    <div className="max-w-[44rem]">
      <section className="rounded-panel border border-hairline bg-paper-raised p-5" aria-labelledby="n-how">
        <h2 id="n-how" className="app-h">How reminders reach you today</h2>
        <p className="app-small mt-2 text-ink-2">
          Push reminders appear in the app and as browser notifications while Decision Gym is open. Email
          and push to your phone start when accounts are set up. Your choices are saved now and apply then.
        </p>
        <p className="app-body mt-4">
          Browser notifications:{" "}
          <span className="font-medium">
            {{ granted: "allowed", denied: "blocked in your browser settings", default: "not asked yet", unsupported: "not supported here" }[perm]}
          </span>
        </p>
        {(perm === "default") && (
          <div className="mt-3">
            <Button variant="secondary" onClick={async () => { await Notification.requestPermission(); tick((n) => n + 1); }}>
              Allow browser notifications
            </Button>
          </div>
        )}
      </section>

      <ul className="mt-6 grid gap-3" aria-label="Notification types">
        <Row title="Critique ready" text="When your Critique has finished generating.">
          <Switch label="Email" checked={p.critiqueReady.email} onChange={(v) => set("critiqueReady", { email: v })} />
          <Switch label="Push" checked={p.critiqueReady.push} onChange={(v) => set("critiqueReady", { push: v })} />
        </Row>

        <Row title="Expert review ready" text="When a human expert review comes back. Expert review is not built yet, so this is saved for later.">
          <Switch label="Email" checked={p.expertReview.email} onChange={(v) => set("expertReview", { email: v })} />
          <Switch label="Push" checked={p.expertReview.push} onChange={(v) => set("expertReview", { push: v })} />
        </Row>

        <Row title="Streak at risk" text="A nudge on a day you have a streak and have not finished the Daily Set.">
          <Switch label="Push" checked={p.streakAtRisk.push} onChange={(v) => set("streakAtRisk", { push: v })} />
          <label className="flex items-center gap-3">
            <span className="app-small text-ink-2">Remind me from</span>
            <select aria-label="Remind me from" className={select} value={p.streakAtRisk.hour} disabled={!p.streakAtRisk.push} onChange={(e) => set("streakAtRisk", { hour: Number(e.target.value) })}>
              {hours(12, 22).map((h) => <option key={h} value={h}>{label12(h)}</option>)}
            </select>
          </label>
        </Row>

        <Row title="Fading Skill" text="A short nudge when a Skill has not been practiced for a while, such as “2 minutes to refresh tradeoffs.”">
          <Switch label="Push" checked={p.fadingSkill.push} onChange={(v) => set("fadingSkill", { push: v })} />
          <Switch label="Email" checked={p.fadingSkill.email} onChange={(v) => set("fadingSkill", { email: v })} />
          <label className="flex items-center gap-3">
            <span className="app-small text-ink-2">After</span>
            <select aria-label="Remind after" className={select} value={p.fadingSkill.afterDays} disabled={!p.fadingSkill.push && !p.fadingSkill.email} onChange={(e) => set("fadingSkill", { afterDays: Number(e.target.value) })}>
              {[3, 5, 7, 14].map((d) => <option key={d} value={d}>{d} days</option>)}
            </select>
          </label>
          <label className="flex items-center gap-3">
            <span className="app-small text-ink-2">At most</span>
            <select aria-label="At most per week" className={select} value={p.fadingSkill.maxPerWeek} disabled={!p.fadingSkill.push && !p.fadingSkill.email} onChange={(e) => set("fadingSkill", { maxPerWeek: Number(e.target.value) })}>
              {[1, 2, 3].map((d) => <option key={d} value={d}>{d} a week</option>)}
            </select>
          </label>
        </Row>

        <Row title="Journal revisit" text="When the date you chose to revisit a Journal decision arrives.">
          <Switch label="Push" checked={p.journalRevisit.push} onChange={(v) => set("journalRevisit", { push: v })} />
          <Switch label="Email" checked={p.journalRevisit.email} onChange={(v) => set("journalRevisit", { email: v })} />
        </Row>

        <Row title="Receipts and plan changes" text="Billing events. You can always find them in Plan and billing.">
          <Switch label="Email" checked={p.receipts.email} onChange={(v) => set("receipts", { email: v })} />
        </Row>
      </ul>

      <section className="mt-6 rounded-panel border border-hairline bg-paper-raised p-5" aria-labelledby="n-quiet">
        <h2 id="n-quiet" className="app-h">Quiet hours</h2>
        <p className="app-small mt-1 text-ink-2">No browser notifications during these hours. In-app reminders on Today still show.</p>
        <div className="mt-4 flex flex-wrap items-center gap-x-8 gap-y-4">
          <Switch label="Use quiet hours" checked={p.quiet.enabled} onChange={(v) => set("quiet", { enabled: v })} />
          <label className="flex items-center gap-3">
            <span className="app-small text-ink-2">From</span>
            <select aria-label="Quiet hours from" className={select} value={p.quiet.from} disabled={!p.quiet.enabled} onChange={(e) => set("quiet", { from: Number(e.target.value) })}>
              {hours(0, 23).map((h) => <option key={h} value={h}>{label12(h)}</option>)}
            </select>
          </label>
          <label className="flex items-center gap-3">
            <span className="app-small text-ink-2">To</span>
            <select aria-label="Quiet hours to" className={select} value={p.quiet.to} disabled={!p.quiet.enabled} onChange={(e) => set("quiet", { to: Number(e.target.value) })}>
              {hours(0, 23).map((h) => <option key={h} value={h}>{label12(h)}</option>)}
            </select>
          </label>
        </div>
      </section>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <Button variant="secondary" disabled={!anyOn(p)} onClick={() => setPrefs(allOff)}>Turn everything off</Button>
        <Button variant="text" onClick={() => setPrefs(() => defaultPrefs)}>Reset to defaults</Button>
        <p className="app-small text-ink-2" role="status">Saved on this device as you change it.</p>
      </div>
    </div>
  );
}
