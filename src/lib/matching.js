export const DEMO_STORAGE_KEY = "found-demo-reports-v1";
export const DEMO_TAGS_KEY = "found-demo-tags-v1";
export const DEMO_INBOX_KEY = "found-demo-inbox-v1";

export const SEED_DEMO_TAGS = [
  {
    id: "seed-tag-backpack",
    kind: "protected_item",
    title: "Blue Commuter Backpack",
    category: "Bags & Backpacks",
    safeNote:
      "If you found this bag, please message me here so we can meet at a public spot in Bengaluru.",
    approxArea: "Cubbon Park / MG Road",
    token: "demo-tag-backpack-7c3e9a1b",
    isActive: true,
    createdAt: "2026-12-09T10:00:00.000Z",
  },
  {
    id: "seed-tag-keys",
    kind: "protected_item",
    title: "Brass Keychain & Transit Fob",
    category: "Keys",
    safeNote:
      "Thank you for tapping! Message me on Found to arrange a daytime public handoff.",
    approxArea: "Indiranagar Metro",
    token: "demo-tag-keys-2e9f4d10",
    isActive: true,
    createdAt: "2026-12-08T15:30:00.000Z",
  },
];

export const SEED_DEMO_CONVERSATIONS = [
  {
    id: "seed-conv-backpack",
    token: "demo-tag-backpack-7c3e9a1b",
    itemTitle: "Blue Commuter Backpack",
    handoffArea: "Cubbon Park / MG Road",
    status: "open",
    myRole: "owner",
    counterpartLabel: "Finder",
    updatedAt: "2026-12-10T09:15:00.000Z",
    messages: [
      {
        id: "seed-msg-1",
        senderRole: "finder",
        body: "Hi! I tapped the NFC sticker on your Blue Commuter Backpack near Cubbon Park. Happy to meet near MG Road Metro entrance today.",
        createdAt: "2026-12-10T09:15:00.000Z",
      },
    ],
  },
];

// Approximate public zone presets around Bengaluru, Karnataka, India.
export const APPROXIMATE_ZONES = [
  { id: "cubbon", label: "Cubbon Park / MG Road", lat: 12.9763, lng: 77.5929 },
  { id: "indiranagar", label: "Indiranagar Metro", lat: 12.9784, lng: 77.6408 },
  { id: "koramangala", label: "Koramangala 4th Block", lat: 12.9352, lng: 77.6245 },
  { id: "majestic", label: "Majestic Transit Hub", lat: 12.9767, lng: 77.5713 },
  { id: "malleswaram", label: "Malleswaram Circle", lat: 13.0031, lng: 77.5643 },
];

export const SEED_DEMO_REPORTS = [
  {
    id: "seed-lost-earbuds",
    type: "lost",
    title: "Matte Black Wireless Earbuds",
    category: "Electronics",
    description:
      "Black charging case with a tiny yellow star sticker inside the lid and minor scuff on the back.",
    eventDate: "2026-12-09",
    zoneLabel: "Cubbon Park / MG Road",
    approxLat: 12.9763,
    approxLng: 77.5929,
    question: "",
    answer: "",
    token: "",
    createdAt: "2026-12-09T14:20:00.000Z",
  },
  {
    id: "seed-found-earbuds",
    type: "found",
    title: "Black Earbuds Charging Case",
    category: "Electronics",
    description:
      "Found matte black wireless earbuds near Cubbon Park benches. Has a small sticker inside the lid.",
    eventDate: "2026-12-09",
    zoneLabel: "Cubbon Park / MG Road",
    approxLat: 12.9767,
    approxLng: 77.5933,
    question: "What small sticker is inside the charging case lid?",
    answer: "yellow star",
    token: "demo-earbuds-8f2a9c4e",
    createdAt: "2026-12-09T18:10:00.000Z",
  },
  {
    id: "seed-lost-wallet",
    type: "lost",
    title: "Olive Canvas Bifold Wallet",
    category: "Wallets & IDs",
    description:
      "Slim olive green canvas wallet containing a metro card and brass library key tag.",
    eventDate: "2026-12-08",
    zoneLabel: "Indiranagar Metro",
    approxLat: 12.9784,
    approxLng: 77.6408,
    question: "",
    answer: "",
    token: "",
    createdAt: "2026-12-08T11:30:00.000Z",
  },
  {
    id: "seed-found-wallet",
    type: "found",
    title: "Green Canvas Wallet with Key Tag",
    category: "Wallets & IDs",
    description:
      "Olive canvas wallet left near Indiranagar Metro concourse with a metro pass inside.",
    eventDate: "2026-12-09",
    zoneLabel: "Indiranagar Metro",
    approxLat: 12.9787,
    approxLng: 77.6412,
    question: "What metal item or tag is clipped inside the wallet?",
    answer: "brass library key",
    token: "demo-wallet-4b7d1e9a",
    createdAt: "2026-12-09T09:15:00.000Z",
  },
  {
    id: "seed-lost-bottle",
    type: "lost",
    title: "Forest Green Insulated Bottle",
    category: "Accessories & Jewelry",
    description:
      "32oz dark green steel water bottle with a carabiner clip and small mountain decal.",
    eventDate: "2026-12-07",
    zoneLabel: "Koramangala 4th Block",
    approxLat: 12.9352,
    approxLng: 77.6245,
    question: "",
    answer: "",
    token: "",
    createdAt: "2026-12-07T16:45:00.000Z",
  },
];

