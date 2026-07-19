# Paywall + Token Metering Backend Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn the wisprcode landing repo into the product backend: Supabase-authenticated proxy API for Anthropic/Groq with server-enforced token quotas, Stripe subscription billing, and account/pricing pages.

**Architecture:** Next.js 16 App Router route handlers on Vercel + Supabase (Auth + Postgres with RLS, atomic `consume_tokens` function) + Stripe Checkout/Portal/webhooks. The desktop app (separate plan) authenticates with a Supabase JWT; Stripe never talks to the app.

**Tech Stack:** Next.js 16.2.9, TypeScript, @supabase/supabase-js 2.x, stripe (npm), @anthropic-ai/sdk 0.104.2, vitest for unit tests, Tailwind v4 for pages.

## Global Constraints

- Spec: `docs/superpowers/specs/2026-07-18-paywall-token-metering-design.md`. Follow it exactly.
- Quotas/prices: Free = 250,000 tokens one-time lifetime; Pro = $15/mo, 5,000,000 tokens per Stripe billing period. Values live ONLY in `lib/plans.ts`.
- Metering counts Claude tokens only (`input_tokens + output_tokens`). STT never consumes quota; it is rate-limited 30 req/min/user.
- Over quota → HTTP **402** with body `{ ok: false, error: "quota_exhausted", used, quota, reset_at, plan }`.
- All secrets server-side only (no `NEXT_PUBLIC_` for secrets). Existing envs `SUPABASE_URL`/`SUPABASE_KEY` (publishable) stay; new server envs: `SUPABASE_SECRET_KEY`, `ANTHROPIC_API_KEY`, `GROQ_API_KEY`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRO_PRICE_ID`, `NEXT_PUBLIC_SITE_URL`, plus browser-auth envs `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_KEY` (same values as the server pair).
- Codegen model: `claude-opus-4-8`, `max_tokens: 2048`, thinking disabled — identical params/system prompt to the app's current `codegen.ts`.
- STT: Groq `whisper-large-v3-turbo` via `https://api.groq.com/openai/v1/audio/transcriptions`.
- Match repo style: route handlers like `app/api/waitlist/route.ts` (NextRequest/NextResponse, `{ ok: boolean, ... }` response shape), lib modules like `lib/supabase.ts`.
- This is Next.js 16 with breaking changes — if any Next API behaves unexpectedly, check `node_modules/next/dist/docs/` before working around it.
- Commit after every task (branch `feature/paywall-token-metering`).

---

### Task 1: Test tooling + dependencies

**Files:**
- Modify: `package.json`
- Create: `vitest.config.ts`

**Interfaces:**
- Produces: `npm test` runs vitest; `@` alias resolves to repo root in tests; deps `stripe`, `@anthropic-ai/sdk` available.

- [ ] **Step 1: Install dependencies**

```bash
npm install stripe @anthropic-ai/sdk@0.104.2
npm install -D vitest
```

- [ ] **Step 2: Add test script to `package.json` scripts**

```json
"test": "vitest run"
```

- [ ] **Step 3: Create `vitest.config.ts`**

```ts
import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  test: { include: ["tests/**/*.test.ts"] },
  resolve: { alias: { "@": path.resolve(__dirname) } },
});
```

- [ ] **Step 4: Verify setup**

