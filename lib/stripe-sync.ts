// Pure mapping from a Stripe subscription to a profiles-row patch, so webhook
// logic is unit-testable without Stripe fixtures.
export type SubscriptionLike = {
  status: string;
  current_period_start?: number | null;
  current_period_end?: number | null;
  items?: {
    data?: Array<{
      current_period_start?: number | null;
      current_period_end?: number | null;
    }>;
  };
};

export type ProfilePatch = {
  plan: "free" | "pro";
  plan_status: "active" | "canceled" | "past_due";
  current_period_start: string | null;
  current_period_end: string | null;
};

function toIso(unixSeconds: number | null | undefined): string | null {
  return unixSeconds == null ? null : new Date(unixSeconds * 1000).toISOString();
}

export function subscriptionPatch(sub: SubscriptionLike): ProfilePatch {
  // Newer Stripe API versions carry the billing period on the item.
  const item = sub.items?.data?.[0];
  const periodStart = item?.current_period_start ?? sub.current_period_start;
  const periodEnd = item?.current_period_end ?? sub.current_period_end;

  const active = sub.status === "active" || sub.status === "trialing";
  const pastDue = sub.status === "past_due";

  return {
    plan: active || pastDue ? "pro" : "free",
    plan_status: active ? "active" : pastDue ? "past_due" : "canceled",
    current_period_start: toIso(periodStart),
    current_period_end: toIso(periodEnd),
  };
}
