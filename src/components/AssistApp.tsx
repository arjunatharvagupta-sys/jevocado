"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Evaluation } from "@/lib/jev/evaluation";
import { evaluateViaProxy } from "@/lib/jev/ask";
import DirectionsEditor from "./DirectionsEditor";
import ContextPanel from "./ContextPanel";
import ResultPanel from "./ResultPanel";
import ThemeToggle from "./ThemeToggle";
import InfoDialog from "./InfoDialog";
import ThinkingScreen from "./ThinkingScreen";
import Avocado from "./Avocado";
import SpeechBubble from "./SpeechBubble";

type Status = "idle" | "loading" | "done" | "error";

/** One full-viewport screen per input, plus thinking and result screens. */
type Screen = "message" | "intention" | "directions" | "thinking" | "result";

/** Step indicator; the result screen isn't a numbered step. */
const STEP_NUMBER: Partial<Record<Screen, number>> = {
  message: 1,
  intention: 2,
  directions: 3,
};

const KICKER: Partial<Record<Screen, string>> = {
  message: "The message",
  intention: "The intention",
  directions: "The directions",
};

export default function AssistApp() {
  const [incomingMessage, setIncomingMessage] = useState("");
  const [intention, setIntention] = useState("");
  const [directions, setDirections] = useState<string[]>(["", ""]);
  const [contextOpen, setContextOpen] = useState(false);
  const [fullConversation, setFullConversation] = useState("");

  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState("");
  const [infoOpen, setInfoOpen] = useState(false);

  const [evaluation, setEvaluation] = useState<Evaluation | null>(null);
  const [selectedDirection, setSelectedDirection] = useState("");

  const [screen, setScreen] = useState<Screen>("message");

  const messageRef = useRef<HTMLTextAreaElement>(null);
  const intentionRef = useRef<HTMLTextAreaElement>(null);

  const trimmedDirections = directions.map((d) => d.trim()).filter(Boolean);
  const canEvaluate =
    incomingMessage.trim().length > 0 &&
    intention.trim().length > 0 &&
    trimmedDirections.length >= 2;

  const goTo = useCallback((next: Screen) => {
    setError("");
    setScreen(next);
  }, []);

  const evaluate = useCallback(async () => {
    if (!canEvaluate) return;
    setStatus("loading");
    setError("");
    setScreen("thinking");

    try {
      const result = await evaluateViaProxy({
        incomingMessage: incomingMessage.trim(),
        intention: intention.trim(),
        directions: trimmedDirections,
        fullConversation: fullConversation.trim() || undefined,
      });

      setEvaluation(result);
      setSelectedDirection(result.bestFit.direction);
      setStatus("done");
      setScreen("result");
    } catch (error) {
      setError(error instanceof Error ? error.message : "Something went wrong. Try again.");
      setStatus("error");
      setScreen("directions"); // step back so the user can retry
    }
  }, [canEvaluate, incomingMessage, intention, trimmedDirections, fullConversation]);

  // Re-focus each screen's input as it appears.
  useEffect(() => {
    if (screen === "message") messageRef.current?.focus();
    if (screen === "intention") intentionRef.current?.focus();
  }, [screen]);

  /** Enter advances; Shift+Enter inserts a newline. */
  const handleMessageKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      if (incomingMessage.trim()) goTo("intention");
    }
  };

  const handleIntentionKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      if (intention.trim()) goTo("directions");
    }
  };

  // Escape backs out of the current step.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || infoOpen) return;
      if (screen === "intention") goTo("message");
      if (screen === "directions") goTo("intention");
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [screen, infoOpen, goTo]);

  const reset = () => {
    setIncomingMessage("");
    setIntention("");
    setDirections(["", ""]);
    setFullConversation("");
    setContextOpen(false);
    setEvaluation(null);
    setSelectedDirection("");
    setError("");
    setStatus("idle");
    setScreen("message");
  };

  const busy = status === "loading";

  return (
    <main className="relative min-h-dvh w-full overflow-hidden">
      {/* Slow drifting colour blobs behind everything. */}
      <div aria-hidden className="absolute inset-0">
        <span
          className="blob"
          style={{
            width: 340,
            height: 340,
            top: "-6%",
            left: "-8%",
            background: "var(--blob-green)",
            animationDelay: "0s",
          }}
        />
        <span
          className="blob"
          style={{
            width: 300,
            height: 300,
            bottom: "-10%",
            right: "-6%",
            background: "var(--blob-sun)",
            animationDelay: "-6s",
          }}
        />
        <span
          className="blob"
          style={{
            width: 260,
            height: 260,
            top: "30%",
            right: "18%",
            background: "var(--blob-pink)",
            animationDelay: "-12s",
          }}
        />
      </div>

      <header className="absolute inset-x-0 top-0 z-10 flex items-center justify-between gap-4 p-5 sm:p-7">
        <button
          type="button"
          onClick={reset}
          className="focus-ring flex items-center gap-1.5 rounded font-serif text-[21px] leading-none text-ink transition-colors hover:text-accent"
        >
          <Avocado mood="idle" size={26} className="avocado-idle" />
          Jevocado
        </button>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setInfoOpen(true)}
            aria-label="How Jevocado works"
            title="How Jevocado works"
            className="focus-ring grid h-9 w-9 place-items-center rounded-full border border-hairline text-muted transition-colors hover:border-hairline-strong hover:text-ink"
          >
            <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden>
              <circle cx="8" cy="8" r="6.6" stroke="currentColor" strokeWidth="1.3" />
              <path
                d="M8 7.2v4M8 4.9v.9"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinecap="round"
              />
            </svg>
          </button>
          <ThemeToggle />
        </div>
      </header>

      <StepDots screen={screen} error={error} />

      <div
        key={screen}
        className="rise-screen flex min-h-dvh flex-col items-center justify-center px-5 pb-28 pt-24 sm:px-8"
      >
        {screen === "message" ? (
          <section className="w-full max-w-[600px]">
            <SpeechBubble screen="message" />
            <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-muted">
              {KICKER.message}
            </p>
            <h1 className="mt-2 font-serif text-[28px] leading-tight text-ink sm:text-[34px]">
              What did they say?
            </h1>
            <textarea
              ref={messageRef}
              value={incomingMessage}
              onChange={(event) => setIncomingMessage(event.target.value)}
              onKeyDown={handleMessageKeyDown}
              rows={3}
              maxLength={2000}
              spellCheck={false}
              aria-label="The message you received"
              placeholder="Paste the message you received."
              className="focus-ring mt-6 w-full resize-none rounded-2xl border border-hairline bg-bubble-in px-4 py-3.5 text-[17px] leading-relaxed text-ink placeholder:text-muted/55 focus:border-accent/50"
            />
            <div className="mt-5 flex items-center justify-end gap-4">
              <button
                type="button"
                onClick={() => incomingMessage.trim() && goTo("intention")}
                disabled={!incomingMessage.trim()}
                className={`focus-ring btn-squish rounded-full px-7 py-3 text-[15px] font-medium transition-colors ${
                  incomingMessage.trim()
                    ? "bg-accent text-paper hover:bg-accent-deep"
                    : "cursor-not-allowed bg-hairline text-muted"
                }`}
              >
                Onward →
              </button>
            </div>
            <p className="mt-4 text-[12px] text-muted/60">
              ⏎ to continue · Shift + ⏎ for a new line
            </p>
          </section>
        ) : null}

        {screen === "intention" ? (
          <section className="w-full max-w-[600px]">
            <SpeechBubble screen="intention" />
            <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-muted">
              {KICKER.intention}
            </p>
            <h1 className="mt-2 font-serif text-[28px] leading-tight text-ink sm:text-[34px]">
              What do you want your reply to accomplish?
            </h1>
            <textarea
              ref={intentionRef}
              value={intention}
              onChange={(event) => setIntention(event.target.value)}
              onKeyDown={handleIntentionKeyDown}
              rows={2}
              maxLength={300}
              aria-label="What you want your reply to accomplish"
              placeholder="I want to go, but not seem too eager."
              className="focus-ring mt-6 w-full resize-none rounded-2xl border border-hairline bg-surface px-4 py-3.5 text-[17px] leading-relaxed text-ink placeholder:text-muted/55 focus:border-accent/50"
            />
            <div className="mt-5 flex items-center justify-end gap-4">
              <button
                type="button"
                onClick={() => goTo("message")}
                className="focus-ring text-[13px] text-muted underline decoration-hairline underline-offset-4 transition-colors hover:text-ink"
              >
                ← Back
              </button>
              <button
                type="button"
                onClick={() => intention.trim() && goTo("directions")}
                disabled={!intention.trim()}
                className={`focus-ring btn-squish rounded-full px-7 py-3 text-[15px] font-medium transition-colors ${
                  intention.trim()
                    ? "bg-accent text-paper hover:bg-accent-deep"
                    : "cursor-not-allowed bg-hairline text-muted"
                }`}
              >
                Onward →
              </button>
            </div>
            <p className="mt-4 text-[12px] text-muted/60">
              ⏎ to continue · Shift + ⏎ for a new line
            </p>
          </section>
        ) : null}

        {screen === "directions" ? (
          <section className="w-full max-w-[600px]">
            <SpeechBubble screen="directions" />
            <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-muted">
              {KICKER.directions}
            </p>
            <h1 className="mt-2 font-serif text-[28px] leading-tight text-ink sm:text-[34px]">
              How could you respond?
            </h1>

            <div className="mt-6">
              <DirectionsEditor directions={directions} onChange={setDirections} />
            </div>

            <div className="mt-5">
              <ContextPanel
                open={contextOpen}
                value={fullConversation}
                onToggle={() => setContextOpen((open) => !open)}
                onChange={setFullConversation}
              />
            </div>

            {error ? (
              <p
                role="alert"
                className="rise mt-6 rounded-xl border border-alert/30 bg-alert-soft px-4 py-3 text-[13.5px] leading-relaxed text-alert"
              >
                {error}
              </p>
            ) : null}

            <div className="mt-7 flex items-center justify-between gap-4">
              <button
                type="button"
                onClick={() => goTo("intention")}
                className="focus-ring text-[13px] text-muted underline decoration-hairline underline-offset-4 transition-colors hover:text-ink"
              >
                ← Back
              </button>
              <button
                type="button"
                onClick={() => void evaluate()}
                disabled={!canEvaluate || busy}
                className={`focus-ring btn-squish rounded-full px-7 py-3 text-[15px] font-medium transition-colors ${
                  !canEvaluate || busy
                    ? "cursor-not-allowed bg-hairline text-muted"
                    : "bg-accent text-paper hover:bg-accent-deep"
                }`}
              >
                Ask Jevocado 🥑
              </button>
            </div>
            <p className="mt-4 text-[12px] text-muted/60">At least two directions · Enter adds another</p>
          </section>
        ) : null}

        {screen === "thinking" ? <ThinkingScreen message={incomingMessage} /> : null}

        {screen === "result" && evaluation ? (
          <section className="w-full max-w-[600px]">
            <ResultPanel
              evaluation={evaluation}
              selectedDirection={selectedDirection}
              onSelect={setSelectedDirection}
              onReset={reset}
              onInfo={() => setInfoOpen(true)}
            />
            <div className="mt-6 flex items-center justify-between gap-4">
              <button
                type="button"
                onClick={() => goTo("directions")}
                className="focus-ring text-[13px] text-muted underline decoration-hairline underline-offset-4 transition-colors hover:text-ink"
              >
                ← Adjust directions
              </button>
            </div>
          </section>
        ) : null}
      </div>

      <InfoDialog
        open={infoOpen}
        onClose={() => setInfoOpen(false)}
        evaluation={evaluation}
      />
    </main>
  );
}

/** Three hairline dots, bottom-left; the current step stretches. */
function StepDots({ screen, error }: { screen: Screen; error: string }) {
  const current = STEP_NUMBER[screen];
  // Past the numbered steps (thinking/result), all three read as complete.
  const finished = current === undefined;
  return (
    <ol
      aria-label="Progress"
      className="absolute bottom-6 left-5 z-10 flex items-center gap-2 sm:left-7"
    >
      {[1, 2, 3].map((step) => {
        const active = current === step;
        const passed = finished || (current !== undefined && step < current);
        return (
          <li key={step} aria-current={active ? "step" : undefined}>
            <span
              aria-hidden
              className={`block h-[3px] rounded-full transition-all duration-500 ${
                active
                  ? "w-8 bg-accent"
                  : passed
                    ? "w-5 bg-accent/55"
                    : "w-5 bg-hairline"
              }`}
            />
            <span className="sr-only">
              Step {step} of 3{active ? " (current)" : passed ? " (complete)" : ""}
            </span>
          </li>
        );
      })}
      {error && screen === "directions" ? (
        <li className="sr-only" role="alert">
          {error}
        </li>
      ) : null}
    </ol>
  );
}
