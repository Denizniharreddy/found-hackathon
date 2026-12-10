import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  const env = { ...process.env };
  if (fs.existsSync(envPath)) {
    for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eqIdx = trimmed.indexOf("=");
      if (eqIdx === -1) continue;
      const key = trimmed.slice(0, eqIdx).trim();
      const val = trimmed.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, "");
      if (key && !(key in env)) {
        env[key] = val;
      }
    }
  }
  return env;
}

const env = loadEnvLocal();
const supabaseUrl = (env.NEXT_PUBLIC_SUPABASE_URL || "").replace(/\/+$/, "");
const publishableKey = env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || "";

test("Anonymous Supabase Data API cannot retrieve recovery tokens via select=* or direct table queries", async (t) => {
  if (!supabaseUrl || !/^https?:\/\//i.test(supabaseUrl) || !publishableKey) {
    t.skip(
      "Live Supabase Data API check skipped: replace placeholder values with your real https://... Supabase URL and publishable key in .env.local first."
    );
    return;
  }

  const headers = {
    apikey: publishableKey,
    Authorization: `Bearer ${publishableKey}`,
  };

  // 1. Query public.reports with select=* and confirm recovery_token is NOT present
  const reportsRes = await fetch(
    `${supabaseUrl}/rest/v1/reports?select=*&limit=20`,
    { headers }
  );
  assert.equal(reportsRes.status, 200);
  const reportsJson = await reportsRes.json();
  assert.ok(Array.isArray(reportsJson));
  for (const row of reportsJson) {
    assert.equal(
      "recovery_token" in row,
      false,
      "public.reports select=* must not expose recovery_token"
    );
  }

  // 2. Explicitly requesting recovery_token on public.reports must fail (column removed)
  const colCheckRes = await fetch(
    `${supabaseUrl}/rest/v1/reports?select=recovery_token&limit=1`,
    { headers }
  );
  assert.equal(
    colCheckRes.ok,
    false,
    "Selecting recovery_token from public.reports must fail"
  );

  // 3. Anonymous queries on private tables must be denied (401 or 403)
  for (const privateTable of [
    "report_recovery_tokens",
    "report_secrets",
    "protected_items",
  ]) {
    const res = await fetch(
      `${supabaseUrl}/rest/v1/${privateTable}?select=*&limit=5`,
      { headers }
    );
    assert.ok(
      res.status === 401 || res.status === 403,
      `Anonymous select=* on ${privateTable} must be denied (got HTTP ${res.status})`
    );
  }
});
