import { describe, expect, it } from "vitest";
import { atomizeOutput, classifyClaim, verifyClaim } from "../lib/claims";

describe("claim engine", () => {
  it("atomizes prose into bounded claims", () => {
    const claims = atomizeOutput("Revenue rose 12%. Margin stayed flat.\nRisk remains elevated.");
    expect(claims).toHaveLength(3);
    expect(claims[0].text).toBe("Revenue rose 12%.");
  });

  it("classifies claims based on provenance", () => {
    const base = { text: "A", impact: "high" as const, sourceEventIds: ["e1"], disputed: false };
    expect(classifyClaim(base)).toBe("directly_supported");
    expect(classifyClaim({ ...base, derivation: "sum(inputs)" })).toBe("computationally_derived");
    expect(classifyClaim({ ...base, sourceEventIds: [], assumption: "Constant FX" })).toBe("explicit_assumption");
    expect(classifyClaim({ ...base, sourceEventIds: [] })).toBe("unsupported");
  });

  it("attempts to falsify claims using evidence consistency", () => {
    const claim = { text: "A", impact: "high" as const, sourceEventIds: ["e1"], disputed: false };
    expect(verifyClaim(claim, new Set(["e1"])).verdict).toBe("confirmed");
    expect(verifyClaim(claim, new Set()).verdict).toBe("challenged");
  });
});
