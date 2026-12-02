/**
 * Jev (TypeSafe System One) — request/response contracts and evaluation logic.
 *
 * Verified live response shape:
 * {
 *   "model": "jev-1.13.0",
 *   "answers": {
 *     "q1": {
 *       "type": "choice",
 *       "choice": "3. Say I might be able to come.",
 *       "confidence": 0.4,
 *       "probabilities": { "3. Say I might be able to come.": 0.54, "2. Ask who else…": 0.44, … }
 *     }
 *   },
 *   "usage": { "input_tokens": 418, "output_tokens": 84 }
 * }
 *
 * `confidence` (how sure Jev is in its pick) and `probabilities` (the full
 * distribution over the directions, summing to 1) are distinct signals and are
 * both surfaced so the UI can show its work rather than assert a verdict.
 */
import { z } from "zod";

const answerSchema = z.object({
  type: z.string().optional(),
  choice: z.string().optional(),
  confidence: z.number().optional(),
  probabilities: z.record(z.string(), z.number()).optional(),
});

const systemOneResponseSchema = z.object({
  model: z.string().optional(),
  answers: z.record(z.string(), answerSchema),
});

export type SystemOneResponse = z.infer<typeof systemOneResponseSchema>;

const scoreSchema = z.number().min(0).max(1);

export const evaluationSchema = z.object({
  bestFit: z.object({
    direction: z.string().min(1),
    /** Jev's share of the probability distribution for this direction. */
    score: scoreSchema.default(0),
    /** Static UI copy — Jev does not generate reasons. */
    note: z.string(),
  }),
  /** Every other direction, ranked by score (highest first). */
  others: z
    .array(z.object({ direction: z.string().min(1), score: scoreSchema.default(0) }))
    .default([]),
  /** Jev's self-reported certainty in the pick, or null when it didn't send one. */
  confidence: scoreSchema.nullable().default(null),
  contextAware: z.boolean().default(false),
});

export type Evaluation = z.infer<typeof evaluationSchema>;

export interface EvaluateInput {
  incomingMessage: string;
  intention: string;
  directions: string[];
  fullConversation?: string;
}

/** Punctuation/case-insensitive comparison key. */
function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

/** Strip a "3. " / "3)" ordinal prefix Jev prepends to its choice. */
function stripOrdinal(text: string): string {
  return text.replace(/^\s*\d+\s*[.)]\s*/, "").trim();
}

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(1, Math.max(0, value));
}

/**
 * Index of the user-authored direction that Jev's text refers to, or -1.
 * Jev echoes our own wording, so exact matching is the norm; the substring
 * pass is a fallback for small rewordings.
 */
function matchDirection(directions: string[], raw: string): number {
  const key = normalize(stripOrdinal(raw));
  if (!key) return -1;

  const exact = directions.findIndex((direction) => normalize(direction) === key);
  if (exact !== -1) return exact;

  return directions.findIndex((direction) => {
    const candidate = normalize(direction);
    return candidate.includes(key) || key.includes(candidate);
  });
}

export class EvaluationParseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "EvaluationParseError";
  }
}

/** Build the System One request body for one choice question. */
export function buildRequest(input: EvaluateInput) {
  const state = input.fullConversation
    ? `${input.incomingMessage}\n\nFull conversation so far:\n${input.fullConversation}`
    : input.incomingMessage;

  const criteria: Record<string, string> = {};
  input.directions.forEach((direction, index) => {
    criteria[`${index + 1}. ${direction}`] = direction;
  });

  return {
    state,
    questions: {
      q1: {
        type: "choice",
        instructions: `The user wrote this message and wants to reply. The user's intention: "${input.intention}". Which reply direction fits this intention best?`,
        criteria,
      },
    },
    model: "jev-latest",
  };
}

/**
 * Map Jev's answer onto the user's own direction text. The UI always shows
 * exactly what the user typed, matched case/punctuation-insensitively.
 */
export function buildEvaluation(response: SystemOneResponse, input: EvaluateInput): Evaluation {
  const answer = response.answers["q1"];
  if (!answer?.choice) {
    throw new EvaluationParseError("Jevocado returned no choice.");
  }

  const chosenIndex = matchDirection(input.directions, answer.choice);
  if (chosenIndex === -1) {
    throw new EvaluationParseError(
      `Jevocado's choice ("${stripOrdinal(answer.choice)}") didn't match any of your directions.`
    );
  }

  // Jev keys probabilities by the ordinaled criteria labels we sent.
  const scoreByIndex = new Map<number, number>();
  for (const [label, probability] of Object.entries(answer.probabilities ?? {})) {
    const index = matchDirection(input.directions, label);
    if (index !== -1) {
      scoreByIndex.set(index, clamp01(probability));
    }
  }
  const hasScores = scoreByIndex.size > 0;
  const scoreAt = (index: number) => scoreByIndex.get(index) ?? 0;

  const chosen = input.directions[chosenIndex];
  const chosenScore = scoreAt(chosenIndex);

  const others = input.directions
    .map((direction, index) => ({ direction, index, score: scoreAt(index) }))
    .filter(({ index }) => index !== chosenIndex)
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .map(({ direction, score }) => ({ direction, score }));

  // An honest note: only claim a clear winner when the numbers show one.
  const runnerUp = others[0];
  const note = !hasScores
    ? "The closest match to your stated intention."
    : !runnerUp || chosenScore - runnerUp.score >= 0.25
      ? "The strongest match to what you said you want."
      : `A close call with “${runnerUp.direction}” — Jevocado leans this way, but either could work.`;

  return evaluationSchema.parse({
    bestFit: { direction: chosen, score: chosenScore, note },
    others,
    confidence: typeof answer.confidence === "number" ? clamp01(answer.confidence) : null,
    contextAware: Boolean(input.fullConversation?.trim()),
  });
}
