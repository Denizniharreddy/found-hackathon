import { createBrowserClient } from "@supabase/ssr";

/**
 * Checks whether public Supabase environment variables are present.
 * Allows local demo fallback when Supabase is not configured yet.
 */
export function isSupabaseConfigured() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  return Boolean(
    /^https?:\/\//i.test(url) &&
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  );
}

/**
 * Creates a browser-side Supabase client for React Client Components.
 */
export function createClient() {
  if (!isSupabaseConfigured()) {
    return null;
  }

  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  );
}
