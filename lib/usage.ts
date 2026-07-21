import { getSupabaseAdmin } from "./supabase-admin";
import { periodStartFor, resolveQuota, type ProfileLike, type QuotaStatus } from "./quota";

export type Profile = ProfileLike & {
  user_id: string;
  stripe_customer_id: string | null;
  stripe_subscription_id: string | null;
  plan_status: "active" | "canceled" | "past_due";
};

export async function getProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await getSupabaseAdmin()
    .from("profiles")
    .select(
      "user_id, plan, plan_status, current_period_start, current_period_end, stripe_customer_id, stripe_subscription_id"
    )
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw new Error(`profiles read failed: ${error.message}`);
  return (data as Profile) ?? null;
}

export async function getQuotaStatus(
  profile: Profile,
  now: Date = new Date()
): Promise<QuotaStatus> {
  const periodStart = periodStartFor(profile, now);
  const { data, error } = await getSupabaseAdmin()
    .from("usage_counters")
    .select("tokens_used")
    .eq("user_id", profile.user_id)
    .eq("period_start", periodStart)
    .maybeSingle();
  if (error) throw new Error(`usage read failed: ${error.message}`);
  return resolveQuota(profile, Number(data?.tokens_used ?? 0), now);
}

export async function recordUsage(args: {
  userId: string;
  periodStart: string;
  kind: "codegen" | "stt";
  model: string;
  inputTokens: number;
  outputTokens: number;
}): Promise<number | null> {
  const admin = getSupabaseAdmin();
  const tokens = args.inputTokens + args.outputTokens;

  let totalTokensUsed: number | null = null;
  if (tokens > 0) {
    const { data, error } = await admin.rpc("consume_tokens", {
      p_user_id: args.userId,
      p_period_start: args.periodStart,
      p_tokens: tokens,
    });
    if (error) throw new Error(`consume_tokens failed: ${error.message}`);
    totalTokensUsed = data;
  }

  const { error: logError } = await admin.from("usage_events").insert({
    user_id: args.userId,
    kind: args.kind,
    model: args.model,
    input_tokens: args.inputTokens,
    output_tokens: args.outputTokens,
  });
  // Log failure must not fail the request — the counter (enforcement) already advanced.
  if (logError) console.error("[usage] event log failed:", logError.message);

  return totalTokensUsed;
}
