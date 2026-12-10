import { NextResponse } from "next/server";
import {
  createAdminClient,
  isSupabaseServerConfigured,
} from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { isValidUuid } from "@/lib/validation";

export async function GET(_request, { params }) {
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
      { error: "Sign in as the report owner to retrieve this recovery token." },
      { status: 401 }
    );
  }

  const { id } = await params;
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: "Invalid report ID." }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("report_recovery_tokens")
    .select("report_id, recovery_token, is_active, updated_at")
    .eq("report_id", id)
    .eq("owner_id", user.id)
    .maybeSingle();

  if (error) {
    return NextResponse.json(
      { error: "Unable to retrieve recovery token." },
      { status: 500 }
    );
  }

  if (!data) {
    return NextResponse.json(
      { error: "Recovery token not found or unauthorized." },
      { status: 404 }
    );
  }

  return NextResponse.json({
    mode: "supabase",
    reportId: data.report_id,
    token: data.is_active ? data.recovery_token : "",
    isActive: Boolean(data.is_active),
    updatedAt: data.updated_at,
  });
}
