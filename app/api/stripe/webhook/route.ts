import { NextRequest, NextResponse } from "next/server";
import type Stripe from "stripe";
import { getStripe } from "@/lib/stripe";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { subscriptionPatch } from "@/lib/stripe-sync";

export async function POST(req: NextRequest) {
  const signature = req.headers.get("stripe-signature");
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!signature || !secret) {
    return NextResponse.json({ ok: false, error: "bad_signature" }, { status: 400 });
  }

  let event: Stripe.Event;
  try {
    const payload = await req.text();
    event = getStripe().webhooks.constructEvent(payload, signature, secret);
  } catch (err) {
    console.error("[webhook] signature verification failed:", err);
    return NextResponse.json({ ok: false, error: "bad_signature" }, { status: 400 });
  }

  const admin = getSupabaseAdmin();

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        const userId = session.client_reference_id;
        const customerId =
          typeof session.customer === "string" ? session.customer : session.customer?.id;
        const subId =
          typeof session.subscription === "string"
            ? session.subscription
            : session.subscription?.id;
        if (!userId || !subId) {
          console.error(
            `[webhook] checkout.session.completed missing ${!userId ? "client_reference_id" : "subscription"} — session ${session.id}`
          );
          break;
        }

        const sub = await getStripe().subscriptions.retrieve(subId);
        // Plain update is safe: the signup trigger guarantees a profiles row exists.
        const { error } = await admin
          .from("profiles")
          .update({
            stripe_customer_id: customerId ?? null,
            stripe_subscription_id: subId,
            ...subscriptionPatch(sub as unknown as Parameters<typeof subscriptionPatch>[0]),
          })
          .eq("user_id", userId);
        if (error) throw new Error(error.message);
        break;
      }

      case "customer.subscription.updated":
      case "customer.subscription.deleted": {
        const sub = event.data.object as Stripe.Subscription;
        const patch =
          event.type === "customer.subscription.deleted"
            ? { plan: "free", plan_status: "canceled" }
            : subscriptionPatch(sub as unknown as Parameters<typeof subscriptionPatch>[0]);
        const { data, error } = await admin
          .from("profiles")
          .update(patch)
          .eq("stripe_subscription_id", sub.id)
          .select("user_id");
        if (error) throw new Error(error.message);
        if (!data || data.length === 0) {
          console.warn(
            `[webhook] ${event.type} matched no profile for subscription ${sub.id} — possible out-of-order delivery or unprovisioned user`
          );
        }
        break;
      }

      default:
        break; // Unhandled event types are fine — acknowledge them.
    }
  } catch (err) {
    // Non-2xx makes Stripe retry, which is what we want on transient DB errors.
    console.error(`[webhook] ${event.type} failed:`, err);
    return NextResponse.json({ ok: false, error: "internal" }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
