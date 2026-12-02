"use client";

export type Mood =
  | "idle"
  | "curious"
  | "notes"
  | "thinking"
  | "delighted"
  | "skeptical";

interface AvocadoProps {
  mood?: Mood;
  /** Pixel size of the square the avocado occupies. */
  size?: number;
  className?: string;
}

const SKIN = "var(--avocado-skin, #2c5f3f)";
const SKIN_DARK = "var(--avocado-skin-deep, #1e4530)";
const FLESH = "var(--avocado-flesh, #d3e5b1)";
const PIT = "var(--avocado-pit, #8a5a33)";
const PIT_LIGHT = "var(--avocado-pit-light, #b07c4a)";
const INK = "#241c15";
const CHEEK = "var(--confetti-pink, #e89bb0)";

/** The whole body: one smooth pear path, narrow neck into a chunky bottom. */
const BODY_PATH = `
  M50 11
  C61 11 68.5 20.5 68.5 34.5
  C68.5 47 78.5 55.5 78.5 66.5
  C78.5 80.5 65.5 88.5 50 88.5
  C34.5 88.5 21.5 80.5 21.5 66.5
  C21.5 55.5 31.5 47 31.5 34.5
  C31.5 20.5 39 11 50 11
  Z
`;

/** Round eyes with a white shine speck; blinks as one unit. */
function Eyes({ cy = 45.5, offset = 0 }: { cy?: number; offset?: number }) {
  return (
    <>
      {(
        [
          [41.5 + offset, cy],
          [58.5 + offset, cy],
        ] as const
      ).map(([cx, cy]) => (
        <g key={cx} className="face-blink">
          <circle cx={cx} cy={cy} r="3.2" fill={INK} />
          <circle cx={cx - 1.1} cy={cy - 1.2} r="1.05" fill="#ffffff" opacity="0.9" />
        </g>
      ))}
    </>
  );
}

function Cheeks({ opacity = 0.55 }: { opacity?: number }) {
  return (
    <>
      <ellipse cx="35" cy="52" rx="4.2" ry="2.7" fill={CHEEK} opacity={opacity} />
      <ellipse cx="65" cy="52" rx="4.2" ry="2.7" fill={CHEEK} opacity={opacity} />
    </>
  );
}

/** Down-at-the-sides nubs; drawn behind the body so they poke out like arms. */
function ArmsDown() {
  return (
    <>
      <path d="M25 60 Q20.5 64 21.5 68.5" stroke={SKIN} strokeWidth="5.5" strokeLinecap="round" fill="none" />
      <path d="M75 60 Q79.5 64 78.5 68.5" stroke={SKIN} strokeWidth="5.5" strokeLinecap="round" fill="none" />
    </>
  );
}

/**
 * A little avocado guy who sits on every screen and reacts to what you're
 * doing. Pure SVG + CSS animation, no dependencies. The mood is a choreography
 * preset: each one pairs a face with body language (arms, brows, mouth) and an
 * entrance/loop animation.
 */
