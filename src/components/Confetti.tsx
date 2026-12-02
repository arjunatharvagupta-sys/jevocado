"use client";

import { useMemo } from "react";

/** Palette drawn from the avocado + the existing warm accents. */
const COLORS = [
  "var(--avocado-skin, #2c5f3f)",
  "var(--avocado-flesh, #d3e5b1)",
  "var(--avocado-pit-light, #b07c4a)",
  "var(--confetti-pink, #e89bb0)",
  "var(--confetti-sun, #e8b64c)",
];

interface Piece {
  left: number;
  delay: number;
  duration: number;
  size: number;
  color: string;
  round: boolean;
  drift: number;
}

interface ConfettiProps {
  /** Changing this number (or mounting) triggers a burst. */
  burstKey: number;
  /** How many pieces per burst. */
  count?: number;
}

/**
 * Pure-CSS confetti: absolutely-positioned spans with per-piece randomized
 * keyframe delays and drift, keyed to re-mount per burst.
 */
export default function Confetti({ burstKey, count = 26 }: ConfettiProps) {
  const pieces = useMemo<Piece[]>(() => {
    return Array.from({ length: count }, (_, i) => ({
      left: (i * 97) % 100,
      delay: ((i * 53) % 40) / 100,
      duration: 1.1 + ((i * 31) % 60) / 100,
      size: 6 + ((i * 17) % 7),
      color: COLORS[i % COLORS.length],
      round: i % 3 === 0,
      drift: (((i * 41) % 120) - 60),
    }));
  }, [count]);

  return (
    <div
      aria-hidden
      key={burstKey}
      className="pointer-events-none absolute inset-0 z-20 overflow-hidden"
    >
      {pieces.map((piece, index) => (
        <span
          key={index}
          className="confetti-piece"
          style={{
            left: `${piece.left}%`,
            width: piece.size,
            height: piece.round ? piece.size : piece.size * 0.5,
            background: piece.color,
            borderRadius: piece.round ? "50%" : "1px",
            animationDelay: `${piece.delay}s`,
            animationDuration: `${piece.duration}s`,
            ["--drift" as string]: `${piece.drift}px`,
          }}
        />
      ))}
    </div>
  );
}
