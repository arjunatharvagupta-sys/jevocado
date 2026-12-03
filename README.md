# Jevocado

> You know what you want to say. You just don't know how to say it.

Paste the conversation, say what you're going for — *warm but not eager*, *firm without being rude*, *short* — and Jevocado picks the reply that fits.

Built on [Jev](https://docs.typesafe.ai) (TypeSafe AI's System One) with Next.js, as a static site.

## The problem it solves

Texting has a tone problem. You can write five perfectly reasonable replies and still not know which one lands wrong. Jevocado makes the choice explicit: you give it the message you received, the directions you're considering, and it scores them against your intent — then commits to one, with the reasoning in plain words.

## How it works

1. **You paste the context** — the message or thread you're replying to, plus anything that matters (who it is, what happened before).
2. **You write your directions** — two or more candidate replies, or the intentions behind them.
3. **Jevocado evaluates** — one `POST /v1/systemone` call asks a set of structured questions about every candidate at once: which one best fits, how well each matches the intent, whether any of them misreads the tone.
4. **You get a verdict** — the recommended reply, why it won, and what the others got wrong.

The model never writes your message. It chooses between yours, so the words stay in your voice.

## Run it locally

```bash
npm install
cp .env.example .env.local        # add TYPESAFE_API_KEY
npm run dev                       # Next dev server + the local /ask proxy
```

`npm run dev` starts two things: the Next dev server, and `scripts/dev-proxy.mjs` on port 3001, which serves the same `/ask` endpoint the production site uses. The app points `NEXT_PUBLIC_ASK_URL` at it inline in `package.json` — deliberately not in `.env.local`, so a dev URL can't leak into a production build.

```bash
npm run build        # static export → out/
npm test             # (if configured) typecheck + unit tests
npm run typecheck    # tsc --noEmit
```

## How the key is handled

The browser never sees the key. It always POSTs to a **relative `/ask` route**:

| Environment | What serves `/ask` | Where the key lives |
|---|---|---|
| Local dev | `scripts/dev-proxy.mjs` | `.env.local` (gitignored) |
| here.now | the platform proxy, configured by `.herenow/proxy.json` | here.now **Variables**, injected server-side |

```
Browser ──POST /ask──▶ here.now proxy ──Bearer ${TYPESAFE_API_KEY}──▶ api.typesafe.ai/v1/systemone
        ◀── JSON ───────────────┘
```

The prompt construction, choice matching and probability handling all happen in the browser bundle (`src/lib/jev/evaluation.ts`). The proxy is a dumb authenticated forwarder.

## Deploying to here.now

1. `npm run build` → `out/` (a static export: `index.html`, `_next/`, `404.html`).
2. In the here.now dashboard, open **Variables** and create `TYPESAFE_API_KEY` with your TypeSafe key, and optionally `allowedUpstreams: ["api.typesafe.ai"]`.
3. Publish as an **authenticated (owned)** site — here.now disables proxy routes on anonymous sites. Visitors still see the site normally.
4. **Keep the hidden `.herenow/` folder** in every version you publish. It holds `proxy.json`, the manifest that maps `/ask` to the API and injects the auth header. Lose it and `/ask` disappears.

Or create the variable over the API:

```sh
curl -sS -X PUT https://here.now/api/v1/me/variables/TYPESAFE_API_KEY \
  -H "Authorization: Bearer <YOUR_HERENOW_API_KEY>" \
  -H "Content-Type: application/json" \
  -d '{"value":"<YOUR_TYPESAFE_API_KEY>","allowedUpstreams":["api.typesafe.ai"]}'
```

The manifest rate-limits the proxy to **20 requests per hour per IP**.

### A note on public sites

The key is never sent to visitors, but a public page lets anyone call `/ask` and spend your TypeSafe credits. The rate limit curbs casual overuse; it is not access control. Use here.now's password or restricted-site access if only certain people should use it.

## Project structure

```
src/
  app/                 Next app shell, layout, global styles
  components/          AssistApp (the flow), ContextPanel, DirectionsEditor,
                       ResultPanel, ThinkingScreen, Avocado, Confetti, SpeechBubble
  lib/jev/ask.ts       the single POST to /ask, typed with zod
  lib/jev/evaluation.ts  question construction + scoring
scripts/
  dev-proxy.mjs        the local /ask forwarder
  discover-typeface.mjs  type exploration helper
```

State lives in one place — `AssistApp` owns the context and directions, and every panel is a pure view of it. That keeps the whole flow resumable and makes the "try another direction" loop cheap: adding a candidate re-evaluates without re-entering anything.

## Notes

- Static export only — no server components at runtime, no API routes in the Next app. The host provides the one dynamic route.
- `zod` validates every response shape, so a schema drift upstream shows up as a clear error instead of a blank panel.
- The visual language is deliberately soft: an avocado mascot, a speech bubble, confetti when a direction wins. The tone is the product.

## License

Personal project. Jev / System One is a TypeSafe AI product; this is an independent client.
