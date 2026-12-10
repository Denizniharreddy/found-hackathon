/**
 * Shared application constants for Found.
 * Kept in one file so forms, map filters, and matching logic stay consistent.
 */

export const ITEM_CATEGORIES = [
  "Electronics",
  "Wallets & IDs",
  "Keys",
  "Bags & Backpacks",
  "Accessories & Jewelry",
  "Documents & Books",
  "Clothing",
  "Pets",
  "Other",
];

export const REPORT_TYPES = {
  LOST: "lost",
  FOUND: "found",
};

// Approximate privacy radius shown on public maps (in meters).
export const PUBLIC_MAP_RADIUS_METERS = 350;

// Maximum number of ownership verification guesses allowed per claim.
export const MAX_VERIFICATION_ATTEMPTS = 3;
