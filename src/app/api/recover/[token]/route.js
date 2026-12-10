import { NextResponse } from "next/server";
import { MAX_VERIFICATION_ATTEMPTS } from "@/lib/constants";
import {
  createAdminClient,
  isSupabaseServerConfigured,
  toPublicReport,
  toSafeProtectedItem,
} from "@/lib/supabase/admin";

export async function GET(_request, { params }) {
  if (!isSupabaseServerConfigured()) {
    return NextResponse.json({
      mode: "demo",
      configured: false,
      kind: null,
      item: null,
      report: null,
    });
  }

  const { token } = await params;
  if (!token) {
    return NextResponse.json({ error: "Missing recovery token." }, { status: 400 });
  }

  const admin = createAdminClient();

  // 1. Check registered NFC/QR personal belongings first (main flow)
  const { data: tagRow, error: tagError } = await admin
    .from("protected_items")
    .select(
      "id, title, category, safe_note, approx_area, recovery_token, is_active, created_at"
    )
    .eq("recovery_token", token)
    .eq("is_active", true)
    .maybeSingle();

  if (tagError) {
    return NextResponse.json(
      { error: "Failed to look up recovery tag." },
      { status: 500 }
    );
  }

  if (tagRow) {
    return NextResponse.json({
      mode: "supabase",
      configured: true,
      kind: "protected_item",
      item: toSafeProtectedItem(tagRow, true),
      report: null,
    });
  }

  // 2. Fallback: look up active found-report token in private report_recovery_tokens table
  const { data: tokenRow, error: tokenError } = await admin
    .from("report_recovery_tokens")
    .select("report_id, recovery_token")
    .eq("recovery_token", token)
    .eq("is_active", true)
    .maybeSingle();

  if (tokenError) {
    return NextResponse.json(
      { error: "Failed to look up recovery token." },
      { status: 500 }
    );
  }

  if (!tokenRow) {
    return NextResponse.json(
      { mode: "supabase", configured: true, kind: null, item: null, report: null },
      { status: 404 }
    );
  }

  const { data: reportRow, error: reportError } = await admin
    .from("reports")
    .select(
      "id, type, title, category, description, event_date, zone_label, approx_lat, approx_lng, question, status, created_at"
    )
    .eq("id", tokenRow.report_id)
    .eq("type", "found")
    .maybeSingle();

  if (reportError) {
    return NextResponse.json(
      { error: "Failed to load found report." },
      { status: 500 }
    );
  }

  if (!reportRow) {
    return NextResponse.json(
      { mode: "supabase", configured: true, kind: null, item: null, report: null },
      { status: 404 }
    );
  }

  const { data: secretRow } = await admin
    .from("report_secrets")
    .select("attempts_used, verified_at")
    .eq("report_id", reportRow.id)
    .maybeSingle();

  const attemptsUsed = secretRow?.attempts_used ?? 0;

  return NextResponse.json({
    mode: "supabase",
    configured: true,
    kind: "found_report",
    item: null,
    report: {
      ...toPublicReport(reportRow, tokenRow.recovery_token),
      attemptsUsed,
      attemptsRemaining: Math.max(0, MAX_VERIFICATION_ATTEMPTS - attemptsUsed),
      maxAttempts: MAX_VERIFICATION_ATTEMPTS,
      isVerified: Boolean(secretRow?.verified_at),
    },
  });
}
