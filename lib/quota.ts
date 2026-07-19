import { FREE_PERIOD_START, PLANS, type Plan } from "./plans";

export type ProfileLike = {
  plan: Plan;
  current_period_start: string | null;
  current_period_end: string | null;
};

// A profile only counts as pro while inside a known billing period. If the
// period has lapsed (missed webhook, canceled sub), treat as free rather than
// granting unmetered pro usage.
export function effectivePlan(profile: ProfileLike, now: Date): Plan {
  if (profile.plan !== "pro") return "free";
  if (!profile.current_period_start || !profile.current_period_end) return "free";
  return now < new Date(profile.current_period_end) ? "pro" : "free";
}

export function periodStartFor(profile: ProfileLike, now: Date): string {
  return effectivePlan(profile, now) === "pro"
    ? profile.current_period_start!
    : FREE_PERIOD_START;
}

export type QuotaStatus = {
  allowed: boolean;
  used: number;
  quota: number;
  resetAt: string | null;
  plan: Plan;
};

export function resolveQuota(
  profile: ProfileLike,
  tokensUsed: number,
  now: Date
): QuotaStatus {
  const plan = effectivePlan(profile, now);
  const quota = PLANS[plan].tokenQuota;
  return {
    allowed: tokensUsed < quota,
    used: tokensUsed,
    quota,
    resetAt: plan === "pro" ? profile.current_period_end : null,
    plan,
  };
}