Run: `npm test`
Expected: "No test files found" (exit code may be 1 — that's fine, no tests yet).

- [ ] **Step 5: Commit**

```bash
git add package.json package-lock.json vitest.config.ts
git commit -m "chore: add vitest, stripe and anthropic deps"
```

---

### Task 2: Billing database schema

**Files:**
- Create: `supabase/billing-schema.sql`

**Interfaces:**
- Produces: tables `profiles`, `usage_counters`, `usage_events`; function `consume_tokens(p_user_id uuid, p_period_start timestamptz, p_tokens bigint) returns bigint`; signup trigger creating a `profiles` row. Run manually in the Supabase SQL editor (same workflow as existing `supabase/schema.sql`).

- [ ] **Step 1: Write `supabase/billing-schema.sql`**

```sql
-- Billing + metering schema. Run once in the Supabase SQL editor.
-- Server writes go through the SECRET (service role) key, which bypasses RLS;
-- users can only ever read their own rows.

create table if not exists public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  stripe_customer_id text unique,
  stripe_subscription_id text unique,
  plan text not null default 'free' check (plan in ('free', 'pro')),
  plan_status text not null default 'active'
    check (plan_status in ('active', 'canceled', 'past_due')),
  current_period_start timestamptz,
  current_period_end timestamptz,
  created_at timestamptz not null default now()
);

-- One row per user per billing period. Free tier uses the epoch sentinel
-- ('1970-01-01') as its single lifetime period.
create table if not exists public.usage_counters (
  user_id uuid not null references auth.users(id) on delete cascade,
  period_start timestamptz not null,
  tokens_used bigint not null default 0,
  primary key (user_id, period_start)
);

-- Append-only request log for debugging/analytics. Not used for enforcement.
create table if not exists public.usage_events (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('codegen', 'stt')),
  model text not null,
  input_tokens integer not null default 0,
  output_tokens integer not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists usage_events_user_created
  on public.usage_events (user_id, created_at desc);

-- Auto-create a profile on signup.
create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  insert into public.profiles (user_id) values (new.id)
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Atomic increment: closes the check-then-act race between concurrent requests.
create or replace function public.consume_tokens(
  p_user_id uuid, p_period_start timestamptz, p_tokens bigint
) returns bigint
language sql security definer set search_path = public
as $$
  insert into public.usage_counters (user_id, period_start, tokens_used)
  values (p_user_id, p_period_start, p_tokens)
  on conflict (user_id, period_start)
  do update set tokens_used = usage_counters.tokens_used + excluded.tokens_used
  returning tokens_used;
$$;

alter table public.profiles enable row level security;
alter table public.usage_counters enable row level security;
alter table public.usage_events enable row level security;

drop policy if exists "read own profile" on public.profiles;
create policy "read own profile" on public.profiles
  for select using (auth.uid() = user_id);

drop policy if exists "read own usage" on public.usage_counters;
create policy "read own usage" on public.usage_counters
  for select using (auth.uid() = user_id);

drop policy if exists "read own events" on public.usage_events;
create policy "read own events" on public.usage_events
  for select using (auth.uid() = user_id);
-- Deliberately NO insert/update policies: only the service role writes.
```

- [ ] **Step 2: Sanity-check the SQL**

Run: `grep -c "create table if not exists" supabase/billing-schema.sql`
Expected: `3`

(Executing against Supabase happens at launch, alongside env setup — see Task 12.)

- [ ] **Step 3: Commit**

```bash
git add supabase/billing-schema.sql
git commit -m "feat: billing schema — profiles, usage counters/events, consume_tokens"
```

---

### Task 3: Plan config + pure quota logic

**Files:**
- Create: `lib/plans.ts`, `lib/quota.ts`
- Test: `tests/quota.test.ts`

**Interfaces:**
- Produces:
  - `lib/plans.ts`: `type Plan = "free" | "pro"`; `PLANS: Record<Plan, { name: string; priceMonthlyUsd: number; tokenQuota: number }>`; `FREE_PERIOD_START = "1970-01-01T00:00:00.000Z"`.
  - `lib/quota.ts`: `type ProfileLike = { plan: Plan; current_period_start: string | null; current_period_end: string | null }`; `effectivePlan(profile: ProfileLike, now: Date): Plan`; `periodStartFor(profile: ProfileLike, now: Date): string`; `resolveQuota(profile: ProfileLike, tokensUsed: number, now: Date): { allowed: boolean; used: number; quota: number; resetAt: string | null; plan: Plan }`.

- [ ] **Step 1: Write the failing tests in `tests/quota.test.ts`**

```ts
import { describe, it, expect } from "vitest";
import { PLANS, FREE_PERIOD_START } from "@/lib/plans";
import { effectivePlan, periodStartFor, resolveQuota } from "@/lib/quota";

const NOW = new Date("2026-07-18T12:00:00Z");

const freeProfile = {
  plan: "free" as const,
  current_period_start: null,
  current_period_end: null,
};

const proProfile = {
  plan: "pro" as const,
  current_period_start: "2026-07-01T00:00:00.000Z",
  current_period_end: "2026-08-01T00:00:00.000Z",
};

describe("effectivePlan", () => {
  it("free stays free", () => {
    expect(effectivePlan(freeProfile, NOW)).toBe("free");
  });
  it("pro within period is pro", () => {
    expect(effectivePlan(proProfile, NOW)).toBe("pro");
  });
  it("pro past period end degrades to free (stale-webhook safety)", () => {
    const stale = { ...proProfile, current_period_end: "2026-07-10T00:00:00.000Z" };
    expect(effectivePlan(stale, NOW)).toBe("free");
  });
});

describe("periodStartFor", () => {
  it("free uses the lifetime sentinel", () => {
    expect(periodStartFor(freeProfile, NOW)).toBe(FREE_PERIOD_START);
  });
  it("pro uses the Stripe period start", () => {
    expect(periodStartFor(proProfile, NOW)).toBe("2026-07-01T00:00:00.000Z");
  });
  it("degraded pro falls back to the lifetime sentinel", () => {
    const stale = { ...proProfile, current_period_end: "2026-07-10T00:00:00.000Z" };
    expect(periodStartFor(stale, NOW)).toBe(FREE_PERIOD_START);
  });
});

describe("resolveQuota", () => {
  it("allows under-quota free usage", () => {
    const q = resolveQuota(freeProfile, 100, NOW);
    expect(q).toEqual({
      allowed: true,
      used: 100,
      quota: PLANS.free.tokenQuota,
      resetAt: null,
      plan: "free",
    });
  });
  it("hard-stops at the free quota (lifetime, never resets)", () => {
    const q = resolveQuota(freeProfile, PLANS.free.tokenQuota, NOW);
    expect(q.allowed).toBe(false);
    expect(q.resetAt).toBeNull();
  });
  it("pro resets at period end", () => {
    const q = resolveQuota(proProfile, PLANS.pro.tokenQuota + 1, NOW);
    expect(q.allowed).toBe(false);
    expect(q.quota).toBe(PLANS.pro.tokenQuota);
    expect(q.resetAt).toBe("2026-08-01T00:00:00.000Z");
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test`
Expected: FAIL — cannot resolve `@/lib/plans` / `@/lib/quota`.

- [ ] **Step 3: Write `lib/plans.ts`**

```ts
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
```

- [ ] **Step 4: Write `lib/quota.ts`**

```ts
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
```

- [ ] **Step 5: Run tests to verify they pass**

Run: `npm test`
Expected: PASS (9 tests).

- [ ] **Step 6: Commit**

```bash
git add lib/plans.ts lib/quota.ts tests/quota.test.ts
git commit -m "feat: plan config and pure quota resolution logic"
```

---

### Task 4: Admin client, request auth, usage store

**Files:**
- Create: `lib/supabase-admin.ts`, `lib/auth.ts`, `lib/usage.ts`

**Interfaces:**
- Consumes: `periodStartFor`, `resolveQuota`, `QuotaStatus`, `ProfileLike` from Task 3.
- Produces:
  - `getSupabaseAdmin(): SupabaseClient` — service-role client; **throws** if `SUPABASE_SECRET_KEY`/`SUPABASE_URL` missing (metering must fail closed, unlike the waitlist's null fallback).
  - `getUserFromRequest(req: Request): Promise<{ id: string; email: string | null } | null>`.
  - `lib/usage.ts`: `type Profile = ProfileLike & { user_id: string; stripe_customer_id: string | null; stripe_subscription_id: string | null; plan_status: "active" | "canceled" | "past_due" }`; `getProfile(userId: string): Promise<Profile | null>`; `getQuotaStatus(profile: Profile, now?: Date): Promise<QuotaStatus>`; `recordUsage(args: { userId: string; periodStart: string; kind: "codegen" | "stt"; model: string; inputTokens: number; outputTokens: number }): Promise<void>`.

- [ ] **Step 1: Write `lib/supabase-admin.ts`**

```ts
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Service-role client for metering/billing writes. Bypasses RLS — server only.
// Throws instead of returning null: quota enforcement must fail closed.
let cached: SupabaseClient | undefined;

export function getSupabaseAdmin(): SupabaseClient {
  if (cached) return cached;

  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) {
    throw new Error("SUPABASE_URL and SUPABASE_SECRET_KEY must be set");
  }

  cached = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return cached;
}
```

- [ ] **Step 2: Write `lib/auth.ts`**

```ts
import { createClient } from "@supabase/supabase-js";

export type AuthedUser = { id: string; email: string | null };

// Verifies a Supabase access token from the Authorization header against
// Supabase Auth. Uses the publishable key — token verification needs no
// elevated privileges.
export async function getUserFromRequest(req: Request): Promise<AuthedUser | null> {
  const header = req.headers.get("authorization") ?? "";
  if (!header.startsWith("Bearer ")) return null;
  const token = header.slice("Bearer ".length).trim();
  if (!token) return null;

  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_KEY;
  if (!url || !key) return null;

  const supabase = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data.user) return null;
  return { id: data.user.id, email: data.user.email ?? null };
}
```

- [ ] **Step 3: Write `lib/usage.ts`**

```ts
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
}): Promise<void> {
  const admin = getSupabaseAdmin();
  const tokens = args.inputTokens + args.outputTokens;

  if (tokens > 0) {
    const { error } = await admin.rpc("consume_tokens", {
      p_user_id: args.userId,
      p_period_start: args.periodStart,
      p_tokens: tokens,
    });
    if (error) throw new Error(`consume_tokens failed: ${error.message}`);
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
}
```

- [ ] **Step 4: Typecheck**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 5: Commit**

```bash
git add lib/supabase-admin.ts lib/auth.ts lib/usage.ts
git commit -m "feat: admin client, bearer-token auth, usage store"
```

---

### Task 5: `GET /api/me`

**Files:**
- Create: `app/api/me/route.ts`

**Interfaces:**
- Consumes: `getUserFromRequest` (Task 4), `getProfile`, `getQuotaStatus` (Task 4).
- Produces: `GET /api/me` with `Authorization: Bearer <jwt>` → `200 { ok: true, email, plan, plan_status, usage: { used, quota, reset_at } }`; no/bad token → `401 { ok: false, error: "unauthorized" }`.

- [ ] **Step 1: Write `app/api/me/route.ts`**

```ts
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
```

- [ ] **Step 2: Verify auth rejection locally**

Run: `npm run dev` (background), then `curl -s -o /dev/null -w "%{http_code}" http://localhost:3000/api/me`
Expected: `401`

- [ ] **Step 3: Commit**

```bash
git add app/api/me/route.ts
git commit -m "feat: /api/me profile + usage endpoint"
```

---

### Task 6: `POST /api/generate` — metered codegen proxy

**Files:**
- Create: `lib/codegen.ts`, `app/api/generate/route.ts`
- Test: `tests/codegen.test.ts`

**Interfaces:**
- Consumes: Task 4 (`getUserFromRequest`, `getProfile`, `getQuotaStatus`, `recordUsage`), Task 3 (`periodStartFor`).
- Produces:
  - `lib/codegen.ts`: `CODEGEN_MODEL = "claude-opus-4-8"`; `CODEGEN_SYSTEM: string`; `stripFences(s: string): string`.
  - `POST /api/generate` body `{ instruction: string }` → `200 { ok: true, code, usage: { used, quota, reset_at } }`; `401` unauthorized; `402 { ok: false, error: "quota_exhausted", used, quota, reset_at, plan }`; `422` bad instruction.

- [ ] **Step 1: Write the failing test in `tests/codegen.test.ts`**

```ts
import { describe, it, expect } from "vitest";
import { stripFences, CODEGEN_MODEL, CODEGEN_SYSTEM } from "@/lib/codegen";

describe("stripFences", () => {
  it("passes plain code through", () => {
    expect(stripFences("print('hi')")).toBe("print('hi')");
  });
  it("removes a fenced block with language tag", () => {
    expect(stripFences("```python\nprint('hi')\n```")).toBe("print('hi')");
  });
  it("trims surrounding whitespace", () => {
    expect(stripFences("  x = 1  ")).toBe("x = 1");
  });
});

describe("codegen constants", () => {
  it("pins the model", () => {
    expect(CODEGEN_MODEL).toBe("claude-opus-4-8");
  });
  it("keeps the code-only rule in the system prompt", () => {
    expect(CODEGEN_SYSTEM).toContain("Output ONLY the code");
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test`
Expected: FAIL — cannot resolve `@/lib/codegen`.

- [ ] **Step 3: Write `lib/codegen.ts`** (system prompt copied verbatim from the app's `codegen.ts`)

```ts
// Server-side home of the codegen prompt/model. Mirrors what shipped in the
// desktop app's codegen.ts — the app now sends only the instruction.
export const CODEGEN_MODEL = "claude-opus-4-8";

export const CODEGEN_SYSTEM = `You are wisprcode, a voice-to-code engine. The user speaks an instruction and you return the code that fulfills it.

Rules:
- Output ONLY the code. No explanations, no commentary, no reasoning, no markdown code fences — just the raw code, ready to paste directly at a cursor.
- Infer the language from the instruction. If the language is unspecified, default to Python.
- Write idiomatic, minimal, correct code that matches conventional style, naming, and indentation for that language.
- If the instruction is a single expression or statement, return just that. Do not wrap it in extra scaffolding.`;

export function stripFences(s: string): string {
  const match = s.match(/^```[\w-]*\n([\s\S]*?)\n?```$/);
  return (match ? match[1] : s).trim();
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm test`
Expected: PASS.

- [ ] **Step 5: Write `app/api/generate/route.ts`**

```ts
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

  let body: { instruction?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "malformed" }, { status: 400 });
  }
  const instruction =
    typeof body.instruction === "string" ? body.instruction.trim() : "";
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
    const response = await client.messages.create({
      model: CODEGEN_MODEL,
      max_tokens: 2048,
      thinking: { type: "disabled" },
      system: CODEGEN_SYSTEM,
      messages: [{ role: "user", content: instruction }],
    });

    const text = response.content
      .filter((b): b is Anthropic.TextBlock => b.type === "text")
      .map((b) => b.text)
      .join("")
      .trim();

    const inputTokens = response.usage.input_tokens;
    const outputTokens = response.usage.output_tokens;
    await recordUsage({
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
        used: quota.used + inputTokens + outputTokens,
        quota: quota.quota,
        reset_at: quota.resetAt,
      },
    });
  } catch (err) {
    console.error("[generate] failed:", err);
    return NextResponse.json({ ok: false, error: "internal" }, { status: 500 });
  }
}
```

- [ ] **Step 6: Typecheck + auth rejection check**

Run: `npx tsc --noEmit`, then with dev server running:
`curl -s -o /dev/null -w "%{http_code}" -X POST http://localhost:3000/api/generate -H 'content-type: application/json' -d '{"instruction":"x"}'`
Expected: no TS errors; `401`.

- [ ] **Step 7: Commit**

```bash
git add lib/codegen.ts app/api/generate/route.ts tests/codegen.test.ts
git commit -m "feat: metered /api/generate codegen proxy"
```

---

### Task 7: `POST /api/transcribe` — rate-limited STT proxy

**Files:**
- Create: `app/api/transcribe/route.ts`

**Interfaces:**
- Consumes: Task 4 (`getUserFromRequest`, `getProfile`, `recordUsage`), Task 3 (`periodStartFor`).
- Produces: `POST /api/transcribe` multipart form with `file` (audio blob) → `200 { ok: true, text }`; `401`; `429 { ok: false, error: "rate_limited" }`; `413` if > 10 MB.

- [ ] **Step 1: Write `app/api/transcribe/route.ts`** (rate limiter follows the waitlist route's in-memory pattern, keyed by user id)

```ts
import { NextRequest, NextResponse } from "next/server";
import { getUserFromRequest } from "@/lib/auth";
import { getProfile, recordUsage } from "@/lib/usage";
import { periodStartFor } from "@/lib/quota";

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

    const data = (await res.json()) as { text?: string };
    const text = (data.text ?? "").trim();

    // Zero tokens: STT never consumes quota, but log the event for visibility.
    const profile = await getProfile(user.id);
    if (profile) {
      await recordUsage({
        userId: user.id,
        periodStart: periodStartFor(profile, new Date()),
        kind: "stt",
        model: STT_MODEL,
        inputTokens: 0,
        outputTokens: 0,
      });
    }

    return NextResponse.json({ ok: true, text });
  } catch (err) {
    console.error("[transcribe] failed:", err);
    return NextResponse.json({ ok: false, error: "internal" }, { status: 500 });
  }
}
```

- [ ] **Step 2: Typecheck + auth rejection check**

Run: `npx tsc --noEmit`, then `curl -s -o /dev/null -w "%{http_code}" -X POST http://localhost:3000/api/transcribe`
Expected: no TS errors; `401`.

- [ ] **Step 3: Commit**

```bash
git add app/api/transcribe/route.ts
git commit -m "feat: rate-limited /api/transcribe STT proxy"
```

---

### Task 8: Stripe subscription sync logic

**Files:**
- Create: `lib/stripe.ts`, `lib/stripe-sync.ts`
- Test: `tests/stripe-sync.test.ts`

**Interfaces:**
- Produces:
  - `lib/stripe.ts`: `getStripe(): Stripe` — cached client from `STRIPE_SECRET_KEY`, throws if missing.
  - `lib/stripe-sync.ts`: `type SubscriptionLike = { status: string; current_period_start?: number | null; current_period_end?: number | null; items?: { data?: Array<{ current_period_start?: number | null; current_period_end?: number | null }> } }`; `subscriptionPatch(sub: SubscriptionLike): { plan: "free" | "pro"; plan_status: "active" | "canceled" | "past_due"; current_period_start: string | null; current_period_end: string | null }`.
- Note: newer Stripe API versions moved `current_period_*` from the subscription onto its items — `subscriptionPatch` reads the item first and falls back to the top level, so it works on either shape.

- [ ] **Step 1: Write the failing tests in `tests/stripe-sync.test.ts`**

```ts
import { describe, it, expect } from "vitest";
import { subscriptionPatch } from "@/lib/stripe-sync";

const JUL1 = 1782864000; // 2026-07-01T00:00:00Z (unix seconds)
const AUG1 = 1785542400; // 2026-08-01T00:00:00Z

describe("subscriptionPatch", () => {
  it("active sub with item-level periods → pro/active", () => {
    const patch = subscriptionPatch({
      status: "active",
      items: { data: [{ current_period_start: JUL1, current_period_end: AUG1 }] },
    });
    expect(patch).toEqual({
      plan: "pro",
      plan_status: "active",
      current_period_start: "2026-07-01T00:00:00.000Z",
      current_period_end: "2026-08-01T00:00:00.000Z",
    });
  });

  it("falls back to top-level periods (older API shape)", () => {
    const patch = subscriptionPatch({
      status: "active",
      current_period_start: JUL1,
      current_period_end: AUG1,
    });
    expect(patch.current_period_end).toBe("2026-08-01T00:00:00.000Z");
  });

  it("trialing maps to active", () => {
    expect(subscriptionPatch({ status: "trialing" }).plan_status).toBe("active");
  });

  it("past_due keeps pro while Stripe retries payment", () => {
    const patch = subscriptionPatch({ status: "past_due" });
    expect(patch.plan).toBe("pro");
    expect(patch.plan_status).toBe("past_due");
  });

  it("canceled/unpaid/incomplete_expired revert to free", () => {
    for (const status of ["canceled", "unpaid", "incomplete_expired"]) {
      const patch = subscriptionPatch({ status });
      expect(patch.plan).toBe("free");
      expect(patch.plan_status).toBe("canceled");
    }
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test`
Expected: FAIL — cannot resolve `@/lib/stripe-sync`.

- [ ] **Step 3: Write `lib/stripe.ts`**

```ts
import Stripe from "stripe";

let cached: Stripe | undefined;

export function getStripe(): Stripe {
  if (cached) return cached;
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("STRIPE_SECRET_KEY must be set");
  cached = new Stripe(key);
  return cached;
}
```

- [ ] **Step 4: Write `lib/stripe-sync.ts`**

```ts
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
```

- [ ] **Step 5: Run tests to verify they pass**

Run: `npm test`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add lib/stripe.ts lib/stripe-sync.ts tests/stripe-sync.test.ts
git commit -m "feat: stripe client and pure subscription→profile sync mapping"
```

---

### Task 9: Checkout, portal, and webhook routes

**Files:**
- Create: `app/api/stripe/checkout/route.ts`, `app/api/stripe/portal/route.ts`, `app/api/stripe/webhook/route.ts`

**Interfaces:**
- Consumes: Task 4 (`getUserFromRequest`, `getProfile`, `getSupabaseAdmin`), Task 8 (`getStripe`, `subscriptionPatch`).
- Produces: `POST /api/stripe/checkout` (auth) → `200 { ok: true, url }`; `POST /api/stripe/portal` (auth) → `200 { ok: true, url }`; `POST /api/stripe/webhook` (Stripe signature) → `200`.

- [ ] **Step 1: Write `app/api/stripe/checkout/route.ts`**

```ts
import { NextRequest, NextResponse } from "next/server";
import { getUserFromRequest } from "@/lib/auth";
import { getProfile } from "@/lib/usage";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { getStripe } from "@/lib/stripe";

export async function POST(req: NextRequest) {
  const user = await getUserFromRequest(req);
  if (!user) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }

  try {
    const stripe = getStripe();
    const site = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
    const profile = await getProfile(user.id);

    let customerId = profile?.stripe_customer_id ?? null;
    if (!customerId) {
      const customer = await stripe.customers.create({
        email: user.email ?? undefined,
        metadata: { supabase_user_id: user.id },
      });
      customerId = customer.id;
      await getSupabaseAdmin()
        .from("profiles")
        .update({ stripe_customer_id: customerId })
        .eq("user_id", user.id);
    }

    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      customer: customerId,
      client_reference_id: user.id,
      line_items: [{ price: process.env.STRIPE_PRO_PRICE_ID!, quantity: 1 }],
      success_url: `${site}/account?checkout=success`,
      cancel_url: `${site}/account`,
    });

    return NextResponse.json({ ok: true, url: session.url });
  } catch (err) {
    console.error("[checkout] failed:", err);
    return NextResponse.json({ ok: false, error: "internal" }, { status: 500 });
  }
}
```

- [ ] **Step 2: Write `app/api/stripe/portal/route.ts`**

```ts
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
```

- [ ] **Step 3: Write `app/api/stripe/webhook/route.ts`**

```ts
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
        if (!userId || !subId) break;

        const sub = await getStripe().subscriptions.retrieve(subId);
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
        const { error } = await admin
          .from("profiles")
          .update(patch)
          .eq("stripe_subscription_id", sub.id);
        if (error) throw new Error(error.message);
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
```

- [ ] **Step 4: Typecheck + tests still green**

Run: `npx tsc --noEmit && npm test`
Expected: no errors; all tests pass.

- [ ] **Step 5: Commit**

```bash
git add app/api/stripe
git commit -m "feat: stripe checkout, portal and webhook routes"
```

---

### Task 10: Account page + browser Supabase client

**Files:**
- Create: `lib/supabase-browser.ts`, `app/account/page.tsx`, `components/AccountPanel.tsx`
- Modify: `components/Nav.tsx` (add "Sign in" link to `/account`)

**Interfaces:**
- Consumes: `GET /api/me`, `POST /api/stripe/checkout`, `POST /api/stripe/portal` (Bearer token from the browser Supabase session).
- Produces: `getSupabaseBrowser(): SupabaseClient` (from `NEXT_PUBLIC_SUPABASE_URL`/`NEXT_PUBLIC_SUPABASE_KEY`); `/account` page — magic-link sign-in when signed out; signed in: plan, usage bar, reset date, Subscribe/Manage-billing buttons, sign out. Server component shell + `"use client"` panel, matching the repo's existing component style (Tailwind, design tokens from `globals.css`).

- [ ] **Step 1: Write `lib/supabase-browser.ts`**

```ts
"use client";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let cached: SupabaseClient | undefined;

export function getSupabaseBrowser(): SupabaseClient {
  if (cached) return cached;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_KEY;
  if (!url || !key) throw new Error("Supabase browser env vars missing");
  cached = createClient(url, key);
  return cached;
}
```

- [ ] **Step 2: Write `components/AccountPanel.tsx`**

```tsx
"use client";

import { useCallback, useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { getSupabaseBrowser } from "@/lib/supabase-browser";

type Me = {
  email: string | null;
  plan: "free" | "pro";
  plan_status: string;
  usage: { used: number; quota: number; reset_at: string | null };
};

export default function AccountPanel() {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const [me, setMe] = useState<Me | null>(null);
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const supabase = getSupabaseBrowser();
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setReady(true);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  const loadMe = useCallback(async (token: string) => {
    const res = await fetch("/api/me", {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) setMe(await res.json());
  }, []);

  useEffect(() => {
    if (session) loadMe(session.access_token);
    else setMe(null);
  }, [session, loadMe]);

  async function signIn(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const { error } = await getSupabaseBrowser().auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${window.location.origin}/account` },
    });
    if (error) setError(error.message);
    else setSent(true);
  }

  async function goTo(path: "/api/stripe/checkout" | "/api/stripe/portal") {
    if (!session) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(path, {
        method: "POST",
        headers: { Authorization: `Bearer ${session.access_token}` },
      });
      const data = await res.json();
      if (data.ok && data.url) window.location.href = data.url;
      else setError("Something went wrong. Please retry.");
    } finally {
      setBusy(false);
    }
  }

  if (!ready) return null;

  if (!session) {
    return (
      <div className="mx-auto max-w-sm">
        {sent ? (
          <p className="font-mono text-sm">
            Check your email for a sign-in link.
          </p>
        ) : (
          <form onSubmit={signIn} className="flex flex-col gap-3">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="border border-black/15 bg-white px-3 py-2 font-mono text-sm outline-none focus:border-black/40"
            />
            <button
              type="submit"
              className="bg-black px-3 py-2 font-mono text-sm text-white"
            >
              Send sign-in link
            </button>
            {error && <p className="font-mono text-xs text-[#e5392e]">{error}</p>}
          </form>
        )}
      </div>
    );
  }

  const pct = me ? Math.min(100, (me.usage.used / me.usage.quota) * 100) : 0;

  return (
    <div className="mx-auto flex max-w-md flex-col gap-6">
      <div className="flex items-baseline justify-between">
        <span className="font-mono text-sm">{me?.email ?? session.user.email}</span>
        <button
          onClick={() => getSupabaseBrowser().auth.signOut()}
          className="font-mono text-xs underline"
        >
          Sign out
        </button>
      </div>

      {me && (
        <div className="flex flex-col gap-2">
          <div className="flex justify-between font-mono text-xs">
            <span>{me.plan === "pro" ? "Pro" : "Free"} plan</span>
            <span>
              {me.usage.used.toLocaleString()} / {me.usage.quota.toLocaleString()} tokens
            </span>
          </div>
          <div className="h-2 w-full bg-black/10">
            <div className="h-2 bg-[#e5392e]" style={{ width: `${pct}%` }} />
          </div>
          {me.usage.reset_at && (
            <p className="font-mono text-xs text-black/50">
              Resets {new Date(me.usage.reset_at).toLocaleDateString()}
            </p>
          )}
        </div>
      )}

      {me?.plan === "pro" ? (
        <button
          disabled={busy}
          onClick={() => goTo("/api/stripe/portal")}
          className="border border-black/20 px-3 py-2 font-mono text-sm"
        >
          Manage billing
        </button>
      ) : (
        <button
          disabled={busy}
          onClick={() => goTo("/api/stripe/checkout")}
          className="bg-black px-3 py-2 font-mono text-sm text-white"
        >
          Upgrade to Pro
        </button>
      )}
      {error && <p className="font-mono text-xs text-[#e5392e]">{error}</p>}
    </div>
  );
}
```

(Adjust classes to reuse existing button/input styles from the waitlist form if they exist as shared components — check `components/WaitlistForm.tsx` while implementing and match it.)

- [ ] **Step 3: Write `app/account/page.tsx`**

```tsx
import type { Metadata } from "next";
import AccountPanel from "@/components/AccountPanel";

export const metadata: Metadata = { title: "Account — wisprcode" };

export default function AccountPage() {
  return (
    <main className="mx-auto min-h-screen max-w-3xl px-6 py-24">
      <h1 className="mb-10 font-serif text-3xl">Account</h1>
      <AccountPanel />
    </main>
  );
}
```

- [ ] **Step 4: Add a "Sign in" link to `components/Nav.tsx`**

In the `links` array, hash anchors only work from the homepage — use absolute paths for page links. Change the array to:

```tsx
const links = [
  { href: "/#how", label: "How it works" },
  { href: "/#features", label: "Features" },
  { href: "/#faq", label: "FAQ" },
  { href: "/account", label: "Sign in" },
];
```

- [ ] **Step 5: Verify pages render**

Run: `npm run dev`, open `http://localhost:3000/account`
Expected: sign-in form renders (with `NEXT_PUBLIC_` env vars set in `.env.local`); no console errors about missing components.

- [ ] **Step 6: Commit**

```bash
git add lib/supabase-browser.ts app/account components/AccountPanel.tsx components/Nav.tsx
git commit -m "feat: account page with magic-link sign-in, usage bar, billing actions"
```

---

### Task 11: Desktop auth handoff + pricing page

**Files:**
- Create: `app/auth/desktop/page.tsx`, `components/DesktopHandoff.tsx`, `app/pricing/page.tsx`
- Modify: `components/Nav.tsx` (add "Pricing" link)

**Interfaces:**
- Consumes: `getSupabaseBrowser` (Task 10), `PLANS` (Task 3).
- Produces: `/auth/desktop` — if signed in, immediately redirects to `wisprcode://auth#access_token=<jwt>&refresh_token=<token>`; if signed out, shows the same magic-link form with `emailRedirectTo` back to `/auth/desktop`. `/pricing` — static Free vs Pro cards rendered from `PLANS`.

- [ ] **Step 1: Write `components/DesktopHandoff.tsx`**

```tsx
"use client";

import { useEffect, useState } from "react";
import { getSupabaseBrowser } from "@/lib/supabase-browser";

export default function DesktopHandoff() {
  const [state, setState] = useState<"checking" | "signin" | "done">("checking");
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getSupabaseBrowser()
      .auth.getSession()
      .then(({ data }) => {
        const s = data.session;
        if (s) {
          window.location.href = `wisprcode://auth#access_token=${encodeURIComponent(
            s.access_token
          )}&refresh_token=${encodeURIComponent(s.refresh_token)}`;
          setState("done");
        } else {
          setState("signin");
        }
      });
  }, []);

  async function signIn(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const { error } = await getSupabaseBrowser().auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${window.location.origin}/auth/desktop` },
    });
    if (error) setError(error.message);
    else setSent(true);
  }

  if (state === "checking") return null;
  if (state === "done") {
    return (
      <p className="font-mono text-sm">
        Opening wisprcode… You can close this tab.
      </p>
    );
  }
  return (
    <div className="mx-auto max-w-sm">
      {sent ? (
        <p className="font-mono text-sm">
          Check your email — the link brings you back here and signs the app in.
        </p>
      ) : (
        <form onSubmit={signIn} className="flex flex-col gap-3">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="border border-black/15 bg-white px-3 py-2 font-mono text-sm outline-none focus:border-black/40"
          />
          <button type="submit" className="bg-black px-3 py-2 font-mono text-sm text-white">
            Sign in to the app
          </button>
          {error && <p className="font-mono text-xs text-[#e5392e]">{error}</p>}
        </form>
      )}
    </div>
  );
}
```

- [ ] **Step 2: Write `app/auth/desktop/page.tsx`**

```tsx
import type { Metadata } from "next";
import DesktopHandoff from "@/components/DesktopHandoff";

