import crypto from "node:crypto";
import { NextResponse } from "next/server";
import {
  formatSupabaseError,
  isSupabaseServerConfigured,
  toSafeProtectedItem,
} from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { validateTagPayload } from "@/lib/validation";

export async function GET() {
  if (!isSupabaseServerConfigured()) {
    return NextResponse.json({
      mode: "demo",
      configured: false,
      user: null,
      items: [],
    });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({
      mode: "supabase",
      configured: true,
      user: null,
      items: [],
    });
  }

  const { data, error } = await supabase
    .from("protected_items")
    .select(
      "id, title, category, safe_note, approx_area, recovery_token, is_active, created_at"
    )
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json(
      { error: formatSupabaseError(error, "Unable to load protected items.") },
      { status: 500 }
    );
  }

  return NextResponse.json({
    mode: "supabase",
    configured: true,
    user: { id: user.id, email: user.email },
    items: (data || []).map((row) => toSafeProtectedItem(row, true)),
  });
}

export async function POST(request) {
  if (!isSupabaseServerConfigured()) {
    return NextResponse.json(
      { error: "Supabase is not configured. Running in local demo mode." },
      { status: 503 }
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { error: "Sign in to register an item and generate an NFC/QR tag." },
      { status: 401 }
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const validated = validateTagPayload(body);
  if (!validated.ok) {
    return NextResponse.json({ error: validated.error }, { status: 400 });
  }

  const { title, category, safeNote, approxArea } = validated.data;
  const token = crypto.randomBytes(12).toString("hex");

  const { data, error } = await supabase
    .from("protected_items")
    .insert({
      owner_id: user.id,
      title,
      category,
      safe_note: safeNote,
      approx_area: approxArea,
      recovery_token: token,
      is_active: true,
    })
    .select(
      "id, title, category, safe_note, approx_area, recovery_token, is_active, created_at"
    )
    .single();

  if (error) {
    return NextResponse.json(
      { error: formatSupabaseError(error, "Unable to register protected item.") },
      { status: 500 }
    );
  }

  return NextResponse.json(
    { mode: "supabase", item: toSafeProtectedItem(data, true) },
    { status: 201 }
  );
}
