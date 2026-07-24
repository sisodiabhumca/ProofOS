import { describe, expect, it } from "vitest";
import { canonicalJson, redactSensitive, sha256 } from "../lib/security";
import { isOrganizationEmail, normalizeIdentity } from "../lib/identity";

describe("identity", () => {
  it("accepts and normalizes Zuora identities", () => {
    expect(isOrganizationEmail("Analyst.Name@zuora.com")).toBe(true);
    expect(normalizeIdentity(" Analyst.Name@zuora.com ")).toBe("analyst.name@zuora.com");
  });

  it("rejects missing, malformed, or external identities", () => {
    expect(isOrganizationEmail("analyst@example.com")).toBe(false);
    expect(isOrganizationEmail("not-an-email")).toBe(false);
  });
});

describe("evidence integrity", () => {
  it("canonicalizes object keys deterministically", () => {
    expect(canonicalJson({ z: 1, a: { y: 2, b: 3 } })).toBe('{"a":{"b":3,"y":2},"z":1}');
    expect(sha256({ b: 2, a: 1 })).toBe(sha256({ a: 1, b: 2 }));
  });

  it("redacts sensitive values recursively", () => {
    expect(redactSensitive({ query: "safe", headers: { Authorization: "Bearer secret" }, api_key: "secret" }))
      .toEqual({ query: "safe", headers: { Authorization: "[REDACTED]" }, api_key: "[REDACTED]" });
  });
});
