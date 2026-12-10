import { computeExplainableMatches } from "@/lib/matching";

/**
 * Strips all private, identifying, or coordinate fields before sending
 * candidate reports to Gemini. Only safe public text/category/date/area
 * fields are ever included.
 */
export function sanitizeReportsForGemini(reports) {
  return (Array.isArray(reports) ? reports : []).slice(0, 24).map((r) => ({
    id: String(r.id || ""),
    type: r.type === "found" ? "found" : "lost",
    title: String(r.title || "").slice(0, 120),
    category: String(r.category || "").slice(0, 60),
    description: String(r.description || "").slice(0, 400),
    eventDate: String(r.eventDate || "").slice(0, 16),
    zoneLabel: String(r.zoneLabel || "").slice(0, 80),
  }));
}

/**
 * Enhances rule-based matches with optional server-side Gemini semantic scoring.
 * Always falls back cleanly to deterministic rule-based matching if GEMINI_API_KEY
 * is unset, disabled, or returns an error.
 */
export async function computeHybridMatches(
  reports,
  { fetchImpl = fetch, apiKey = process.env.GEMINI_API_KEY } = {}
) {
  const ruleMatches = computeExplainableMatches(reports);

  if (!apiKey) {
    return {
      engine: "rule-based",
      geminiConfigured: false,
      matches: ruleMatches,
    };
  }

  const safeReports = sanitizeReportsForGemini(reports);
  const lostItems = safeReports.filter((r) => r.type === "lost");
  const foundItems = safeReports.filter((r) => r.type === "found");

  if (lostItems.length === 0 || foundItems.length === 0) {
    return {
      engine: "rule-based",
      geminiConfigured: true,
      matches: ruleMatches,
    };
  }

  const prompt = [
    "You are matching lost and found item descriptions.",
    "Compare each lost item with each found item using ONLY semantic meaning of title, category, description, date, and area.",
    "Return valid JSON ONLY as an array of objects: [{\"lostId\":\"...\",\"foundId\":\"...\",\"semanticScore\":0-40,\"reason\":\"short plain reason\"}].",
    "Only include pairs that plausibly describe the same physical item (semanticScore >= 15).",
    `Lost items: ${JSON.stringify(lostItems)}`,
    `Found items: ${JSON.stringify(foundItems)}`,
  ].join("\n");

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);

    const response = await fetchImpl(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.1,
            responseMimeType: "application/json",
          },
        }),
        signal: controller.signal,
      }
    );

    clearTimeout(timer);

    if (!response.ok) {
      return {
        engine: "rule-based-fallback",
        geminiConfigured: true,
        matches: ruleMatches,
      };
    }

    const json = await response.json();
    const rawText =
      json?.candidates?.[0]?.content?.parts?.[0]?.text || "[]";
    const aiPairs = JSON.parse(rawText);

    if (!Array.isArray(aiPairs)) {
      return {
        engine: "rule-based-fallback",
        geminiConfigured: true,
        matches: ruleMatches,
      };
    }

    const aiMap = new Map();
    for (const pair of aiPairs) {
      if (pair?.lostId && pair?.foundId) {
        aiMap.set(`${pair.lostId}__${pair.foundId}`, pair);
      }
    }

    const enriched = ruleMatches.map((match) => {
      const ai = aiMap.get(match.id);
      if (!ai) return match;

      const bonus = Math.max(0, Math.min(18, Math.round(Number(ai.semanticScore || 0) * 0.45)));
      const aiReason = String(ai.reason || "").trim().slice(0, 90);
      return {
        ...match,
        score: Math.min(99, match.score + bonus),
        aiEnhanced: true,
        reasons: aiReason
          ? [...match.reasons, `Gemini AI: ${aiReason}`]
          : match.reasons,
      };
    });

    return {
      engine: "gemini-hybrid",
      geminiConfigured: true,
      matches: enriched.sort((a, b) => b.score - a.score),
    };
  } catch {
    return {
      engine: "rule-based-fallback",
      geminiConfigured: true,
      matches: ruleMatches,
    };
  }
}
