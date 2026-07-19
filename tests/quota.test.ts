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
  it("pro exactly at period end is expired (boundary is exclusive)", () => {
    const atEnd = new Date("2026-08-01T00:00:00.000Z");
    expect(effectivePlan(proProfile, atEnd)).toBe("free");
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
  it("allows the request one token below quota", () => {
    const q = resolveQuota(freeProfile, PLANS.free.tokenQuota - 1, NOW);
    expect(q.allowed).toBe(true);
  });
});
