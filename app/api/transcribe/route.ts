import { NextRequest, NextResponse } from "next/server";
import { getUserFromRequest } from "@/lib/auth";
import { recordUsage } from "@/lib/usage";
import { FREE_PERIOD_START } from "@/lib/plans";

const GROQ_URL = "https://api.groq.com/openai/v1/audio/transcriptions";
const STT_MODEL = "whisper-large-v3-turbo";
const MAX_AUDIO_BYTES = 10 * 1024 * 1024;

// Best-effort per-instance limit (same trade-off as the waitlist route). STT
// doesn't burn token quota, so this is the only guard against abuse.
const HITS = new Map<string, { n: number; t: number }>();
const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 30;

function isRateLimited(userId: string): boolean {
  const now = Date.now();
  const entry = HITS.get(userId);
  if (!entry || now - entry.t > WINDOW_MS) {
    HITS.set(userId, { n: 1, t: now });
    return false;
  }
  entry.n += 1;
  return entry.n > MAX_PER_WINDOW;
}

export async function POST(req: NextRequest) {
  const user = await getUserFromRequest(req);
  if (!user) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }
  if (isRateLimited(user.id)) {
    return NextResponse.json({ ok: false, error: "rate_limited" }, { status: 429 });
  }

  try {
    const declaredBytes = Number(req.headers.get("content-length") ?? 0);
    if (declaredBytes > MAX_AUDIO_BYTES) {
      return NextResponse.json({ ok: false, error: "too_large" }, { status: 413 });
    }

    const form = await req.formData();
    const file = form.get("file");
    if (!(file instanceof Blob) || file.size === 0) {
      return NextResponse.json({ ok: false, error: "no_audio" }, { status: 422 });
    }
    if (file.size > MAX_AUDIO_BYTES) {
      return NextResponse.json({ ok: false, error: "too_large" }, { status: 413 });
    }

    const upstream = new FormData();
    upstream.append("file", file, file instanceof File ? file.name : "clip.webm");
    upstream.append("model", STT_MODEL);
    upstream.append("response_format", "json");
    upstream.append("temperature", "0");

    const res = await fetch(GROQ_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.GROQ_API_KEY}` },
      body: upstream,
    });
    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      console.error(`[transcribe] Groq ${res.status}: ${detail.slice(0, 200)}`);
      return NextResponse.json({ ok: false, error: "stt_failed" }, { status: 502 });
    }

    let data: { text?: string };
    try {
      data = (await res.json()) as { text?: string };
    } catch {
      console.error("[transcribe] Groq returned unparseable body");
      return NextResponse.json({ ok: false, error: "stt_failed" }, { status: 502 });
    }
    const text = (data.text ?? "").trim();

    // Zero tokens: STT never consumes quota. Logging is best-effort — a
    // bookkeeping failure must never discard a successful transcription.
    try {
      await recordUsage({
        userId: user.id,
        periodStart: FREE_PERIOD_START, // unused for zero-token events
        kind: "stt",
        model: STT_MODEL,
        inputTokens: 0,
        outputTokens: 0,
      });
    } catch (err) {
      console.error("[transcribe] usage log failed:", err);
    }

    return NextResponse.json({ ok: true, text });
  } catch (err) {
    console.error("[transcribe] failed:", err);
    return NextResponse.json({ ok: false, error: "internal" }, { status: 500 });
  }
}
