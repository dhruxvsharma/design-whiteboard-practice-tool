"use client";

import { useState } from "react";
import { Dialog } from "@/components/app/dialog";
import { Button } from "@/components/button";
import { useHydrated } from "@/lib/attempt";
import { dataSummary, deleteAll, downloadExport } from "@/lib/device-data";
import { planStore } from "@/lib/plan";

const rows = [
  ["Lessons and Drills", "Lessons and some Drills", "All"],
  ["Challenges with AI Critique", "1 per week", "Unlimited"],
  ["Perspectives", "Some Levels, after you submit", "All Levels, after you submit"],
  ["Decision Profile and Journal analytics", "Basic", "Full"],
  ["Calibration", "Preview", "Full"],
  ["Human expert Critique", "Purchase per review", "Purchase per review"],
];

/** Plan and billing (ACC-02). Billing needs the backend, so this shows the plans and says so. */
export function PlanView() {
  const plan = planStore.use();
  const [open, setOpen] = useState(false);
  return (
    <div>
      <section aria-labelledby="pl-now" className="rounded-panel border-[1.5px] border-ink bg-paper-raised p-6">
        <h2 id="pl-now" className="app-small text-ink-2">Current plan</h2>
        <p className="app-scenario mt-1 capitalize">{plan}</p>
        <p className="app-small mt-2 text-ink-2">Billing, invoices and cancelling arrive with accounts. There is nothing to pay for yet.</p>
        <div className="mt-4"><Button variant="secondary" onClick={() => setOpen(true)}>Upgrade</Button></div>
      </section>

      <div className="mt-8 overflow-x-auto">
        <table className="app-small w-full min-w-[34rem] border-collapse text-left">
          <caption className="sr-only-text">What each plan includes</caption>
          <thead>
            <tr className="border-b border-hairline">
              <th scope="col" className="py-2 pr-4 font-medium text-ink-2"><span className="sr-only-text">Capability</span></th>
              <th scope="col" className="px-3 py-2 font-medium">Free</th>
              <th scope="col" className="px-3 py-2 font-medium">Paid</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([cap, free, paid]) => (
              <tr key={cap} className="border-b border-hairline align-top">
                <th scope="row" className="py-3 pr-4 font-medium">{cap}</th>
                <td className="px-3 py-3 text-ink-2">{free}</td>
                <td className="px-3 py-3 text-ink-2">{paid}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="app-small mt-4 max-w-[36rem] text-ink-2">
        Free limits are placeholders until pricing is set. In this prototype they are not enforced, except
        where a page shows a Free or Paid view. Switch plans below to see them.
      </p>

      <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-hairline pt-5">
        <p className="app-small text-ink-2">Prototype only.</p>
        <div role="radiogroup" aria-label="Plan" className="inline-flex rounded-pill border border-hairline bg-paper-raised p-1">
          {(["free", "paid"] as const).map((p) => (
            <button key={p} role="radio" aria-checked={plan === p} onClick={() => planStore.set(p)} className={`rounded-pill px-4 py-1.5 text-[14px] font-medium capitalize ${plan === p ? "bg-ink text-paper" : "text-ink-2 hover:text-ink"}`}>
              {p}
            </button>
          ))}
        </div>
      </div>

      <Dialog open={open} onClose={() => setOpen(false)} title="Upgrade">
        <p className="app-body mt-2 text-ink-2">Payments are not built yet. In this prototype, switch the plan on this page.</p>
        <div className="mt-5 flex justify-end"><Button onClick={() => setOpen(false)}>Close</Button></div>
      </Dialog>
    </div>
  );
}

/** Privacy and data (ACC-04, AC-6): what is stored, export, and deletion. */
export function PrivacyView() {
  const hydrated = useHydrated();
  const [confirm, setConfirm] = useState(false);
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  if (!hydrated) return null;
  const { keys, bytes } = dataSummary();

  async function wipe() {
    setBusy(true);
    await deleteAll();
    // A full reload on purpose: every store keeps a copy in memory, and none should survive a delete.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.href = "/";
  }

  return (
    <div>
      <section aria-labelledby="pv-what">
        <h2 id="pv-what" className="app-h">What is stored</h2>
        <ul className="app-body mt-3 grid list-disc gap-2 pl-5">
          <li>Everything you create is stored on this device only: Attempts, sketches, Lessons, Drills, Ratings, Decision Cards, Journal entries and settings. It uses about {(bytes / 1024).toFixed(0)} KB in {keys} items.</li>
          <li>When you ask the Interviewer, request a Critique or draft Decision Cards, the text involved is sent to this app&apos;s server. If an AI key is set up, it is also sent to Anthropic to write the answer.</li>
          <li>Nothing is shared with other learners. There are no accounts or analytics yet.</li>
        </ul>
      </section>

      <section className="mt-10" aria-labelledby="pv-ex">
        <h2 id="pv-ex" className="app-h">Export your data</h2>
        <p className="app-body mt-2 max-w-[36rem] text-ink-2">A JSON file with everything stored on this device. Sketch drawings stay in your browser and are not included. Sketch photos and thumbnails are.</p>
        <div className="mt-4"><Button variant="secondary" onClick={downloadExport}>Download my data</Button></div>
      </section>

      <section className="mt-10 border-t border-hairline pt-8" aria-labelledby="pv-del">
        <h2 id="pv-del" className="app-h">Delete everything</h2>
        <p className="app-body mt-2 max-w-[36rem] text-ink-2">Removes all Attempts, sketches, Lessons, Drills, Ratings, cards, Journal entries and settings from this device. This cannot be undone. Export first if you want a copy.</p>
        <div className="mt-4"><Button variant="secondary" onClick={() => { setTyped(""); setConfirm(true); }}>Delete my data</Button></div>
      </section>

      <Dialog open={confirm} onClose={() => setConfirm(false)} title="Delete everything?">
        <p className="app-body mt-2 text-ink-2">This removes all of your data from this device and cannot be undone. Type <span className="font-medium text-ink">delete</span> to confirm.</p>
        <label htmlFor="del-confirm" className="sr-only-text">Type delete to confirm</label>
        <input id="del-confirm" value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" className="app-body mt-4 h-11 w-full rounded-input border border-hairline-strong bg-paper-raised px-3 focus:border-ink" />
        <div className="mt-5 flex justify-end gap-3">
          <Button variant="secondary" onClick={() => setConfirm(false)}>Keep my data</Button>
          <Button disabled={typed.trim().toLowerCase() !== "delete" || busy} onClick={wipe}>{busy ? "Deleting" : "Delete everything"}</Button>
        </div>
      </Dialog>
    </div>
  );
}
