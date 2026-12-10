import test from "node:test";
import assert from "node:assert/strict";
import { hashVerificationAnswer } from "@/lib/supabase/admin";
import { evaluateSecretAttempt } from "@/lib/verification";
import { MAX_VERIFICATION_ATTEMPTS } from "@/lib/constants";

test("evaluateSecretAttempt enforces server-side 3-attempt limit and case-insensitive match", () => {
  const reportId = "550e8400-e29b-41d4-a716-446655440000";
  const secretRow = {
    report_id: reportId,
    answer_hash: hashVerificationAnswer(reportId, "Yellow Star"),
    attempts_used: 0,
    verified_at: null,
  };

  // Attempt 1 (wrong)
  const a1 = evaluateSecretAttempt(secretRow, reportId, "blue moon");
  assert.equal(a1.verified, false);
  assert.equal(a1.locked, false);
  assert.equal(a1.attemptsUsed, 1);
  assert.equal(a1.attemptsRemaining, MAX_VERIFICATION_ATTEMPTS - 1);

  // Attempt 2 (wrong)
  secretRow.attempts_used = a1.attemptsUsed;
  const a2 = evaluateSecretAttempt(secretRow, reportId, "red heart");
  assert.equal(a2.verified, false);
  assert.equal(a2.locked, false);
  assert.equal(a2.attemptsUsed, 2);
  assert.equal(a2.attemptsRemaining, 1);

  // Attempt 3 (wrong -> locks with HTTP 429)
  secretRow.attempts_used = a2.attemptsUsed;
  const a3 = evaluateSecretAttempt(secretRow, reportId, "green dot");
  assert.equal(a3.verified, false);
  assert.equal(a3.locked, true);
  assert.equal(a3.status, 429);
  assert.equal(a3.attemptsRemaining, 0);

  // Attempt 4 even with correct answer stays locked!
  secretRow.attempts_used = a3.attemptsUsed;
  const a4 = evaluateSecretAttempt(secretRow, reportId, "yellow star");
  assert.equal(a4.verified, false);
  assert.equal(a4.locked, true);
  assert.equal(a4.status, 429);
  assert.equal(a4.shouldUpdate, false);

  // Fresh row accepts normalized matching answer
  const freshRow = {
    report_id: reportId,
    answer_hash: hashVerificationAnswer(reportId, "Yellow Star"),
    attempts_used: 0,
    verified_at: null,
  };
  const ok = evaluateSecretAttempt(freshRow, reportId, "  yellow star ");
  assert.equal(ok.verified, true);
  assert.equal(ok.status, 200);
  assert.equal(ok.markVerified, true);
});
