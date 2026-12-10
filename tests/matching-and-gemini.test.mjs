import test from "node:test";
import assert from "node:assert/strict";
import { computeExplainableMatches, SEED_DEMO_REPORTS } from "@/lib/matching";
import {
  computeHybridMatches,
  sanitizeReportsForGemini,
} from "@/lib/geminiMatcher";

test("computeExplainableMatches scores matching Bengaluru reports with reasons", () => {
  const matches = computeExplainableMatches(SEED_DEMO_REPORTS);
  assert.ok(matches.length >= 2);
  assert.equal(matches[0].lost.id, "seed-lost-earbuds");
  assert.equal(matches[0].found.id, "seed-found-earbuds");
  assert.ok(matches[0].score >= 80);
  assert.ok(
    matches[0].reasons.some((r) => r.includes("Same category"))
  );
  assert.ok(
    matches[0].reasons.some((r) => r.includes("Shared clues"))
  );
});

test("sanitizeReportsForGemini removes private answers, tokens, and exact coordinates", () => {
  const sanitized = sanitizeReportsForGemini([
    {
      id: "r1",
      type: "found",
      title: "Black Earbuds",
      category: "Electronics",
      description: "Found near Cubbon Park",
      eventDate: "2026-12-09",
      zoneLabel: "Cubbon Park",
      approxLat: 12.9763,
      approxLng: 77.5929,
      answer: "yellow star",
      token: "secret-token-123",
      owner_id: "user-uuid",
      email: "owner@example.com",
    },
  ]);

  assert.equal(sanitized.length, 1);
  assert.deepEqual(Object.keys(sanitized[0]).sort(), [
    "category",
    "description",
    "eventDate",
    "id",
    "title",
    "type",
    "zoneLabel",
  ]);
  assert.equal("answer" in sanitized[0], false);
  assert.equal("approxLat" in sanitized[0], false);
  assert.equal("token" in sanitized[0], false);
  assert.equal("email" in sanitized[0], false);
});

test("computeHybridMatches falls back cleanly when GEMINI_API_KEY is missing or API fails", async () => {
  const withoutKey = await computeHybridMatches(SEED_DEMO_REPORTS, {
    apiKey: "",
  });
  assert.equal(withoutKey.engine, "rule-based");
  assert.equal(withoutKey.geminiConfigured, false);
  assert.ok(withoutKey.matches.length >= 2);

  const apiErrorFallback = await computeHybridMatches(SEED_DEMO_REPORTS, {
    apiKey: "fake-key",
    fetchImpl: async () => ({ ok: false, status: 500 }),
  });
  assert.equal(apiErrorFallback.engine, "rule-based-fallback");
  assert.equal(apiErrorFallback.matches.length, withoutKey.matches.length);
});

test("computeHybridMatches enriches matches when Gemini returns valid JSON without leaking private answers", async () => {
  const reportsWithSecret = SEED_DEMO_REPORTS.map((r) =>
    r.id === "seed-found-earbuds"
      ? { ...r, answer: "private-secret-991", token: "secret-tok-991" }
      : r
  );

  let capturedBody = "";
  let capturedApiKeyHeader = "";

  const mockFetch = async (_url, init) => {
    capturedBody = init.body;
    capturedApiKeyHeader = init.headers["x-goog-api-key"];
    return {
      ok: true,
      json: async () => ({
        candidates: [
          {
            content: {
              parts: [
                {
                  text: JSON.stringify([
                    {
                      lostId: "seed-lost-earbuds",
                      foundId: "seed-found-earbuds",
                      semanticScore: 36,
                      reason: "Both describe matte black wireless earbuds with lid sticker",
                    },
                  ]),
                },
              ],
            },
          },
        ],
      }),
    };
  };

  const result = await computeHybridMatches(reportsWithSecret, {
    apiKey: "fake-test-key",
    fetchImpl: mockFetch,
  });

  assert.equal(capturedApiKeyHeader, "fake-test-key");
  assert.equal(capturedBody.includes("private-secret-991"), false);
  assert.equal(capturedBody.includes("secret-tok-991"), false);
  assert.equal(result.engine, "gemini-hybrid");
  assert.equal(result.matches[0].aiEnhanced, true);
  assert.ok(
    result.matches[0].reasons.some((r) => r.startsWith("Gemini AI:"))
  );
});
