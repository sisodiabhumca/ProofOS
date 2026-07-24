import { currentUser } from "@/lib/auth";
import { listRuns } from "@/lib/repository";
import Link from "next/link";
import { NewRunForm } from "./components/NewRunForm";

export const dynamic = "force-dynamic";

function timeAgo(date: string) {
  const minutes = Math.max(1, Math.floor((Date.now() - new Date(date).getTime()) / 60_000));
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

export default async function Home() {
  const owner = await currentUser();
  const runs = await listRuns(owner);
  const events = runs.reduce((sum, run) => sum + run.event_count, 0);
  const claims = runs.reduce((sum, run) => sum + run.claim_count, 0);
  const supported = runs.reduce((sum, run) => sum + run.supported_count, 0);
  const confidence = claims ? Math.round((supported / claims) * 100) : 0;

  return (
    <div className="shell">
      <section className="hero">
        <div>
          <p className="eyebrow">Agent observability · Trust infrastructure</p>
          <h1>Every answer should<br />show its work.</h1>
          <p className="hero-copy">Record what agents saw, did, and concluded. Replay every step. Verify every claim. Export evidence that stands up to scrutiny.</p>
        </div>
        <NewRunForm />
      </section>

      <section className="metrics" aria-label="ProofOS totals">
        <article><span>PROOF RUNS</span><strong>{runs.length.toString().padStart(2, "0")}</strong><small>{runs.filter((r) => r.status === "recording").length} recording</small></article>
        <article><span>EVIDENCE EVENTS</span><strong>{events.toLocaleString()}</strong><small>immutable timeline</small></article>
        <article><span>CLAIMS VERIFIED</span><strong>{claims.toLocaleString()}</strong><small>{confidence}% evidence-backed</small></article>
        <article className="confidence"><span>TRUST COVERAGE</span><strong>{confidence}%</strong><div><i style={{ width: `${confidence}%` }} /></div></article>
      </section>

      <section className="runs-section">
        <div className="section-heading">
          <div><p className="eyebrow">Flight recorder</p><h2>Recent proof runs</h2></div>
          <span className="identity-chip">{owner}</span>
        </div>
        {runs.length === 0 ? (
          <div className="empty-state">
            <span className="empty-icon">⌁</span>
            <h3>No evidence recorded yet</h3>
            <p>Create a run here or connect an agent to the MCP endpoint at <code>/api/mcp</code>.</p>
          </div>
        ) : (
          <div className="run-list">
            {runs.map((run) => {
              const coverage = run.claim_count ? Math.round((run.supported_count / run.claim_count) * 100) : 0;
              return (
                <Link className="run-row" href={`/runs/${run.id}`} key={run.id}>
                  <span className={`run-state ${run.status}`}><i />{run.status}</span>
                  <div className="run-main"><strong>{run.title}</strong><span>{run.goal}</span></div>
                  <div className="run-stat"><strong>{run.event_count}</strong><span>events</span></div>
                  <div className="run-stat"><strong>{run.claim_count}</strong><span>claims</span></div>
                  <div className="coverage"><span>{coverage}%</span><div><i style={{ width: `${coverage}%` }} /></div></div>
                  <time>{timeAgo(run.started_at)}</time>
                  <span className="arrow">↗</span>
                </Link>
              );
            })}
          </div>
        )}
      </section>
      <footer className="home-footer"><span>PROOFOS / EVIDENCE ENGINE</span><span>CANONICAL JSON · SHA-256 · ED25519</span></footer>
    </div>
  );
}
