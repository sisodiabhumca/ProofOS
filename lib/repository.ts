import { randomUUID } from "node:crypto";
import { query, transaction } from "./db";
import { atomizeOutput, classifyClaim, type ClaimInput, verifyClaim } from "./claims";
import { redactSensitive, sha256 } from "./security";
import type { EvidenceEvent, RunDetail, RunSummary } from "./types";

export async function listRuns(owner: string, limit = 50): Promise<RunSummary[]> {
  return query<RunSummary>(
    `SELECT r.id, r.title, r.goal, r.status, r.started_at, r.completed_at, r.final_output,
      COUNT(DISTINCT e.id)::int AS event_count,
      COUNT(DISTINCT c.id)::int AS claim_count,
      COUNT(DISTINCT c.id) FILTER (WHERE c.classification IN ('directly_supported','computationally_derived'))::int AS supported_count
     FROM runs r
     LEFT JOIN evidence_events e ON e.run_id = r.id AND e.owner_email = r.owner_email
     LEFT JOIN claims c ON c.run_id = r.id AND c.owner_email = r.owner_email
     WHERE r.owner_email = $1
     GROUP BY r.id ORDER BY r.started_at DESC LIMIT $2`,
    [owner, Math.min(Math.max(limit, 1), 100)]
  );
}

export async function createRun(owner: string, input: { title: string; goal: string; codeHash?: string; environment: Record<string, unknown> }) {
  const id = randomUUID();
  const rows = await query<RunSummary>(
    `INSERT INTO runs (id, owner_email, title, goal, code_hash, environment)
     VALUES ($1,$2,$3,$4,$5,$6::jsonb)
     RETURNING id,title,goal,status,started_at,completed_at,final_output,0::int event_count,0::int claim_count,0::int supported_count`,
    [id, owner, input.title, input.goal, input.codeHash ?? null, JSON.stringify(redactSensitive(input.environment))]
  );
  return rows[0];
}

export async function getRun(owner: string, id: string): Promise<RunDetail> {
  const runs = await query<Omit<RunDetail, "events" | "claims">>(
    `SELECT r.id,r.owner_email,r.title,r.goal,r.status,r.started_at,r.completed_at,r.final_output,r.environment,r.code_hash,
      (SELECT COUNT(*)::int FROM evidence_events e WHERE e.run_id=r.id AND e.owner_email=r.owner_email) event_count,
      (SELECT COUNT(*)::int FROM claims c WHERE c.run_id=r.id AND c.owner_email=r.owner_email) claim_count,
      (SELECT COUNT(*)::int FROM claims c WHERE c.run_id=r.id AND c.owner_email=r.owner_email AND c.classification IN ('directly_supported','computationally_derived')) supported_count
     FROM runs r WHERE r.id=$1 AND r.owner_email=$2`,
    [id, owner]
  );
  if (!runs[0]) throw new Error("not_found");
  const events = await query<EvidenceEvent>(
    `SELECT id,sequence,kind,provider,action,parameters,result,input_hash,output_hash,observed_at
     FROM evidence_events WHERE run_id=$1 AND owner_email=$2 ORDER BY sequence`,
    [id, owner]
  );
  const claims = await query<RunDetail["claims"][number]>(
    `SELECT c.id,c.text,c.impact,c.classification,c.confidence,c.source_event_ids,c.derivation,c.assumption,
      COALESCE(json_agg(json_build_object('id',v.id,'verdict',v.verdict,'rationale',v.rationale,'verifier',v.verifier,'created_at',v.created_at)
        ORDER BY v.created_at) FILTER (WHERE v.id IS NOT NULL),'[]') AS verifications
     FROM claims c LEFT JOIN verifications v ON v.claim_id=c.id AND v.owner_email=c.owner_email
     WHERE c.run_id=$1 AND c.owner_email=$2 GROUP BY c.id ORDER BY c.created_at`,
    [id, owner]
  );
  return { ...runs[0], events, claims };
}

export async function recordEvent(owner: string, runId: string, input: {
  kind: string; provider: string; action: string; parameters: unknown; result: unknown; observedAt?: string;
}) {
  const parameters = redactSensitive(input.parameters);
  const result = redactSensitive(input.result);
  return transaction(async (client) => {
    const owned = await client.query("SELECT status FROM runs WHERE id=$1 AND owner_email=$2 FOR UPDATE", [runId, owner]);
    if (!owned.rows[0]) throw new Error("not_found");
    if (owned.rows[0].status !== "recording") throw new Error("run_completed");
    const sequenceResult = await client.query(
      "SELECT COALESCE(MAX(sequence),0)+1 AS next FROM evidence_events WHERE run_id=$1 AND owner_email=$2",
      [runId, owner]
    );
    const id = randomUUID();
    const inserted = await client.query(
      `INSERT INTO evidence_events
       (id,run_id,owner_email,sequence,kind,provider,action,parameters,result,input_hash,output_hash,observed_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8::jsonb,$9::jsonb,$10,$11,COALESCE($12::timestamptz,now()))
       RETURNING id,sequence,kind,provider,action,parameters,result,input_hash,output_hash,observed_at`,
      [id, runId, owner, sequenceResult.rows[0].next, input.kind, input.provider, input.action,
        JSON.stringify(parameters), JSON.stringify(result), sha256(parameters), sha256(result), input.observedAt ?? null]
    );
    return inserted.rows[0] as EvidenceEvent;
  });
}

export async function finalizeRun(owner: string, runId: string, finalOutput: string, suppliedClaims?: ClaimInput[]) {
  return transaction(async (client) => {
    const run = await client.query("SELECT status FROM runs WHERE id=$1 AND owner_email=$2 FOR UPDATE", [runId, owner]);
    if (!run.rows[0]) throw new Error("not_found");
    if (run.rows[0].status !== "recording") throw new Error("run_completed");
    const eventRows = await client.query("SELECT id FROM evidence_events WHERE run_id=$1 AND owner_email=$2", [runId, owner]);
    const eventIds = new Set<string>(eventRows.rows.map((row) => row.id));
    const claims = suppliedClaims?.length ? suppliedClaims : atomizeOutput(finalOutput);
    for (const claim of claims) {
      const id = randomUUID();
      const classification = classifyClaim(claim);
      const confidence = classification === "unsupported" ? 0 : classification === "disputed" ? 0.2 : 0.75;
      await client.query(
        `INSERT INTO claims (id,run_id,owner_email,text,impact,classification,confidence,source_event_ids,derivation,assumption)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8::uuid[],$9,$10)`,
        [id, runId, owner, claim.text, claim.impact, classification, confidence, claim.sourceEventIds, claim.derivation ?? null, claim.assumption ?? null]
      );
      const verification = verifyClaim(claim, eventIds);
      await client.query(
        `INSERT INTO verifications (id,claim_id,run_id,owner_email,verdict,rationale,verifier)
         VALUES ($1,$2,$3,$4,$5,$6,$7)`,
        [randomUUID(), id, runId, owner, verification.verdict, verification.rationale, "proofos-deterministic-verifier/v1"]
      );
    }
    await client.query(
      "UPDATE runs SET status='completed', final_output=$1, completed_at=now() WHERE id=$2 AND owner_email=$3",
      [finalOutput, runId, owner]
    );
  });
  return getRun(owner, runId);
}
