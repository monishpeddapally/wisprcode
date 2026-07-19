import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";

describe("getStripe", () => {
  let saved: string | undefined;
  beforeEach(() => {
    saved = process.env.STRIPE_SECRET_KEY;
  });
  afterEach(() => {
    if (saved === undefined) delete process.env.STRIPE_SECRET_KEY;
    else process.env.STRIPE_SECRET_KEY = saved;
  });

  it("throws when STRIPE_SECRET_KEY is missing (fail closed)", async () => {
    delete process.env.STRIPE_SECRET_KEY;
    vi.resetModules();
    // Fresh module instance so the cached client from other tests can't mask the throw
    const { getStripe } = await import("@/lib/stripe");
    expect(() => getStripe()).toThrow("STRIPE_SECRET_KEY must be set");
  });
});
