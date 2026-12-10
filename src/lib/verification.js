import { MAX_VERIFICATION_ATTEMPTS } from "@/lib/constants";
import {
  hashVerificationAnswer,
  verifyAnswerDigest,
} from "@/lib/supabase/admin";

/**
 * Pure, deterministic state transition for a server-side ownership
 * verification attempt against a stored report_secrets row.
 */
export function evaluateSecretAttempt(secretRow, reportId, rawAnswer) {
  if (!secretRow) {
    return {
      status: 404,
      verified: false,
      locked: false,
      attemptsUsed: 0,
      attemptsRemaining: MAX_VERIFICATION_ATTEMPTS,
      shouldUpdate: false,
      message: "Verification details unavailable for this report.",
    };
  }

  const attemptsUsed = Number(secretRow.attempts_used || 0);
  const remainingNow = Math.max(0, MAX_VERIFICATION_ATTEMPTS - attemptsUsed);

  if (secretRow.verified_at) {
    return {
      status: 200,
      verified: true,
      locked: false,
      attemptsUsed,
      attemptsRemaining: remainingNow,
      shouldUpdate: false,
      message:
        "Ownership already verified. Coordinate a safe public handoff near the approximate zone without sharing private addresses.",
    };
  }

  if (attemptsUsed >= MAX_VERIFICATION_ATTEMPTS) {
    return {
      status: 429,
      verified: false,
      locked: true,
      attemptsUsed,
      attemptsRemaining: 0,
      shouldUpdate: false,
      message: "Maximum verification attempts reached for this item.",
    };
  }

  const candidateHash = hashVerificationAnswer(reportId, rawAnswer);
  const matched = verifyAnswerDigest(secretRow.answer_hash, candidateHash);

  if (matched) {
    return {
      status: 200,
      verified: true,
      locked: false,
      attemptsUsed,
      attemptsRemaining: remainingNow,
      shouldUpdate: true,
      markVerified: true,
      message:
        "Ownership verified on the server. Coordinate a safe public handoff near the approximate zone without sharing private addresses.",
    };
  }

  const nextAttempts = attemptsUsed + 1;
  const remainingAfter = Math.max(0, MAX_VERIFICATION_ATTEMPTS - nextAttempts);

  return {
    status: remainingAfter === 0 ? 429 : 200,
    verified: false,
    locked: remainingAfter === 0,
    attemptsUsed: nextAttempts,
    attemptsRemaining: remainingAfter,
    shouldUpdate: true,
    markVerified: false,
    message:
      remainingAfter > 0
        ? `That answer did not match. ${remainingAfter} attempt${remainingAfter === 1 ? "" : "s"} remaining.`
        : "That answer did not match. Maximum verification attempts reached.",
  };
}
