// Single source of truth for tiers. Tune quotas/prices here — nowhere else.
export type Plan = "free" | "pro";

export const PLANS: Record<
  Plan,
  { name: string; priceMonthlyUsd: number; tokenQuota: number }
> = {
  free: { name: "Free", priceMonthlyUsd: 0, tokenQuota: 250_000 },
  pro: { name: "Pro", priceMonthlyUsd: 15, tokenQuota: 5_000_000 },
};

// Sentinel period_start for the free tier's single lifetime usage counter.
export const FREE_PERIOD_START = "1970-01-01T00:00:00.000Z";
