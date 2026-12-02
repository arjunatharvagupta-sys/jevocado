"use client";

import { useRef } from "react";

const MAX_DIRECTIONS = 6;

interface DirectionsEditorProps {
  directions: string[];
  onChange: (next: string[]) => void;
}

export default function DirectionsEditor({ directions, onChange }: DirectionsEditorProps) {
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  const update = (index: number, value: string) => {
    const next = [...directions];
    next[index] = value;
    onChange(next);
  };

  const addRow = (focus = false) => {
    if (directions.length >= MAX_DIRECTIONS) return;
    onChange([...directions, ""]);
    if (focus) {
      // Focus after React commits the new row.
      requestAnimationFrame(() => inputRefs.current[directions.length]?.focus());
    }
  };

  const removeRow = (index: number) => {
    const next = directions.filter((_, i) => i !== index);
    onChange(next.length > 0 ? next : [""]);
  };

  /** Enter adds the next row (or jumps to it); Backspace on an empty row removes it. */
  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>, index: number) => {
    if (event.key === "Enter") {
      event.preventDefault();
      if (index === directions.length - 1) {
        if (directions[index].trim()) addRow(true);
      } else {
        inputRefs.current[index + 1]?.focus();
      }
      return;
    }
    if (
      event.key === "Backspace" &&
      index > 0 &&
      !directions[index] &&
      directions.length > 1
    ) {
      event.preventDefault();
      const next = directions.filter((_, i) => i !== index);
      onChange(next);
      requestAnimationFrame(() => inputRefs.current[index - 1]?.focus());
    }
  };

  return (
    <div>
      <ul className="space-y-2">
        {directions.map((direction, index) => (
          <li key={index} className="group flex items-center gap-2">
            <span
              aria-hidden
              className={`wiggle-in grid h-7 w-7 shrink-0 place-items-center rounded-full border text-[12px] font-semibold transition-colors ${
                direction.trim()
                  ? "border-accent/40 bg-accent-soft text-accent"
                  : "border-hairline text-muted/60"
              }`}
            >
              {String.fromCharCode(97 + index)}
            </span>
            <input
              ref={(el) => {
                inputRefs.current[index] = el;
              }}
              value={direction}
              onChange={(event) => update(index, event.target.value)}
              onKeyDown={(event) => handleKeyDown(event, index)}
              placeholder="How could you respond?"
              maxLength={140}
              aria-label={`Direction ${index + 1}`}
              // 16px keeps iOS Safari from zooming the viewport on focus.
              className="focus-ring h-12 min-w-0 flex-1 rounded-xl border border-hairline bg-surface px-3.5 text-[16px] text-ink placeholder:text-muted/55 focus:border-accent/50"
            />
            <button
              type="button"
              onClick={() => removeRow(index)}
              aria-label={`Remove direction ${index + 1}`}
              className="focus-ring grid h-9 w-9 shrink-0 place-items-center rounded-full text-muted/50 transition hover:bg-bubble-in hover:text-ink focus-visible:opacity-100 sm:opacity-0 sm:group-hover:opacity-100"
            >
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden>
                <path
                  d="M2 2l8 8M10 2l-8 8"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          </li>
        ))}
      </ul>

      {directions.length < MAX_DIRECTIONS ? (
        <button
          type="button"
          onClick={() => addRow()}
          className="focus-ring mt-2.5 ml-6.5 text-[13px] text-muted underline decoration-hairline underline-offset-4 transition-colors hover:text-ink"
        >
          + Add
        </button>
      ) : null}
    </div>
  );
}
