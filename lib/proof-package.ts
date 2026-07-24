import { createPrivateKey, sign } from "node:crypto";
import { canonicalJson, sha256 } from "./security";
import type { RunDetail } from "./types";

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is required`);
  return value;
}

export function createProofPackage(run: RunDetail) {
  const evidence = {
    schemaVersion: "proofos/v1",
    run: {
      id: run.id,
      title: run.title,
      goal: run.goal,
      status: run.status,
      startedAt: run.started_at,
      completedAt: run.completed_at,
      codeHash: run.code_hash,
      environment: run.environment,
      finalOutput: run.final_output
    },
    events: run.events,
    claims: run.claims
  };
  const digest = sha256(evidence);
  const privateKeyPem = Buffer.from(required("PROOF_SIGNING_PRIVATE_KEY_B64"), "base64").toString("utf8");
  const signature = sign(null, Buffer.from(canonicalJson(evidence)), createPrivateKey(privateKeyPem)).toString("base64");
  return {
    evidence,
    integrity: {
      algorithm: "Ed25519",
      canonicalization: "proofos-canonical-json-v1",
      digestAlgorithm: "SHA-256",
      digest,
      signature,
      keyId: required("PROOF_SIGNING_KEY_ID"),
      publicKey: required("PROOF_SIGNING_PUBLIC_KEY_B64")
    }
  };
}
