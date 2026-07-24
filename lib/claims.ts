import type { ClaimClass } from "./types";

export type ClaimInput = {
  text: string;
  impact: "low" | "medium" | "high" | "critical";
  sourceEventIds: string[];
  derivation?: string;
  assumption?: string;
  disputed: boolean;
};

export function atomizeOutput(output: string): ClaimInput[] {
  return output
    .split(/(?<=[.!?])\s+|\n+/)
    .map((text) => text.trim())
    .filter((text) => text.length >= 8)
    .slice(0, 200)
    .map((text) => ({
      text,
      impact: "medium",
      sourceEventIds: [],
      disputed: false
    }));
}

export function classifyClaim(claim: ClaimInput): ClaimClass {
  if (claim.disputed) return "disputed";
  if (claim.assumption) return "explicit_assumption";
  if (claim.derivation && claim.sourceEventIds.length > 0) return "computationally_derived";
  if (claim.sourceEventIds.length > 0) return "directly_supported";
  if (claim.derivation) return "inferred";
  return "unsupported";
}

export function verifyClaim(claim: ClaimInput, existingEventIds: Set<string>) {
  const missing = claim.sourceEventIds.filter((id) => !existingEventIds.has(id));
  if (claim.disputed) return { verdict: "challenged" as const, rationale: "The claim was explicitly marked disputed." };
  if (missing.length) return { verdict: "challenged" as const, rationale: `${missing.length} cited evidence event(s) are absent from this run.` };
  if (claim.sourceEventIds.length === 0 && !claim.assumption) {
    return { verdict: "inconclusive" as const, rationale: "No evidence event is linked to this claim." };
  }
  if (claim.derivation && claim.sourceEventIds.length === 0) {
    return { verdict: "challenged" as const, rationale: "A derivation is described, but no input evidence is linked." };
  }
  return { verdict: "confirmed" as const, rationale: "All referenced evidence exists and the claim metadata is internally consistent." };
}
