"use client";

import dynamic from "next/dynamic";
import {
  Lock,
  MapPin,
  Plus,
  QrCode,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { ITEM_CATEGORIES } from "@/lib/constants";
import { APPROXIMATE_ZONES, fuzzCoordinate } from "@/lib/matching";
import { FOCUS_RING, INPUT_CLASS } from "@/lib/ui";

const FoundMap = dynamic(() => import("@/components/FoundMap"), {
  ssr: false,
  loading: () => (
    <div className="flex h-72 w-full items-center justify-center rounded-md border border-slate-200 bg-slate-50 font-mono text-xs text-slate-600 sm:h-96">
      Loading interactive OpenStreetMap...
    </div>
  ),
});

export default function ReportsDirectorySection({
  backendMode,
  reports,
  filteredReports,
  filterType,
  setFilterType,
  matches,
  matchEngine,
  aiLoading,
  aiNotice,
  onEnhanceMatchesWithAi,
  verifiedIds,
  reportForm,
  onSelectPresetZone,
  onMapSelectPoint,
  onSubmitReport,
  onOpenReportModal,
  onOpenVerifyModal,
}) {
  const {
    reportType,
    setReportType,
    title,
    setTitle,
    category,
    setCategory,
    eventDate,
    setEventDate,
    zoneId,
    locationMode,
    setLocationMode,
    hasPickedPoint,
    customZoneLabel,
    setCustomZoneLabel,
    selectedLat,
    setSelectedLat,
    selectedLng,
    setSelectedLng,
    description,
    setDescription,
    question,
    setQuestion,
    answer,
    setAnswer,
    submittingReport,
    formNotice,
  } = reportForm;

  return (
    <>
      {/* Optional Regular Lost & Found Reports (No NFC Required) */}
      <section id="report" className="scroll-mt-24">
        <div className="liquid-glass rounded-lg p-6 sm:p-8">
          <div className="border-b border-slate-200/80 pb-5">
            <span className="font-mono text-xs font-bold uppercase tracking-wider text-emerald-700">
              Optional Browse &amp; Report (No NFC Required)
            </span>
            <h2 className="mt-1.5 text-2xl font-extrabold text-slate-950 sm:text-3xl">
              Submit a Regular Lost or Found Report
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
              If an item does not have an NFC or QR tag, report it here using
              an approximate area preset or rounded map point.
            </p>
          </div>

          <form onSubmit={onSubmitReport} className="mt-6 space-y-5">
            <div className="flex flex-wrap gap-2">
              {[
                { id: "lost", label: "Report Lost Item" },
                { id: "found", label: "Report Found Item" },
              ].map((option) => {
                const active = reportType === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setReportType(option.id)}
                    className={`rounded-md border px-4 py-2 font-mono text-xs font-semibold transition-all duration-150 motion-reduce:transition-none sm:text-sm ${FOCUS_RING} ${
                      active
                        ? "border-emerald-600 bg-emerald-600 text-white shadow-xs"
                        : "border-slate-300 bg-white text-slate-700 hover:border-emerald-600/45 hover:bg-emerald-50 hover:text-emerald-800"
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <label className="block font-mono text-xs font-semibold uppercase tracking-wide text-slate-700">
                Item Title
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                  maxLength={120}
                  placeholder={
                    reportType === "lost"
                      ? "e.g., Silver Keychain with Tile"
                      : "e.g., Found Silver Keychain"
                  }
                  className={INPUT_CLASS}
                />
              </label>

              <label className="block font-mono text-xs font-semibold uppercase tracking-wide text-slate-700">
                Category
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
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
                Date {reportType === "lost" ? "Lost" : "Found"}
                <input
                  type="date"
                  value={eventDate}
                  onChange={(e) => setEventDate(e.target.value)}
                  required
                  className={INPUT_CLASS}
                />
              </label>
            </div>

            <div className="rounded-md border border-slate-200/90 bg-white/80 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-emerald-600" />
                  <span className="font-mono text-xs font-bold uppercase tracking-wide text-slate-800">
                    Approximate Area (Manual Selection, No Live GPS)
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { id: "preset", label: "Area Presets" },
                    { id: "map", label: "Pick on Map" },
                    { id: "manual", label: "Manual Coords" },
                  ].map((modeBtn) => (
                    <button
                      key={modeBtn.id}
                      type="button"
                      aria-pressed={locationMode === modeBtn.id}
                      onClick={() => setLocationMode(modeBtn.id)}
                      className={`rounded-md border px-2.5 py-1 font-mono text-[11px] font-semibold transition-colors ${FOCUS_RING} ${
                        locationMode === modeBtn.id
                          ? "border-emerald-600 bg-emerald-600 text-white"
                          : "border-slate-300 bg-white text-emerald-800 hover:border-emerald-600/50 hover:bg-emerald-50"
                      }`}
                    >
                      {modeBtn.label}
                    </button>
                  ))}
                </div>
              </div>

              {locationMode === "preset" && (
                <label className="mt-3 block font-mono text-xs font-medium text-slate-700">
                  Select nearest public hub (~350m privacy zone)
                  <select
                    value={zoneId}
                    onChange={(e) => onSelectPresetZone(e.target.value)}
                    className={INPUT_CLASS}
                  >
                    {APPROXIMATE_ZONES.map((z) => (
                      <option key={z.id} value={z.id}>
                        {z.label}
                      </option>
                    ))}
                  </select>
                </label>
              )}

              {locationMode === "map" && (
                <div className="mt-3 space-y-2">
                  <p className="text-xs text-slate-700">
                    Click anywhere on the{" "}
                    <a
                      href="#map"
                      className={`font-semibold text-emerald-800 underline ${FOCUS_RING}`}
                    >
                      Optional Map below
                    </a>{" "}
                    to choose an approximate area. Current rounded point:{" "}
                    <strong className="text-slate-900">
                      {fuzzCoordinate(selectedLat)}, {fuzzCoordinate(selectedLng)}
                    </strong>
                  </p>
                  <label className="block font-mono text-xs text-slate-700">
                    Approximate Area Label
                    <input
                      value={customZoneLabel}
                      onChange={(e) => setCustomZoneLabel(e.target.value)}
                      maxLength={120}
                      placeholder="e.g., MG Road Metro Gate"
                      className={INPUT_CLASS}
                    />
                  </label>
                </div>
              )}

              {locationMode === "manual" && (
                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <label className="block font-mono text-xs text-slate-700">
                    Area Name
                    <input
                      value={customZoneLabel}
                      onChange={(e) => setCustomZoneLabel(e.target.value)}
                      maxLength={120}
                      placeholder="e.g., Indiranagar 100ft Rd"
                      className={INPUT_CLASS}
                    />
                  </label>
                  <label className="block font-mono text-xs text-slate-700">
                    Approx. Latitude
                    <input
                      type="number"
                      step="any"
                      value={selectedLat}
                      onChange={(e) => setSelectedLat(e.target.value)}
                      className={INPUT_CLASS}
                    />
                  </label>
                  <label className="block font-mono text-xs text-slate-700">
                    Approx. Longitude
                    <input
                      type="number"
                      step="any"
                      value={selectedLng}
                      onChange={(e) => setSelectedLng(e.target.value)}
                      className={INPUT_CLASS}
                    />
                  </label>
                </div>
              )}
            </div>

            <label className="block font-mono text-xs font-semibold uppercase tracking-wide text-slate-700">
              Description &amp; Identifying Clues
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
                maxLength={1000}
                placeholder="Describe color, brand, scratches, or unique markings without revealing your private verification answer."
                className={INPUT_CLASS}
              />
            </label>

            {reportType === "found" && (
              <div className="grid grid-cols-1 gap-4 rounded-md border border-emerald-600/25 bg-emerald-50/70 p-4 sm:grid-cols-2">
                <label className="block font-mono text-xs font-semibold uppercase tracking-wide text-emerald-900">
                  Private Verification Question
                  <input
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    required
                    maxLength={200}
                    placeholder="e.g., What sticker is inside the pouch?"
                    className={INPUT_CLASS}
                  />
                </label>
                <label className="block font-mono text-xs font-semibold uppercase tracking-wide text-emerald-900">
                  Private Answer (Hidden from Public)
                  <input
                    value={answer}
                    onChange={(e) => setAnswer(e.target.value)}
                    required
                    maxLength={120}
                    placeholder="e.g., yellow star"
                    className={INPUT_CLASS}
                  />
                </label>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="submit"
                disabled={submittingReport}
                className={`inline-flex items-center gap-2 rounded-md bg-emerald-600 px-5 py-2.5 font-mono text-sm font-semibold text-white shadow-xs transition-all duration-150 hover:-translate-y-0.5 hover:bg-emerald-700 hover:shadow-md disabled:opacity-60 motion-reduce:transition-none motion-reduce:hover:translate-y-0 ${FOCUS_RING}`}
              >
                <Plus className="h-4 w-4" />
                {submittingReport
                  ? "Saving..."
                  : `Save ${reportType === "lost" ? "Lost" : "Found"} Report`}
              </button>
              <span className="font-mono text-xs text-slate-600">
                Coordinates are rounded (~350m) so exact locations stay private.
              </span>
            </div>
          </form>

          {formNotice && (
            <div
              role="status"
              aria-live="polite"
              className={`mt-5 flex flex-wrap items-center justify-between gap-3 rounded-md border p-4 font-mono text-xs sm:text-sm ${
                formNotice.kind === "error"
                  ? "border-rose-300 bg-rose-50 text-rose-900"
                  : "border-emerald-600/35 bg-emerald-50 text-emerald-950"
              }`}
            >
              <span>{formNotice.text}</span>
              {formNotice.isFound && formNotice.reportId && (
                <button
                  type="button"
                  onClick={() => onOpenReportModal(formNotice.reportId)}
                  className={`inline-flex items-center gap-1.5 rounded-md bg-emerald-600 px-3 py-1.5 font-mono text-xs font-semibold text-white hover:bg-emerald-700 ${FOCUS_RING}`}
                >
                  <QrCode className="h-3.5 w-3.5" />
                  QR &amp; NFC Tag
                </button>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Optional Map (Bengaluru Default) */}
      <section id="map" className="scroll-mt-24">
        <div className="liquid-glass rounded-lg p-6 sm:p-8">
          <div className="flex flex-col justify-between gap-4 border-b border-slate-200/80 pb-4 sm:flex-row sm:items-end">
            <div className="max-w-2xl">
              <span className="font-mono text-xs font-bold uppercase tracking-wider text-emerald-700">
                Optional Browse &amp; Public Handoff Map
              </span>
              <h2 className="mt-1.5 text-2xl font-extrabold text-slate-950 sm:text-3xl">
                Approximate Report Areas (Bengaluru)
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-700">
                Browse regular lost/found reports without NFC, or click the map
                to pick a safe public meeting area. Live user tracking is never
                used.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 font-mono text-xs text-slate-700">
              <span className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1">
                <span className="h-2.5 w-2.5 rounded-xs bg-emerald-600" />
                Found (~350m)
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1">
                <span className="h-2.5 w-2.5 rounded-xs bg-amber-600" />
                Lost (~350m)
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-600/35 bg-emerald-50 px-2.5 py-1 text-emerald-900">
                <span className="h-2.5 w-2.5 rounded-xs border-2 border-emerald-800 bg-white" />
                Selected Area
              </span>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs font-semibold text-slate-600">
              Public hubs:
            </span>
            {APPROXIMATE_ZONES.map((z) => (
              <button
                key={z.id}
                type="button"
                aria-pressed={zoneId === z.id && locationMode === "preset" && hasPickedPoint}
                onClick={() => {
                  setLocationMode("preset");
                  onSelectPresetZone(z.id);
                }}
                className={`rounded-md border px-2.5 py-1 font-mono text-xs transition-colors ${FOCUS_RING} ${
                  zoneId === z.id && locationMode === "preset" && hasPickedPoint
                    ? "border-emerald-600 bg-emerald-600 font-semibold text-white"
                    : "border-slate-300 bg-white text-slate-700 hover:border-emerald-600/45 hover:bg-emerald-50 hover:text-emerald-800"
                }`}
              >
                {z.label}
              </button>
            ))}
          </div>

          <div className="mt-4">
            <FoundMap
              reports={reports}
              selectedPoint={
                hasPickedPoint
                  ? {
                      lat: Number(selectedLat),
                      lng: Number(selectedLng),
                    }
                  : null
              }
              onSelectPoint={onMapSelectPoint}
            />
          </div>
        </div>
      </section>

      {/* Explainable Matching + Optional Server-Side Gemini AI Enhancement */}
      <section id="matches" className="scroll-mt-24">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="max-w-2xl">
            <span className="font-mono text-xs font-bold uppercase tracking-wider text-emerald-700">
              Explainable Matching (Regular Reports)
            </span>
            <h2 className="mt-1.5 text-2xl font-extrabold text-slate-950 sm:text-3xl">
              Potential Lost &amp; Found Matches ({matches.length})
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-700">
              Deterministic scoring across category, keywords, date window, and
              proximity—with optional server-side Gemini semantic matching.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-[11px] font-semibold text-slate-700">
              Engine:{" "}
              {matchEngine === "gemini-hybrid"
                ? "Gemini + Rules"
                : "Rule-Based Fallback"}
            </span>
            <button
              type="button"
              disabled={aiLoading || reports.length === 0}
              onClick={onEnhanceMatchesWithAi}
              className={`inline-flex items-center gap-1.5 rounded-md border border-emerald-600/40 bg-emerald-50 px-3.5 py-1.5 font-mono text-xs font-semibold text-emerald-900 transition-colors hover:bg-emerald-100 disabled:opacity-60 ${FOCUS_RING}`}
            >
              <Sparkles className="h-3.5 w-3.5 text-emerald-700" />
              {aiLoading ? "Scoring with Gemini..." : "Enhance with Gemini AI"}
            </button>
          </div>
        </div>

        {aiNotice && (
          <p
            role="status"
            aria-live="polite"
            className="mt-3 rounded-md border border-emerald-600/25 bg-white px-3.5 py-2 font-mono text-xs text-slate-700"
          >
            {aiNotice}
          </p>
        )}

        {matches.length === 0 ? (
          <div className="mt-6 rounded-lg border border-slate-200 bg-white/90 p-6 font-mono text-sm text-slate-700">
            No matching pairs scored 40% or higher yet.
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-2">
            {matches.map((match) => {
              const isVerified = Boolean(verifiedIds[match.found.id]);
              return (
                <article
                  key={match.id}
                  className="liquid-glass flex flex-col justify-between rounded-lg p-5 transition-all duration-150 hover:-translate-y-0.5 hover:border-emerald-600/40 hover:shadow-md motion-reduce:transition-none motion-reduce:hover:translate-y-0 sm:p-6"
                >
                  <div>
                    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200/80 pb-4">
                      <div className="min-w-0">
                        <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                          {match.lost.category}
                        </span>
                        <h3 className="mt-1 text-xl font-extrabold text-slate-950 break-words">
                          {match.lost.title}
                        </h3>
                        <p className="mt-1 text-xs text-slate-600">
                          Paired with:{" "}
                          <strong className="text-slate-900">
                            {match.found.title}
                          </strong>
                        </p>
                      </div>
                      <span className="shrink-0 rounded-md bg-emerald-600 px-2.5 py-1 font-mono text-xs font-bold text-white">
                        {match.score}% Match
                      </span>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2">
                      {match.reasons.map((reason) => (
                        <span
                          key={reason}
                          className="inline-flex items-center gap-1 rounded-md border border-emerald-600/25 bg-emerald-50/90 px-2.5 py-1 font-mono text-xs font-medium text-emerald-900"
                        >
                          <Sparkles className="h-3 w-3 shrink-0 text-emerald-600" />
                          <span>{reason}</span>
                        </span>
                      ))}
                    </div>

                    <div className="mt-4 rounded-md border border-slate-200/90 bg-white/85 p-3 font-mono text-xs text-slate-700">
                      <span className="font-semibold text-slate-900">
                        Private verification question:
                      </span>{" "}
                      {match.found.question}
                    </div>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-2.5 pt-2">
                    <button
                      type="button"
                      onClick={() => onOpenVerifyModal(match.found, match)}
                      className={`inline-flex items-center gap-2 rounded-md px-4 py-2 font-mono text-xs font-semibold transition-all duration-150 motion-reduce:transition-none ${FOCUS_RING} ${
                        isVerified
                          ? "border border-emerald-600/35 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                          : "bg-emerald-600 text-white shadow-xs hover:-translate-y-0.5 hover:bg-emerald-700 motion-reduce:hover:translate-y-0"
                      }`}
                    >
                      <ShieldCheck className="h-4 w-4" />
                      {isVerified ? "Ownership Verified" : "Verify Ownership"}
                    </button>

                    {match.found.token && (
                      <button
                        type="button"
                        onClick={() => onOpenReportModal(match.found.id)}
                        className={`inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3.5 py-2 font-mono text-xs font-semibold text-slate-700 transition-colors hover:border-emerald-600/45 hover:bg-emerald-50 hover:text-emerald-800 ${FOCUS_RING}`}
                      >
                        <QrCode className="h-3.5 w-3.5 text-emerald-600" />
                        QR / NFC Link
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Active Regular Reports */}
      <section id="reports" className="scroll-mt-24">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="max-w-2xl">
            <span className="font-mono text-xs font-bold uppercase tracking-wider text-emerald-700">
              {backendMode === "supabase"
                ? "Shared Directory"
                : "Browser-Saved Directory"}
            </span>
            <h2 className="mt-1.5 text-2xl font-extrabold text-slate-950 sm:text-3xl">
              Regular Lost &amp; Found Reports
            </h2>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {[
              { id: "all", label: `All (${reports.length})` },
              {
                id: "lost",
                label: `Lost (${reports.filter((r) => r.type === "lost").length})`,
              },
              {
                id: "found",
                label: `Found (${reports.filter((r) => r.type === "found").length})`,
              },
            ].map((tab) => {
              const active = filterType === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setFilterType(tab.id)}
                  className={`rounded-md border px-3 py-1.5 font-mono text-xs font-semibold transition-colors ${FOCUS_RING} ${
                    active
                      ? "border-emerald-600 bg-emerald-600 text-white"
                      : "border-slate-300 bg-white text-slate-700 hover:border-emerald-600/45 hover:bg-emerald-50 hover:text-emerald-800"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredReports.map((report) => {
            const isFound = report.type === "found";
            const isVerified = Boolean(verifiedIds[report.id]);
            return (
              <article
                key={report.id}
                className="flex flex-col justify-between rounded-lg border border-slate-200/90 bg-white/95 p-5 shadow-xs transition-all duration-150 hover:-translate-y-0.5 hover:border-emerald-600/45 hover:shadow-md motion-reduce:transition-none motion-reduce:hover:translate-y-0"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`rounded-md px-2.5 py-0.5 font-mono text-[11px] font-bold uppercase ${
                        isFound
                          ? "bg-emerald-600 text-white"
                          : "border border-emerald-600/35 bg-emerald-50 text-emerald-800"
                      }`}
                    >
                      {isFound ? "Found" : "Lost"}
                    </span>
                    <span className="font-mono text-xs text-slate-600">
                      {report.eventDate}
                    </span>
                  </div>

                  <h3 className="mt-3 text-lg font-extrabold text-slate-950 break-words">
                    {report.title}
                  </h3>
                  <p className="mt-1 font-mono text-xs font-semibold text-emerald-800">
                    {report.category} &bull; ~{report.zoneLabel}
                  </p>
                  <p className="mt-2.5 text-sm leading-relaxed text-slate-700 break-words">
                    {report.description}
                  </p>
                </div>

                {isFound && (
                  <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-3.5">
                    <button
                      type="button"
                      onClick={() => onOpenVerifyModal(report)}
                      className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-md bg-emerald-600 px-3 py-2 font-mono text-xs font-semibold text-white transition-colors hover:bg-emerald-700 ${FOCUS_RING}`}
                    >
                      <Lock className="h-3.5 w-3.5" />
                      {isVerified ? "Verified" : "Verify"}
                    </button>
                    {report.token && (
                      <button
                        type="button"
                        onClick={() => onOpenReportModal(report.id)}
                        className={`inline-flex items-center justify-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-2 font-mono text-xs font-semibold text-slate-800 transition-colors hover:border-emerald-600/45 hover:bg-emerald-50 hover:text-emerald-800 ${FOCUS_RING}`}
                      >
                        <QrCode className="h-3.5 w-3.5 text-emerald-600" />
                        QR / NFC
                      </button>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </section>
    </>
  );
}
