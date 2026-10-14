import { NextRequest, NextResponse } from "next/server";
import { validateAndNormalizeEmail } from "@/lib/validate-email";
import { addToWaitlist } from "@/lib/waitlist-store";

// Best-effort, per-instance rate limit. Plenty for a waitlist endpoint; swap
// for a shared limiter (e.g. Upstash) if you need it enforced across instances.
const HITS = new Map<string, { n: number; t: number }>();
const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 8;

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const entry = HITS.get(ip);
  if (!entry || now - entry.t > WINDOW_MS) {
    HITS.set(ip, { n: 1, t: now });
    return false;
  }
  entry.n += 1;
  return entry.n > MAX_PER_WINDOW;
}

export async function POST(req: NextRequest) {
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";

  if (isRateLimited(ip)) {
    return NextResponse.json(
      { ok: false, error: "Too many attempts. Please try again shortly." },
      { status: 429 }
    );
  }

  let body: { email?: unknown; website?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Malformed request." },
      { status: 400 }
    );
  }

  // Honeypot: a hidden field humans never see. If it's filled, it's a bot —
  // respond with a success shape but store nothing.
  if (typeof body.website === "string" && body.website.trim() !== "") {
    return NextResponse.json({ ok: true, already: false });
  }

  const result = validateAndNormalizeEmail(body.email);
  if (!result.ok) {
    return NextResponse.json(
      { ok: false, error: result.error },
      { status: 422 }
    );
  }

  try {
    const { created } = await addToWaitlist(result.email);
    return NextResponse.json({ ok: true, already: !created });
  } catch (err) {
    console.error("[waitlist] failed to store signup:", err);
    return NextResponse.json(
      { ok: false, error: "Something went wrong on our end. Please retry." },
      { status: 500 }
    );
  }
}
