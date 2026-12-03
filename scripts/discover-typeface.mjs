#!/usr/bin/env node
/**
 * Discover your Typeface accountId / projectId / workspaceId.
 *
 *   node scripts/discover-typeface.mjs
 *
 * Reads credentials from the environment only (TYPEFACE_APPLICATION_ID,
 * TYPEFACE_APPLICATION_SECRET, TYPEFACE_TENANT_ID, optional TYPEFACE_BEARER_TOKEN,
 * optional TYPEFACE_API_BASE) — from the shell or a gitignored `.env.local`.
 *
 * Flow:
 *   1. POST /oauth2/token            → bearer token (unless BEARER_TOKEN set)
 *   2. GET  /identity-service/discover → user, orgs
 *   3. GET  /orgs/{orgId}/accounts   → teams (accountId)
 *   4. GET  /workspace-service/accounts/{accountId}/projects → projects (projectId)
 *
 * Then put the printed IDs in `.env.local`.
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

loadEnvFile();

// Like dev-proxy.mjs: a value that still reads as a placeholder counts as unset,
// so a copied .env.example can never be sent to Typeface as a credential.
const env = (name) => {
  const value = (process.env[name] || "").trim();
  return /^YOUR_|^PASTE-/i.test(value) ? "" : value;
};
const tenantId = env("TYPEFACE_TENANT_ID");
const applicationId = env("TYPEFACE_APPLICATION_ID");
const applicationSecret = env("TYPEFACE_APPLICATION_SECRET");
const bearerToken = env("TYPEFACE_BEARER_TOKEN");
const apiBase = env("TYPEFACE_API_BASE") || "https://api-us.typeface.ai";

if (!bearerToken && (!tenantId || !applicationId || !applicationSecret)) {
  console.error(
    "Missing credentials. Set TYPEFACE_TENANT_ID, TYPEFACE_APPLICATION_ID and\n" +
      "TYPEFACE_APPLICATION_SECRET in .env.local (see .env.example).",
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

console.log("\nNext: put TYPEFACE_ACCOUNT_ID, TYPEFACE_PROJECT_ID and TYPEFACE_WORKSPACE_ID");
console.log("in .env.local, then run `npm run dev`.");
