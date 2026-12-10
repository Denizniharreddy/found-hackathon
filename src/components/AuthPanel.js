"use client";

import { useState } from "react";
import { LogIn, LogOut, UserCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { FOCUS_RING } from "@/lib/ui";

export default function AuthPanel({
  user,
  onAuthChange,
  compact = false,
  promptLabel = "Sign in to manage NFC tags and private messages.",
}) {
  const [authMode, setAuthMode] = useState("signin"); // "signin" | "signup"
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState(null);

  async function handleSubmit(event) {
    event.preventDefault();
    const supabase = createClient();
    if (!supabase) return;

    setBusy(true);
    setFeedback(null);

    try {
      if (authMode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
        });
        if (error) {
          setFeedback({ kind: "error", text: error.message });
        } else if (data?.session) {
          setFeedback({ kind: "success", text: "Account created and signed in." });
          onAuthChange?.(data.user);
        } else {
          setFeedback({
            kind: "success",
            text: "Account created. Check your email to confirm, or disable email confirmation in Supabase Auth settings for instant demo sign-in.",
          });
        }
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) {
          setFeedback({ kind: "error", text: error.message });
        } else {
          setFeedback({ kind: "success", text: "Signed in." });
          onAuthChange?.(data.user);
        }
      }
    } catch {
      setFeedback({
        kind: "error",
        text: "Authentication failed. Please try again.",
      });
    } finally {
      setBusy(false);
    }
  }

  async function handleSignOut() {
    const supabase = createClient();
    if (!supabase) return;
    setBusy(true);
    await supabase.auth.signOut();
    setFeedback(null);
    onAuthChange?.(null);
    setBusy(false);
  }

  if (user) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-emerald-600/30 bg-emerald-50/85 px-3.5 py-2.5">
        <div className="flex items-center gap-2 font-mono text-xs text-emerald-950">
          <UserCheck className="h-4 w-4 shrink-0 text-emerald-700" />
          <span className="break-all">
            Signed in as <strong>{user.email}</strong>
          </span>
        </div>
        <button
          type="button"
          disabled={busy}
          onClick={handleSignOut}
          className={`inline-flex items-center gap-1.5 rounded-md border border-emerald-700/30 bg-white px-2.5 py-1 font-mono text-xs font-semibold text-emerald-900 transition-colors hover:bg-emerald-100 ${FOCUS_RING}`}
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign Out
        </button>
      </div>
    );
  }

  return (
    <div className="rounded-md border border-slate-200 bg-white/95 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs leading-relaxed text-slate-700">{promptLabel}</p>
          {authMode === "signin" || authMode === "signup" ? (
            <div className="flex gap-1.5">
              {[
                { id: "signin", label: "Sign In" },
                { id: "signup", label: "Create Account" },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  aria-pressed={authMode === tab.id}
                  onClick={() => {
                    setAuthMode(tab.id);
                    setFeedback(null);
                  }}
                  className={`rounded-md border px-2.5 py-1 font-mono text-[11px] font-semibold transition-colors ${FOCUS_RING} ${
                    authMode === tab.id
                      ? "border-emerald-600 bg-emerald-600 text-white"
                      : "border-slate-300 bg-white text-slate-700 hover:border-emerald-600/45 hover:bg-emerald-50"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          ) : null}
      </div>

      <form
        onSubmit={handleSubmit}
        className={`mt-3 grid gap-2.5 ${
          compact ? "grid-cols-1" : "grid-cols-1 sm:grid-cols-3"
        }`}
      >
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Email address"
          aria-label="Email address"
          className={`rounded-md border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 ${FOCUS_RING}`}
        />
        <input
          type="password"
          required
          minLength={6}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Password (min 6 chars)"
          aria-label="Password"
          className={`rounded-md border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 ${FOCUS_RING}`}
        />
        <button
          type="submit"
          disabled={busy}
          className={`inline-flex items-center justify-center gap-1.5 rounded-md bg-emerald-600 px-3 py-2 font-mono text-xs font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-60 ${FOCUS_RING}`}
        >
          <LogIn className="h-3.5 w-3.5" />
          {busy
            ? "Please wait..."
            : authMode === "signup"
            ? "Create Account"
            : "Sign In"}
        </button>
      </form>

      {feedback && (
        <p
          role="status"
          aria-live="polite"
          className={`mt-2.5 rounded-md border px-3 py-2 font-mono text-xs ${
            feedback.kind === "error"
              ? "border-rose-300 bg-rose-50 text-rose-900"
              : "border-emerald-600/35 bg-emerald-50 text-emerald-950"
          }`}
        >
          {feedback.text}
        </p>
      )}
    </div>
  );
}
