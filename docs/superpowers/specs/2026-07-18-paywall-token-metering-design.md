# wisprcode paywall + token metering — design

**Date:** 2026-07-18
**Status:** Approved
**Scope:** Two repos — this repo (`wisprcode`, Next.js landing page + Supabase) becomes the product backend; `~/wisprcode-app` (Electron macOS app) switches from bring-your-own-key to authenticated API calls.

## Product decisions

- **Model:** Monthly subscription with an included token quota. The backend holds the Anthropic and Groq API keys and proxies all AI calls, enforcing quotas server-side.
- **Tiers:** Free signup allowance + one paid tier ("Pro").
  - Free: **250,000 tokens, one-time lifetime allowance** (no card required).
  - Pro: **$15/month, 5,000,000 tokens per billing period.**
  - Numbers are placeholders held in a single config module (`lib/plans.ts`) — tunable without schema changes.
- **Limit behavior:** **Hard stop.** When quota is exhausted, generation stops until the billing period resets (Pro) or the user upgrades (free). No overage billing, no top-up packs at launch.
- **Metering unit:** Claude tokens only (`input_tokens + output_tokens` from the Anthropic API response). Speech-to-text (Groq Whisper) is priced per-minute and is ~100x cheaper, so it does not consume the token quota; it is protected by a per-user rate limit instead.

## Architecture

Next.js API routes on Vercel + Supabase (Auth + Postgres) + Stripe. No separate backend service. Stripe never communicates with the desktop app; subscription state lives entirely server-side and the app only ever calls the wisprcode API.

```
Electron app ──JWT──▶ /api/generate ──▶ Anthropic (server key)
             ──JWT──▶ /api/transcribe ─▶ Groq (server key)
Browser ──▶ /account ──▶ Stripe Checkout / Customer Portal
Stripe ──▶ /api/stripe/webhook ──▶ profiles (plan, status, period)
```

## Data model (Supabase Postgres)

All tables have RLS enabled; only the service role (server) writes. Users may read their own rows.

- **`profiles`** — one row per `auth.users` user, created by trigger on signup:
  `user_id (PK, FK auth.users)`, `stripe_customer_id`, `plan ('free' | 'pro')`, `plan_status ('active' | 'canceled' | 'past_due')`, `current_period_start`, `current_period_end`.
- **`usage_counters`** — `user_id`, `period_start`, `tokens_used`. One row per user per period; free-tier users have a single lifetime row (`period_start` = epoch sentinel). Incremented only via the `consume_tokens` Postgres function.
- **`usage_events`** — append-only request log: `user_id`, `kind ('codegen' | 'stt')`, `model`, `input_tokens`, `output_tokens`, `created_at`. For debugging and future analytics; not used for enforcement.

### `consume_tokens(user_id, tokens, period_start)` (Postgres function)

Atomic upsert-and-increment of `usage_counters`. Doing the increment in the database closes the check-then-act race when a user fires concurrent dictations.

### Quota semantics

- Pre-call check: `tokens_used < quota` for the current period. Post-call debit with actual usage from the API response. The final request may slightly overshoot the quota; accepted trade-off.
- Pro period boundaries come from Stripe's `current_period_start/end` on the subscription (not calendar months).
- Free allowance is lifetime: signup grants it once; it never resets.
- Downgrade/cancel: user keeps Pro until `current_period_end`, then reverts to `free` plan with the lifetime counter (typically already exhausted → effectively paywalled).

## Billing (Stripe)

- **Stripe Checkout** (subscription mode) started from `/account`. **Customer Portal** for card management and cancellation. No custom payment UI; we never handle card data.
- **`POST /api/stripe/webhook`** — verifies the Stripe signature, handles:
  - `checkout.session.completed` → link `stripe_customer_id`, set `plan='pro'`.
  - `customer.subscription.updated` → sync `plan_status`, `current_period_start/end`.
  - `customer.subscription.deleted` → set `plan='free'`, `plan_status='canceled'`.
- Webhook is idempotent (upserts keyed on customer/subscription IDs).

## Proxy API (this repo)

Both routes authenticate via `Authorization: Bearer <supabase JWT>`, verified server-side.

- **`POST /api/generate`** — body: `{ transcript, context }` (mirrors current `codegen.ts` inputs). Flow: verify JWT → load profile → resolve quota for plan → pre-call quota check → call Anthropic with server key → `consume_tokens` with response usage → insert `usage_event` → return generated code plus `{ tokens_used, quota, period_end }` so the app can display remaining balance without an extra round trip.
  - Over quota → **`402`** with `{ error: 'quota_exhausted', reset_at, plan }`.
- **`POST /api/transcribe`** — audio upload → Groq Whisper → transcript. Rate limit: 30 requests/minute per user (in-memory or Upstash later; simple fixed window at launch). Logs a `usage_events` row with `kind='stt'`, zero tokens.
- **`GET /api/me`** — profile + current usage summary for the app's menu/HUD display.

## Web pages

- **`/pricing`** — public page (or section) with Free vs Pro comparison.
- **`/account`** — Supabase magic-link sign-in; when signed in: usage bar (tokens used / quota, reset date), Subscribe button (→ Checkout), Manage billing (→ Portal), app download link, sign-out.
- **`/auth/desktop`** — desktop login handoff page (see below).
- Nav: add "Pricing" and "Sign in".

## Desktop app changes (`~/wisprcode-app`)

- **Auth:** app opens the default browser at `/auth/desktop`; after Supabase sign-in the page redirects to a **`wisprcode://auth`** deep link carrying the session (access + refresh token). Electron registers the custom protocol; tokens are persisted with `safeStorage` (Keychain-backed). Silent refresh on 401; if refresh fails, prompt re-login.
- **`codegen.ts` / `stt.ts`:** replace direct Anthropic/Groq SDK calls with `fetch` to `/api/generate` and `/api/transcribe`. Remove BYOK config keys; keep a dev-only `WISPRCODE_API_URL` env override for pointing at localhost.
- **HUD states:**
  - Signed out → "Sign in to use wisprcode" (click → browser login).
  - `402` → "Monthly limit reached — resets <date>" (Pro) or "Free allowance used — upgrade" (free), with link to `/account`.
  - Transient network/API error → brief error HUD.
- **Menu/tray:** show remaining tokens (from `/api/me` or the piggybacked usage in generate responses) and Sign out.

## Error handling

- Fail **closed**: the app holds no API keys, so no fallback path exists when unauthenticated or over quota.
- `401` → one silent refresh attempt → re-login prompt. `402` → limit HUD. `5xx`/network → transient error HUD, no retry storm (single retry with backoff).
- Webhook failures: Stripe retries automatically; handlers are idempotent.

## Security

- Anthropic/Groq/Stripe secrets only in Vercel env vars; never shipped to the client or app.
- Supabase RLS on all tables; service-role key server-side only.
- Stripe webhook signature verification required.
- Desktop deep link carries only Supabase session tokens (revocable), never API keys.

## Testing

- Unit: quota math (period rollover, free→pro transition, overshoot behavior), webhook handlers (Stripe fixture events), `consume_tokens` concurrency (parallel increments don't exceed quota by more than one request).
- Integration: Stripe test mode + `stripe listen --forward-to localhost:3000/api/stripe/webhook`.
- Manual E2E before launch: signup → free generations → exhaust allowance → 402 → subscribe (test card) → quota restored → cancel → reverts at period end.

## Out of scope (deliberately)

- Multiple paid tiers, top-up packs, overage billing, team plans.
- Usage analytics dashboards beyond the account-page bar.
- Windows/Linux app support changes.