const STOP_WORDS = new Set([
  "the",
  "and",
  "for",
  "with",
  "that",
  "this",
  "from",
  "near",
  "have",
  "has",
  "was",
  "were",
  "into",
  "item",
  "found",
  "lost",
  "small",
  "inside",
  "outside",
]);

export function generateRecoveryToken() {
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    const bytes = new Uint8Array(8);
    crypto.getRandomValues(bytes);
    return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  }
  return Math.random().toString(36).slice(2, 14);
}

/**
 * Rounds coordinates to ~350m precision so exact user locations are never stored or exposed.
 */
export function fuzzCoordinate(value) {
  return Math.round(Number(value) * 300) / 300;
}

function tokenize(text) {
  return Array.from(
    new Set(
      String(text || "")
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, " ")
        .split(/\s+/)
        .filter((word) => word.length >= 3 && !STOP_WORDS.has(word))
    )
  );
}

function haversineKm(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/**
 * Computes explainable Lost ↔ Found candidate matches using category,
 * text overlap, date window, and approximate geographic proximity.
 */
export function computeExplainableMatches(reports) {
  const lostReports = reports.filter((r) => r.type === "lost");
  const foundReports = reports.filter((r) => r.type === "found");
  const matches = [];

  for (const lost of lostReports) {
    for (const found of foundReports) {
      let score = 0;
      const reasons = [];

      // 1. Category score (up to 30)
      if (lost.category === found.category) {
        score += 30;
        reasons.push(`Same category (${lost.category})`);
      }

      // 2. Title + description keyword overlap (up to 35)
      const lostTokens = tokenize(`${lost.title} ${lost.description}`);
      const foundTokenSet = new Set(
        tokenize(`${found.title} ${found.description}`)
      );
      const sharedWords = lostTokens.filter((w) => foundTokenSet.has(w));
      if (sharedWords.length > 0) {
        const textScore = Math.min(35, sharedWords.length * 10);
        score += textScore;
        reasons.push(`Shared clues: ${sharedWords.slice(0, 4).join(", ")}`);
      }

      // 3. Date compatibility (up to 15)
      const lostTime = new Date(lost.eventDate).getTime();
      const foundTime = new Date(found.eventDate).getTime();
      let dateNote = "Date gap too large";
      if (!Number.isNaN(lostTime) && !Number.isNaN(foundTime)) {
        const diffDays = (foundTime - lostTime) / (1000 * 60 * 60 * 24);
        if (diffDays >= 0 && diffDays <= 1) {
          score += 15;
          dateNote = diffDays === 0 ? "Same day" : "Found 1 day after lost";
          reasons.push(dateNote);
        } else if (diffDays > 1 && diffDays <= 7) {
          score += 10;
          dateNote = `Found ${Math.round(diffDays)} days after lost`;
          reasons.push(dateNote);
        } else if (diffDays < 0 && diffDays >= -1) {
          score += 4;
          dateNote = "Within ±1 day window";
          reasons.push(dateNote);
        }
      }

      // 4. Geographic proximity (up to 20)
      let distanceLabel = "Approximate zone differs";
      if (
        typeof lost.approxLat === "number" &&
        typeof lost.approxLng === "number" &&
        typeof found.approxLat === "number" &&
        typeof found.approxLng === "number"
      ) {
        const km = haversineKm(
          lost.approxLat,
          lost.approxLng,
          found.approxLat,
          found.approxLng
        );
        if (km <= 0.5) {
          score += 20;
          distanceLabel = `~${Math.max(50, Math.round(km * 1000))}m apart (${found.zoneLabel})`;
          reasons.push(distanceLabel);
        } else if (km <= 2) {
          score += 12;
          distanceLabel = `~${km.toFixed(1)} km apart (${found.zoneLabel})`;
          reasons.push(distanceLabel);
        } else if (km <= 5) {
          score += 5;
          distanceLabel = `~${km.toFixed(1)} km apart`;
          reasons.push(distanceLabel);
        }
      }

      if (score >= 40) {
        matches.push({
          id: `${lost.id}__${found.id}`,
          score: Math.min(99, score),
          lost,
          found,
          reasons,
          distanceLabel,
          dateNote,
        });
      }
    }
  }

  return matches.sort((a, b) => b.score - a.score);
}
