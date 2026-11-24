"use client";

import { useId } from "react";

/** Labeled textarea with a hint. Visible label, helper text, never placeholder-only. */
export function TextField({
  label,
  hint,
  value,
  onChange,
  disabled,
  rows = 4,
  optionalNote,
}: {
  label: string;
  hint?: string;
  value: string;
  onChange: (v: string) => void;
  disabled?: boolean;
  rows?: number;
  optionalNote?: string;
}) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="app-h block">
        {label}
        {optionalNote && (
          <span className="app-small ml-2 font-normal text-ink-2">{optionalNote}</span>
        )}
      </label>
      {hint && (
        <p id={`${id}-hint`} className="app-small mt-1 text-ink-2">
          {hint}
        </p>
      )}
      <textarea
        id={id}
        aria-describedby={hint ? `${id}-hint` : undefined}
        value={value}
        rows={rows}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        className="app-body field-sizing-content mt-3 min-h-[7rem] w-full resize-y rounded-input border border-hairline-strong bg-paper-raised px-4 py-3 text-ink outline-offset-2 focus:border-ink disabled:cursor-not-allowed disabled:bg-paper-sunk disabled:text-ink-2"
      />
    </div>
  );
}

export function TextInput({
  label,
  hint,
  value,
  onChange,
  disabled,
}: {
  label: string;
  hint?: string;
  value: string;
  onChange: (v: string) => void;
  disabled?: boolean;
}) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="app-h block">
        {label}
      </label>
      {hint && (
        <p id={`${id}-hint`} className="app-small mt-1 text-ink-2">
          {hint}
        </p>
      )}
      <input
        id={id}
        aria-describedby={hint ? `${id}-hint` : undefined}
        type="text"
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        className="app-body mt-3 h-12 w-full rounded-input border border-hairline-strong bg-paper-raised px-4 text-ink focus:border-ink disabled:cursor-not-allowed disabled:bg-paper-sunk disabled:text-ink-2"
      />
    </div>
  );
}
