# ProofOS deployment

## Platform variables

Required:

- `PORT`: injected listening port.
- `DATABASE_URL`: TLS-enabled PostgreSQL connection string, injected from the approved secret path.
- `PROOF_SIGNING_PRIVATE_KEY_B64`: base64-encoded Ed25519 private-key PEM.
- `PROOF_SIGNING_PUBLIC_KEY_B64`: base64-encoded Ed25519 public-key PEM included in proof packages.
- `PROOF_SIGNING_KEY_ID`: stable key identifier used for rotation and audit.

`LLM_API_ENDPOINT` and `LLM_API_KEY` are reserved for a future approved verifier-agent adapter. The current verifier is deterministic and makes no model calls.

## Infrastructure

ProofOS requires encrypted PostgreSQL/RDS because evidence is relational, durable, and user-scoped. Apply `db/migrations/001_initial.sql` with `npm run db:migrate` before the first deployment. Terraform is intentionally not included because this repository does not own the Vibe AI shared platform stack.

S3 is intentionally omitted. The MVP records structured event payloads and artifact hashes, and streams proof-package JSON directly. Add managed object storage before supporting uploaded source files or large generated artifacts; never persist them in the container.

## Trigger and health check

Merge a reviewed pull request to protected `main` to trigger the Vibe AI pipeline. The image reads `PORT`. `GET /health` returns `{"status":"ok"}` without identity, database, signing keys, or external dependencies.

All other routes require the ALB-injected `X-Forwarded-User` organization email. Do not expose the service without the Vibe AI ALB identity layer.

## Signing-key rotation

Generate Ed25519 keys through the approved key-management process and inject them from AWS Secrets Manager. Retain old public keys and key IDs for verification of historical exports. Never place private key material in source, CI variables printed to logs, images, or local files.

## Rollback

Redeploy the previous known-good image. Migration `001_initial.sql` is additive; do not drop tables during rollback. If exports fail after key rotation, restore the prior signing secret version while retaining the new public key for audit. Confirm `/health`, authenticated dashboard access, MCP initialization, and one signed export after rollback.
