"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Breadcrumb } from "@/components/app/breadcrumb";
import { ChipRow } from "@/components/app/chip-row";
import { PaidOnly } from "@/components/app/plan";
import { TextField, TextInput } from "@/components/app/simulator/field";
import { Button } from "@/components/button";
import { GivesUp, Optimizes } from "@/components/highlight";
import { useNow } from "@/hooks/use-now";
import { useHydrated } from "@/lib/attempt";
import type { Chip } from "@/lib/drills";
import { DAY, journalStore, revisitOptions, type JournalEntry } from "@/lib/journal";

const resultWords = ["", "Much worse than expected", "Worse than expected", "About as expected", "Better than expected", "Much better than expected"];

function Scale({
  legend,
  hint,
  value,
  onChange,
  low,
  high,
}: {
  legend: string;
  hint?: string;
  value: number | null;
  onChange: (n: number) => void;
  low: string;
  high: string;
}) {
  return (
    <fieldset>
      <legend className="app-h">{legend}</legend>
      {hint && <p className="app-small mt-1 text-ink-2">{hint}</p>}
      <div className="mt-3 flex flex-wrap items-center gap-2" role="radiogroup" aria-label={legend}>
        <span className="app-small mr-1 text-ink-2" aria-hidden>{low}</span>
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={value === n}
            aria-label={`${n} of 5`}
            onClick={() => onChange(n)}
            className={`tabular size-11 rounded-full border text-[15px] font-medium transition-colors duration-150 ${
              value === n ? "border-ink bg-ink text-paper" : "border-hairline-strong bg-paper-raised text-ink hover:border-ink"
            }`}
          >
            {n}
          </button>
        ))}
        <span className="app-small ml-1 text-ink-2" aria-hidden>{high}</span>
      </div>
    </fieldset>
  );
}

const statusOf = (e: JournalEntry, now: number) =>
  e.status === "revisited" ? "Revisited" : e.revisitAt <= now ? "Ready to revisit" : "Open";

