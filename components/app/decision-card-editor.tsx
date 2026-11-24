"use client";

import { Trash2 } from "lucide-react";
import { useId } from "react";
import { ChipRow } from "@/components/app/chip-row";
import type { DraftCard } from "@/lib/decision-cards";
import type { Chip } from "@/lib/drills";

/** One editable Decision Card (DM-1). Everything is editable before saving. */
export function DecisionCardEditor({
  card,
  index,
  onChange,
  onRemove,
}: {
  card: DraftCard;
  index: number;
  onChange: (c: DraftCard) => void;
  onRemove: () => void;
}) {
  const id = useId();
  const toggle = (side: "optimizedChips" | "gaveUpChips", chip: Chip) =>
    onChange({
      ...card,
      [side]: card[side].includes(chip) ? card[side].filter((c) => c !== chip) : [...card[side], chip],
    });

  return (
    <li className="rounded-panel border border-hairline bg-paper-raised p-5">
      <div className="flex items-start justify-between gap-3">
        <label htmlFor={`${id}-d`} className="app-small font-medium text-ink-2">
          Decision {index + 1}
        </label>
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remove decision ${index + 1}`}
          className="-mr-2 -mt-2 grid size-9 place-items-center rounded-full text-ink-2 hover:bg-paper-sunk hover:text-ink"
        >
          <Trash2 size={18} strokeWidth={1.5} aria-hidden />
        </button>
      </div>
      <textarea
        id={`${id}-d`}
        rows={2}
        value={card.decision}
        onChange={(e) => onChange({ ...card, decision: e.target.value })}
        className="app-body field-sizing-content mt-1 min-h-[3.5rem] w-full resize-y rounded-input border border-hairline-strong bg-paper px-3 py-2 focus:border-ink"
      />

      <div className="mt-5 grid gap-6 sm:grid-cols-2">
        <div>
          <ChipRow
            title="Optimized for"
            tone="opt"
            selected={card.optimizedChips}
            blocked={card.gaveUpChips}
            disabled={false}
            onToggle={(c) => toggle("optimizedChips", c)}
          />
          <label htmlFor={`${id}-o`} className="app-small mt-3 block text-ink-2">
            In your words
          </label>
          <input
            id={`${id}-o`}
            value={card.optimizedFor}
            onChange={(e) => onChange({ ...card, optimizedFor: e.target.value })}
            className="app-body mt-1 h-11 w-full rounded-input border border-hairline-strong bg-paper px-3 focus:border-ink"
          />
        </div>
        <div>
          <ChipRow
            title="Gave up"
            tone="give"
            selected={card.gaveUpChips}
            blocked={card.optimizedChips}
            disabled={false}
            onToggle={(c) => toggle("gaveUpChips", c)}
          />
          <label htmlFor={`${id}-g`} className="app-small mt-3 block text-ink-2">
            In your words
          </label>
          <input
            id={`${id}-g`}
            value={card.gaveUp}
            onChange={(e) => onChange({ ...card, gaveUp: e.target.value })}
            className="app-body mt-1 h-11 w-full rounded-input border border-hairline-strong bg-paper px-3 focus:border-ink"
          />
        </div>
      </div>
    </li>
  );
}
