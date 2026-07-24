"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";

export function NewRunForm() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const data = new FormData(event.currentTarget);
    const response = await fetch("/api/runs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: data.get("title"), goal: data.get("goal"), environment: { initiatedFrom: "web" } })
    });
    const result = await response.json();
    setBusy(false);
    if (!response.ok) {
      setError(result?.error?.message ?? "Unable to create run.");
      return;
    }
    router.push(`/runs/${result.run.id}`);
  }

  return (
    <>
      <button className="primary-button" onClick={() => setOpen(true)}>
        <span>＋</span> New proof run
      </button>
      {open && (
        <div className="modal-backdrop" role="presentation" onMouseDown={() => setOpen(false)}>
          <section className="modal" role="dialog" aria-modal="true" aria-labelledby="new-run-title" onMouseDown={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <div>
                <p className="eyebrow">Start recording</p>
                <h2 id="new-run-title">New proof run</h2>
              </div>
              <button className="icon-button" onClick={() => setOpen(false)} aria-label="Close">×</button>
            </div>
            <form onSubmit={submit}>
              <label>Run title<input name="title" minLength={3} maxLength={120} required placeholder="Q3 revenue variance analysis" /></label>
              <label>Goal<textarea name="goal" minLength={3} maxLength={2000} required rows={4} placeholder="Explain the decision this agent run must support…" /></label>
              {error && <p className="form-error">{error}</p>}
              <div className="modal-actions">
                <button type="button" className="secondary-button" onClick={() => setOpen(false)}>Cancel</button>
                <button className="primary-button" disabled={busy}>{busy ? "Creating…" : "Start recording"}</button>
              </div>
            </form>
          </section>
        </div>
      )}
    </>
  );
}