/** Journal (PRG-09): real-work decisions, logged and revisited. */
export function JournalList() {
  const hydrated = useHydrated();
  const entries = journalStore.use();
  const now = useNow(false);
  const [status, setStatus] = useState("");
  const [since, setSince] = useState("");
  if (!hydrated) return null;

  const shown = entries
    .filter((e) => !status || e.status === status)
    .filter((e) => !since || e.createdAt >= now - Number(since) * DAY)
    .sort((a, b) => b.createdAt - a.createdAt);

  const revisited = entries.filter((e) => e.status === "revisited" && e.outcome);
  const avg = revisited.length ? revisited.reduce((s, e) => s + (e.outcome?.result ?? 0), 0) / revisited.length : 0;
  const asExpected = revisited.filter((e) => (e.outcome?.result ?? 0) >= 3).length;

  const select = "app-body mt-1 h-11 rounded-input border border-hairline-strong bg-paper-raised px-3 focus:border-ink";

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="app-body max-w-[32rem] text-ink-2">
          Log real decisions from your work, then come back to see how they turned out.
        </p>
        <Button href="/progress/journal/new">New entry</Button>
      </div>

      <section className="mt-8" aria-label="Journal analytics">
        <PaidOnly title="Journal analytics are part of the paid plan" description="See how your real decisions turn out over time, and how that compares with your confidence.">
          <dl className="grid grid-cols-3 gap-4 rounded-panel border border-hairline bg-paper-raised p-5">
            <div><dt className="app-small text-ink-2">Logged</dt><dd className="tabular mt-0.5 text-[24px] font-semibold leading-none">{entries.length}</dd></div>
            <div><dt className="app-small text-ink-2">Revisited</dt><dd className="tabular mt-0.5 text-[24px] font-semibold leading-none">{revisited.length}</dd></div>
            <div>
              <dt className="app-small text-ink-2">As expected or better</dt>
              <dd className="tabular mt-0.5 text-[24px] font-semibold leading-none">{revisited.length ? `${asExpected} of ${revisited.length}` : "None yet"}</dd>
            </div>
          </dl>
          {revisited.length > 0 && (
            <p className="app-small mt-2 text-ink-2">Revisited decisions averaged {avg.toFixed(1)} of 5.</p>
          )}
        </PaidOnly>
      </section>

      {entries.length === 0 ? (
        <div className="mt-8 rounded-panel border border-dashed border-hairline-strong p-8">
          <p className="app-body text-ink-2">Log your first real decision.</p>
          <Link href="/progress/journal/new" className="app-body mt-3 inline-block font-medium underline underline-offset-4">New entry</Link>
        </div>
      ) : (
        <>
          <div className="mt-8 flex flex-wrap gap-4">
            <div>
              <label htmlFor="j-status" className="app-small block text-ink-2">Status</label>
              <select id="j-status" value={status} onChange={(e) => setStatus(e.target.value)} className={select}>
                <option value="">All</option><option value="open">Open</option><option value="revisited">Revisited</option>
              </select>
            </div>
            <div>
              <label htmlFor="j-since" className="app-small block text-ink-2">Logged</label>
              <select id="j-since" value={since} onChange={(e) => setSince(e.target.value)} className={select}>
                <option value="">Any time</option><option value="7">Last 7 days</option><option value="30">Last 30 days</option><option value="90">Last 90 days</option>
              </select>
            </div>
          </div>
          <p className="app-small mt-4 text-ink-2" role="status">{shown.length} {shown.length === 1 ? "entry" : "entries"}</p>
          <ul className="mt-3 grid gap-3">
            {shown.map((e) => {
              const st = statusOf(e, now);
              return (
                <li key={e.id}>
                  <Link href={`/progress/journal/${e.id}`} className="block rounded-panel border border-hairline bg-paper-raised p-5 lift">
                    <div className="flex items-start justify-between gap-3">
                      <p className="app-body font-medium">{e.title}</p>
                      <span className={`app-micro shrink-0 rounded-pill border px-2.5 py-0.5 ${st === "Ready to revisit" ? "border-ink text-ink" : "border-hairline-strong text-ink-2"}`}>{st}</span>
                    </div>
                    <p className="app-small mt-2 text-ink-2">
                      Logged {new Date(e.createdAt).toLocaleDateString()}
                      {e.status === "open" && ` · revisit ${new Date(e.revisitAt).toLocaleDateString()}`}
                      {e.outcome && ` · ${resultWords[e.outcome.result]}`}
                    </p>
                  </Link>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
}

/** New Journal Entry (PRG-10): what you chose, what you rejected, what you expected. */
export function JournalForm() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [chose, setChose] = useState("");
  const [rejected, setRejected] = useState("");
  const [expected, setExpected] = useState("");
  const [confidence, setConfidence] = useState<number | null>(null);
  const [opt, setOpt] = useState<Chip[]>([]);
  const [give, setGive] = useState<Chip[]>([]);
  const [days, setDays] = useState<number>(14);

  const ok = title.trim() && chose.trim() && expected.trim() && confidence !== null;
  const flip = (list: Chip[], set: (c: Chip[]) => void, c: Chip) => set(list.includes(c) ? list.filter((x) => x !== c) : [...list, c]);

  function save() {
    if (!ok || confidence === null) return;
    const now = Date.now();
    const entry: JournalEntry = {
      id: crypto.randomUUID(),
      title: title.trim(),
      chose: chose.trim(),
      rejected: rejected.trim(),
      expected: expected.trim(),
      confidence,
      optimizedChips: opt,
      gaveUpChips: give,
      createdAt: now,
      revisitAt: now + days * DAY,
      status: "open",
    };
    journalStore.set((all) => [...all, entry]);
    router.push(`/progress/journal/${entry.id}`);
  }

  return (
    <div className="max-w-[40rem]">
      <Breadcrumb items={[{ label: "Journal", href: "/progress/journal" }, { label: "New entry" }]} />
      <h2 className="app-title mt-6">New entry</h2>
      <p className="app-body mt-2 max-w-[34rem] text-ink-2">
        Write down a real decision before you know how it turns out. You will revisit it later.
      </p>
      <div className="mt-8 grid gap-8">
        <TextInput label="What was the decision?" hint="A short title you will recognize later." value={title} onChange={setTitle} />
        <TextField label="What you chose" value={chose} onChange={setChose} rows={3} />
        <TextField label="What you rejected" optionalNote="Optional" hint="The options you did not take, and why." value={rejected} onChange={setRejected} rows={3} />
        <TextField label="What you expect to happen" hint="Be specific enough that you can tell later whether it did." value={expected} onChange={setExpected} rows={3} />
        <Scale legend="How sure are you?" hint="Rated now, before the outcome is known. Calibration uses it." value={confidence} onChange={setConfidence} low="Not sure" high="Very sure" />
        <div className="grid gap-6 sm:grid-cols-2">
          <ChipRow title="Optimized for" tone="opt" selected={opt} blocked={give} disabled={false} onToggle={(c) => flip(opt, setOpt, c)} />
          <ChipRow title="Gave up" tone="give" selected={give} blocked={opt} disabled={false} onToggle={(c) => flip(give, setGive, c)} />
        </div>
        <div>
          <label htmlFor="revisit" className="app-h block">Revisit</label>
          <select id="revisit" value={days} onChange={(e) => setDays(Number(e.target.value))} className="app-body mt-3 h-12 rounded-input border border-hairline-strong bg-paper-raised px-3 focus:border-ink">
            {revisitOptions.map((o) => <option key={o.days} value={o.days}>{o.label}</option>)}
          </select>
        </div>
      </div>
      <div className="mt-10 flex items-center gap-3">
        <Button size="lg" onClick={save} disabled={!ok}>Save entry</Button>
        <Button href="/progress/journal" variant="text" size="lg">Cancel</Button>
      </div>
      {!ok && <p className="app-small mt-3 text-ink-2">Add a title, what you chose, what you expect and how sure you are.</p>}
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  if (!v) return null;
  return (
    <div>
      <dt className="app-small text-ink-2">{k}</dt>
      <dd className="app-body mt-1 whitespace-pre-wrap">{v}</dd>
    </div>
  );
}

/** Journal Entry (PRG-11): the entry, and the revisit step with the outcome. */
export function JournalDetail({ id }: { id: string }) {
  const hydrated = useHydrated();
  const entries = journalStore.use();
  const now = useNow(false);
  const [text, setText] = useState("");
  const [result, setResult] = useState<number | null>(null);
  if (!hydrated) return null;
  const e = entries.find((x) => x.id === id);

  if (!e) {
    return (
      <div className="max-w-[36rem]">
        <h2 className="app-title">We could not find this entry</h2>
        <p className="app-body mt-3 text-ink-2">Journal entries are saved on the device where you wrote them.</p>
        <div className="mt-6"><Button href="/progress/journal">Back to Journal</Button></div>
      </div>
    );
  }

  const st = statusOf(e, now);

  function revisit() {
    if (!e || !text.trim() || result === null) return;
    journalStore.set((all) =>
      all.map((x) => (x.id === e.id ? { ...x, status: "revisited", outcome: { text: text.trim(), result, at: Date.now() } } : x)),
    );
  }

  return (
    <div className="max-w-[40rem]">
      <Breadcrumb items={[{ label: "Journal", href: "/progress/journal" }, { label: "Entry" }]} />
      <h2 className="app-title mt-6">{e.title}</h2>
      <p className="app-small mt-2 text-ink-2">
        {st} · logged {new Date(e.createdAt).toLocaleDateString()} · sure {e.confidence} of 5
      </p>

      <dl className="mt-8 grid gap-6">
        <Row k="What you chose" v={e.chose} />
        <Row k="What you rejected" v={e.rejected} />
        <Row k="What you expected" v={e.expected} />
      </dl>
      {(e.optimizedChips.length > 0 || e.gaveUpChips.length > 0) && (
        <p className="app-body mt-6 leading-9">
          {e.optimizedChips.length > 0 && <>Optimized for <Optimizes>{e.optimizedChips.join(", ").toLowerCase()}</Optimizes>. </>}
          {e.gaveUpChips.length > 0 && <>Gave up <GivesUp>{e.gaveUpChips.join(", ").toLowerCase()}</GivesUp>.</>}
        </p>
      )}

      <section className="mt-12 border-t border-hairline pt-8" aria-labelledby="rv-h">
        <h3 id="rv-h" className="app-h">{e.status === "revisited" ? "What happened" : "Revisit"}</h3>
        {e.outcome ? (
          <div className="mt-4 grid gap-4">
            <div className="grid gap-3 md:grid-cols-2">
              <div className="rounded-panel border border-hairline bg-paper-raised p-5">
                <p className="app-small font-medium text-ink-2">You expected</p>
                <p className="app-body mt-2 whitespace-pre-wrap">{e.expected}</p>
              </div>
              <div className="rounded-panel border-[1.5px] border-ink bg-paper-raised p-5">
                <p className="app-small font-medium text-ink-2">What happened</p>
                <p className="app-body mt-2 whitespace-pre-wrap">{e.outcome.text}</p>
              </div>
            </div>
            <p className="app-body">
              {resultWords[e.outcome.result]}. You were sure {e.confidence} of 5, and it worked out {e.outcome.result} of 5.
            </p>
            <p className="app-small text-ink-2">Revisited {new Date(e.outcome.at).toLocaleDateString()}. This counts toward your Calibration.</p>
          </div>
        ) : (
          <div className="mt-4 grid gap-6">
            <p className="app-body max-w-[34rem] text-ink-2">
              {st === "Ready to revisit"
                ? "It is time to look back. What actually happened?"
                : `Planned for ${new Date(e.revisitAt).toLocaleDateString()}. You can record the outcome early.`}
            </p>
            <TextField label="What happened" hint="Compare it with what you expected." value={text} onChange={setText} rows={3} />
            <Scale legend="How well did it work out?" value={result} onChange={setResult} low="Much worse" high="Much better" />
            <div>
              <Button onClick={revisit} disabled={!text.trim() || result === null}>Record the outcome</Button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
