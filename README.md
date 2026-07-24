# ProofOS

ProofOS is a flight recorder and evidence engine for AI agents. It records observations, tool calls, transformations, permissions, artifacts, tests, reviews, and uncertainty; links atomic claims to those events; attempts to falsify claims; and exports a canonical, signed proof package.

## MVP capabilities

- Web replay viewer with run, timeline, claim-verification, and final-output views.
- Streamable HTTP-style MCP endpoint at `POST /api/mcp`.
- Recording adapters for web research, spreadsheets, GitHub, SQL, and document generation.
- Claim classifications: directly supported, computationally derived, inferred, explicit assumption, disputed, and unsupported.
- Deterministic verifier that challenges missing evidence and inconsistent derivations.
- Canonical JSON, SHA-256 digest, and Ed25519 signature on completed proof packages.
- Tenant-safe owner scoping using the Vibe AI ALB `X-Forwarded-User` identity.

The MVP records adapter inputs and outputs supplied by an agent client. It does not hold third-party credentials or execute arbitrary web, GitHub, SQL, spreadsheet, or document operations itself. Production connectors should remain dedicated, allowlisted adapters and pass sanitized evidence records to ProofOS.

## Architecture

ProofOS uses Next.js App Router, React, strict TypeScript, and PostgreSQL. Relational persistence is required because runs, ordered events, claims, verifications, and owners must remain consistent and replayable. `DATABASE_URL` is the only database connection input.

Structured evidence and hashes are stored in PostgreSQL. S3 is not needed for the MVP because no uploaded or generated binary files are retained. The app makes no LLM call today; the verifier is deterministic. Future reviewer-agent calls must use only `LLM_API_ENDPOINT` and `LLM_API_KEY` through a dedicated bounded service.

## Identity and security

Vibe AI performs Okta OIDC at the ALB. ProofOS has no login, password, session, or JWT code. Every route except `GET /health` requires a valid `@zuora.com` identity in `X-Forwarded-User`.

Every database query and child-resource operation is scoped by the validated owner email. Request bodies use strict runtime schemas, size limits, and per-identity mutation throttles. Known secret-shaped fields are redacted before persistence. API errors are generic and carry request IDs. Security headers are configured globally. The application throttle is defense-in-depth; the platform should also enforce distributed limits at the ALB/WAF.

Evidence can contain sensitive operational and customer context. Deploy PostgreSQL with platform encryption and TLS, grant database access by least privilege, define an evidence-retention policy, and avoid recording secrets or unnecessary PII. The UI returns evidence only to its owner.

## Local development

Requirements: Node.js 18+, npm, and PostgreSQL.

```bash
npm install
cp .env.local.example .env.local
npm run db:migrate
npm run dev
```

The runtime reads `PORT` (defaulting to 3000 in the local npm command). Because production identity is ALB-injected, use an HTTP client or trusted local reverse proxy that adds `X-Forwarded-User: developer@zuora.com`; do not add an authentication bypass to application code.

Useful commands:

```bash
npm run lint
npm run typecheck
npm test
npm run build
npm start
```

`npm start` runs the standalone production artifact produced by `npm run build` and reads `PORT`.

## MCP quick start

The endpoint implements `initialize`, `tools/list`, and `tools/call`. Example:

```bash
curl -s http://localhost:3000/api/mcp \
  -H 'X-Forwarded-User: developer@zuora.com' \
  -H 'Content-Type: application/json' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list","params":{}}'
```

Available tools are `proofos.start_run`, `proofos.record_event`, `proofos.finalize_run`, and `proofos.get_run`. A client starts a run, records each meaningful integration operation, then finalizes with the human-readable output and optional explicit claim metadata. If claims are omitted, ProofOS atomizes sentences and marks unlinked claims unsupported.

## Proof package

`GET /api/runs/{id}/export` streams a completed package as `application/vnd.proofos.proof+json`. It contains the run, evidence events, claims, verifier findings, hashes, signing key ID, public key, digest, and Ed25519 signature. Private signing material is environment-only and is never returned.

## Deployment

See [docs/DEPLOYMENTS.md](docs/DEPLOYMENTS.md) for variables, migration, trigger, health-check, rotation, and rollback instructions.
