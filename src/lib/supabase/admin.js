import crypto from "node:crypto";
import { createClient } from "@supabase/supabase-js";

function getSupabaseUrl() {
  return process.env.NEXT_PUBLIC_SUPABASE_URL || "";
}

function getPublishableKey() {
  return process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || "";
}

function getSecretKey() {
  return process.env.SUPABASE_SECRET_KEY || "";
}

/**
 * True when URL, publishable key, and server secret key are all set.
 * Never exposes the secret key to browser code.
 */
export function isSupabaseServerConfigured() {
  const url = getSupabaseUrl();
  return Boolean(
    /^https?:\/\//i.test(url) && getPublishableKey() && getSecretKey()
  );
}

/**
 * Server-only Supabase client with privileges to read/write private tables
 * and look up recovery tokens without exposing owner_id to the client.
 * Must only be imported inside Next.js API Route Handlers or Server Components.
 */
export function createAdminClient() {
  if (!isSupabaseServerConfigured()) {
    return null;
  }

  return createClient(getSupabaseUrl(), getSecretKey(), {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

/**
 * Hashes a normalized verification answer salted with the report ID.
 */
export function hashVerificationAnswer(reportId, rawAnswer) {
  const normalized = String(rawAnswer || "").trim().toLowerCase();
  return crypto
    .createHash("sha256")
    .update(`${reportId}:${normalized}`)
    .digest("hex");
}

/**
 * Constant-time comparison of two SHA-256 hex digests.
 */
export function verifyAnswerDigest(expectedHex, candidateHex) {
  const a = Buffer.from(String(expectedHex || ""), "utf8");
  const b = Buffer.from(String(candidateHex || ""), "utf8");
  if (a.length === 0 || a.length !== b.length) {
    return false;
  }
  return crypto.timingSafeEqual(a, b);
}

/**
 * Translates common Postgres/Supabase errors into safe, actionable messages
 * without ever exposing environment variables or credentials.
 */
export function formatSupabaseError(error, fallbackMessage) {
  const code = error?.code || "";
  if (code === "42501") {
    return "Database permission error (42501). Run supabase/migrations/20261210_grant_service_role.sql in your Supabase SQL Editor.";
  }
  if (code === "42P01") {
    return "Database table missing (42P01). Run supabase/schema.sql in your Supabase SQL Editor.";
  }
  if (code === "42703") {
    return "Database column mismatch (42703). Run supabase/migrations/20261210_move_recovery_tokens.sql in your Supabase SQL Editor.";
  }
  return fallbackMessage;
}

/**
 * Maps a database row from public.reports to the safe public API shape.
 * Recovery tokens live in public.report_recovery_tokens and are only attached
 * explicitly for the authenticated report owner.
 */
export function toPublicReport(row, ownerToken = "") {
  return {
    id: row.id,
    type: row.type,
    title: row.title,
    category: row.category,
    description: row.description,
    eventDate: row.event_date,
    zoneLabel: row.zone_label,
    approxLat: Number(row.approx_lat),
    approxLng: Number(row.approx_lng),
    question: row.question || "",
    token: ownerToken || "",
    status: row.status || "open",
    createdAt: row.created_at,
  };
}

/**
 * Maps a database row from public.protected_items to a safe public recovery shape.
 * Never exposes owner_id, email, or phone number.
 */
export function toSafeProtectedItem(row, includeToken = false) {
  return {
    id: row.id,
    kind: "protected_item",
    title: row.title,
    category: row.category,
    safeNote: row.safe_note || "",
    approxArea: row.approx_area || "",
    token: includeToken ? row.recovery_token : undefined,
    isActive: Boolean(row.is_active),
    createdAt: row.created_at,
  };
}