export const metadata: Metadata = { title: "Sign in — wisprcode" };

export default function DesktopAuthPage() {
  return (
    <main className="mx-auto min-h-screen max-w-3xl px-6 py-24">
      <h1 className="mb-10 font-serif text-3xl">Sign in to wisprcode</h1>
      <DesktopHandoff />
    </main>
  );
}
```

- [ ] **Step 3: Write `app/pricing/page.tsx`** (render from `PLANS`; match the landing page's card/section styling — read `components/Features.tsx` for the established card pattern and reuse it)

```tsx
import type { Metadata } from "next";
import Link from "next/link";
import { PLANS } from "@/lib/plans";

export const metadata: Metadata = { title: "Pricing — wisprcode" };

const fmt = (n: number) => `${(n / 1_000_000).toFixed(n >= 1_000_000 ? 0 : 2)}M`;

export default function PricingPage() {
  return (
    <main className="mx-auto min-h-screen max-w-3xl px-6 py-24">
      <h1 className="mb-10 font-serif text-3xl">Pricing</h1>
      <div className="grid gap-6 sm:grid-cols-2">
        <div className="border border-black/10 p-6">
          <h2 className="font-mono text-sm">{PLANS.free.name}</h2>
          <p className="mt-2 font-serif text-2xl">$0</p>
          <p className="mt-4 font-mono text-xs text-black/60">
            {PLANS.free.tokenQuota.toLocaleString()} tokens to try wisprcode. One-time,
            no card required.
          </p>
        </div>
        <div className="border border-black p-6">
          <h2 className="font-mono text-sm">{PLANS.pro.name}</h2>
          <p className="mt-2 font-serif text-2xl">
            ${PLANS.pro.priceMonthlyUsd}
            <span className="font-mono text-xs text-black/60"> /month</span>
          </p>
          <p className="mt-4 font-mono text-xs text-black/60">
            {fmt(PLANS.pro.tokenQuota)} tokens every month. Hard cap — no surprise
            bills, ever.
          </p>
          <Link
            href="/account"
            className="mt-6 inline-block bg-black px-3 py-2 font-mono text-sm text-white"
          >
            Get Pro
          </Link>
        </div>
      </div>
    </main>
  );
}
```

- [ ] **Step 4: Add "Pricing" to the `links` array in `components/Nav.tsx`**, before the "Sign in" entry added in Task 10:

```tsx
const links = [
  { href: "/#how", label: "How it works" },
  { href: "/#features", label: "Features" },
  { href: "/#faq", label: "FAQ" },
  { href: "/pricing", label: "Pricing" },
  { href: "/account", label: "Sign in" },
];
```

- [ ] **Step 5: Verify**

Run: `npm run dev`; open `/pricing` and `/auth/desktop`.
Expected: pricing cards show 250,000 / 5M and $15; desktop page shows the sign-in form when signed out.

- [ ] **Step 6: Commit**

```bash
git add app/auth app/pricing components/DesktopHandoff.tsx components/Nav.tsx
git commit -m "feat: desktop auth handoff and pricing pages"
```

---

### Task 12: Environment setup + end-to-end verification (manual, with the user)

**Files:**
- Modify: `.env.local` (not committed), Vercel env, Supabase SQL editor, Stripe dashboard.

This task is operational — it needs the user's Stripe/Supabase/Anthropic/Groq credentials and cannot be done by a subagent alone. Produce a checklist result, not code.

- [ ] **Step 1: Supabase** — run `supabase/billing-schema.sql` in the SQL editor; enable Email (magic link) auth provider; add `http://localhost:3000/**` and `https://wisprcode.live/**` to Auth → URL Configuration → Redirect URLs.
- [ ] **Step 2: Stripe (test mode)** — create product "wisprcode Pro" with a $15/month recurring price; note the price id.
- [ ] **Step 3: `.env.local`** — set `SUPABASE_SECRET_KEY`, `ANTHROPIC_API_KEY`, `GROQ_API_KEY`, `STRIPE_SECRET_KEY` (test), `STRIPE_PRO_PRICE_ID` (test), `NEXT_PUBLIC_SITE_URL=http://localhost:3000`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_KEY`.
- [ ] **Step 4: Webhook forwarding** — `stripe listen --forward-to localhost:3000/api/stripe/webhook`; put the printed `whsec_…` in `STRIPE_WEBHOOK_SECRET`.
- [ ] **Step 5: E2E (test mode)** — sign up on `/account` (magic link) → verify a `profiles` row exists → call `/api/generate` with the session token (curl) → verify code returned and `usage_counters` incremented → subscribe with test card `4242 4242 4242 4242` → verify profile flips to pro with period dates → exhaust-quota test: temporarily set the free quota to 100 in `lib/plans.ts`, confirm `402`, revert.
- [ ] **Step 6: Production env** — mirror all env vars into Vercel (live Stripe keys + a real webhook endpoint `https://wisprcode.live/api/stripe/webhook` created in the Stripe dashboard, subscribed to `checkout.session.completed`, `customer.subscription.updated`, `customer.subscription.deleted`).
- [ ] **Step 7: Deploy** — `vercel deploy --prod --yes` (Vercel↔GitHub auto-deploy still isn't connected), then repeat a smoke test in production with a real account.

---

## Follow-up plan (separate document, after this plan ships)

**Plan 2 — Electron app switchover** (`~/wisprcode-app`): register the `wisprcode://` protocol, store the deep-linked session via `safeStorage`, replace `codegen.ts`/`stt.ts` internals with calls to `/api/generate` and `/api/transcribe` (contracts exactly as produced by Tasks 6–7), silent refresh on 401, HUD states for signed-out/402, remove BYOK config. Written once the backend is deployed so it can be tested against real endpoints.
