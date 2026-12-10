"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ShieldCheck,
  Search,
  CheckCircle2,
  AlertCircle,
  Database,
  MessageSquare,
  Send,
  MapPin,
} from "lucide-react";
import AuthPanel from "@/components/AuthPanel";
import { MAX_VERIFICATION_ATTEMPTS } from "@/lib/constants";
import {
  APPROXIMATE_ZONES,
  DEMO_INBOX_KEY,
  DEMO_STORAGE_KEY,
  DEMO_TAGS_KEY,
  SEED_DEMO_CONVERSATIONS,
  SEED_DEMO_TAGS,
} from "@/lib/matching";
import { FOCUS_RING } from "@/lib/ui";

export default function RecoverClient({ token }) {
  const router = useRouter();
  const [backendMode, setBackendMode] = useState("demo");
  const [loading, setLoading] = useState(true);
  const [kind, setKind] = useState(null); // "protected_item" | "found_report" | null
  const [protectedItem, setProtectedItem] = useState(null);
  const [foundReport, setFoundReport] = useState(null);

  // Supabase Auth state for private messaging
  const [authUser, setAuthUser] = useState(null);

  // Message owner state (protected item main flow)
  const [showMessageForm, setShowMessageForm] = useState(true);
  const [messageText, setMessageText] = useState("");
  const [handoffArea, setHandoffArea] = useState("");
  const [sendingMsg, setSendingMsg] = useState(false);
  const [sentResult, setSentResult] = useState(null);

  // Found report verification state
  const [answer, setAnswer] = useState("");
  const [verifyMessage, setVerifyMessage] = useState("");
  const [isMatch, setIsMatch] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const [submittingVerify, setSubmittingVerify] = useState(false);

  const loadRecoveryData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/recover/${encodeURIComponent(token)}`, {
        cache: "no-store",
      });
      if (res.ok || res.status === 404) {
        const data = await res.json();
        if (data.mode === "supabase") {
          setBackendMode("supabase");
          setKind(data.kind || null);
          setProtectedItem(data.item || null);
          setFoundReport(data.report || null);
          setAttempts(data.report?.attemptsUsed ?? 0);
          if (data.report?.isVerified) {
            setIsMatch(true);
            setVerifyMessage(
              "Ownership already verified. Coordinate a safe public handoff without sharing private addresses."
            );
          }

          // Check current user session for private messaging
          try {
            const convRes = await fetch("/api/conversations", {
              cache: "no-store",
            });
            if (convRes.ok) {
              const convData = await convRes.json();
              setAuthUser(convData.user || null);
            }
          } catch {}

          setLoading(false);
          return;
        }
      }
    } catch {
      // Fallback to browser demo storage
    }

    setBackendMode("demo");
    try {
      const rawTags = localStorage.getItem(DEMO_TAGS_KEY);
      const tags = rawTags ? JSON.parse(rawTags) : SEED_DEMO_TAGS;
      const matchedTag = Array.isArray(tags)
        ? tags.find((t) => t.token === token && t.isActive !== false)
        : null;

      if (matchedTag) {
        setKind("protected_item");
        setProtectedItem(matchedTag);
        setFoundReport(null);
        setLoading(false);
        return;
      }

      const rawReports = localStorage.getItem(DEMO_STORAGE_KEY);
      const reports = rawReports ? JSON.parse(rawReports) : [];
      const matchedReport = Array.isArray(reports)
        ? reports.find((r) => r.token === token && r.type === "found")
        : null;

      if (matchedReport) {
        setKind("found_report");
        setFoundReport(matchedReport);
        setProtectedItem(null);
      } else {
        setKind(null);
        setProtectedItem(null);
        setFoundReport(null);
      }
    } catch {
      setKind(null);
    }
    setLoading(false);
  }, [token]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadRecoveryData();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadRecoveryData]);

  async function handleMessageOwner(event) {
    event.preventDefault();
    const trimmed = messageText.trim();
    if (!trimmed || !protectedItem) return;
    setSentResult(null);

    if (backendMode === "supabase") {
      if (!authUser) {
        setSentResult({
          kind: "error",
          text: "Please sign in above so your private conversation is protected.",
        });
        return;
      }
      setSendingMsg(true);
      try {
        const res = await fetch("/api/conversations", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            token,
            message: trimmed,
            handoffArea: handoffArea.trim(),
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setSentResult({
            kind: "error",
            text: data.error || "Could not send message.",
          });
          setSendingMsg(false);
          return;
        }

        setMessageText("");
        setSentResult({
          kind: "success",
          text: "Private message sent to the owner. Check the Private Inbox on Found for their reply.",
        });
      } catch {
        setSentResult({
          kind: "error",
          text: "Network error while sending message.",
        });
      } finally {
        setSendingMsg(false);
      }
      return;
    }

    // Demo-only browser inbox fallback
    try {
      const rawInbox = localStorage.getItem(DEMO_INBOX_KEY);
      const inbox = rawInbox ? JSON.parse(rawInbox) : SEED_DEMO_CONVERSATIONS;
      const list = Array.isArray(inbox) ? inbox : SEED_DEMO_CONVERSATIONS;
      const existing = list.find((c) => c.token === token);
      const newMessage = {
        id: `msg-${Date.now()}`,
        senderRole: "finder",
        body: trimmed,
        createdAt: new Date().toISOString(),
      };

      let nextList;
      if (existing) {
        nextList = list.map((c) =>
          c.id === existing.id
            ? {
                ...c,
                handoffArea: handoffArea.trim() || c.handoffArea,
                updatedAt: new Date().toISOString(),
                messages: [...(c.messages || []), newMessage],
              }
            : c
        );
      } else {
        nextList = [
          {
            id: `conv-${Date.now()}`,
            token,
            itemTitle: protectedItem.title,
            handoffArea:
              handoffArea.trim() || protectedItem.approxArea || "Public Campus Hub",
            status: "open",
            myRole: "owner",
            counterpartLabel: "Finder",
            updatedAt: new Date().toISOString(),
            messages: [newMessage],
          },
          ...list,
        ];
      }

      localStorage.setItem(DEMO_INBOX_KEY, JSON.stringify(nextList));
      setMessageText("");
      setSentResult({
        kind: "success",
        text: "Demo message saved to the browser Private Inbox. Open Found Inbox to view and reply as the owner.",
      });
    } catch {
      setSentResult({
        kind: "error",
        text: "Unable to save message in browser storage.",
      });
    }
  }

  async function verifyFoundReport(event) {
    event.preventDefault();
    if (!foundReport || attempts >= MAX_VERIFICATION_ATTEMPTS) return;

    if (backendMode === "supabase") {
      setSubmittingVerify(true);
      try {
        const res = await fetch("/api/verify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token, answer }),
        });
        const data = await res.json();
        setAttempts(data.attemptsUsed ?? attempts);
        setIsMatch(Boolean(data.verified));
        setVerifyMessage(data.message || data.error || "Verification failed.");
      } catch {
        setIsMatch(false);
        setVerifyMessage("Unable to reach verification server.");
      } finally {
        setSubmittingVerify(false);
      }
      return;
    }

    if (
      answer.trim().toLowerCase() ===
      String(foundReport.answer || "").trim().toLowerCase()
    ) {
      setIsMatch(true);
      setVerifyMessage(
        "Answer accepted in demo mode. Coordinate a safe public handoff without sharing private addresses."
      );
    } else {
      const nextAttempts = attempts + 1;
      setAttempts(nextAttempts);
      const remaining = Math.max(0, MAX_VERIFICATION_ATTEMPTS - nextAttempts);
      setIsMatch(false);
      setVerifyMessage(
        remaining > 0
          ? `That answer did not match. ${remaining} attempt${remaining === 1 ? "" : "s"} remaining.`
          : "That answer did not match. Maximum verification attempts reached."
      );
    }
  }

  return (
    <section className="flex min-h-[75vh] items-center justify-center px-4 py-12 text-slate-900">
      <div className="liquid-glass w-full max-w-lg rounded-lg p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => router.push("/")}
            className={`inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white/90 px-3 py-1.5 font-mono text-xs font-semibold text-emerald-800 transition-colors hover:border-emerald-600/50 hover:bg-emerald-50 ${FOCUS_RING}`}
          >
            ← Found home
          </button>
          <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-600/25 bg-emerald-50 px-2.5 py-1 font-mono text-[11px] font-semibold text-emerald-900">
            <Database className="h-3 w-3 text-emerald-700" />
            {backendMode === "supabase" ? "Live Supabase" : "Demo-Only Mode"}
          </span>
        </div>

        <div className="mt-6 flex h-12 w-12 items-center justify-center rounded-md border border-emerald-600/25 bg-emerald-50 text-emerald-700">
          {kind === "protected_item" ? (
            <MessageSquare className="h-6 w-6" />
          ) : (
            <ShieldCheck className="h-6 w-6" />
          )}
        </div>

        <p className="mt-5 font-mono text-xs font-bold uppercase tracking-wider text-emerald-700">
          {kind === "protected_item"
            ? "NFC / QR Item Tag Scanned"
            : "Recovery Link Scanned"}
        </p>

        <h1 className="mt-1.5 text-3xl font-extrabold text-slate-950 break-words">
          {loading
            ? "Checking recovery link..."
            : protectedItem
            ? protectedItem.title
            : foundReport
            ? foundReport.title
            : "This recovery link is unavailable"}
        </h1>

        {loading ? (
          <p className="mt-3 text-sm leading-relaxed text-slate-700">
            Loading safe item details...
          </p>
        ) : !kind ? (
          <p className="mt-3 text-sm leading-relaxed text-slate-700">
            {backendMode === "supabase"
              ? "This recovery token may have been revoked or rotated by the owner."
              : "This demo token may have been rotated or belongs to another browser. Try opening a Simulate Tap link from the Found homepage."}
          </p>
        ) : kind === "protected_item" && protectedItem ? (
          <>
            {/* Safe Item Details Only (NO email, phone, private answer, or exact location) */}
            <div className="mt-4 space-y-2.5 rounded-md border border-slate-200 bg-white/90 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
                <span className="font-bold text-emerald-800">
                  {protectedItem.category}
                </span>
                {protectedItem.approxArea && (
                  <span className="inline-flex items-center gap-1 text-slate-600">
                    <MapPin className="h-3.5 w-3.5 text-emerald-600" />~
                    {protectedItem.approxArea}
                  </span>
                )}
              </div>
              <p className="text-sm leading-relaxed text-slate-700">
                {protectedItem.safeNote ||
                  "If you found this belonging, please message the owner privately on Found to arrange a safe public handoff."}
              </p>
              <p className="font-mono text-[11px] text-slate-500">
                Owner contact details and exact location are kept private.
              </p>
            </div>

            {!showMessageForm ? (
              <button
                type="button"
                onClick={() => setShowMessageForm(true)}
                className={`mt-5 flex w-full items-center justify-center gap-2 rounded-md bg-emerald-600 p-3 font-mono text-sm font-semibold text-white transition-colors hover:bg-emerald-700 ${FOCUS_RING}`}
              >
                <MessageSquare className="h-4 w-4" />
                Message owner
              </button>
            ) : (
              <div className="mt-5 space-y-4">
                {backendMode === "supabase" && (
                  <AuthPanel
                    compact
                    user={authUser}
                    onAuthChange={(u) => setAuthUser(u)}
                    promptLabel="Sign in to message the owner privately on Found."
                  />
                )}

                <form onSubmit={handleMessageOwner} className="space-y-3">
                  <label className="block font-mono text-xs font-semibold uppercase tracking-wide text-slate-700">
                    Suggest a Safe Public Handoff Area (Optional)
                    <input
                      value={handoffArea}
                      onChange={(e) => setHandoffArea(e.target.value)}
                      placeholder="e.g., Main Library Entrance"
                      className={`mt-1.5 w-full rounded-md border border-slate-300 bg-white p-2.5 font-mono text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 ${FOCUS_RING}`}
                    />
                  </label>

                  <div className="flex flex-wrap gap-1.5">
                    {APPROXIMATE_ZONES.slice(0, 3).map((z) => (
                      <button
                        key={z.id}
                        type="button"
                        onClick={() => setHandoffArea(z.label)}
                        className={`rounded-md border border-slate-300 bg-white px-2.5 py-1 font-mono text-[11px] text-slate-700 hover:border-emerald-600/50 hover:bg-emerald-50 ${FOCUS_RING}`}
                      >
                        {z.label}
                      </button>
                    ))}
                  </div>

                  <label className="block font-mono text-xs font-semibold uppercase tracking-wide text-slate-700">
                    Private Message to Owner
                    <textarea
                      rows={3}
                      required
                      value={messageText}
                      onChange={(e) => setMessageText(e.target.value)}
                      placeholder="Let the owner know where you found it and when you can meet in a public place."
                      className={`mt-1.5 w-full rounded-md border border-slate-300 bg-white p-3 font-mono text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 ${FOCUS_RING}`}
                    />
                  </label>

                  <button
                    type="submit"
                    disabled={sendingMsg}
                    className={`flex w-full items-center justify-center gap-2 rounded-md bg-emerald-600 p-3 font-mono text-sm font-semibold text-white shadow-xs transition-all duration-150 hover:-translate-y-0.5 hover:bg-emerald-700 hover:shadow-sm disabled:opacity-60 motion-reduce:transition-none motion-reduce:hover:translate-y-0 ${FOCUS_RING}`}
                  >
                    <Send className="h-4 w-4" />
                    {sendingMsg ? "Sending..." : "Message owner"}
                  </button>
                </form>

                {sentResult && (
                  <div
                    role="status"
                    className={`space-y-2 rounded-md border p-3.5 font-mono text-xs leading-relaxed ${
                      sentResult.kind === "success"
                        ? "border-emerald-600/35 bg-emerald-50 text-emerald-950"
                        : "border-rose-300 bg-rose-50 text-rose-900"
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      {sentResult.kind === "success" ? (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                      ) : (
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                      )}
                      <span>{sentResult.text}</span>
                    </div>
                    {sentResult.kind === "success" && (
                      <Link
                        href="/#inbox"
                        className={`inline-flex items-center gap-1.5 rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 ${FOCUS_RING}`}
                      >
                        <MessageSquare className="h-3.5 w-3.5" />
                        Open Private Inbox
                      </Link>
                    )}
                  </div>
                )}
              </div>
            )}
          </>
        ) : (
          foundReport && (
            <>
              <p className="mt-3 text-sm leading-relaxed text-slate-700">
                A finder reported this item near{" "}
                <strong className="text-slate-900">
                  ~{foundReport.zoneLabel || "an approximate area"}
                </strong>
                . Answer the private ownership question to continue.
              </p>

              <div className="mt-5 rounded-md border border-slate-200 bg-white/90 p-4">
                <p className="font-mono text-xs font-bold uppercase tracking-wider text-emerald-700">
                  Private question
                </p>
                <p className="mt-1.5 text-sm font-semibold text-slate-900">
                  {foundReport.question}
                </p>
              </div>

              <form onSubmit={verifyFoundReport} className="mt-4">
                <label className="block font-mono text-xs font-semibold uppercase tracking-wide text-slate-700">
                  Your answer (
                  {Math.max(0, MAX_VERIFICATION_ATTEMPTS - attempts)} attempts
                  left)
                  <input
                    value={answer}
                    onChange={(e) => setAnswer(e.target.value)}
                    required
                    className={`mt-2 w-full rounded-md border border-slate-300 bg-white p-3 font-mono text-sm text-slate-900 placeholder:text-slate-400 transition-colors hover:border-emerald-600/50 focus:border-emerald-600 ${FOCUS_RING}`}
                    placeholder="Enter your private answer"
                  />
                </label>
                <button
                  type="submit"
                  disabled={
                    submittingVerify || attempts >= MAX_VERIFICATION_ATTEMPTS
                  }
                  className={`mt-3 flex w-full items-center justify-center gap-2 rounded-md bg-emerald-600 p-3 font-mono text-sm font-semibold text-white shadow-xs transition-all duration-150 hover:-translate-y-0.5 hover:bg-emerald-700 hover:shadow-sm disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none motion-reduce:hover:translate-y-0 ${FOCUS_RING}`}
                >
                  <Search className="h-4 w-4" />
                  {submittingVerify ? "Verifying..." : "Verify ownership"}
                </button>
              </form>

              {verifyMessage && (
                <div
                  role="status"
                  aria-live="polite"
                  className={`mt-4 flex gap-2.5 rounded-md border p-3.5 font-mono text-xs leading-relaxed sm:text-sm ${
                    isMatch
                      ? "border-emerald-600/35 bg-emerald-50 text-emerald-900"
                      : "border-rose-300 bg-rose-50 text-rose-900"
                  }`}
                >
                  {isMatch ? (
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-700" />
                  ) : (
                    <AlertCircle className="h-5 w-5 shrink-0 text-rose-600" />
                  )}
                  <span>{verifyMessage}</span>
                </div>
              )}
            </>
          )
        )}
      </div>
    </section>
  );
}
