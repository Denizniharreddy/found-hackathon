import { NextResponse } from "next/server";
import {
  createAdminClient,
  isSupabaseServerConfigured,
} from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { clampText } from "@/lib/validation";

export async function GET() {
  if (!isSupabaseServerConfigured()) {
    return NextResponse.json({
      mode: "demo",
      configured: false,
      user: null,
      conversations: [],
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
      conversations: [],
    });
  }

  // RLS enforces auth.uid() = owner_id OR auth.uid() = finder_id
  const { data: convRows, error } = await supabase
    .from("conversations")
    .select(
      "id, protected_item_id, report_id, owner_id, finder_id, item_title, handoff_area, status, created_at, updated_at"
    )
    .order("updated_at", { ascending: false });

  if (error) {
    return NextResponse.json(
      { error: "Unable to load private inbox." },
      { status: 500 }
    );
  }

  const ids = (convRows || []).map((c) => c.id);
  let messagesByConv = {};
  if (ids.length > 0) {
    const { data: msgRows } = await supabase
      .from("messages")
      .select("id, conversation_id, sender_role, body, created_at")
      .in("conversation_id", ids)
      .order("created_at", { ascending: true });

    for (const msg of msgRows || []) {
      if (!messagesByConv[msg.conversation_id]) {
        messagesByConv[msg.conversation_id] = [];
      }
      messagesByConv[msg.conversation_id].push({
        id: msg.id,
        senderRole: msg.sender_role,
        body: msg.body,
        createdAt: msg.created_at,
      });
    }
  }

  const safeConversations = (convRows || []).map((row) => {
    const myRole = row.owner_id === user.id ? "owner" : "finder";
    const msgs = messagesByConv[row.id] || [];
    return {
      id: row.id,
      itemTitle: row.item_title,
      handoffArea: row.handoff_area || "",
      status: row.status,
      myRole,
      counterpartLabel: myRole === "owner" ? "Finder" : "Item Owner",
      updatedAt: row.updated_at,
      messages: msgs,
    };
  });

  return NextResponse.json({
    mode: "supabase",
    configured: true,
    user: { id: user.id, email: user.email },
    conversations: safeConversations,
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
      { error: "Sign in to send a private message to the owner." },
      { status: 401 }
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const token = clampText(body?.token, 120);
  const messageBody = clampText(body?.message, 1000);
  const handoffArea = clampText(body?.handoffArea, 120);

  if (!token || !messageBody) {
    return NextResponse.json(
      { error: "Recovery token and message text are required." },
      { status: 400 }
    );
  }

  // Server-only lookup resolves owner_id without ever exposing it to the client
  const admin = createAdminClient();
  let protectedItem = null;
  let reportItem = null;

  const { data: tagRow } = await admin
    .from("protected_items")
    .select("id, owner_id, title, approx_area, is_active")
    .eq("recovery_token", token)
    .eq("is_active", true)
    .maybeSingle();

  if (tagRow) {
    protectedItem = tagRow;
  } else {
    const { data: tokenRow } = await admin
      .from("report_recovery_tokens")
      .select("report_id")
      .eq("recovery_token", token)
      .eq("is_active", true)
      .maybeSingle();

    if (tokenRow) {
      const { data: reportRow } = await admin
        .from("reports")
        .select("id, owner_id, title, zone_label")
        .eq("id", tokenRow.report_id)
        .maybeSingle();
      if (reportRow && reportRow.owner_id) {
        reportItem = reportRow;
      }
    }
  }

  const ownerId = protectedItem?.owner_id || reportItem?.owner_id;
  const itemTitle = protectedItem?.title || reportItem?.title;

  if (!ownerId || !itemTitle) {
    return NextResponse.json(
      { error: "Active item for this recovery token was not found." },
      { status: 404 }
    );
  }

  if (ownerId === user.id) {
    return NextResponse.json(
      { error: "You are signed in as this item's owner. Sign in with another account to test messaging as a finder." },
      { status: 400 }
    );
  }

  // Check if this finder already has a conversation for this item
  let existingConv = null;
  if (protectedItem) {
    const { data } = await supabase
      .from("conversations")
      .select("id, item_title, handoff_area, status, updated_at")
      .eq("protected_item_id", protectedItem.id)
      .eq("finder_id", user.id)
      .maybeSingle();
    existingConv = data;
  } else if (reportItem) {
    const { data } = await supabase
      .from("conversations")
      .select("id, item_title, handoff_area, status, updated_at")
      .eq("report_id", reportItem.id)
      .eq("finder_id", user.id)
      .maybeSingle();
    existingConv = data;
  }

  let conversationId = existingConv?.id;

  if (!conversationId) {
    const { data: createdConv, error: createErr } = await supabase
      .from("conversations")
      .insert({
        protected_item_id: protectedItem?.id || null,
        report_id: reportItem?.id || null,
        owner_id: ownerId,
        finder_id: user.id,
        item_title: itemTitle,
        handoff_area: handoffArea || protectedItem?.approx_area || "",
        status: "open",
      })
      .select("id")
      .single();

    if (createErr || !createdConv) {
      return NextResponse.json(
        { error: "Unable to start private conversation." },
        { status: 500 }
      );
    }
    conversationId = createdConv.id;
  } else if (handoffArea) {
    await supabase
      .from("conversations")
      .update({ handoff_area: handoffArea, updated_at: new Date().toISOString() })
      .eq("id", conversationId);
  }

  const { data: sentMsg, error: msgErr } = await supabase
    .from("messages")
    .insert({
      conversation_id: conversationId,
      sender_id: user.id,
      sender_role: "finder",
      body: messageBody,
    })
    .select("id, sender_role, body, created_at")
    .single();

  if (msgErr) {
    return NextResponse.json(
      { error: "Unable to send private message." },
      { status: 500 }
    );
  }

  await supabase
    .from("conversations")
    .update({ updated_at: new Date().toISOString() })
    .eq("id", conversationId);

  return NextResponse.json(
    {
      mode: "supabase",
      conversationId,
      message: {
        id: sentMsg.id,
        senderRole: sentMsg.sender_role,
        body: sentMsg.body,
        createdAt: sentMsg.created_at,
      },
    },
    { status: 201 }
  );
}
