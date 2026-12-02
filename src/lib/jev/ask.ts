/**
 * Client-side Jev evaluation.
 *
 * On here.now, the site's `/ask` route is a server-side proxy (declared in
 * `.herenow/proxy.json`) that forwards POSTs to TypeSafe System One and
 * injects `Authorization: Bearer ${TYPESAFE_API_KEY}` from the account's
 * private Variables — the key never reaches the browser.
 *
 * Locally, `npm run dev` starts `scripts/dev-proxy.mjs` on port 3001 and
 * points NEXT_PUBLIC_ASK_URL at it (set inline in the dev script only, so it
 * can never leak into the production export).
 */
const ASK_URL = process.env.NEXT_PUBLIC_ASK_URL?.trim() || "/ask";
import { buildRequest, buildEvaluation, EvaluationParseError } from "./evaluation";
import type { Evaluation } from "./evaluation";

/** Friendly text for the failure modes a user can actually cause. */
const FRIENDLY_STATUS: Record<number, string> = {
  401: "The proxy rejected the API key. Check TYPESAFE_API_KEY in your here.now Variables.",
  402: "The TypeSafe account is out of credits.",
  403: "This key isn't allowed to use Jevocado.",
  404: "The /ask proxy route isn't active on this host.",
  413: "The text is too long for Jevocado to read in one go.",
  429: "Too many requests right now — wait a few seconds and try again.",
  500: "TypeSafe had a problem on their end. Try again.",
  502: "TypeSafe had a problem on their end. Try again.",
  503: "Jevocado is briefly unavailable. Try again in a moment.",
  504: "The request took too long. Try shorter text.",
  524: "The request took too long. Try shorter text.",
  529: "Jevocado is busy right now. Try again shortly.",
};

export interface AskInput {
  incomingMessage: string;
  intention: string;
  directions: string[];
  fullConversation?: string;
}

/**
 * Run one evaluation through the /ask proxy.
 * Throws an Error whose message is always safe to show the user.
 */
export async function evaluateViaProxy(input: AskInput): Promise<Evaluation> {
  const body = buildRequest({
    incomingMessage: input.incomingMessage,
    intention: input.intention,
    directions: input.directions,
    fullConversation: input.fullConversation,
  });

  let response: Response;
  try {
    response = await fetch(ASK_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error("Couldn't reach Jevocado. Check your connection and try again.");
  }

  // The proxy returns TypeSafe's JSON as-is on success. Some failure modes
  // answer with a small { friendly, detail } envelope instead (dev proxy,
  // dashboard-level proxy errors), so prefer an explicit friendly message.
  const data = (await response.json().catch(() => null)) as
    | {
        answers?: unknown;
        friendly?: string;
        detail?: { message?: string } | string;
      }
    | null;

  if (!response.ok) {
    const detail =
      typeof data?.detail === "string"
        ? data.detail
        : typeof data?.detail?.message === "string"
          ? data.detail.message
          : "";
    throw new Error(data?.friendly ?? FRIENDLY_STATUS[response.status] ?? detail ?? `Jevocado returned error ${response.status}. Try again.`);
  }

  try {
    return buildEvaluation(data as never, {
      incomingMessage: input.incomingMessage,
      intention: input.intention,
      directions: input.directions,
      fullConversation: input.fullConversation,
    });
  } catch (error) {
    if (error instanceof EvaluationParseError) throw error;
    throw new Error("Jevocado sent back something unexpected. Try again.");
  }
}
