import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

test("Supabase schema and migration move recovery tokens out of public.reports with strict grants and RLS", () => {
  const schema = fs.readFileSync(
    path.resolve(process.cwd(), "supabase/schema.sql"),
    "utf8"
  );
  const migration = fs.readFileSync(
    path.resolve(
      process.cwd(),
      "supabase/migrations/20261210_move_recovery_tokens.sql"
    ),
    "utf8"
  );

  // public.reports table definition must NOT contain recovery_token
  const reportsTableBlock = schema.match(
    /create table if not exists public\.reports\s*\(([\s\S]*?)\);/i
  );
  assert.ok(reportsTableBlock, "public.reports table definition must exist");
  assert.equal(
    reportsTableBlock[1].includes("recovery_token"),
    false,
    "public.reports must not store recovery_token"
  );

  // Migration must drop recovery_token from public.reports
  assert.ok(
    migration.includes("alter table public.reports drop column if exists recovery_token")
  );

  for (const table of [
    "public.protected_items",
    "public.reports",
    "public.report_recovery_tokens",
    "public.report_secrets",
    "public.conversations",
    "public.messages",
  ]) {
    assert.ok(
      schema.includes(`alter table ${table} enable row level security`),
      `Expected RLS enabled on ${table}`
    );
  }

  // Private tables must have explicit REVOKE ALL from public, anon, authenticated and zero policies
  for (const sql of [schema, migration]) {
    assert.ok(
      sql.includes(
        "revoke all on table public.report_recovery_tokens from public, anon, authenticated"
      )
    );
    assert.ok(
      sql.includes(
        "revoke all on table public.report_secrets from public, anon, authenticated"
      )
    );
    assert.ok(
      sql.includes("revoke all on table public.protected_items from public, anon")
    );
    assert.ok(
      sql.includes("grant all on table public.reports to service_role")
    );
    assert.ok(
      sql.includes("grant all on table public.report_recovery_tokens to service_role")
    );
    assert.ok(
      sql.includes("grant all on table public.report_secrets to service_role")
    );
  }

  assert.equal(
    /create policy[^;]*?on public\.report_secrets/i.test(schema),
    false
  );
  assert.equal(
    /create policy[^;]*?on public\.report_recovery_tokens/i.test(schema),
    false
  );

  // Conversations & messages must restrict access to owner_id or finder_id
  assert.ok(
    schema.includes("auth.uid() = owner_id or auth.uid() = finder_id")
  );
  assert.ok(schema.includes("auth.uid() <> owner_id"));
});

test("Messaging and report/tag token routes enforce authentication and ownership checks", () => {
  const convRoute = fs.readFileSync(
    path.resolve(process.cwd(), "src/app/api/conversations/route.js"),
    "utf8"
  );
  const msgRoute = fs.readFileSync(
    path.resolve(
      process.cwd(),
      "src/app/api/conversations/[id]/messages/route.js"
    ),
    "utf8"
  );
  const reportTokenRoute = fs.readFileSync(
    path.resolve(process.cwd(), "src/app/api/reports/[id]/token/route.js"),
    "utf8"
  );
  const reportRotate = fs.readFileSync(
    path.resolve(
      process.cwd(),
      "src/app/api/reports/[id]/rotate-token/route.js"
    ),
    "utf8"
  );
  const tagRotate = fs.readFileSync(
    path.resolve(
      process.cwd(),
      "src/app/api/tags/[id]/rotate-token/route.js"
    ),
    "utf8"
  );

  for (const [name, src] of [
    ["conversations", convRoute],
    ["messages", msgRoute],
    ["reportToken", reportTokenRoute],
    ["reportRotate", reportRotate],
    ["tagRotate", tagRotate],
  ]) {
    assert.ok(src.includes("auth.getUser"), `${name} must verify session`);
    assert.ok(src.includes("401"), `${name} must return 401 when unauthenticated`);
  }

  assert.ok(reportTokenRoute.includes('.eq("owner_id", user.id)'));
  assert.ok(reportRotate.includes('.eq("owner_id", user.id)'));
  assert.ok(tagRotate.includes('.eq("owner_id", user.id)'));
  assert.ok(convRoute.includes("ownerId === user.id"));
});
