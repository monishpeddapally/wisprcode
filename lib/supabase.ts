import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Server-side Supabase client.
 *
 * Uses the PUBLISHABLE key (sb_publishable_…) and relies on an INSERT-only RLS
 * policy on the `waitlist` table — least privilege, so this key can never read
 * the email list even if it leaks. The SECRET key must never live here or in
 * any NEXT_PUBLIC_* variable.
 *
 * Returns null when env vars are absent, so local dev falls back to the file
 * store without any Supabase project.
 */
let cached: SupabaseClient | null | undefined;

export function getSupabase(): SupabaseClient | null {
  if (cached !== undefined) return cached;

  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_KEY;

  if (!url || !key) {
    cached = null;
    return cached;
  }

  cached = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return cached;
}
