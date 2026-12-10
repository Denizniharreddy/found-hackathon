import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  BENGALURU_CENTER,
  BENGALURU_ZOOM,
  escapeHtml,
} from "@/lib/mapConfig";

test("Map defaults to Bengaluru (12.97194, 77.59369) at city-level zoom and escapes popup HTML", () => {
  assert.deepEqual(BENGALURU_CENTER, [12.97194, 77.59369]);
  assert.equal(BENGALURU_ZOOM, 12);

  const safe = escapeHtml('<script>alert("xss")</script>');
  assert.equal(safe.includes("<script>"), false);
  assert.ok(safe.includes("&lt;script&gt;"));
});

test("Client source never calls navigator.geolocation or imports server admin client", () => {
  const filesToCheck = [
    "src/components/FoundMap.js",
    "src/components/FoundWorkspace.js",
    "src/components/ReportsDirectorySection.js",
    "src/components/ProtectedTagsSection.js",
    "src/components/PrivateInboxSection.js",
    "src/app/recover/[token]/RecoverClient.js",
  ];

  for (const rel of filesToCheck) {
    const content = fs.readFileSync(path.resolve(process.cwd(), rel), "utf8");
    assert.equal(
      content.includes("geolocation"),
      false,
      `${rel} must not use geolocation`
    );
    assert.equal(
      content.includes("@/lib/supabase/admin"),
      false,
      `${rel} must never import server admin helper`
    );
    assert.equal(
      content.includes("process.env.SUPABASE_SECRET_KEY") ||
        content.includes("process.env.SUPABASE_SERVICE_ROLE_KEY"),
      false,
      `${rel} must never reference server secret key`
    );
    assert.equal(
      content.includes("process.env.GEMINI_API_KEY"),
      false,
      `${rel} must never reference GEMINI_API_KEY`
    );
  }
});
