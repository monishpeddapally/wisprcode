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

  it("returns null periods when neither item nor top level has them", () => {
    const patch = subscriptionPatch({ status: "past_due" });
    expect(patch.current_period_start).toBeNull();
    expect(patch.current_period_end).toBeNull();
  });

  it("preserves unix epoch 0 as a real timestamp, not null", () => {
    const patch = subscriptionPatch({ status: "active", current_period_start: 0, current_period_end: 0 });
    expect(patch.current_period_start).toBe("1970-01-01T00:00:00.000Z");
    expect(patch.current_period_end).toBe("1970-01-01T00:00:00.000Z");
  });
});
