import { NextResponse } from "next/server";
import { isSupabaseServerConfigured } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { clampText, isValidUuid } from "@/lib/validation";

const ALLOWED_STATUSES = new Set(["open", "handoff_arranged", "recovered"]);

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
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const { id } = await params;
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: "Invalid conversation ID." }, { status: 400 });
  }

  const { data: conv, error: convErr } = await supabase
    .from("conversations")
    .select("id, owner_id, finder_id, item_title, handoff_area, status, updated_at")
    .eq("id", id)
    .maybeSingle();

  if (convErr || !conv) {
    return NextResponse.json(
      { error: "Conversation not found or access denied." },
      { status: 404 }
    );
  }

  const { data: msgRows, error: msgErr } = await supabase
    .from("messages")
    .select("id, sender_role, body, created_at")
    .eq("conversation_id", id)
    .order("created_at", { ascending: true });

  if (msgErr) {
    return NextResponse.json(
      { error: "Unable to load messages." },
      { status: 500 }
    );
  }

  const myRole = conv.owner_id === user.id ? "owner" : "finder";

  return NextResponse.json({
    conversation: {
      id: conv.id,
      itemTitle: conv.item_title,
      handoffArea: conv.handoff_area || "",
      status: conv.status,
      myRole,
      counterpartLabel: myRole === "owner" ? "Finder" : "Item Owner",
      updatedAt: conv.updated_at,
      messages: (msgRows || []).map((m) => ({
        id: m.id,
        senderRole: m.sender_role,
        body: m.body,
        createdAt: m.created_at,
      })),
    },
  });
}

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
    return NextResponse.json({ error: "Invalid conversation ID." }, { status: 400 });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const messageText = clampText(body?.body, 1000);
  const handoffArea =
    typeof body?.handoffArea === "string"
      ? clampText(body.handoffArea, 120)
      : undefined;
  const nextStatus =
    typeof body?.status === "string" && ALLOWED_STATUSES.has(body.status)
      ? body.status
      : undefined;

  if (!messageText && handoffArea === undefined && nextStatus === undefined) {
    return NextResponse.json(
      { error: "Provide a message or handoff update." },
      { status: 400 }
    );
  }

  // RLS ensures only owner_id or finder_id can view this row
  const { data: conv } = await supabase
    .from("conversations")
    .select("id, owner_id, finder_id")
    .eq("id", id)
    .maybeSingle();

  if (!conv) {
    return NextResponse.json(
      { error: "Conversation not found or access denied." },
      { status: 404 }
    );
  }

  const senderRole = conv.owner_id === user.id ? "owner" : "finder";
  let insertedMessage = null;

  if (messageText) {
    const { data: msg, error: msgErr } = await supabase
      .from("messages")
      .insert({
        conversation_id: id,
        sender_id: user.id,
        sender_role: senderRole,
        body: messageText,
      })
      .select("id, sender_role, body, created_at")
      .single();

    if (msgErr) {
      return NextResponse.json(
        { error: "Unable to send message." },
        { status: 500 }
      );
    }

    insertedMessage = {
      id: msg.id,
      senderRole: msg.sender_role,
      body: msg.body,
      createdAt: msg.created_at,
    };
  }

  const convUpdates = { updated_at: new Date().toISOString() };
  if (handoffArea !== undefined) convUpdates.handoff_area = handoffArea;
  if (nextStatus !== undefined) convUpdates.status = nextStatus;

  await supabase.from("conversations").update(convUpdates).eq("id", id);

  return NextResponse.json({
    ok: true,
    message: insertedMessage,
    handoffArea: convUpdates.handoff_area,
    status: convUpdates.status,
  });
}
