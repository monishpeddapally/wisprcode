import { promises as fs } from "fs";
import path from "path";
import { getSupabase } from "./supabase";

/**
 * Waitlist store with two backends:
 *   • Supabase (Postgres) when SUPABASE_URL + SUPABASE_KEY are set — production.
 *   • Local JSON file otherwise — development / local review.
 *
 * The API route and form never change; only this function decides where a
 * signup lands.
 */

export type AddResult = { created: boolean; total?: number };

type Entry = { email: string; ts: string };

const FILE = path.join(process.cwd(), ".data", "waitlist.json");

export async function addToWaitlist(email: string): Promise<AddResult> {
  const supabase = getSupabase();

  if (supabase) {
    // Insert-only: no .select(), so no read privilege is required and emails
    // stay unreadable through the Data API.
    const { error } = await supabase.from("waitlist").insert({ email });

    if (error) {
      // 23505 = unique_violation → this email is already on the list.
      if (error.code === "23505") return { created: false };
      throw error;
    }
    return { created: true };
  }

  // No Supabase configured. The file store is dev-only — Vercel's filesystem is
  // read-only, so fail loudly in production rather than pretend to save.
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "Waitlist store not configured: set SUPABASE_URL and SUPABASE_KEY."
    );
  }

  return addToFile(email);
}

// ---- local file fallback (dev only) -------------------------------------

async function readAll(): Promise<Entry[]> {
  try {
    const raw = await fs.readFile(FILE, "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function addToFile(email: string): Promise<AddResult> {
  const all = await readAll();

  if (all.some((e) => e.email === email)) {
    return { created: false, total: all.length };
  }

  all.push({ email, ts: new Date().toISOString() });
  await fs.mkdir(path.dirname(FILE), { recursive: true });
  await fs.writeFile(FILE, JSON.stringify(all, null, 2), "utf8");

  return { created: true, total: all.length };
}
