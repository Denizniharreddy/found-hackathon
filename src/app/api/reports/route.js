import crypto from "node:crypto";
import { NextResponse } from "next/server";
import {
  createAdminClient,
  formatSupabaseError,
  hashVerificationAnswer,
  isSupabaseServerConfigured,
  toPublicReport,
} from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { validateReportPayload } from "@/lib/validation";

const PUBLIC_REPORT_COLUMNS =
  "id, owner_id, type, title, category, description, event_date, zone_label, approx_lat, approx_lng, question, status, created_at";

export async function GET() {
  if (!isSupabaseServerConfigured()) {
    return NextResponse.json({
      mode: "demo",
      configured: false,
      reports: [],
    });
  }

  const admin = createAdminClient();
  const supabase = await createClient();
  const {
    data: { user },
  } = (await supabase?.auth.getUser()) || { data: { user: null } };

  // Prefer the standard publishable/authenticated client for reading public.reports
  // (anon/authenticated already have SELECT via RLS), and fall back to admin if needed.
  let data = null;
  let queryError = null;

  if (supabase) {
    const res = await supabase
      .from("reports")
      .select(PUBLIC_REPORT_COLUMNS)
      .order("created_at", { ascending: false })
      .limit(100);
    data = res.data;
    queryError = res.error;
  }

  if (queryError || !supabase) {
    const adminRes = await admin
      .from("reports")
      .select(PUBLIC_REPORT_COLUMNS)
      .order("created_at", { ascending: false })
      .limit(100);
    data = adminRes.data;
    queryError = adminRes.error;
  }

  if (queryError) {
    return NextResponse.json(
      {
        error: formatSupabaseError(
          queryError,
          "Failed to load reports from Supabase."
        ),
        code: queryError.code || null,
      },
      { status: 500 }
    );
  }

  // Only fetch recovery tokens for the currently authenticated owner
  const tokenByReportId = new Map();
  let warning = "";
  if (user) {
    const { data: tokenRows, error: tokenErr } = await admin
      .from("report_recovery_tokens")
      .select("report_id, recovery_token")
      .eq("owner_id", user.id)
      .eq("is_active", true);

    if (tokenErr) {
      warning = formatSupabaseError(
        tokenErr,
        "Could not load your report recovery tokens."
      );
    } else {
      for (const t of tokenRows || []) {
        tokenByReportId.set(t.report_id, t.recovery_token);
      }
    }
  }

  const safeReports = (data || []).map((row) => {
    const isOwner = Boolean(user && row.owner_id && row.owner_id === user.id);
    const ownerToken = isOwner ? tokenByReportId.get(row.id) || "" : "";
    return {
      ...toPublicReport(row, ownerToken),
      isOwnReport: isOwner,
    };
  });

  return NextResponse.json({
    mode: "supabase",
    configured: true,
    warning: warning || undefined,
    reports: safeReports,
  });
}

export async function POST(request) {
  if (!isSupabaseServerConfigured()) {
    return NextResponse.json(
      { error: "Supabase is not configured. Running in local demo mode." },
      { status: 503 }
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const validated = validateReportPayload(body);
  if (!validated.ok) {
    return NextResponse.json({ error: validated.error }, { status: 400 });
  }

  const {
    type,
    title,
    category,
    description,
    eventDate,
    zoneLabel,
    approxLat,
    approxLng,
    question,
    answer,
  } = validated.data;

  const admin = createAdminClient();
  const supabase = await createClient();
  const {
    data: { user },
  } = (await supabase?.auth.getUser()) || { data: { user: null } };

  const reportId = crypto.randomUUID();

  const { data: inserted, error: insertError } = await admin
    .from("reports")
    .insert({
      id: reportId,
      owner_id: user?.id || null,
      type,
      title,
      category,
      description,
      event_date: eventDate,
      zone_label: zoneLabel,
      approx_lat: approxLat,
      approx_lng: approxLng,
      question,
      status: "open",
    })
    .select(PUBLIC_REPORT_COLUMNS)
    .single();

  if (insertError) {
    return NextResponse.json(
      {
        error: formatSupabaseError(
          insertError,
          "Unable to save report to Supabase."
        ),
      },
      { status: 500 }
    );
  }

  let issuedToken = "";

  if (type === "found") {
    const answerHash = hashVerificationAnswer(reportId, answer);
    const { error: secretError } = await admin.from("report_secrets").insert({
      report_id: reportId,
      answer_hash: answerHash,
      attempts_used: 0,
    });

    if (secretError) {
      await admin.from("reports").delete().eq("id", reportId);
      return NextResponse.json(
        {
          error: formatSupabaseError(
            secretError,
            "Unable to store private verification secret."
          ),
        },
        { status: 500 }
      );
    }

    if (user?.id) {
      const recoveryToken = crypto.randomBytes(12).toString("hex");
      const { error: tokenError } = await admin
        .from("report_recovery_tokens")
        .insert({
          report_id: reportId,
          owner_id: user.id,
          recovery_token: recoveryToken,
          is_active: true,
        });

      if (!tokenError) {
        issuedToken = recoveryToken;
      }
    }
  }

  return NextResponse.json(
    {
      mode: "supabase",
      report: {
        ...toPublicReport(inserted, issuedToken),
        isOwnReport: Boolean(user?.id),
      },
    },
    { status: 201 }
  );
}
