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
