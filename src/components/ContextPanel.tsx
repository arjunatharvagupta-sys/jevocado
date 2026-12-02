"use client";

interface ContextPanelProps {
  open: boolean;
  value: string;
  onToggle: () => void;
  onChange: (value: string) => void;
}

export default function ContextPanel({ open, value, onToggle, onChange }: ContextPanelProps) {
  if (!open) {
    return (
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={false}
        className="focus-ring mt-3 text-[12.5px] text-muted/80 underline decoration-hairline underline-offset-4 transition-colors hover:text-ink"
      >
        + Add the conversation so far
      </button>
    );
  }

  return (
    <div className="rise mt-3">
      <textarea
        id="full-conversation"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        rows={4}
        spellCheck={false}
        aria-label="The conversation so far"
        placeholder={"Earlier messages, one per line.\nNewest last."}
        className="focus-ring w-full resize-y rounded-xl border border-hairline bg-surface px-4 py-3.5 text-[16px] leading-relaxed text-ink placeholder:text-muted/55 focus:border-accent/50"
      />
      <button
        type="button"
        onClick={onToggle}
        className="focus-ring mt-2 text-[12.5px] text-muted/80 underline decoration-hairline underline-offset-4 transition-colors hover:text-ink"
      >
        Remove
      </button>
    </div>
  );
}
