import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { getUserFromRequest } from "@/lib/auth";
import { getProfile, getQuotaStatus, recordUsage } from "@/lib/usage";
import { periodStartFor } from "@/lib/quota";
import { CODEGEN_MODEL, CODEGEN_SYSTEM, stripFences } from "@/lib/codegen";

const MAX_INSTRUCTION_CHARS = 4000;

export async function POST(req: NextRequest) {
  const user = await getUserFromRequest(req);
  if (!user) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }

  let body: { instruction?: unknown } | null;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "malformed" }, { status: 400 });
  }
  const instruction =
    typeof body?.instruction === "string" ? body.instruction.trim() : "";
  if (!instruction || instruction.length > MAX_INSTRUCTION_CHARS) {
    return NextResponse.json({ ok: false, error: "bad_instruction" }, { status: 422 });
  }

  try {
    const now = new Date();
    const profile = await getProfile(user.id);
    if (!profile) {
      return NextResponse.json({ ok: false, error: "no_profile" }, { status: 404 });
    }

    const quota = await getQuotaStatus(profile, now);
    if (!quota.allowed) {
      return NextResponse.json(
        {
          ok: false,
          error: "quota_exhausted",
          used: quota.used,
          quota: quota.quota,
          reset_at: quota.resetAt,
          plan: quota.plan,
        },
        { status: 402 }
      );
    }

    const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
    let response: Anthropic.Message;
    try {
      response = await client.messages.create({
        model: CODEGEN_MODEL,
        max_tokens: 2048,
        thinking: { type: "disabled" },
        system: CODEGEN_SYSTEM,
        messages: [{ role: "user", content: instruction }],
      });
    } catch (err) {
      console.error("[generate] anthropic call failed:", err);
      return NextResponse.json({ ok: false, error: "upstream_error" }, { status: 502 });
    }

    const text = response.content
      .filter((b): b is Anthropic.TextBlock => b.type === "text")
      .map((b) => b.text)
      .join("")
      .trim();

    const inputTokens = response.usage.input_tokens;
    const outputTokens = response.usage.output_tokens;
    const totalTokensUsed = await recordUsage({
      userId: user.id,
      periodStart: periodStartFor(profile, now),
      kind: "codegen",
      model: CODEGEN_MODEL,
      inputTokens,
      outputTokens,
    });

    return NextResponse.json({
      ok: true,
      code: stripFences(text),
      usage: {
        used: totalTokensUsed ?? quota.used + inputTokens + outputTokens,
        quota: quota.quota,
        reset_at: quota.resetAt,
      },
    });
  } catch (err) {
    console.error("[generate] failed:", err);
    return NextResponse.json({ ok: false, error: "internal" }, { status: 500 });
  }
}
