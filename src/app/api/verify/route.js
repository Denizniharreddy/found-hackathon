import { NextResponse } from "next/server";
import {
  createAdminClient,
  isSupabaseServerConfigured,
} from "@/lib/supabase/admin";
import { evaluateSecretAttempt } from "@/lib/verification";
import { clampText, isValidUuid } from "@/lib/validation";

export async function POST(request) {
  if (!isSupabaseServerConfigured()) {
    return NextResponse.json(
      { error: "Supabase is not configured. Verification falls back to demo mode." },
      { status: 503 }
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const reportId = body?.reportId ? String(body.reportId).trim() : "";
  const token = body?.token ? clampText(body.token, 120) : "";
  const rawAnswer = clampText(body?.answer, 120);

  if ((!reportId && !token) || !rawAnswer) {
    return NextResponse.json(
      { error: "Missing report identifier or verification answer." },
      { status: 400 }
    );
  }

  if (reportId && !isValidUuid(reportId)) {
    return NextResponse.json({ error: "Invalid report ID." }, { status: 400 });
  }

  const admin = createAdminClient();
  let targetReportId = reportId;

  if (!targetReportId && token) {
    const { data: tokenRow } = await admin
      .from("report_recovery_tokens")
      .select("report_id")
      .eq("recovery_token", token)
      .eq("is_active", true)
      .maybeSingle();

    if (!tokenRow) {
      return NextResponse.json(
        { error: "Recovery link not found or expired." },
        { status: 404 }
      );
    }
    targetReportId = tokenRow.report_id;
  }

  const { data: secretRow, error: secretError } = await admin
    .from("report_secrets")
    .select("report_id, answer_hash, attempts_used, verified_at")
    .eq("report_id", targetReportId)
    .maybeSingle();

  if (secretError) {
    return NextResponse.json(
      { error: "Unable to verify ownership right now." },
      { status: 500 }
    );
  }

  const outcome = evaluateSecretAttempt(secretRow, targetReportId, rawAnswer);

  if (outcome.shouldUpdate) {
    const nowIso = new Date().toISOString();
    if (outcome.markVerified) {
      await admin
        .from("report_secrets")
        .update({ verified_at: nowIso, updated_at: nowIso })
        .eq("report_id", targetReportId);

      await admin
        .from("reports")
        .update({ status: "recovered" })
        .eq("id", targetReportId);
    } else {
      await admin
        .from("report_secrets")
        .update({
          attempts_used: outcome.attemptsUsed,
          updated_at: nowIso,
        })
        .eq("report_id", targetReportId);
    }
  }

  return NextResponse.json(
    {
      verified: outcome.verified,
      attemptsUsed: outcome.attemptsUsed,
      attemptsRemaining: outcome.attemptsRemaining,
      locked: outcome.locked,
      message: outcome.message,
    },
    { status: outcome.status }
  );
}
