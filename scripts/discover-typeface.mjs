#!/usr/bin/env node
/**
 * Discover your Typeface accountId / projectId / workspaceId.
 *
 *   node scripts/discover-typeface.mjs
 *
 * Reads credentials from env (TYPEFACE_APPLICATION_ID, TYPEFACE_APPLICATION_SECRET,
 * TYPEFACE_TENANT_ID, optional TYPEFACE_BEARER_TOKEN, optional TYPEFACE_API_BASE),
 * or from src/lib/typeface/config.ts if you hardcoded them there (parsed naively).
 *
 * Flow:
 *   1. POST /oauth2/token            → bearer token (unless BEARER_TOKEN set)
 *   2. GET  /identity-service/discover → user, orgs
 *   3. GET  /orgs/{orgId}/accounts   → teams (accountId)
 *   4. GET  /workspace-service/accounts/{accountId}/projects → projects (projectId)
 *
 * Then paste the printed IDs into src/lib/typeface/config.ts or .env.local.
 */
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));

function loadEnvFile() {
  try {
    const raw = readFileSync(resolve(__dirname, "..", ".env.local"), "utf8");
    for (const line of raw.split("\n")) {
      const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (match && !process.env[match[1]]) {
        process.env[match[1]] = match[2].replace(/^["']|["']$/g, "");
      }
    }
  } catch {
    /* no .env.local — fine */
  }
}

function loadHardcoded() {
  // Naive parse of config.ts so hardcoding credentials there also works.
  try {
    const raw = readFileSync(resolve(__dirname, "..", "src/lib/typeface/config.ts"), "utf8");
    const grab = (key) => {
      const m = raw.match(new RegExp(`${key}:\\s*"([^"]*)"`));
      return m ? m[1] : "";
    };
    return {
      tenantId: grab("tenantId"),
      applicationId: grab("applicationId"),
      applicationSecret: grab("applicationSecret"),
      bearerToken: grab("bearerToken"),
    };
  } catch {
    return {};
  }
}

loadEnvFile();
const hardcoded = loadHardcoded();

const env = (name) => (process.env[name] || "").trim();
const tenantId = env("TYPEFACE_TENANT_ID") || hardcoded.tenantId;
const applicationId = env("TYPEFACE_APPLICATION_ID") || hardcoded.applicationId;
const applicationSecret = env("TYPEFACE_APPLICATION_SECRET") || hardcoded.applicationSecret;
const bearerToken = env("TYPEFACE_BEARER_TOKEN") || hardcoded.bearerToken;
const apiBase = env("TYPEFACE_API_BASE") || "https://api-us.typeface.ai";

if (!bearerToken && (!tenantId || !applicationId || !applicationSecret)) {
  console.error(
    "Missing credentials. Set TYPEFACE_TENANT_ID, TYPEFACE_APPLICATION_ID and\n" +
      "TYPEFACE_APPLICATION_SECRET in .env.local (see .env.example), or hardcode them\n" +
      "in src/lib/typeface/config.ts."
  );
  process.exit(1);
}

async function getToken() {
  if (bearerToken) return bearerToken;
  const body = new URLSearchParams({
    grant_type: "client_credentials",
    applicationId,
    applicationSecret,
    tenantId,
  });
  const res = await fetch(`${apiBase}/oauth2/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  if (!res.ok) {
    console.error(`Token request failed: HTTP ${res.status}\n${(await res.text()).slice(0, 500)}`);
    process.exit(1);
  }
  const data = await res.json();
  console.log(`✓ Got access token (expires in ${data.expires_in ?? "?"}s)`);
  return data.access_token;
}

async function api(token, path) {
  const res = await fetch(`${apiBase}${path}`, {
    headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
  });
  if (!res.ok) {
    console.error(`GET ${path} failed: HTTP ${res.status}\n${(await res.text()).slice(0, 500)}`);
    process.exit(1);
  }
  return res.json();
}

const token = await getToken();

console.log("\n— Identity —");
const identity = await api(token, "/identity-service/discover");
const user = identity.user ?? {};
console.log(`  user: ${user.name ?? "?"} <${user.email ?? "?"}>`);

const orgs = user.userOrgs ?? [];
if (orgs.length === 0) {
  console.error("  No orgs visible to this application. Check the app's team access in Typeface.");
  process.exit(1);
}

for (const org of orgs) {
  console.log(`\n— Org: ${org.name ?? org.orgId} —`);

  const accountsRes = await api(token, `/orgs/${org.orgId}/accounts`);
  const accounts = accountsRes.accounts ?? [];
  if (accounts.length === 0) {
    console.log("  (no teams)");
    continue;
  }

  for (const account of accounts) {
    console.log(`  Team: ${account.displayName}`);
    console.log(`    TYPEFACE_ACCOUNT_ID=${account.accountId}`);

    try {
      const projectsRes = await api(
        token,
        `/workspace-service/accounts/${account.accountId}/projects?workspaceSubType=DEFAULT`
      );
      const projects = projectsRes.projects ?? [];
      if (projects.length === 0) {
        console.log("    (no DEFAULT projects — create one in the Typeface dashboard)");
        continue;
      }
      for (const project of projects.slice(0, 10)) {
        const id = project.id?.id ?? project.id ?? project.workspaceId?.id;
        console.log(`    Project: ${project.name}`);
        console.log(`      TYPEFACE_PROJECT_ID=${id}`);
        console.log(`      TYPEFACE_WORKSPACE_ID=${id}`);
      }
    } catch (error) {
      console.log(`    (project listing failed: ${error.message})`);
    }
  }
}

console.log("\nNext: paste TYPEFACE_ACCOUNT_ID, TYPEFACE_PROJECT_ID, TYPEFACE_WORKSPACE_ID into");
console.log("src/lib/typeface/config.ts (or .env.local), then run `npm run dev`.");
