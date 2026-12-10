"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import {
  Copy,
  MessageSquare,
  RefreshCw,
  Smartphone,
  X,
} from "lucide-react";
import { FOCUS_RING } from "@/lib/ui";

export default function RecoveryTagModal({
  entity,
  qrDataUrl,
  copiedLink,
  nfcSupported,
  nfcWriting,
  nfcStatus,
  onClose,
  onCopyUrl,
  onWriteNfc,
  onRotateToken,
  onRevokeToken,
}) {
  const closeBtnRef = useRef(null);

  useEffect(() => {
    closeBtnRef.current?.focus();
  }, [entity?.id]);

  if (!entity) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-dialog-title"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs"
    >
      <div className="liquid-glass max-h-[90vh] w-full max-w-md overflow-y-auto rounded-lg bg-white/95 p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <span className="font-mono text-xs font-bold uppercase tracking-wider text-emerald-700">
              Revocable NFC &amp; Backup QR Link
            </span>
            <h3
              id="qr-dialog-title"
              className="mt-1 text-xl font-extrabold text-slate-950 break-words"
            >
              {entity.title}
            </h3>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Close QR and NFC dialog"
            className={`rounded-md border border-slate-300 bg-white p-1.5 text-slate-700 transition-colors hover:border-emerald-600/50 hover:bg-emerald-50 ${FOCUS_RING}`}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-2.5 text-xs leading-relaxed text-slate-700">
          NFC and QR share the same revocable token. Scanning opens this
          item&rsquo;s safe recovery page to message you privately.
        </p>

        {/* Web NFC Tag Writing Section */}
        <div className="mt-4 rounded-md border border-emerald-600/25 bg-emerald-50/60 p-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-wide text-emerald-950">
              <Smartphone className="h-3.5 w-3.5 text-emerald-700" />
              Primary: Write NFC Tag
            </span>
            <span className="font-mono text-[11px] text-emerald-800">
              {nfcSupported ? "Web NFC Ready" : "Fallback Mode"}
            </span>
          </div>

          {nfcSupported ? (
            <button
              type="button"
              disabled={nfcWriting}
              onClick={() => onWriteNfc(entity.token)}
              className={`mt-2.5 flex w-full items-center justify-center gap-2 rounded-md bg-emerald-600 px-3 py-2 font-mono text-xs font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-60 ${FOCUS_RING}`}
            >
              <Smartphone className="h-3.5 w-3.5" />
              {nfcWriting ? "Waiting for NFC Tag..." : "Write NFC Tag"}
            </button>
          ) : (
            <div className="mt-2 space-y-2">
              <p className="text-xs leading-relaxed text-slate-700">
                Web NFC requires Chrome on Android over HTTPS. Copy the recovery
                URL for an NFC tag-writing app, or use the QR code below.
              </p>
              <button
                type="button"
                onClick={() => onCopyUrl(entity.token)}
                className={`flex w-full items-center justify-center gap-1.5 rounded-md border border-emerald-600/35 bg-white px-3 py-2 font-mono text-xs font-semibold text-emerald-900 transition-colors hover:bg-emerald-50 ${FOCUS_RING}`}
              >
                <Copy className="h-3.5 w-3.5 text-emerald-700" />
                {copiedLink ? "Recovery URL Copied" : "Copy URL for NFC App"}
              </button>
            </div>
          )}

          {nfcStatus && (
            <div
              role="status"
              aria-live="polite"
              className={`mt-2.5 rounded-md border p-2.5 font-mono text-xs ${
                nfcStatus.kind === "success"
                  ? "border-emerald-600/35 bg-white text-emerald-900"
                  : nfcStatus.kind === "pending"
                  ? "border-slate-300 bg-white text-slate-800"
                  : "border-rose-300 bg-rose-50 text-rose-900"
              }`}
            >
              {nfcStatus.text}
            </div>
          )}
        </div>

        {/* Backup QR Code */}
        <div className="mt-4 flex flex-col items-center rounded-md border border-slate-200 bg-white p-4">
          <span className="mb-2 font-mono text-[11px] font-bold uppercase tracking-wider text-slate-600">
            Backup QR Code
          </span>
          {qrDataUrl ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={qrDataUrl}
              alt={`QR code for ${entity.title}`}
              width={180}
              height={180}
              className="h-40 w-40 rounded-md border border-slate-100"
            />
          ) : (
            <div className="flex h-40 w-40 items-center justify-center font-mono text-xs text-slate-600">
              Generating QR...
            </div>
          )}
          <code className="mt-3 w-full break-all rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-center font-mono text-xs text-slate-800">
            /recover/{entity.token}
          </code>
        </div>

        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <button
            type="button"
            onClick={() => onCopyUrl(entity.token)}
            className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-2 font-mono text-xs font-semibold text-slate-800 transition-colors hover:border-emerald-600/50 hover:bg-emerald-50 ${FOCUS_RING}`}
          >
            <Copy className="h-3.5 w-3.5 text-emerald-600" />
            {copiedLink ? "Copied Link" : "Copy Link"}
          </button>
          <Link
            href={`/recover/${entity.token}`}
            onClick={onClose}
            className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-md bg-emerald-600 px-3 py-2 font-mono text-xs font-semibold text-white transition-colors hover:bg-emerald-700 ${FOCUS_RING}`}
          >
            <MessageSquare className="h-3.5 w-3.5" />
            Open Item Page
          </Link>
        </div>

        <div className="mt-2.5 flex flex-col gap-2 sm:flex-row">
          <button
            type="button"
            onClick={onRotateToken}
            className={`flex flex-1 items-center justify-center gap-1.5 rounded-md border border-emerald-600/35 bg-emerald-50 px-3 py-2 font-mono text-xs font-semibold text-emerald-900 transition-colors hover:bg-emerald-100 ${FOCUS_RING}`}
          >
            <RefreshCw className="h-3.5 w-3.5 text-emerald-700" />
            Rotate Token
          </button>
          <button
            type="button"
            onClick={onRevokeToken}
            className={`flex flex-1 items-center justify-center gap-1.5 rounded-md border border-rose-300 bg-rose-50 px-3 py-2 font-mono text-xs font-semibold text-rose-900 transition-colors hover:bg-rose-100 ${FOCUS_RING}`}
          >
            <X className="h-3.5 w-3.5 text-rose-700" />
            Revoke Link
          </button>
        </div>
      </div>
    </div>
  );
}
