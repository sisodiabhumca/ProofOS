export const eventKinds = [
  "observation", "tool_call", "transformation", "permission", "artifact", "test", "review", "uncertainty"
] as const;
export type EventKind = (typeof eventKinds)[number];

export const claimClasses = [
  "directly_supported", "computationally_derived", "inferred", "explicit_assumption", "disputed", "unsupported"
] as const;
export type ClaimClass = (typeof claimClasses)[number];

export type RunSummary = {
  id: string;
  title: string;
  goal: string;
  status: "recording" | "completed";
  started_at: string;
  completed_at: string | null;
  final_output: string | null;
  event_count: number;
  claim_count: number;
  supported_count: number;
};

export type EvidenceEvent = {
  id: string;
  sequence: number;
  kind: EventKind;
  provider: string;
  action: string;
  parameters: unknown;
  result: unknown;
  input_hash: string;
  output_hash: string;
  observed_at: string;
};

export type Claim = {
  id: string;
  text: string;
  impact: "low" | "medium" | "high" | "critical";
  classification: ClaimClass;
  confidence: number;
  source_event_ids: string[];
  derivation: string | null;
  assumption: string | null;
  verifications: Verification[];
};

export type Verification = {
  id: string;
  verdict: "confirmed" | "challenged" | "inconclusive";
  rationale: string;
  verifier: string;
  created_at: string;
};

export type RunDetail = RunSummary & {
  owner_email: string;
  environment: Record<string, unknown>;
  code_hash: string | null;
  events: EvidenceEvent[];
  claims: Claim[];
};
