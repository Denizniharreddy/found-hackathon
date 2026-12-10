"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Search,
  X,
} from "lucide-react";
import { MAX_VERIFICATION_ATTEMPTS } from "@/lib/constants";
import { FOCUS_RING, INPUT_CLASS } from "@/lib/ui";

export default function VerifyOwnershipModal({
  target,
  verifyInput,
  verifying,
  attemptsUsed,
  feedback,
  onChangeInput,
  onSubmit,
  onClose,
}) {
  const inputRef = useRef(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, [target?.foundReport?.id]);

  if (!target?.foundReport) return null;

  const { foundReport } = target;
  const remaining = Math.max(0, MAX_VERIFICATION_ATTEMPTS - attemptsUsed);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="verify-dialog-title"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs"
    >
      <div className="liquid-glass max-h-[90vh] w-full max-w-md overflow-y-auto rounded-lg bg-white/95 p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <span className="font-mono text-xs font-bold uppercase tracking-wider text-emerald-700">
              Ownership Verification
            </span>
            <h3
              id="verify-dialog-title"
              className="mt-1 text-xl font-extrabold text-slate-950 break-words"
            >
              {foundReport.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close verification dialog"
            className={`rounded-md border border-slate-300 bg-white p-1.5 text-slate-700 transition-colors hover:border-emerald-600/50 hover:bg-emerald-50 ${FOCUS_RING}`}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 rounded-md border border-slate-200 bg-white p-4">
          <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-emerald-700">
            Private Question
          </p>
          <p className="mt-1.5 text-sm font-semibold text-slate-900">
            {foundReport.question}
          </p>
        </div>

        <form onSubmit={onSubmit} className="mt-4">
          <label className="block font-mono text-xs font-semibold uppercase tracking-wide text-slate-700">
            Your Answer ({remaining} attempts left)
            <input
              ref={inputRef}
              value={verifyInput}
              onChange={(e) => onChangeInput(e.target.value)}
              required
              placeholder="Enter your private answer"
              className={INPUT_CLASS}
            />
          </label>

          <button
            type="submit"
            disabled={verifying || remaining === 0}
            className={`mt-3 flex w-full items-center justify-center gap-2 rounded-md bg-emerald-600 p-2.5 font-mono text-sm font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-50 ${FOCUS_RING}`}
          >
            <Search className="h-4 w-4" />
            {verifying ? "Checking..." : "Verify Ownership"}
          </button>
        </form>

        {feedback && (
          <div
            role="status"
            aria-live="polite"
            className={`mt-4 flex gap-2.5 rounded-md border p-3.5 font-mono text-xs leading-relaxed ${
              feedback.ok
                ? "border-emerald-600/35 bg-emerald-50 text-emerald-950"
                : "border-rose-300 bg-rose-50 text-rose-900"
            }`}
          >
            {feedback.ok ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        {foundReport.token && (
          <div className="mt-4 border-t border-slate-200 pt-3">
            <Link
              href={`/recover/${foundReport.token}`}
              onClick={onClose}
              className={`inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-emerald-800 hover:underline ${FOCUS_RING}`}
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Open item recovery page
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
