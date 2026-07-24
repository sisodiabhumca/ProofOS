import { z } from "zod";
import { eventKinds } from "./types";

const safeJson = z.unknown().refine(
  (value) => Buffer.byteLength(JSON.stringify(value ?? null), "utf8") <= 100_000,
  "JSON value exceeds 100KB"
);

export const createRunSchema = z.object({
  title: z.string().trim().min(3).max(120),
  goal: z.string().trim().min(3).max(2_000),
  codeHash: z.string().regex(/^[a-f0-9]{64}$/i).optional(),
  environment: z.record(z.string(), z.union([z.string().max(500), z.number(), z.boolean()])).default({})
}).strict();

export const recordEventSchema = z.object({
  kind: z.enum(eventKinds),
  provider: z.enum(["web", "spreadsheet", "github", "sql", "document", "system", "reviewer"]),
  action: z.string().trim().min(1).max(120),
  parameters: safeJson.default({}),
  result: safeJson.default({}),
  observedAt: z.iso.datetime().optional()
}).strict();

export const claimInputSchema = z.object({
  text: z.string().trim().min(2).max(2_000),
  impact: z.enum(["low", "medium", "high", "critical"]).default("medium"),
  sourceEventIds: z.array(z.uuid()).max(30).default([]),
  derivation: z.string().trim().max(2_000).optional(),
  assumption: z.string().trim().max(2_000).optional(),
  disputed: z.boolean().default(false)
}).strict();

export const finalizeRunSchema = z.object({
  finalOutput: z.string().trim().min(2).max(50_000),
  claims: z.array(claimInputSchema).max(200).optional()
}).strict();

export const mcpRequestSchema = z.object({
  jsonrpc: z.literal("2.0"),
  id: z.union([z.string(), z.number()]).optional(),
  method: z.string().max(100),
  params: z.record(z.string(), z.unknown()).optional()
}).strict();
