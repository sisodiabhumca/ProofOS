import { currentUser } from "@/lib/auth";
import { getRun } from "@/lib/repository";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { RunReplay } from "../../components/RunReplay";

export const dynamic = "force-dynamic";

export default async function RunPage({ params }: { params: Promise<{ id: string }> }) {
  const parsed = z.uuid().safeParse((await params).id);
  if (!parsed.success) notFound();
  let run;
  try {
    run = await getRun(await currentUser(), parsed.data);
  } catch {
    notFound();
  }
  const coverage = run.claim_count ? Math.round((run.supported_count / run.claim_count) * 100) : 0;
  const duration = run.completed_at
    ? `${Math.max(1, Math.round((new Date(run.completed_at).getTime() - new Date(run.started_at).getTime()) / 1000))}s`
    : "live";

  return (
    <div className="shell run-shell">
      <div className="breadcrumbs"><Link href="/">Runs</Link><span>/</span><span>{run.id.slice(0, 8)}</span></div>
      <section className="run-hero">
        <div>
          <div className="run-title-line"><span className={`run-state ${run.status}`}><i />{run.status}</span><span className="mono">{run.id}</span></div>
          <h1>{run.title}</h1>
          <p>{run.goal}</p>
        </div>
        <div className="run-actions">
          <a className={`primary-button ${run.status !== "completed" ? "disabled" : ""}`} href={run.status === "completed" ? `/api/runs/${run.id}/export` : undefined}>⇩ Export proof package</a>
        </div>
      </section>
      <section className="run-summary">
        <article><span>EVENTS</span><strong>{run.event_count}</strong></article>
        <article><span>CLAIMS</span><strong>{run.claim_count}</strong></article>
        <article><span>SUPPORTED</span><strong>{run.supported_count}</strong></article>
        <article><span>COVERAGE</span><strong>{coverage}%</strong></article>
        <article><span>DURATION</span><strong>{duration}</strong></article>
        <article><span>CODE HASH</span><strong className="mono">{run.code_hash ? run.code_hash.slice(0, 10) : "not set"}</strong></article>
      </section>
      <RunReplay run={run} />
    </div>
  );
}
