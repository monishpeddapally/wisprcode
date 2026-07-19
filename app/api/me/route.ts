import { NextRequest, NextResponse } from "next/server";
import { getUserFromRequest } from "@/lib/auth";
import { getProfile, getQuotaStatus } from "@/lib/usage";

export async function GET(req: NextRequest) {
  const user = await getUserFromRequest(req);
  if (!user) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }

  try {
    const profile = await getProfile(user.id);
    if (!profile) {
      return NextResponse.json({ ok: false, error: "no_profile" }, { status: 404 });
    }
    const quota = await getQuotaStatus(profile);
    return NextResponse.json({
      ok: true,
      email: user.email,
      plan: quota.plan,
      plan_status: profile.plan_status,
      usage: { used: quota.used, quota: quota.quota, reset_at: quota.resetAt },
    });
  } catch (err) {
    console.error("[me] failed:", err);
    return NextResponse.json({ ok: false, error: "internal" }, { status: 500 });
  }
}
