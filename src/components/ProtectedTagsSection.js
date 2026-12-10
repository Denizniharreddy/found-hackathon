"use client";

import Link from "next/link";
import {
  Database,
  ExternalLink,
  RefreshCw,
  RotateCcw,
  Smartphone,
  Tag,
} from "lucide-react";
import AuthPanel from "@/components/AuthPanel";
import { ITEM_CATEGORIES } from "@/lib/constants";
import { FOCUS_RING, INPUT_CLASS } from "@/lib/ui";

export default function ProtectedTagsSection({
  backendMode,
  loadingMode,
  authUser,
  onAuthChange,
  onRefresh,
  onResetDemo,
  protectedItems,
  tagTitle,
  setTagTitle,
  tagCategory,
  setTagCategory,
  tagApproxArea,
  setTagApproxArea,
  tagSafeNote,
  setTagSafeNote,
  tagSubmitting,
  tagNotice,
  onCreateItem,
  onOpenTagModal,
}) {
  return (
    <section id="tags" className="scroll-mt-24">
      <div className="liquid-glass rounded-lg p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-200/80 pb-5 sm:flex-row sm:items-center">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs font-bold uppercase tracking-wider text-emerald-700">
                Core Flow &bull; NFC &amp; Backup QR
              </span>
              <span
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-0.5 font-mono text-[11px] font-semibold ${
                  backendMode === "supabase"
                    ? "bg-emerald-600 text-white"
                    : "border border-emerald-600/35 bg-emerald-50 text-emerald-900"
                }`}
              >
                <Database className="h-3 w-3" />
                {loadingMode
                  ? "Checking backend..."
                  : backendMode === "supabase"
                  ? "Live Mode: Supabase Connected"
                  : "Demo-Only: Saved in Browser"}
              </span>
            </div>
            <h2 className="mt-2 text-2xl font-extrabold text-slate-950 sm:text-3xl">
              Protect Personal Items with NFC &amp; QR Tags
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
              Register an item to get a revocable random link. Write it to an
              NFC sticker or print its backup QR code—anyone who scans it can
              message you privately without seeing your contact info.
            </p>
          </div>

          {backendMode === "supabase" ? (
            <button
              type="button"
              onClick={onRefresh}
              className={`inline-flex w-fit shrink-0 items-center gap-2 rounded-md border border-slate-300 bg-white px-3.5 py-2 font-mono text-xs font-semibold text-slate-700 transition-colors hover:border-emerald-600/45 hover:bg-emerald-50 hover:text-emerald-800 ${FOCUS_RING}`}
            >
              <RefreshCw className="h-3.5 w-3.5 text-emerald-600" />
              Refresh
            </button>
          ) : (
            <button
              type="button"
              onClick={onResetDemo}
              className={`inline-flex w-fit shrink-0 items-center gap-2 rounded-md border border-slate-300 bg-white px-3.5 py-2 font-mono text-xs font-semibold text-slate-700 transition-colors hover:border-emerald-600/45 hover:bg-emerald-50 hover:text-emerald-800 ${FOCUS_RING}`}
            >
              <RotateCcw className="h-3.5 w-3.5 text-emerald-600" />
              Reset Demo Data
            </button>
          )}
        </div>

        {backendMode === "supabase" && (
          <div className="mt-5">
            <AuthPanel
              user={authUser}
              onAuthChange={onAuthChange}
              promptLabel="Sign in with Supabase Auth to register NFC/QR tags and access your private inbox."
            />
          </div>
        )}

        <form onSubmit={onCreateItem} className="mt-6 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <label className="block font-mono text-xs font-semibold uppercase tracking-wide text-slate-700">
              Item Name
              <input
                value={tagTitle}
                onChange={(e) => setTagTitle(e.target.value)}
                required
                maxLength={120}
                placeholder="e.g., Blue Commuter Backpack"
                className={INPUT_CLASS}
              />
            </label>

            <label className="block font-mono text-xs font-semibold uppercase tracking-wide text-slate-700">
              Category
              <select
                value={tagCategory}
                onChange={(e) => setTagCategory(e.target.value)}
                className={INPUT_CLASS}
              >
                {ITEM_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </label>

            <label className="block font-mono text-xs font-semibold uppercase tracking-wide text-slate-700">
              Approximate Area (No Exact Address)
              <input
                value={tagApproxArea}
                onChange={(e) => setTagApproxArea(e.target.value)}
                maxLength={120}
                placeholder="e.g., Cubbon Park / MG Road"
                className={INPUT_CLASS}
              />
            </label>
          </div>

          <label className="block font-mono text-xs font-semibold uppercase tracking-wide text-slate-700">
            Safe Public Recovery Note (Shown on Scan)
            <input
              value={tagSafeNote}
              onChange={(e) => setTagSafeNote(e.target.value)}
              maxLength={400}
              placeholder="Never include your phone number, email, or home address."
              className={INPUT_CLASS}
            />
          </label>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="submit"
              disabled={tagSubmitting}
              className={`inline-flex items-center gap-2 rounded-md bg-emerald-600 px-5 py-2.5 font-mono text-sm font-semibold text-white shadow-xs transition-all duration-150 hover:-translate-y-0.5 hover:bg-emerald-700 hover:shadow-md disabled:opacity-60 motion-reduce:transition-none motion-reduce:hover:translate-y-0 ${FOCUS_RING}`}
            >
              <Tag className="h-4 w-4" />
              {tagSubmitting
                ? "Generating Tag..."
                : "Register Item & Create NFC/QR Tag"}
            </button>
            <span className="font-mono text-xs text-slate-600">
              Only safe item details appear when tapped—your contact info stays
              hidden.
            </span>
          </div>
        </form>

        {tagNotice && (
          <div
            role="status"
            aria-live="polite"
            className={`mt-4 flex flex-wrap items-center justify-between gap-3 rounded-md border p-3.5 font-mono text-xs ${
              tagNotice.kind === "error"
                ? "border-rose-300 bg-rose-50 text-rose-900"
                : "border-emerald-600/35 bg-emerald-50 text-emerald-950"
            }`}
          >
            <span>{tagNotice.text}</span>
            {tagNotice.itemId && (
              <button
                type="button"
                onClick={() => onOpenTagModal(tagNotice.itemId)}
                className={`rounded-md bg-emerald-600 px-3 py-1.5 font-mono text-xs font-semibold text-white hover:bg-emerald-700 ${FOCUS_RING}`}
              >
                Open NFC &amp; QR Setup
              </button>
            )}
          </div>
        )}

        <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2">
          {protectedItems.length === 0 ? (
            <div className="col-span-full rounded-md border border-slate-200 bg-white/85 p-5 font-mono text-xs text-slate-600">
              {backendMode === "supabase" && !authUser
                ? "Sign in above to view or create your protected NFC/QR items."
                : "No protected items registered yet. Create one above to generate your NFC/QR recovery link."}
            </div>
          ) : (
            protectedItems.map((item) => (
              <article
                key={item.id}
                className="flex flex-col justify-between rounded-lg border border-slate-200/90 bg-white/95 p-5 shadow-xs transition-all duration-150 hover:-translate-y-0.5 hover:border-emerald-600/45 hover:shadow-md motion-reduce:transition-none motion-reduce:hover:translate-y-0"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`rounded-md border px-2.5 py-0.5 font-mono text-[11px] font-bold uppercase ${
                        item.isActive === false
                          ? "border-rose-300 bg-rose-50 text-rose-800"
                          : "border-emerald-600/30 bg-emerald-50 text-emerald-800"
                      }`}
                    >
                      {item.isActive === false ? "Token Revoked" : "NFC + QR Protected"}
                    </span>
                    <span className="font-mono text-xs text-slate-600">
                      ~{item.approxArea || "Public Hub"}
                    </span>
                  </div>
                  <h3 className="mt-3 text-lg font-extrabold text-slate-950 break-words">
                    {item.title}
                  </h3>
                  <p className="mt-1 font-mono text-xs font-semibold text-emerald-800">
                    {item.category}
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-slate-700 break-words">
                    {item.safeNote}
                  </p>
                </div>

                <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-3.5">
                  <button
                    type="button"
                    onClick={() => onOpenTagModal(item.id)}
                    className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-md bg-emerald-600 px-3 py-2 font-mono text-xs font-semibold text-white transition-colors hover:bg-emerald-700 ${FOCUS_RING}`}
                  >
                    <Smartphone className="h-3.5 w-3.5" />
                    {item.isActive === false
                      ? "Re-activate / Rotate Tag"
                      : "Write NFC / QR Backup"}
                  </button>
                  {item.isActive !== false && item.token && (
                    <Link
                      href={`/recover/${item.token}`}
                      className={`inline-flex items-center justify-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-2 font-mono text-xs font-semibold text-slate-800 transition-colors hover:border-emerald-600/45 hover:bg-emerald-50 hover:text-emerald-800 ${FOCUS_RING}`}
                    >
                      <ExternalLink className="h-3.5 w-3.5 text-emerald-600" />
                      Simulate Tap
                    </Link>
                  )}
                </div>
              </article>
            ))
          )}
        </div>
      </div>
    </section>
  );
}
