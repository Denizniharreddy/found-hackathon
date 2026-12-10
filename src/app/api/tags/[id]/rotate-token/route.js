import crypto from "node:crypto";
import { NextResponse } from "next/server";
import {
  isSupabaseServerConfigured,
  toSafeProtectedItem,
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
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const { id } = await params;
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: "Invalid item ID." }, { status: 400 });
  }

  let body = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  const revokeOnly = body?.action === "revoke" || body?.isActive === false;
  const updates = {
    recovery_token: crypto.randomBytes(12).toString("hex"),
    is_active: !revokeOnly,
  };

  const { data, error } = await supabase
    .from("protected_items")
    .update(updates)
    .eq("id", id)
    .eq("owner_id", user.id)
    .select(
      "id, title, category, safe_note, approx_area, recovery_token, is_active, created_at"
    )
    .maybeSingle();

  if (error) {
    return NextResponse.json(
      { error: "Unable to update recovery token." },
      { status: 500 }
    );
  }

  if (!data) {
    return NextResponse.json({ error: "Item not found." }, { status: 404 });
  }

  return NextResponse.json({
    mode: "supabase",
    revoked: revokeOnly,
    item: toSafeProtectedItem(data, !revokeOnly),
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
