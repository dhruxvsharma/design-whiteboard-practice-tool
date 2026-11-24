"use client";

/** An on/off switch. The label is the accessible name; `hint` is extra context. */
export function Switch({ checked, onChange, label, hint, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint?: string; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={hint ? `${label}. ${hint}` : label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="group flex items-center gap-3 disabled:opacity-50"
    >
      <span className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors duration-150 ${checked ? "border-ink bg-ink" : "border-hairline-strong bg-paper-sunk"}`}>
        <span className={`absolute left-0.5 size-5 rounded-full bg-paper-raised shadow-[0_1px_2px_rgba(0,0,0,.25)] transition-transform duration-150 ${checked ? "translate-x-5" : "translate-x-0"}`} />
      </span>
      <span className="app-body">{label}</span>
    </button>
  );
}
