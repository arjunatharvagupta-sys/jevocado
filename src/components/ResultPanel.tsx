"use client";

import { useEffect, useState } from "react";
import type { Evaluation } from "@/lib/jev/evaluation";
import Confetti from "./Confetti";
import Avocado from "./Avocado";

interface ResultPanelProps {
  evaluation: Evaluation;
  /** Direction the user has chosen from the results (may differ from Jevocado's pick). */
  selectedDirection: string;
  onSelect: (direction: string) => void;
  onReset: () => void;
  onInfo: () => void;
}

/** Jevocado omits probabilities on some responses; don't render an empty meter then. */
function hasScore(evaluation: Evaluation): boolean {
  return (
    evaluation.bestFit.score > 0 || evaluation.others.some((other) => other.score > 0)
  );
}

function ScoreMeter({ score, emphasised = false }: { score: number; emphasised?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <div
        className={`flex-1 overflow-hidden rounded-full bg-hairline ${
          emphasised ? "h-[3px]" : "h-px"
        }`}
      >
        <div
          className={`h-full rounded-full transition-[width] duration-700 ease-out ${
            emphasised ? "bg-accent" : "bg-muted/45"
          }`}
          style={{ width: `${Math.max(2, score * 100)}%` }}
        />
      </div>
      <span
        className={`w-9 shrink-0 text-right tabular-nums ${
          emphasised ? "text-[13px] text-ink" : "text-[12px] text-muted/75"
        }`}
      >
        {Math.round(score * 100)}%
      </span>
    </div>
  );
}

export default function ResultPanel({
  evaluation,
  selectedDirection,
  onSelect,
  onReset,
  onInfo,
}: ResultPanelProps) {
  const { bestFit, others } = evaluation;
  const scored = hasScore(evaluation);
  const bestChosen = selectedDirection === bestFit.direction;

  /** One confetti burst when the verdict lands. */
  const [burst, setBurst] = useState(0);
  useEffect(() => {
    setBurst((n) => n + 1);
  }, []);

  return (
    <div className="pop-in relative">
      {burst > 0 ? <Confetti burstKey={burst} /> : null}
      <Avocado mood="delighted" size={72} className="mx-auto mb-2" />
      <div className="flex items-center gap-2">
        <span aria-hidden className="font-serif text-sm italic leading-none text-accent">
          ✦
        </span>
        <h2 className="text-[11px] font-medium uppercase tracking-[0.16em] text-muted">
          Jevocado&apos;s pick
        </h2>
        <span aria-hidden className="h-px flex-1 bg-hairline" />
        <button
          type="button"
          onClick={onInfo}
          aria-label="About this result"
          title="About this result"
          className="focus-ring grid h-7 w-7 shrink-0 place-items-center rounded-full text-muted transition-colors hover:bg-bubble-in hover:text-ink"
        >
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden>
            <circle cx="8" cy="8" r="6.6" stroke="currentColor" strokeWidth="1.3" />
            <path d="M8 7.2v4M8 4.9v.9" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          </svg>
        </button>
      </div>

      <button
        type="button"
        onClick={() => onSelect(bestFit.direction)}
        aria-pressed={bestChosen}
        className={`focus-ring mt-4 block w-full rounded-2xl border p-5 text-left transition-colors ${
          bestChosen
            ? "border-accent bg-accent-soft"
            : "border-accent/40 bg-surface hover:border-accent/70"
        }`}
      >
        <div className="flex items-baseline justify-between gap-3">
          <span className="sticker-chip sticker-chip--sun wiggle-in text-[11px] font-medium uppercase tracking-[0.16em] text-ink">
            ★ Best fit
          </span>
          {bestChosen ? (
            <span className="text-[12px] italic text-accent">Chosen</span>
          ) : null}
        </div>
        <p className="mt-2.5 font-serif text-[23px] leading-snug text-ink sm:text-[25px]">
          {bestFit.direction}
        </p>
        {scored ? (
          <div className="mt-4">
            <ScoreMeter score={bestFit.score} emphasised />
          </div>
        ) : null}
      </button>

      {others.length > 0 ? (
        <ul className="mt-3 space-y-2">
          {/* Strongest first; the position is the rank, so the editor's letters
              are deliberately not repeated here. */}
          {others.map(({ direction, score }) => {
            const active = direction === selectedDirection;
            return (
              <li key={direction}>
                <button
                  type="button"
                  onClick={() => onSelect(direction)}
                  aria-pressed={active}
                  className={`focus-ring block w-full rounded-xl border px-4 py-3 text-left transition-colors ${
                    active
                      ? "border-accent bg-accent-soft"
                      : "border-hairline bg-surface hover:border-hairline-strong"
                  }`}
                >
                  <span className="text-[15px] leading-snug text-ink">{direction}</span>
                  {scored && score > 0 ? (
                    <div className="mt-2.5">
                      <ScoreMeter score={score} />
                    </div>
                  ) : null}
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}

      <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-3">
        <button
          type="button"
          onClick={onReset}
          className="focus-ring text-[13px] text-muted underline decoration-hairline underline-offset-4 transition-colors hover:text-ink"
        >
          Start over
        </button>
      </div>
    </div>
  );
}
