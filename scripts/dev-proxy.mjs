#!/usr/bin/env node
/**
 * Local stand-in for here.now's `/ask` proxy.
 *
 * On here.now, `.herenow/proxy.json` makes the static site's `/ask` route
 * forward to TypeSafe with the account's TYPESAFE_API_KEY variable injected
 * server-side. This script gives `npm run dev` the same endpoint locally so
 * the exported site behaves identically in both places.
 *
 * The key comes from TYPESAFE_API_KEY (env or .env.local). No key is
 * hardcoded anywhere.
 */
import { createServer } from "node:http";
import { readFileSync, existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const API_URL = "https://api.typesafe.ai/v1/systemone";
const PROXY_PORT = Number(process.env.PROXY_PORT || 3001);

function loadEnvFile() {
  const envPath = resolve(__dirname, "..", ".env.local");
  if (!existsSync(envPath)) return;
  for (const line of readFileSync(envPath, "utf8").split("\n")) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (match && !process.env[match[1]]) {
      process.env[match[1]] = match[2].replace(/^["']|["']$/g, "").trim();
    }
  }
}

loadEnvFile();

const RAW_KEY = (process.env.TYPESAFE_API_KEY || "").trim();
// The value shipped in .env.example — treat it as "no key" so an unedited copy
// produces the friendly message rather than a 401 from TypeSafe.
const API_KEY = /^YOUR_|^PASTE-/i.test(RAW_KEY) ? "" : RAW_KEY;
if (!API_KEY) {
  console.error(
    "\n  No TYPESAFE_API_KEY found. Add it to .env.local (see .env.example)\n  — evaluations will fail with a friendly error until then.\n"
  );
}

const FRIENDLY_STATUS = {
  401: "Your API key was not accepted. Check TYPESAFE_API_KEY.",
  402: "Your TypeSafe account is out of credits.",
  403: "This key isn't allowed to use Jevocado.",
  413: "The text is too long for Jevocado to read in one go.",
  429: "Too many requests right now — wait a few seconds and try again.",
  500: "TypeSafe had a problem on their end. Try again.",
  502: "TypeSafe had a problem on their end. Try again.",
  503: "Jevocado is briefly unavailable. Try again in a moment.",
  524: "The request took too long. Try shorter text.",
  529: "Jevocado is busy right now. Try again shortly.",
};

createServer(async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    res.writeHead(204);
    return res.end();
  }

  if (req.method !== "POST" || req.url.split("?")[0] !== "/ask") {
    res.writeHead(404, { "Content-Type": "application/json" });
    return res.end(JSON.stringify({ friendly: "Not found." }));
  }

  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const body = Buffer.concat(chunks);

  if (!API_KEY) {
    res.writeHead(503, { "Content-Type": "application/json" });
    return res.end(
      JSON.stringify({
        friendly:
          "Jevocado isn't connected — set TYPESAFE_API_KEY in .env.local (local) or your here.now Variables (deployed).",
      })
    );
  }

  let upstream;
  try {
    upstream = await fetch(API_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${API_KEY}`,
        "Content-Type": "application/json",
      },
      body: body,
      signal: AbortSignal.timeout(55_000),
    });
  } catch (error) {
    const timedOut = error?.name === "TimeoutError";
    res.writeHead(timedOut ? 524 : 502, { "Content-Type": "application/json" });
    return res.end(
      JSON.stringify({
        friendly: timedOut
          ? "The request took too long. Try shorter text."
          : "Couldn't reach TypeSafe from your computer. Check your internet connection.",
      })
    );
  }

  const data = Buffer.from(await upstream.arrayBuffer());
  res.writeHead(upstream.status, { "Content-Type": "application/json" });
  if (!upstream.ok) {
    // Match here.now's proxy behaviour: pass the status through; add a
    // friendly envelope the UI can show directly.
    return res.end(
      JSON.stringify({ friendly: FRIENDLY_STATUS[upstream.status] ?? `Jevocado returned error ${upstream.status}. Try again.` })
    );
  }
  res.end(data);
}).listen(PROXY_PORT, () => {
  console.log(`  /ask proxy listening on http://localhost:${PROXY_PORT}`);
});
