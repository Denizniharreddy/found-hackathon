import { NextResponse } from "next/server";
import { computeHybridMatches } from "@/lib/geminiMatcher";

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const reports = Array.isArray(body?.reports) ? body.reports : [];
  const result = await computeHybridMatches(reports);

  return NextResponse.json(result);
}
