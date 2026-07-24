import { describe, expect, it } from "vitest";
import { enforceRateLimit } from "../lib/rate-limit";

describe("rate limiter", () => {
  it("limits mutations per identity and operation", () => {
    enforceRateLimit("rate-test@zuora.com", "event", 2, 1_000);
    enforceRateLimit("rate-test@zuora.com", "event", 2, 1_000);
    expect(() => enforceRateLimit("rate-test@zuora.com", "event", 2, 1_000)).toThrow("rate_limited");
  });

  it("opens a new window after expiry", () => {
    enforceRateLimit("expiry-test@zuora.com", "event", 1, 1_000);
    expect(() => enforceRateLimit("expiry-test@zuora.com", "event", 1, 61_001)).not.toThrow();
  });
});
