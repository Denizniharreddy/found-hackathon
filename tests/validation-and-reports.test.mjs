import test from "node:test";
import assert from "node:assert/strict";
import {
  validateReportPayload,
  validateTagPayload,
  isValidUuid,
} from "@/lib/validation";
import { fuzzCoordinate } from "@/lib/matching";

test("validateReportPayload accepts valid lost and found reports and rounds coordinates", () => {
  const lost = validateReportPayload({
    type: "lost",
    title: "Matte Black Wireless Earbuds",
    category: "Electronics",
    description: "Lost near Cubbon Park with minor scratch.",
    eventDate: "2026-12-10",
    zoneLabel: "Cubbon Park / MG Road",
    approxLat: 12.97194,
    approxLng: 77.59369,
  });

  assert.equal(lost.ok, true);
  assert.equal(lost.data.approxLat, fuzzCoordinate(12.97194));
  assert.equal(lost.data.approxLng, fuzzCoordinate(77.59369));
  assert.notEqual(lost.data.approxLat, 12.97194);

  const foundMissingSecret = validateReportPayload({
    type: "found",
    title: "Found Earbuds",
    category: "Electronics",
    description: "Found near MG Road metro.",
    eventDate: "2026-12-10",
    zoneLabel: "MG Road",
    approxLat: 12.975,
    approxLng: 77.595,
  });
  assert.equal(foundMissingSecret.ok, false);
});

test("validateReportPayload rejects invalid coordinates and categories", () => {
  const badLat = validateReportPayload({
    type: "lost",
    title: "Wallet",
    category: "Wallets & IDs",
    description: "Brown leather wallet.",
    eventDate: "2026-12-10",
    zoneLabel: "Indiranagar",
    approxLat: 120.5,
    approxLng: 77.64,
  });
  assert.equal(badLat.ok, false);

  const badCat = validateReportPayload({
    type: "lost",
    title: "Wallet",
    category: "UnknownCategory",
    description: "Brown leather wallet.",
    eventDate: "2026-12-10",
    zoneLabel: "Indiranagar",
    approxLat: 12.97,
    approxLng: 77.64,
  });
  assert.equal(badCat.ok, false);
});

test("validateTagPayload enforces required fields and provides safe defaults", () => {
  const valid = validateTagPayload({
    title: "Blue Commuter Backpack",
    category: "Bags & Backpacks",
  });
  assert.equal(valid.ok, true);
  assert.ok(valid.data.safeNote.length > 10);

  const empty = validateTagPayload({ title: "A", category: "Keys" });
  assert.equal(empty.ok, false);
});

test("isValidUuid validates UUIDs strictly", () => {
  assert.equal(isValidUuid("550e8400-e29b-41d4-a716-446655440000"), true);
  assert.equal(isValidUuid("not-a-uuid"), false);
  assert.equal(isValidUuid("123; drop table reports;"), false);
});
