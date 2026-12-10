import crypto from "node:crypto";
import { NextResponse } from "next/server";
import {
  createAdminClient,
  isSupabaseServerConfigured,
  toPublicReport,
} from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { isValidUuid } from "@/lib/validation";

export async function POST(request, { params }) {
  if (!isSupabaseServerConfigured()) {
    return NextResponse.json(
      { error: "Supabase is not configured." },
      { status: 503 }
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { error: "Sign in as the report owner to manage its recovery token." },
      { status: 401 }
    );
  }

  const { id } = await params;
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: "Invalid report ID." }, { status: 400 });
  }

  let body = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  const revokeOnly = body?.action === "revoke";
  const admin = createAdminClient();

  const { data: reportRow, error: reportErr } = await admin
    .from("reports")
    .select(
      "id, owner_id, type, title, category, description, event_date, zone_label, approx_lat, approx_lng, question, status, created_at"
    )
    .eq("id", id)
    .eq("owner_id", user.id)
    .eq("type", "found")
    .maybeSingle();

  if (reportErr) {
    return NextResponse.json(
      { error: "Failed to verify report ownership." },
      { status: 500 }
    );
  }

  if (!reportRow) {
    return NextResponse.json(
      { error: "Found report not found or unauthorized." },
      { status: 404 }
    );
  }

  const nextToken = crypto.randomBytes(12).toString("hex");
  const isActive = !revokeOnly;

  const { error: upsertErr } = await admin
    .from("report_recovery_tokens")
    .upsert(
      {
        report_id: reportRow.id,
        owner_id: user.id,
        recovery_token: nextToken,
        is_active: isActive,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "report_id" }
    );

  if (upsertErr) {
    return NextResponse.json(
      { error: "Failed to update recovery token." },
      { status: 500 }
    );
  }

  return NextResponse.json({
    mode: "supabase",
    revoked: revokeOnly,
    report: {
      ...toPublicReport(reportRow, isActive ? nextToken : ""),
      isOwnReport: true,
    },
  });
}

export async function DELETE(_request, { params }) {
  return POST(
    new Request("http://localhost", {
      method: "POST",
      body: JSON.stringify({ action: "revoke" }),
    }),
    { params }
  );
}
