# Jevocado on here.now

Jevocado is a static site that calls Jev (TypeSafe System One) through
**here.now's proxy**. No server of its own — the key lives in your here.now
account, never in the site.

## One-time setup: the secret variable

In the signed-in here.now dashboard, open **Variables** and create:

- **Name:** `TYPESAFE_API_KEY`
- **Value:** your TypeSafe API key
- **allowedUpstreams:** `api.typesafe.ai` (optional but recommended)

Or with the API:

```sh
curl -sS -X PUT https://here.now/api/v1/me/variables/TYPESAFE_API_KEY \
  -H "Authorization: Bearer <YOUR_HERENOW_API_KEY>" \
  -H "Content-Type: application/json" \
  -d '{"value":"<YOUR_TYPESAFE_API_KEY>","allowedUpstreams":["api.typesafe.ai"]}'
```

The variable resolves server-side when the proxy runs; its value is never
returned by the API or sent to visitors.

## Publishing

1. Extract this archive, **keeping the hidden `.herenow/` folder** — it holds
   `.herenow/proxy.json`, the manifest that maps the site's `/ask` route to
   `https://api.typesafe.ai/v1/systemone` and injects
   `Authorization: Bearer ${TYPESAFE_API_KEY}`.
2. Publish as an **authenticated (owned) site** — here.now proxy routes are
   disabled for anonymous sites. This only affects publishing; public visitors
   still see the site normally.
3. Publish the folder contents with `index.html` at the site root. The export
   is a plain static bundle: `index.html`, `_next/`, `404.html`, plus the
   hidden `.herenow/` folder.
4. If you publish with the API, check the finalize response's `warnings` array
   to confirm the proxy manifest was accepted.

Keep `.herenow/proxy.json` in every future version you publish, or `/ask`
disappears and evaluations will fail with a friendly "proxy isn't active"
error.

## How it works

```
Browser ──POST /ask──▶ here.now proxy ──Bearer ${TYPESAFE_API_KEY}──▶ api.typesafe.ai/v1/systemone
        ◀── JSON ───────────────┘
```

The request/response mapping (prompt construction, choice→direction matching,
probability handling) all happens in the browser bundle
(`src/lib/jev/evaluation.ts`); the proxy is a dumb authenticated forwarder.

The manifest rate-limits the proxy to **20 requests/hour per IP**.

## Public-site note

The TypeSafe key is never sent to visitors. However, a public page lets any
visitor call `/ask`, which uses your TypeSafe account. The rate limit curbs
casual overuse but is not access control — use here.now's password/restricted
site access if only selected people should use it.

## Local development

```sh
npm install
cp .env.example .env.local   # add your TYPESAFE_API_KEY
npm run dev                  # next dev + scripts/dev-proxy.mjs (the local /ask)
```

The dev proxy reads the key from `.env.local` and serves the same `/ask`
endpoint on port 3001; the dev script points the app's `NEXT_PUBLIC_ASK_URL`
at it (set inline in `package.json`, never in `.env.local`, so it can't leak
into a production build).

## Production build

```sh
npm run build   # emits the static site into out/
```
