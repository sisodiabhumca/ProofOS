"use client";

import type { RunDetail } from "@/lib/types";
import { useMemo, useState } from "react";

const classLabel: Record<string, string> = {
  directly_supported: "Directly supported",
  computationally_derived: "Derived",
  inferred: "Inferred",
  explicit_assumption: "Assumption",
  disputed: "Disputed",
  unsupported: "Unsupported"
};

export function RunReplay({ run }: { run: RunDetail }) {
  const [tab, setTab] = useState<"timeline" | "claims" | "output">("timeline");
  const [kind, setKind] = useState("all");
  const events = useMemo(() => kind === "all" ? run.events : run.events.filter((event) => event.kind === kind), [kind, run.events]);
  const confirmed = run.claims.filter((claim) => claim.verifications.some((v) => v.verdict === "confirmed")).length;

  return (
    <>
      <div className="replay-tabs" role="tablist">
        <button className={tab === "timeline" ? "active" : ""} onClick={() => setTab("timeline")}>Timeline <span>{run.events.length}</span></button>
        <button className={tab === "claims" ? "active" : ""} onClick={() => setTab("claims")}>Claims <span>{run.claims.length}</span></button>
        <button className={tab === "output" ? "active" : ""} onClick={() => setTab("output")}>Final output</button>
      </div>

      {tab === "timeline" && (
        <section className="replay-panel">
          <div className="panel-toolbar">
            <div><p className="eyebrow">Sequential ledger</p><h2>Evidence timeline</h2></div>
            <select aria-label="Filter event kind" value={kind} onChange={(e) => setKind(e.target.value)}>
              <option value="all">All event types</option>
              {[...new Set(run.events.map((event) => event.kind))].map((value) => <option key={value}>{value}</option>)}
            </select>
          </div>
          <ol className="timeline">
            {events.map((event) => (
              <li key={event.id}>
                <div className={`timeline-node ${event.kind}`}>{event.sequence.toString().padStart(2, "0")}</div>
                <article>
                  <header>
                    <span className="event-kind">{event.kind.replace("_", " ")}</span>
                    <strong>{event.provider} / {event.action}</strong>
                    <time>{new Date(event.observed_at).toLocaleString()}</time>
                  </header>
                  <div className="event-body">
                    <div><span>INPUT</span><pre>{JSON.stringify(event.parameters, null, 2)}</pre><small>sha256:{event.input_hash.slice(0, 16)}…</small></div>
                    <div><span>OUTPUT</span><pre>{JSON.stringify(event.result, null, 2)}</pre><small>sha256:{event.output_hash.slice(0, 16)}…</small></div>
                  </div>
                </article>
              </li>
            ))}
            {events.length === 0 && <li className="empty-inline">No matching events.</li>}
          </ol>
        </section>
      )}

      {tab === "claims" && (
        <section className="replay-panel">
          <div className="panel-toolbar">
            <div><p className="eyebrow">Claim-level verification</p><h2>Verifier findings</h2></div>
            <div className="verified-score"><strong>{confirmed}/{run.claims.length}</strong><span>confirmed</span></div>
          </div>
          <div className="claims-list">
            {run.claims.map((claim, index) => (
              <article className="claim-card" key={claim.id}>
                <div className="claim-number">C{String(index + 1).padStart(2, "0")}</div>
                <div className="claim-copy">
                  <div className="claim-meta"><span className={`claim-class ${claim.classification}`}>{classLabel[claim.classification]}</span><span>{claim.impact} impact</span><span>{Math.round(claim.confidence * 100)}% confidence</span></div>
                  <h3>{claim.text}</h3>
                  {claim.derivation && <p><b>Derivation:</b> {claim.derivation}</p>}
                  {claim.assumption && <p><b>Assumption:</b> {claim.assumption}</p>}
                  {claim.verifications.map((verification) => (
                    <div className={`finding ${verification.verdict}`} key={verification.id}>
                      <span>{verification.verdict === "confirmed" ? "✓" : verification.verdict === "challenged" ? "!" : "?"}</span>
                      <div><strong>{verification.verdict}</strong><p>{verification.rationale}</p><small>{verification.verifier}</small></div>
                    </div>
                  ))}
                </div>
              </article>
            ))}
            {run.claims.length === 0 && <div className="empty-state"><h3>No claims yet</h3><p>Finalize the run to atomize and verify its output.</p></div>}
          </div>
        </section>
      )}

      {tab === "output" && (
        <section className="replay-panel output-panel">
          <p className="eyebrow">Human-readable result</p>
          <h2>Final output</h2>
          <div className="final-output">{run.final_output ?? "This run is still recording."}</div>
        </section>
      )}
    </>
  );
}
