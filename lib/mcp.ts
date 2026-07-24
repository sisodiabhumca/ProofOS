import { createRun, finalizeRun, getRun, recordEvent } from "./repository";
import { createRunSchema, finalizeRunSchema, recordEventSchema } from "./schemas";
import { z } from "zod";

const runIdSchema = z.object({ runId: z.uuid() }).strict();

export const mcpTools = [
  {
    name: "proofos.start_run",
    description: "Start an evidence-recording run.",
    inputSchema: {
      type: "object",
      required: ["title", "goal"],
      properties: {
        title: { type: "string", minLength: 3, maxLength: 120 },
        goal: { type: "string", minLength: 3, maxLength: 2000 },
        codeHash: { type: "string", pattern: "^[a-fA-F0-9]{64}$" },
        environment: { type: "object", additionalProperties: { type: ["string", "number", "boolean"] } }
      },
      additionalProperties: false
    }
  },
  {
    name: "proofos.record_event",
    description: "Record one observation, tool call, transformation, permission, artifact, test, review, or uncertainty.",
    inputSchema: {
      type: "object",
      required: ["runId", "kind", "provider", "action"],
      properties: {
        runId: { type: "string", format: "uuid" },
        kind: { enum: ["observation", "tool_call", "transformation", "permission", "artifact", "test", "review", "uncertainty"] },
        provider: { enum: ["web", "spreadsheet", "github", "sql", "document", "system", "reviewer"] },
        action: { type: "string", maxLength: 120 },
        parameters: {},
        result: {},
        observedAt: { type: "string", format: "date-time" }
      },
      additionalProperties: false
    }
  },
  {
    name: "proofos.finalize_run",
    description: "Finalize a run, atomize claims, and execute deterministic adversarial verification.",
    inputSchema: {
      type: "object",
      required: ["runId", "finalOutput"],
      properties: {
        runId: { type: "string", format: "uuid" },
        finalOutput: { type: "string", maxLength: 50000 },
        claims: { type: "array", maxItems: 200 }
      },
      additionalProperties: false
    }
  },
  {
    name: "proofos.get_run",
    description: "Read the authenticated user's replayable run and verification results.",
    inputSchema: {
      type: "object",
      required: ["runId"],
      properties: { runId: { type: "string", format: "uuid" } },
      additionalProperties: false
    }
  }
] as const;

export async function callMcpTool(owner: string, name: string, raw: unknown) {
  const args = z.record(z.string(), z.unknown()).parse(raw);
  if (name === "proofos.start_run") {
    return createRun(owner, createRunSchema.parse(args));
  }
  if (name === "proofos.record_event") {
    const { runId, ...eventInput } = args;
    return recordEvent(owner, z.uuid().parse(runId), recordEventSchema.parse(eventInput));
  }
  if (name === "proofos.finalize_run") {
    const { runId, ...finalInput } = args;
    const parsed = finalizeRunSchema.parse(finalInput);
    return finalizeRun(owner, z.uuid().parse(runId), parsed.finalOutput, parsed.claims);
  }
  if (name === "proofos.get_run") {
    return getRun(owner, runIdSchema.parse(args).runId);
  }
  throw new Error("unknown_tool");
}
