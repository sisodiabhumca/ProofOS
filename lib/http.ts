import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { randomUUID } from "node:crypto";

export function apiError(error: unknown) {
  const requestId = randomUUID();
  if (error instanceof ZodError) {
    return NextResponse.json(
      { error: { code: "invalid_request", message: "Request validation failed.", details: error.issues, requestId } },
      { status: 400 }
    );
  }
  if (error instanceof Error && error.message === "not_found") {
    return NextResponse.json({ error: { code: "not_found", message: "Resource not found.", requestId } }, { status: 404 });
  }
  if (error instanceof Error && error.message === "run_completed") {
    return NextResponse.json(
      { error: { code: "run_completed", message: "Completed runs are immutable.", requestId } },
      { status: 409 }
    );
  }
  if (error instanceof Error && error.message === "rate_limited") {
    return NextResponse.json(
      { error: { code: "rate_limited", message: "Too many requests. Try again shortly.", requestId } },
      { status: 429, headers: { "Retry-After": "60" } }
    );
  }
  console.error("ProofOS request failed", { requestId, errorName: error instanceof Error ? error.name : "unknown" });
  return NextResponse.json(
    { error: { code: "internal_error", message: "The request could not be completed.", requestId } },
    { status: 500 }
  );
}