export default function Avocado({ mood = "idle", size = 96, className = "" }: AvocadoProps) {
  const idle = mood === "idle" || mood === "curious" || mood === "notes" || mood === "skeptical";

  return (
    <div
      aria-hidden
      className={`relative select-none ${className}`}
      style={{ width: size, height: size }}
    >
      {/* Ground shadow: squashes with the bounce so the jump reads as weight. */}
      <span
        className={`absolute left-1/2 -translate-x-1/2 rounded-full bg-black/10 dark:bg-black/30 ${
          mood === "delighted" || mood === "thinking" ? "pit-shadow-lifted" : "pit-shadow"
        }`}
      />

      <svg
        viewBox="0 0 100 100"
        width={size}
        height={size}
        className={
          mood === "thinking"
            ? "avocado-think"
            : mood === "delighted"
              ? "avocado-hop"
              : idle
                ? "avocado-idle"
                : ""
        }
      >
        {/* Feet tuck under the body; two proud little nubs. */}
        <ellipse cx="40.5" cy="87" rx="5" ry="3.2" fill={SKIN_DARK} opacity="0.9" />
        <ellipse cx="59.5" cy="87" rx="5" ry="3.2" fill={SKIN_DARK} opacity="0.9" />

        {/* Arms: position is body language, so it changes with the mood. */}
        {mood === "delighted" ? (
          <>
            {/* Both arms thrown up, hooray. */}
            <path d="M28 57 Q16.5 52 14 42" stroke={SKIN} strokeWidth="5.5" strokeLinecap="round" fill="none" />
            <path d="M72 57 Q83.5 52 86 42" stroke={SKIN} strokeWidth="5.5" strokeLinecap="round" fill="none" />
          </>
        ) : mood === "thinking" ? (
          <>
            <ArmsDown />
            {/* One arm raised beside the head, mid-scratch. */}
            <path d="M72 60 Q88 54 86.5 38.5" stroke={SKIN} strokeWidth="5.5" strokeLinecap="round" fill="none" />
          </>
        ) : (
          <ArmsDown />
        )}

        {/* Body: pear silhouette + inner flesh. */}
        <path d={BODY_PATH} fill={SKIN} />
        <path
          d={BODY_PATH}
          fill={FLESH}
          transform="translate(50 49.75) scale(0.86) translate(-50 -49.75)"
        />
        {/* Glossy sheen on the neck. */}
        <ellipse
          cx="40"
          cy="28"
          rx="2.8"
          ry="7"
          transform="rotate(-16 40 28)"
          fill="#ffffff"
          opacity="0.28"
        />

        {/* The pit peeks out as a round tummy. */}
        <circle cx="50" cy="69.5" r="13" fill={PIT} />
        <circle cx="46" cy="65.5" r="4" fill={PIT_LIGHT} opacity="0.75" />

        {/* Face. Position/shape is mood-driven. */}
        {mood === "delighted" ? (
          <>
            {/* Closed happy eyes: ∪ shapes. */}
            <path d="M38.5 46 Q41.5 42.5 44.5 46" stroke={INK} strokeWidth="2.4" strokeLinecap="round" fill="none" />
            <path d="M55.5 46 Q58.5 42.5 61.5 46" stroke={INK} strokeWidth="2.4" strokeLinecap="round" fill="none" />
            <Cheeks opacity={0.75} />
            {/* Big open crescent grin. */}
            <path d="M42.5 51 Q50 61 57.5 51 Q50 54.8 42.5 51 Z" fill={INK} />
          </>
        ) : mood === "thinking" ? (
          <>
            {/* Brows up, eyes glancing up-right. */}
            <path d="M38 38 Q42 35.6 46 37.4" stroke={INK} strokeWidth="1.9" strokeLinecap="round" fill="none" />
            <path d="M54 37.4 Q58 35.6 62 38" stroke={INK} strokeWidth="1.9" strokeLinecap="round" fill="none" />
            <Eyes cy={43.5} />
            <Cheeks opacity={0.35} />
            <path d="M47.5 52.8 Q50.5 51.2 53 53" stroke={INK} strokeWidth="2" strokeLinecap="round" fill="none" />
          </>
        ) : mood === "skeptical" ? (
          <>
            {/* One brow up, one flat; half-lidded stare. */}
            <path d="M54 38 Q57.5 35.8 61 37.6" stroke={INK} strokeWidth="1.9" strokeLinecap="round" fill="none" />
            <path d="M38.5 39.8 Q42 39 45.5 39.6" stroke={INK} strokeWidth="1.9" strokeLinecap="round" fill="none" />
            <g className="face-blink">
              <circle cx="42" cy="46.5" r="2.7" fill={INK} />
              <circle cx="58" cy="46.5" r="2.7" fill={INK} />
            </g>
            <path d="M38.5 44.4 L45.5 44.4" stroke={INK} strokeWidth="2.3" strokeLinecap="round" />
            <path d="M54.5 44.4 L61.5 44.4" stroke={INK} strokeWidth="2.3" strokeLinecap="round" />
            <Cheeks opacity={0.3} />
            {/* Flat, unimpressed mouth. */}
            <path d="M46 53.4 L54 53.4" stroke={INK} strokeWidth="2.1" strokeLinecap="round" />
          </>
        ) : mood === "notes" ? (
          <>
            <Eyes />
            <Cheeks />
            {/* A little working-it-out smile. */}
            <path d="M46 51.6 Q50 55.4 54 51.6" stroke={INK} strokeWidth="2.2" strokeLinecap="round" fill="none" />
          </>
        ) : (
          // idle & curious: round shiny eyes, tiny smile. Curious tilts via CSS.
          <>
            <Eyes />
            <Cheeks />
            <path d="M46.5 51.5 Q50 54.5 53.5 51.5" stroke={INK} strokeWidth="2.2" strokeLinecap="round" fill="none" />
          </>
        )}

        {/* Stem + leaf, drawn last so the leaf can wiggle over everything. */}
        <path
          d="M50 11 Q50 7.5 52.5 5"
          stroke={SKIN_DARK}
          strokeWidth="3"
          strokeLinecap="round"
          fill="none"
        />
        <g
          className={mood === "delighted" ? "leaf-wiggle" : ""}
          style={{ transformOrigin: "52.5px 5px" }}
        >
          <path d="M52.5 5 Q58 0.5 63 4 Q58 8.5 52.5 5 Z" fill={SKIN_DARK} />
          <path d="M53.5 4.6 Q57.5 3.2 61.5 4.2" stroke={PIT_LIGHT} strokeWidth="0.9" strokeLinecap="round" fill="none" opacity="0.6" />
        </g>
      </svg>
    </div>
  );
}
