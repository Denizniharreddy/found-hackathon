"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";
import ProtectedTagsSection from "@/components/ProtectedTagsSection";
import PrivateInboxSection from "@/components/PrivateInboxSection";
import ReportsDirectorySection from "@/components/ReportsDirectorySection";
import RecoveryTagModal from "@/components/RecoveryTagModal";
import VerifyOwnershipModal from "@/components/VerifyOwnershipModal";
import {
  ITEM_CATEGORIES,
  MAX_VERIFICATION_ATTEMPTS,
} from "@/lib/constants";
import {
  APPROXIMATE_ZONES,
  DEMO_INBOX_KEY,
  DEMO_STORAGE_KEY,
  DEMO_TAGS_KEY,
  SEED_DEMO_CONVERSATIONS,
  SEED_DEMO_REPORTS,
  SEED_DEMO_TAGS,
  computeExplainableMatches,
  fuzzCoordinate,
  generateRecoveryToken,
} from "@/lib/matching";

export default function FoundWorkspace() {
  const [backendMode, setBackendMode] = useState("demo");
  const [loadingMode, setLoadingMode] = useState(true);
  const [authUser, setAuthUser] = useState(null);

  // Protected NFC/QR items
  const [protectedItems, setProtectedItems] = useState(SEED_DEMO_TAGS);
  const [tagTitle, setTagTitle] = useState("");
  const [tagCategory, setTagCategory] = useState(ITEM_CATEGORIES[3]);
  const [tagApproxArea, setTagApproxArea] = useState(APPROXIMATE_ZONES[0].label);
  const [tagSafeNote, setTagSafeNote] = useState(
    "If found, please message me on Found to arrange a safe public handoff."
  );
  const [tagSubmitting, setTagSubmitting] = useState(false);
  const [tagNotice, setTagNotice] = useState(null);

  // Private Inbox
  const [conversations, setConversations] = useState(SEED_DEMO_CONVERSATIONS);
  const [activeConvId, setActiveConvId] = useState(SEED_DEMO_CONVERSATIONS[0].id);
  const [replyText, setReplyText] = useState("");
  const [handoffDrafts, setHandoffDrafts] = useState({});
  const [demoInboxRole, setDemoInboxRole] = useState("owner");
  const [sendingReply, setSendingReply] = useState(false);
  const [inboxNotice, setInboxNotice] = useState(null);

  // Regular Lost/Found directory + map
  const [reports, setReports] = useState(SEED_DEMO_REPORTS);
  const [submittingReport, setSubmittingReport] = useState(false);
  const [reportType, setReportType] = useState("lost");
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState(ITEM_CATEGORIES[0]);
  const [eventDate, setEventDate] = useState("2026-12-10");
  const [zoneId, setZoneId] = useState(APPROXIMATE_ZONES[0].id);
  const [locationMode, setLocationMode] = useState("preset");
  const [hasPickedPoint, setHasPickedPoint] = useState(false);
  const [customZoneLabel, setCustomZoneLabel] = useState("");
  const [selectedLat, setSelectedLat] = useState(12.97194);
  const [selectedLng, setSelectedLng] = useState(77.59369);
  const [description, setDescription] = useState("");
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [formNotice, setFormNotice] = useState(null);
  const [filterType, setFilterType] = useState("all");

  // Optional Gemini AI matching state
  const [aiMatches, setAiMatches] = useState(null);
  const [matchEngine, setMatchEngine] = useState("rule-based");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiNotice, setAiNotice] = useState("");

  // QR & NFC dialog
  const [qrTarget, setQrTarget] = useState(null);
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [copiedLink, setCopiedLink] = useState(false);
  const [nfcSupported, setNfcSupported] = useState(false);
  const [nfcWriting, setNfcWriting] = useState(false);
  const [nfcStatus, setNfcStatus] = useState(null);

  // Ownership verification dialog
  const [verifyTarget, setVerifyTarget] = useState(null);
  const [verifyInput, setVerifyInput] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [attemptMap, setAttemptMap] = useState({});
  const [verifiedIds, setVerifiedIds] = useState({});
  const [verifyFeedback, setVerifyFeedback] = useState(null);

  const loadLocalDemoAll = useCallback(() => {
    const readOrSeed = (key, fallback, setter) => {
      try {
        const raw = localStorage.getItem(key);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setter(parsed);
            return parsed;
          }
        }
        localStorage.setItem(key, JSON.stringify(fallback));
        setter(fallback);
        return fallback;
      } catch {
        setter(fallback);
        return fallback;
      }
    };

    readOrSeed(DEMO_TAGS_KEY, SEED_DEMO_TAGS, setProtectedItems);
    const inbox = readOrSeed(
      DEMO_INBOX_KEY,
      SEED_DEMO_CONVERSATIONS,
      setConversations
    );
    setActiveConvId((prev) =>
      inbox.some((c) => c.id === prev) ? prev : inbox[0]?.id || ""
    );
    readOrSeed(DEMO_STORAGE_KEY, SEED_DEMO_REPORTS, setReports);
  }, []);

  const refreshAll = useCallback(async () => {
    setLoadingMode(true);
    try {
      // Check /api/reports first to avoid extra /api/tags and /api/conversations
      // calls when Supabase is not configured.
      const reportsRes = await fetch("/api/reports", { cache: "no-store" });
      if (reportsRes.ok) {
        const reportsData = await reportsRes.json();
        if (reportsData.mode === "supabase") {
          setBackendMode("supabase");
          setReports(
            Array.isArray(reportsData.reports) ? reportsData.reports : []
          );
          const recovered = {};
          for (const r of reportsData.reports || []) {
            if (r.status === "recovered") recovered[r.id] = true;
          }
          setVerifiedIds(recovered);

          if (reportsData.warning) {
            setTagNotice({ kind: "error", text: reportsData.warning });
          }

          const [tagsRes, convRes] = await Promise.all([
            fetch("/api/tags", { cache: "no-store" }),
            fetch("/api/conversations", { cache: "no-store" }),
          ]);

          if (tagsRes.ok) {
            const tagsData = await tagsRes.json();
            setAuthUser(tagsData.user || null);
            setProtectedItems(
              Array.isArray(tagsData.items) ? tagsData.items : []
            );
          } else if (tagsRes.status >= 500) {
            const errData = await tagsRes.json().catch(() => ({}));
            setTagNotice({
              kind: "error",
              text: errData.error || "Unable to load protected items.",
            });
          }

          if (convRes.ok) {
            const convData = await convRes.json();
            const list = Array.isArray(convData.conversations)
              ? convData.conversations
              : [];
            setConversations(list);
            setActiveConvId((prev) =>
              list.some((c) => c.id === prev) ? prev : list[0]?.id || ""
            );
          } else if (convRes.status >= 500) {
            const errData = await convRes.json().catch(() => ({}));
            setInboxNotice({
              kind: "error",
              text: errData.error || "Unable to load private inbox.",
            });
          }

          setLoadingMode(false);
          return;
        }
      } else if (reportsRes.status >= 500) {
        const errData = await reportsRes.json().catch(() => ({}));
        setTagNotice({
          kind: "error",
          text:
            errData.error ||
            "Supabase query failed (check database SQL grants). Showing local demo data for now.",
        });
      }
    } catch {
      // Fall back cleanly to local demo storage
    }

    setBackendMode("demo");
    setAuthUser(null);
    loadLocalDemoAll();
    setLoadingMode(false);
  }, [loadLocalDemoAll]);

  useEffect(() => {
    const timer = setTimeout(() => {
      refreshAll();
      setNfcSupported(
        typeof window !== "undefined" && "NDEFReader" in window
      );
    }, 0);
    return () => clearTimeout(timer);
  }, [refreshAll]);

  function persistDemo(key, next, setter) {
    setter(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {}
  }

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === activeConvId) || null,
    [conversations, activeConvId]
  );

  const handoffAreaInput =
    handoffDrafts[activeConvId] ?? activeConversation?.handoffArea ?? "";

  function setHandoffAreaInput(value) {
    if (!activeConvId) return;
    setHandoffDrafts((prev) => ({ ...prev, [activeConvId]: value }));
  }

  const ruleMatches = useMemo(
    () => computeExplainableMatches(reports),
    [reports]
  );
  const matches = aiMatches || ruleMatches;

  const filteredReports = useMemo(() => {
    if (filterType === "all") return reports;
    return reports.filter((r) => r.type === filterType);
  }, [reports, filterType]);

  const activeQrEntity = useMemo(() => {
    if (!qrTarget) return null;
    if (qrTarget.source === "tag") {
      return protectedItems.find((t) => t.id === qrTarget.id) || null;
    }
    return reports.find((r) => r.id === qrTarget.id) || null;
  }, [qrTarget, protectedItems, reports]);

  useEffect(() => {
    if (!activeQrEntity?.token) return;
    let cancelled = false;
    const origin =
      typeof window !== "undefined" ? window.location.origin : "";
    const recoveryUrl = `${origin}/recover/${activeQrEntity.token}`;

    QRCode.toDataURL(recoveryUrl, {
      width: 240,
      margin: 2,
      color: { dark: "#064e3b", light: "#ffffff" },
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl("");
      });

    return () => {
      cancelled = true;
    };
  }, [activeQrEntity]);

  useEffect(() => {
    if (!qrTarget && !verifyTarget) return;
    function onKeyDown(event) {
      if (event.key === "Escape") {
        setQrTarget(null);
        setVerifyTarget(null);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [qrTarget, verifyTarget]);

  async function handleEnhanceMatchesWithAi() {
    setAiLoading(true);
    setAiNotice("");
    try {
      const safePayload = reports.map((r) => ({
        id: r.id,
        type: r.type,
        title: r.title,
        category: r.category,
        description: r.description,
        eventDate: r.eventDate,
        zoneLabel: r.zoneLabel,
        approxLat: r.approxLat,
        approxLng: r.approxLng,
        question: r.question,
        token: r.token,
      }));
      const res = await fetch("/api/match-ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reports: safePayload }),
      });
      const data = await res.json();
      if (res.ok && Array.isArray(data.matches)) {
        setAiMatches(data.matches);
        setMatchEngine(data.engine || "rule-based");
        setAiNotice(
          data.geminiConfigured
            ? data.engine === "gemini-hybrid"
              ? "Matches enhanced with server-side Gemini semantic scoring (safe public fields only)."
              : "Gemini API returned a fallback response; showing deterministic rule-based matches."
            : "Server Gemini AI key is not configured; using reliable rule-based matching."
        );
      }
    } catch {
      setAiNotice("Could not reach AI matching route; keeping rule-based matches.");
    } finally {
      setAiLoading(false);
    }
  }

  async function handleCreateProtectedItem(event) {
    event.preventDefault();
    setTagNotice(null);

    if (backendMode === "supabase") {
      if (!authUser) {
        setTagNotice({
          kind: "error",
          text: "Please sign in above to register an item and write an NFC/QR tag.",
        });
        return;
      }
      setTagSubmitting(true);
      try {
        const res = await fetch("/api/tags", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: tagTitle.trim(),
            category: tagCategory,
            approxArea: tagApproxArea.trim(),
            safeNote: tagSafeNote.trim(),
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setTagNotice({
            kind: "error",
            text: data.error || "Could not register item.",
          });
          setTagSubmitting(false);
          return;
        }
        setProtectedItems((prev) => [data.item, ...prev]);
        setTagTitle("");
        setTagNotice({
          kind: "success",
          text: "Item registered in Supabase. Write its NFC tag or download the backup QR code.",
          itemId: data.item.id,
        });
      } catch {
        setTagNotice({
          kind: "error",
          text: "Network error while saving protected item.",
        });
      } finally {
        setTagSubmitting(false);
      }
      return;
    }

    const newItem = {
      id: `tag-${Date.now()}`,
      kind: "protected_item",
      title: tagTitle.trim(),
      category: tagCategory,
      approxArea: tagApproxArea.trim() || "Bengaluru Public Hub",
      safeNote:
        tagSafeNote.trim() ||
        "If found, please message me on Found to arrange a safe public handoff.",
      token: generateRecoveryToken(),
      isActive: true,
      createdAt: new Date().toISOString(),
    };
    persistDemo(DEMO_TAGS_KEY, [newItem, ...protectedItems], setProtectedItems);
    setTagTitle("");
    setTagNotice({
      kind: "success",
      text: "Item registered in browser demo storage with a revocable NFC/QR token.",
      itemId: newItem.id,
    });
  }

  async function handleManageToken(action = "rotate") {
    if (!qrTarget || !activeQrEntity) return;
    setCopiedLink(false);
    setNfcStatus(null);

    if (backendMode === "supabase") {
      const endpoint =
        qrTarget.source === "tag"
          ? `/api/tags/${activeQrEntity.id}/rotate-token`
          : `/api/reports/${activeQrEntity.id}/rotate-token`;
      try {
        const res = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action }),
        });
        const data = await res.json();
        if (res.ok) {
          if (qrTarget.source === "tag" && data.item) {
            setProtectedItems((prev) =>
              prev.map((item) =>
                item.id === activeQrEntity.id ? data.item : item
              )
            );
          } else if (qrTarget.source === "report" && data.report) {
            setReports((prev) =>
              prev.map((r) => (r.id === activeQrEntity.id ? data.report : r))
            );
          }
          if (action === "revoke") {
            setQrTarget(null);
          }
        }
      } catch {}
      return;
    }

    const freshToken = generateRecoveryToken();
    const isRevoke = action === "revoke";
    if (qrTarget.source === "tag") {
      persistDemo(
        DEMO_TAGS_KEY,
        protectedItems.map((item) =>
          item.id === activeQrEntity.id
            ? { ...item, token: freshToken, isActive: !isRevoke }
            : item
        ),
        setProtectedItems
      );
    } else {
      persistDemo(
        DEMO_STORAGE_KEY,
        reports.map((r) =>
          r.id === activeQrEntity.id
            ? { ...r, token: isRevoke ? "" : freshToken }
            : r
        ),
        setReports
      );
    }
    if (isRevoke) {
      setQrTarget(null);
    }
  }

  async function handleSendInboxReply(event, nextStatusOverride = undefined) {
    event?.preventDefault();
    if (!activeConversation) return;
    const trimmed = replyText.trim();
    const areaTrimmed = handoffAreaInput.trim();
    if (
      !trimmed &&
      !nextStatusOverride &&
      areaTrimmed === (activeConversation.handoffArea || "")
    ) {
      return;
    }

    setInboxNotice(null);

    if (backendMode === "supabase") {
      setSendingReply(true);
      try {
        const res = await fetch(
          `/api/conversations/${activeConversation.id}/messages`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              body: trimmed,
              handoffArea: areaTrimmed,
              status: nextStatusOverride,
            }),
          }
        );
        const data = await res.json();
        if (!res.ok) {
          setInboxNotice({
            kind: "error",
            text: data.error || "Could not send message.",
          });
          setSendingReply(false);
          return;
        }
        setConversations((prev) =>
          prev.map((conv) => {
            if (conv.id !== activeConversation.id) return conv;
            return {
              ...conv,
              handoffArea:
                data.handoffArea !== undefined
                  ? data.handoffArea
                  : conv.handoffArea,
              status: data.status || conv.status,
              updatedAt: new Date().toISOString(),
              messages: data.message
                ? [...conv.messages, data.message]
                : conv.messages,
            };
          })
        );
        setReplyText("");
      } catch {
        setInboxNotice({
          kind: "error",
          text: "Network error while sending reply.",
        });
      } finally {
        setSendingReply(false);
      }
      return;
    }

    const nextConversations = conversations.map((conv) => {
      if (conv.id !== activeConversation.id) return conv;
      const appended = trimmed
        ? [
            ...conv.messages,
            {
              id: `msg-${Date.now()}`,
              senderRole: demoInboxRole,
              body: trimmed,
              createdAt: new Date().toISOString(),
            },
          ]
        : conv.messages;
      return {
        ...conv,
        handoffArea: areaTrimmed,
        status: nextStatusOverride || conv.status,
        updatedAt: new Date().toISOString(),
        messages: appended,
      };
    });
    persistDemo(DEMO_INBOX_KEY, nextConversations, setConversations);
    setReplyText("");
  }

  function handleSelectPresetZone(nextZoneId) {
    setZoneId(nextZoneId);
    setHasPickedPoint(true);
    const foundZone = APPROXIMATE_ZONES.find((z) => z.id === nextZoneId);
    if (foundZone) {
      setSelectedLat(foundZone.lat);
      setSelectedLng(foundZone.lng);
    }
  }

  function handleMapSelectPoint(point) {
    setLocationMode("map");
    setHasPickedPoint(true);
    setSelectedLat(fuzzCoordinate(point.lat));
    setSelectedLng(fuzzCoordinate(point.lng));
    if (!customZoneLabel.trim()) {
      setCustomZoneLabel("Selected Public Area");
    }
  }

  async function handleSubmitReport(event) {
    event.preventDefault();
    const selectedZone =
      APPROXIMATE_ZONES.find((z) => z.id === zoneId) || APPROXIMATE_ZONES[0];

    const approxLat =
      locationMode === "preset"
        ? selectedZone.lat
        : fuzzCoordinate(selectedLat);
    const approxLng =
      locationMode === "preset"
        ? selectedZone.lng
        : fuzzCoordinate(selectedLng);

    const zoneLabel =
      locationMode === "preset"
        ? selectedZone.label
        : customZoneLabel.trim() || "Approximate Selected Zone";

    if (reportType === "found" && (!question.trim() || !answer.trim())) {
      setFormNotice({
        kind: "error",
        text: "Please include a private verification question and answer for found items.",
      });
      return;
    }

    setAiMatches(null);
    setMatchEngine("rule-based");

    if (backendMode === "supabase") {
      setSubmittingReport(true);
      try {
        const res = await fetch("/api/reports", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            type: reportType,
            title: title.trim(),
            category,
            description: description.trim(),
            eventDate,
            zoneLabel,
            approxLat,
            approxLng,
            question: reportType === "found" ? question.trim() : "",
            answer: reportType === "found" ? answer.trim() : "",
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setFormNotice({
            kind: "error",
            text: data.error || "Could not save report to Supabase.",
          });
          setSubmittingReport(false);
          return;
        }
        setReports((prev) => [data.report, ...prev]);
        setTitle("");
        setDescription("");
        setQuestion("");
        setAnswer("");
        setFormNotice({
          kind: "success",
          text: "Report saved to Supabase.",
          reportId: data.report.id,
          isFound: data.report.type === "found",
        });
      } catch {
        setFormNotice({
          kind: "error",
          text: "Network error while saving report.",
        });
      } finally {
        setSubmittingReport(false);
      }
      return;
    }

    const newReport = {
      id: `report-${Date.now()}`,
      type: reportType,
      title: title.trim(),
      category,
      description: description.trim(),
      eventDate,
      zoneLabel,
      approxLat: Number.isNaN(approxLat) ? selectedZone.lat : approxLat,
      approxLng: Number.isNaN(approxLng) ? selectedZone.lng : approxLng,
      question: reportType === "found" ? question.trim() : "",
      answer: reportType === "found" ? answer.trim().toLowerCase() : "",
      token: reportType === "found" ? generateRecoveryToken() : "",
      createdAt: new Date().toISOString(),
    };

    persistDemo(DEMO_STORAGE_KEY, [newReport, ...reports], setReports);
    setTitle("");
    setDescription("");
    setQuestion("");
    setAnswer("");
    setFormNotice({
      kind: "success",
      text: "Report saved in browser demo storage.",
      reportId: newReport.id,
      isFound: newReport.type === "found",
    });
  }

  function handleResetDemoData() {
    persistDemo(DEMO_TAGS_KEY, SEED_DEMO_TAGS, setProtectedItems);
    persistDemo(
      DEMO_INBOX_KEY,
      SEED_DEMO_CONVERSATIONS,
      setConversations
    );
    persistDemo(DEMO_STORAGE_KEY, SEED_DEMO_REPORTS, setReports);
    setActiveConvId(SEED_DEMO_CONVERSATIONS[0].id);
    setAiMatches(null);
    setMatchEngine("rule-based");
    setAiNotice("");
    setAttemptMap({});
    setVerifiedIds({});
    setTagNotice({
      kind: "success",
      text: "Restored built-in browser demo tags, inbox messages, and Bengaluru reports.",
    });
  }

  function openQrDialog(source, id) {
    setQrTarget({ source, id });
    setCopiedLink(false);
    setNfcStatus(null);
  }

  function openVerification(foundReport, matchItem = null) {
    setVerifyTarget({ foundReport, matchItem });
    setVerifyInput("");
    setVerifyFeedback(null);
  }

  async function handleVerifySubmit(event) {
    event.preventDefault();
    if (!verifyTarget?.foundReport) return;

    const targetId = verifyTarget.foundReport.id;

    if (backendMode === "supabase") {
      setVerifying(true);
      try {
        const res = await fetch("/api/verify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            reportId: targetId,
            answer: verifyInput,
          }),
        });
        const data = await res.json();
        setAttemptMap((prev) => ({
          ...prev,
          [targetId]: data.attemptsUsed ?? prev[targetId] ?? 0,
        }));
        if (data.verified) {
          setVerifiedIds((prev) => ({ ...prev, [targetId]: true }));
          setVerifyFeedback({ ok: true, text: data.message });
        } else {
          setVerifyFeedback({
            ok: false,
            text: data.message || data.error || "Verification failed.",
          });
        }
      } catch {
        setVerifyFeedback({
          ok: false,
          text: "Could not reach verification server.",
        });
      } finally {
        setVerifying(false);
      }
      return;
    }

    const used = attemptMap[targetId] || 0;
    if (used >= MAX_VERIFICATION_ATTEMPTS) {
      setVerifyFeedback({
        ok: false,
        text: "Maximum verification attempts reached for this item.",
      });
      return;
    }

    if (
      verifyInput.trim().toLowerCase() ===
      String(verifyTarget.foundReport.answer || "").trim().toLowerCase()
    ) {
      setVerifiedIds((prev) => ({ ...prev, [targetId]: true }));
      setVerifyFeedback({
        ok: true,
        text: "Ownership verified in demo mode. Arrange a safe public handoff.",
      });
    } else {
      const nextUsed = used + 1;
      setAttemptMap((prev) => ({ ...prev, [targetId]: nextUsed }));
      const remaining = Math.max(0, MAX_VERIFICATION_ATTEMPTS - nextUsed);
      setVerifyFeedback({
        ok: false,
        text:
          remaining > 0
            ? `That answer did not match. ${remaining} attempt${remaining === 1 ? "" : "s"} remaining.`
            : "That answer did not match. Maximum attempts reached.",
      });
    }
  }

  function copyRecoveryUrl(token) {
    if (typeof window === "undefined") return;
    const url = `${window.location.origin}/recover/${token}`;
    navigator.clipboard?.writeText(url).then(() => {
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    });
  }

  async function handleWriteNfcTag(token) {
    if (typeof window === "undefined" || !("NDEFReader" in window)) {
      setNfcStatus({
        kind: "error",
        text: "Web NFC is not supported on this browser or device.",
      });
      return;
    }

    const recoveryUrl = `${window.location.origin}/recover/${token}`;
    setNfcWriting(true);
    setNfcStatus({
      kind: "pending",
      text: "Ready to write. Hold a writable NFC tag against your phone...",
    });

    try {
      const ndef = new window.NDEFReader();
      await ndef.write({
        records: [{ recordType: "url", data: recoveryUrl }],
      });
      setNfcStatus({
        kind: "success",
        text: "NFC tag written successfully with this item's recovery URL.",
      });
    } catch (err) {
      const detail =
        err?.name === "NotAllowedError"
          ? "NFC permission was denied."
          : err?.name === "NotSupportedError"
          ? "NFC hardware or tag writing is unavailable on this device."
          : "Could not write to NFC tag. Keep the tag steady and try again, or copy the link for an NFC writing app.";
      setNfcStatus({ kind: "error", text: detail });
    } finally {
      setNfcWriting(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-6xl space-y-14 px-4 py-12 sm:px-6 lg:px-8">
      <ProtectedTagsSection
        backendMode={backendMode}
        loadingMode={loadingMode}
        authUser={authUser}
        onAuthChange={() => refreshAll()}
        onRefresh={refreshAll}
        onResetDemo={handleResetDemoData}
        protectedItems={protectedItems}
        tagTitle={tagTitle}
        setTagTitle={setTagTitle}
        tagCategory={tagCategory}
        setTagCategory={setTagCategory}
        tagApproxArea={tagApproxArea}
        setTagApproxArea={setTagApproxArea}
        tagSafeNote={tagSafeNote}
        setTagSafeNote={setTagSafeNote}
        tagSubmitting={tagSubmitting}
        tagNotice={tagNotice}
        onCreateItem={handleCreateProtectedItem}
        onOpenTagModal={(id) => openQrDialog("tag", id)}
      />

      <PrivateInboxSection
        backendMode={backendMode}
        authUser={authUser}
        conversations={conversations}
        activeConversation={activeConversation}
        onSelectConversation={setActiveConvId}
        demoInboxRole={demoInboxRole}
        onChangeDemoRole={setDemoInboxRole}
        handoffAreaInput={handoffAreaInput}
        onChangeHandoffArea={setHandoffAreaInput}
        replyText={replyText}
        onChangeReplyText={setReplyText}
        sendingReply={sendingReply}
        inboxNotice={inboxNotice}
        onSendReply={handleSendInboxReply}
      />

      <ReportsDirectorySection
        backendMode={backendMode}
        reports={reports}
        filteredReports={filteredReports}
        filterType={filterType}
        setFilterType={setFilterType}
        matches={matches}
        matchEngine={matchEngine}
        aiLoading={aiLoading}
        aiNotice={aiNotice}
        onEnhanceMatchesWithAi={handleEnhanceMatchesWithAi}
        verifiedIds={verifiedIds}
        reportForm={{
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
        }}
        onSelectPresetZone={handleSelectPresetZone}
        onMapSelectPoint={handleMapSelectPoint}
        onSubmitReport={handleSubmitReport}
        onOpenReportModal={(id) => openQrDialog("report", id)}
        onOpenVerifyModal={openVerification}
      />

      <RecoveryTagModal
        entity={activeQrEntity}
        qrDataUrl={qrDataUrl}
        copiedLink={copiedLink}
        nfcSupported={nfcSupported}
        nfcWriting={nfcWriting}
        nfcStatus={nfcStatus}
        onClose={() => setQrTarget(null)}
        onCopyUrl={copyRecoveryUrl}
        onWriteNfc={handleWriteNfcTag}
        onRotateToken={() => handleManageToken("rotate")}
        onRevokeToken={() => handleManageToken("revoke")}
      />

      <VerifyOwnershipModal
        target={verifyTarget}
        verifyInput={verifyInput}
        verifying={verifying}
        attemptsUsed={
          verifyTarget?.foundReport
            ? attemptMap[verifyTarget.foundReport.id] || 0
            : 0
        }
        feedback={verifyFeedback}
        onChangeInput={setVerifyInput}
        onSubmit={handleVerifySubmit}
        onClose={() => setVerifyTarget(null)}
      />
    </div>
  );
}
