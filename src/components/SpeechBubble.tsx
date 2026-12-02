"use client";

import { useEffect, useState } from "react";
import Avocado from "./Avocado";

/** The mascot's one-liners, matched to its mood on each screen. */
const QUIPS: Record<string, string[]> = {
  curious: [
    "Ooh, what did they say?",
    "Paste it in — I won't peek for long.",
    "New message? I love those.",
  ],
  notes: [
    "What's the goal here?",
    "Say it in your own words.",
    "I'm listening… and taking notes.",
  ],
  idle: [
    "Give me at least two paths.",
    "Brainstorm freely — no wrong answers.",
    "The more options, the better I judge.",
  ],
};

interface SpeechBubbleProps {
  /** Which screen we're on; picks the mood + quip set. */
  screen: "message" | "intention" | "directions";
}

/**
 * The mascot with a comic-style speech bubble. The quip is picked in an effect
 * (never during render) so server and client HTML always agree on hydration,
 * then stays stable across re-renders.
 */
export default function SpeechBubble({ screen }: SpeechBubbleProps) {
  const mood = screen === "message" ? "curious" : screen === "intention" ? "notes" : "idle";
  const [quip, setQuip] = useState(QUIPS[mood][0]);

  useEffect(() => {
    const lines = QUIPS[mood] ?? QUIPS.idle;
    setQuip(lines[Math.floor(Math.random() * lines.length)]);
  }, [mood]);

  return (
    <div className="mb-4 flex items-end justify-center gap-1">
      <Avocado mood={mood} size={92} className={mood === "curious" ? "avocado-curious" : "avocado-idle"} />
      <div className="wiggle-in relative mb-6 max-w-[220px]">
        <div className="sticker-chip !rounded-2xl px-3.5 py-2 text-[12.5px] font-medium leading-snug text-ink">
          {quip}
        </div>
        {/* Bubble tail pointing at the avocado. */}
        <span
          aria-hidden
          className="absolute -left-1.5 bottom-3 h-3 w-3 rotate-45 border-b-[1.5px] border-l-[1.5px] border-hairline-strong bg-surface"
        />
      </div>
    </div>
  );
}
