import { ITEM_CATEGORIES } from "@/lib/constants";
import { fuzzCoordinate } from "@/lib/matching";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isValidUuid(value) {
  return UUID_REGEX.test(String(value || "").trim());
}

export function clampText(value, maxLength) {
  return String(value || "").trim().slice(0, maxLength);
}

export function validateReportPayload(body) {
  const type =
    body?.type === "found" ? "found" : body?.type === "lost" ? "lost" : null;
  const title = clampText(body?.title, 120);
  const category = String(body?.category || "").trim();
  const description = clampText(body?.description, 1000);
  const eventDate = String(body?.eventDate || "").trim();
  const zoneLabel = clampText(body?.zoneLabel, 120);
  const approxLat = fuzzCoordinate(body?.approxLat);
  const approxLng = fuzzCoordinate(body?.approxLng);
  const question = type === "found" ? clampText(body?.question, 200) : "";
  const answer = type === "found" ? clampText(body?.answer, 120) : "";

  if (
    !type ||
    title.length < 2 ||
    !ITEM_CATEGORIES.includes(category) ||
    description.length < 4 ||
    !/^\d{4}-\d{2}-\d{2}$/.test(eventDate) ||
    zoneLabel.length < 2 ||
    Number.isNaN(approxLat) ||
    Number.isNaN(approxLng) ||
    approxLat < -90 ||
    approxLat > 90 ||
    approxLng < -180 ||
    approxLng > 180
  ) {
    return {
      ok: false,
      error: "Please provide valid report details and approximate coordinates.",
    };
  }

  if (type === "found" && (question.length < 3 || answer.length < 1)) {
    return {
      ok: false,
      error:
        "Found reports require a private verification question and answer.",
    };
  }

  return {
    ok: true,
    data: {
      type,
      title,
      category,
      description,
      eventDate,
      zoneLabel,
      approxLat,
      approxLng,
      question,
      answer,
    },
  };
}

export function validateTagPayload(body) {
  const title = clampText(body?.title, 120);
  const category = String(body?.category || "").trim();
  const safeNote =
    clampText(body?.safeNote, 400) ||
    "If found, please message me on Found to arrange a safe public handoff.";
  const approxArea =
    clampText(body?.approxArea, 120) || "Bengaluru Public Hub";

  if (title.length < 2 || !ITEM_CATEGORIES.includes(category)) {
    return {
      ok: false,
      error: "Please enter a valid item title and category.",
    };
  }

  return {
    ok: true,
    data: { title, category, safeNote, approxArea },
  };
}
