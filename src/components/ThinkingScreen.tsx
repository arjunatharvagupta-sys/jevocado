"use client";

import { useEffect, useMemo, useState } from "react";
import Avocado from "./Avocado";

/** Stage lines cycle as the wait progresses. */
const STAGE_COPY = [
  "Reading the message",
  "Weighing your directions",
  "Matching against your intention",
];

/** Randomized filler so repeat runs don't feel stamped. */
const FILLER_LINES = [
  "Consulting the pit…",
  "Counting seeds (there are none)",
  "Ripening a decision",
  "Asking the toast for a second opinion",
  "Shaking the guacamole, gently",
];

const STAGE_DELAYS = [0, 1800, 4200];

interface ThinkingScreenProps {
  /** Shown as a quiet quote at the top, so the wait feels anchored to their words. */
  message: string;
}

export default function ThinkingScreen({ message }: ThinkingScreenProps) {
  const [stage, setStage] = useState(0);
  /** One random filler per run; shown between stage 1 and 2. */
  const filler = useMemo(
    () => FILLER_LINES[Math.floor(Math.random() * FILLER_LINES.length)],
    []
  );

  useEffect(() => {
    const timers = STAGE_DELAYS.slice(1).map((delay, index) =>
      setTimeout(() => setStage(index + 1), delay)
    );
    return () => timers.forEach(clearTimeout);
  }, []);

  const excerpt = message.trim().slice(0, 90) + (message.trim().length > 90 ? "…" : "");

  return (
    <section
      aria-label="Jevocado is thinking"
      aria-busy="true"
      className="w-full max-w-[560px] text-center"
    >
      <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-muted">
        Jevocado is reading
      </p>
      {excerpt ? (
        <p className="rise mt-4 font-serif text-[22px] italic leading-snug text-ink/85 sm:text-[26px]">
          “{excerpt}”
        </p>
      ) : null}

      {/* The mascot ponders, visibly. */}
      <Avocado mood="thinking" size={128} className="mx-auto mt-8" />

      {/* Bouncing dots. */}
      <div className="mt-8 flex items-center justify-center gap-2.5" aria-hidden>
        {[0, 1, 2].map((dot) => (
          <span
            key={dot}
            className="soft-pulse h-2 w-2 rounded-full bg-accent"
            style={{ animationDelay: `${dot * 0.22}s` }}
          />
        ))}
      </div>

      <p className="mt-8 text-[13.5px] text-muted" role="status" aria-live="polite">
        {stage === 1 ? filler : STAGE_COPY[stage]}…
      </p>
    </section>
  );
}
