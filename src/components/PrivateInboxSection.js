"use client";

import { Send } from "lucide-react";
import { APPROXIMATE_ZONES } from "@/lib/matching";
import { FOCUS_RING, INPUT_CLASS } from "@/lib/ui";

export default function PrivateInboxSection({
  backendMode,
  authUser,
  conversations,
  activeConversation,
  onSelectConversation,
  demoInboxRole,
  onChangeDemoRole,
  handoffAreaInput,
  onChangeHandoffArea,
  replyText,
  onChangeReplyText,
  sendingReply,
  inboxNotice,
  onSendReply,
}) {
  return (
    <section id="inbox" className="scroll-mt-24">
      <div className="liquid-glass rounded-lg p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-200/80 pb-5 sm:flex-row sm:items-center">
          <div className="min-w-0">
            <span className="font-mono text-xs font-bold uppercase tracking-wider text-emerald-700">
              Private In-App Inbox
            </span>
            <h2 className="mt-1.5 text-2xl font-extrabold text-slate-950 sm:text-3xl">
              Arrange a Safe Handoff ({conversations.length})
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
              Only conversation participants can read or send messages. Phone
              numbers, emails, and exact addresses stay hidden.
            </p>
          </div>

          {backendMode === "demo" && (
            <div className="flex items-center gap-1.5 rounded-md border border-slate-200 bg-white p-1">
              <span className="px-2 font-mono text-[11px] font-semibold text-slate-600">
                Demo role:
              </span>
              {["owner", "finder"].map((role) => (
                <button
                  key={role}
                  type="button"
                  aria-pressed={demoInboxRole === role}
                  onClick={() => onChangeDemoRole(role)}
                  className={`rounded-md px-2.5 py-1 font-mono text-xs font-semibold capitalize transition-colors ${FOCUS_RING} ${
                    demoInboxRole === role
                      ? "bg-emerald-600 text-white"
                      : "text-slate-700 hover:bg-emerald-50"
                  }`}
                >
                  {role}
                </button>
              ))}
            </div>
          )}
        </div>

        {conversations.length === 0 ? (
          <div className="mt-6 rounded-md border border-slate-200 bg-white/90 p-5 font-mono text-xs text-slate-700">
            {backendMode === "supabase" && !authUser
              ? "Sign in above to read and reply to your private handoff messages."
              : "No private messages yet. Tap an NFC tag (or open a Simulate Tap link above) and click Message owner to start a thread."}
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="space-y-2.5 lg:col-span-4">
              {conversations.map((conv) => {
                const isSelected = conv.id === activeConversation?.id;
                const lastMsg =
                  conv.messages?.[conv.messages.length - 1]?.body ||
                  "No messages yet";
                return (
                  <button
                    key={conv.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => onSelectConversation(conv.id)}
                    className={`w-full rounded-md border p-3.5 text-left transition-all duration-150 motion-reduce:transition-none ${FOCUS_RING} ${
                      isSelected
                        ? "border-emerald-600/50 bg-emerald-50/90 shadow-xs"
                        : "border-slate-200 bg-white/90 hover:border-emerald-600/35 hover:bg-emerald-50/40"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] font-bold uppercase text-emerald-700">
                        {conv.status.replace("_", " ")}
                      </span>
                      <span className="font-mono text-[11px] text-slate-600">
                        {conv.counterpartLabel}
                      </span>
                    </div>
                    <p className="mt-1 font-geometric text-sm font-extrabold text-slate-950 break-words">
                      {conv.itemTitle}
                    </p>
                    <p className="mt-1 line-clamp-2 text-xs text-slate-600">
                      {lastMsg}
                    </p>
                  </button>
                );
              })}
            </div>

            {activeConversation && (
              <div className="flex flex-col justify-between rounded-md border border-slate-200 bg-white/95 p-4 sm:p-5 lg:col-span-8">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
                    <div>
                      <h3 className="text-lg font-extrabold text-slate-950">
                        {activeConversation.itemTitle}
                      </h3>
                      <p className="text-xs text-slate-600">
                        Public handoff spot:{" "}
                        <strong className="text-emerald-800">
                          {activeConversation.handoffArea || "Not chosen yet"}
                        </strong>
                      </p>
                    </div>
                    <span className="rounded-md border border-emerald-600/30 bg-emerald-50 px-2.5 py-1 font-mono text-[11px] font-bold uppercase text-emerald-800">
                      {activeConversation.status.replace("_", " ")}
                    </span>
                  </div>

                  <div className="mt-4 max-h-72 space-y-2.5 overflow-y-auto pr-1">
                    {activeConversation.messages.map((msg) => {
                      const isMine =
                        backendMode === "supabase"
                          ? msg.senderRole === activeConversation.myRole
                          : msg.senderRole === demoInboxRole;
                      return (
                        <div
                          key={msg.id}
                          className={`rounded-md border p-3 ${
                            isMine
                              ? "ml-6 border-emerald-600/30 bg-emerald-50/90"
                              : "mr-6 border-slate-200 bg-slate-50"
                          }`}
                        >
                          <div className="font-mono text-[11px] font-bold uppercase text-emerald-800">
                            {msg.senderRole === "owner"
                              ? "Item Owner"
                              : "Finder"}
                          </div>
                          <p className="mt-1 text-xs leading-relaxed text-slate-800 break-words sm:text-sm">
                            {msg.body}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <form
                  onSubmit={(e) => onSendReply(e)}
                  className="mt-4 space-y-3 border-t border-slate-200 pt-4"
                >
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <label className="block font-mono text-[11px] font-semibold uppercase text-slate-700">
                      Suggested Public Handoff Spot
                      <input
                        value={handoffAreaInput}
                        onChange={(e) => onChangeHandoffArea(e.target.value)}
                        maxLength={120}
                        placeholder="e.g., MG Road Metro Gate (noon)"
                        className={INPUT_CLASS}
                      />
                    </label>
                    <div className="flex flex-wrap items-end gap-1.5">
                      {APPROXIMATE_ZONES.slice(0, 3).map((z) => (
                        <button
                          key={z.id}
                          type="button"
                          onClick={() => onChangeHandoffArea(z.label)}
                          className={`rounded-md border border-slate-300 bg-white px-2.5 py-2 font-mono text-[11px] font-medium text-slate-700 transition-colors hover:border-emerald-600/50 hover:bg-emerald-50 ${FOCUS_RING}`}
                        >
                          {z.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-col gap-2 sm:flex-row">
                    <input
                      value={replyText}
                      onChange={(e) => onChangeReplyText(e.target.value)}
                      maxLength={1000}
                      placeholder="Write a private reply..."
                      aria-label="Write a private reply"
                      className={`flex-1 rounded-md border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-sm text-slate-900 placeholder:text-slate-500 focus:border-emerald-600 ${FOCUS_RING}`}
                    />
                    <button
                      type="submit"
                      disabled={sendingReply}
                      className={`inline-flex items-center justify-center gap-1.5 rounded-md bg-emerald-600 px-4 py-2.5 font-mono text-xs font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-60 ${FOCUS_RING}`}
                    >
                      <Send className="h-3.5 w-3.5" />
                      {sendingReply ? "Sending..." : "Send"}
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => onSendReply(null, "handoff_arranged")}
                      className={`rounded-md border border-emerald-600/35 bg-emerald-50 px-3 py-1.5 font-mono text-xs font-semibold text-emerald-900 transition-colors hover:bg-emerald-100 ${FOCUS_RING}`}
                    >
                      Mark Handoff Arranged
                    </button>
                    <button
                      type="button"
                      onClick={() => onSendReply(null, "recovered")}
                      className={`rounded-md border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs font-semibold text-slate-800 transition-colors hover:border-emerald-600/45 hover:bg-emerald-50 ${FOCUS_RING}`}
                    >
                      Mark Item Returned
                    </button>
                  </div>

                  {inboxNotice && (
                    <p
                      role="status"
                      aria-live="polite"
                      className="rounded-md border border-rose-300 bg-rose-50 px-3 py-2 font-mono text-xs text-rose-900"
                    >
                      {inboxNotice.text}
                    </p>
                  )}
                </form>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
