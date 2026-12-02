"use client";

import { useEffect, useRef } from "react";
import type { Evaluation } from "@/lib/jev/evaluation";

interface InfoDialogProps {
  open: boolean;
  onClose: () => void;
  /** Present once Jevocado has weighed the message, to explain that specific result. */
  evaluation?: Evaluation | null;
}

/** Quote a direction with its sentence period inside, so adding one after the
 *  quote doesn't read as a double period. */
function quote(text: string): string {
  return `“${text.trim().replace(/[.!?]+$/, "")}.”`;
}

function Row({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-[11px] font-medium uppercase tracking-[0.16em] text-muted">{title}</dt>
      <dd className="mt-1.5 text-[13.5px] leading-relaxed text-ink/85">{children}</dd>
    </div>
  );
}

export default function InfoDialog({ open, onClose, evaluation }: InfoDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  // Clicking the backdrop lands on the dialog element itself; clicks inside
  // the panel target a descendant, so the check is a safe close signal.
  const onClick = (event: React.MouseEvent<HTMLDialogElement>) => {
    if (event.target === ref.current) onClose();
  };

  const runnerUp = evaluation?.others[0];

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={onClick}
      aria-label="How Jevocado works"
      className="m-auto w-[min(34rem,calc(100vw-2rem))] max-h-[85vh] overflow-y-auto rounded-2xl border border-hairline bg-surface p-0 text-ink shadow-2xl backdrop:bg-black/45"
    >
      <div className="p-6 sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <h2 className="font-serif text-[22px] leading-tight">How Jevocado works</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="focus-ring -mr-1 -mt-1 grid h-8 w-8 shrink-0 place-items-center rounded-full text-muted transition-colors hover:bg-bubble-in hover:text-ink"
          >
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden>
              <path d="M2 2l8 8M10 2l-8 8" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        <dl className="mt-6 space-y-5">
          {evaluation ? (
            <>
              <Row title="This result">
                Jevocado put{" "}
                <strong className="font-medium">{Math.round(evaluation.bestFit.score * 100)}%</strong>{" "}
                of its weight on {quote(evaluation.bestFit.direction)}
                {runnerUp && runnerUp.score > 0 ? (
                  <>
                    {" and "}
                    <strong className="font-medium">{Math.round(runnerUp.score * 100)}%</strong> on{" "}
                    {quote(runnerUp.direction)}
                  </>
                ) : null}
                {evaluation.confidence !== null ? (
                  <>
                    {" Overall it is "}
                    <strong className="font-medium">
                      {Math.round(evaluation.confidence * 100)}%
                    </strong>{" "}
                    confident in the pick
                  </>
                ) : null}
                . A high percentage is not always right — it only means Jevocado weighed the
                directions you wrote, and nothing outside them.
              </Row>
              <Row title="The rest">
                Your other directions are listed strongest-first, each with its own share of
                the weight. You can override the pick entirely and choose any of them.
              </Row>
            </>
          ) : null}

          <Row title="Intent">
            What you want your reply to <em>accomplish</em> — “I want to decline without making
            things awkward.” Jevocado never guesses this for you.
          </Row>

          <Row title="Direction">
            How you might <em>accomplish</em> it — “Explain why I can’t.” “Suggest another day.”
            Give at least two. Jevocado only ever picks among the ones you wrote, in your own words.
          </Row>

          <Row title="The conversation so far">
            Optional. Jevocado weighs it as background; your intention still leads.
          </Row>

          <Row title="Shortcuts">
            <kbd className="rounded border border-hairline px-1.5 py-0.5 text-[11.5px]">⏎ Enter</kbd> moves
            to the next step,
            <kbd className="rounded border border-hairline px-1.5 py-0.5 text-[11.5px]">⎋ Esc</kbd> goes
            back a step.
          </Row>
        </dl>
      </div>
    </dialog>
  );
}
