"use client";

import { useState } from "react";
import { Dialog } from "@/components/app/dialog";
import { Button } from "@/components/button";
import { planStore, type Plan } from "@/lib/plan";

/** Prototype only: there is no billing, so the plan is a local switch. */
export function PlanSwitch() {
  const plan = planStore.use();
  return (
    <div className="mt-16 flex flex-wrap items-center gap-3 border-t border-hairline pt-6">
      <p className="app-small text-ink-2">Prototype only. There is no billing yet, so switch the plan to see free and paid views.</p>
      <div role="radiogroup" aria-label="Plan" className="inline-flex rounded-pill border border-hairline bg-paper-raised p-1">
        {(["free", "paid"] as Plan[]).map((p) => (
          <button
            key={p}
            role="radio"
            aria-checked={plan === p}
            onClick={() => planStore.set(p)}
            className={`rounded-pill px-4 py-1.5 text-[14px] font-medium capitalize ${plan === p ? "bg-ink text-paper" : "text-ink-2 hover:text-ink"}`}
          >
            {p}
          </button>
        ))}
      </div>
    </div>
  );
}

/**
 * Paid-only content (IA access table). Free learners see an outline preview and
 * an upgrade action rather than a dead end.
 */
export function PaidOnly({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  const plan = planStore.use();
  const [open, setOpen] = useState(false);
  if (plan === "paid") return <>{children}</>;
  return (
    <div className="rounded-panel border border-dashed border-hairline-strong p-6">
      <div aria-hidden className="mb-5 grid gap-3">
        <div className="h-3 w-2/3 rounded-full bg-paper-sunk" />
        <div className="h-3 w-1/2 rounded-full bg-paper-sunk" />
        <div className="h-16 rounded-panel bg-paper-sunk" />
      </div>
      <p className="app-h">{title}</p>
      <p className="app-body mt-1 text-ink-2">{description}</p>
      <div className="mt-4">
        <Button variant="secondary" onClick={() => setOpen(true)}>Upgrade</Button>
      </div>
      <Dialog open={open} onClose={() => setOpen(false)} title="Upgrade">
        <p className="app-body mt-2 text-ink-2">
          Payments are not built yet. In this prototype, switch the plan at the bottom of Progress.
        </p>
        <div className="mt-5 flex justify-end">
          <Button onClick={() => setOpen(false)}>Close</Button>
        </div>
      </Dialog>
    </div>
  );
}
