import { NextRequest, NextResponse } from "next/server";
import { getUserFromRequest } from "@/lib/auth";
import { getProfile } from "@/lib/usage";
import { getStripe } from "@/lib/stripe";

export async function POST(req: NextRequest) {
  const user = await getUserFromRequest(req);
  if (!user) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }

  try {
    const profile = await getProfile(user.id);
    if (!profile?.stripe_customer_id) {
      return NextResponse.json({ ok: false, error: "no_customer" }, { status: 404 });
    }
    const site = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
    const session = await getStripe().billingPortal.sessions.create({
      customer: profile.stripe_customer_id,
      return_url: `${site}/account`,
    });
    return NextResponse.json({ ok: true, url: session.url });
  } catch (err) {
    console.error("[portal] failed:", err);
    return NextResponse.json({ ok: false, error: "internal" }, { status: 500 });
  }
}
