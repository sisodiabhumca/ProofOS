CREATE TABLE IF NOT EXISTS runs (
  id uuid PRIMARY KEY,
  owner_email text NOT NULL CHECK (owner_email = lower(owner_email)),
  title varchar(120) NOT NULL,
  goal varchar(2000) NOT NULL,
  status varchar(20) NOT NULL DEFAULT 'recording' CHECK (status IN ('recording','completed')),
  final_output text,
  environment jsonb NOT NULL DEFAULT '{}'::jsonb,
  code_hash char(64),
  started_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz,
  CHECK ((status = 'recording' AND completed_at IS NULL) OR (status = 'completed' AND completed_at IS NOT NULL))
);

CREATE INDEX IF NOT EXISTS runs_owner_started_idx ON runs(owner_email, started_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS runs_id_owner_unique ON runs(id, owner_email);

CREATE TABLE IF NOT EXISTS evidence_events (
  id uuid PRIMARY KEY,
  run_id uuid NOT NULL REFERENCES runs(id) ON DELETE CASCADE,
  owner_email text NOT NULL,
  sequence integer NOT NULL CHECK (sequence > 0),
  kind varchar(30) NOT NULL CHECK (kind IN ('observation','tool_call','transformation','permission','artifact','test','review','uncertainty')),
  provider varchar(30) NOT NULL CHECK (provider IN ('web','spreadsheet','github','sql','document','system','reviewer')),
  action varchar(120) NOT NULL,
  parameters jsonb NOT NULL,
  result jsonb NOT NULL,
  input_hash char(64) NOT NULL,
  output_hash char(64) NOT NULL,
  observed_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (run_id, sequence),
  FOREIGN KEY (run_id, owner_email) REFERENCES runs(id, owner_email) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS events_owner_run_idx ON evidence_events(owner_email, run_id, sequence);

CREATE TABLE IF NOT EXISTS claims (
  id uuid PRIMARY KEY,
  run_id uuid NOT NULL,
  owner_email text NOT NULL,
  text varchar(2000) NOT NULL,
  impact varchar(10) NOT NULL CHECK (impact IN ('low','medium','high','critical')),
  classification varchar(40) NOT NULL CHECK (classification IN ('directly_supported','computationally_derived','inferred','explicit_assumption','disputed','unsupported')),
  confidence numeric(4,3) NOT NULL CHECK (confidence >= 0 AND confidence <= 1),
  source_event_ids uuid[] NOT NULL DEFAULT '{}',
  derivation varchar(2000),
  assumption varchar(2000),
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (run_id, owner_email) REFERENCES runs(id, owner_email) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS claims_owner_run_idx ON claims(owner_email, run_id);

CREATE TABLE IF NOT EXISTS verifications (
  id uuid PRIMARY KEY,
  claim_id uuid NOT NULL REFERENCES claims(id) ON DELETE CASCADE,
  run_id uuid NOT NULL,
  owner_email text NOT NULL,
  verdict varchar(20) NOT NULL CHECK (verdict IN ('confirmed','challenged','inconclusive')),
  rationale varchar(2000) NOT NULL,
  verifier varchar(120) NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (run_id, owner_email) REFERENCES runs(id, owner_email) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS verifications_owner_run_idx ON verifications(owner_email, run_id);
