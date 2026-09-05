import React, { useEffect, useState } from 'react';
import { AlertCircle, Brain, RefreshCw, Shield } from 'lucide-react';

const show = (value: any) => value === undefined || value === null || value === '' ? 'UNAVAILABLE' : String(value);

function EvidenceBlock({ title, value }: { title: string; value: any }) {
  return <div className="rounded-lg border border-zinc-800 bg-zinc-950 p-4"><div className="text-xs uppercase tracking-wide text-zinc-500 mb-2">{title}</div><pre className="whitespace-pre-wrap break-words text-xs text-zinc-300">{value == null ? 'UNAVAILABLE' : typeof value === 'string' ? value : JSON.stringify(value, null, 2)}</pre></div>;
}

export function CopilotAssistant() {
  const [report, setReport] = useState<any>(null);
  const [snapshot, setSnapshot] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true); setError(null);
    try {
      const [r, s] = await Promise.all([
        fetch('/api/pipeline/latest', { cache: 'no-store' }),
        fetch('/api/system/snapshot', { cache: 'no-store' }),
      ]);
      setReport(r.ok ? await r.json() : null);
      setSnapshot(s.ok ? await s.json() : null);
      if (!r.ok && !s.ok) throw new Error(`pipeline HTTP ${r.status}, snapshot HTTP ${s.status}`);
    } catch (err) {
      setError(`Authoritative evidence unavailable (${String(err)})`);
    } finally { setLoading(false); }
  };

  useEffect(() => { void load(); }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between border-b border-zinc-800 pb-4">
        <div><h1 className="text-3xl font-bold text-zinc-100 flex items-center gap-3"><Brain className="w-7 h-7 text-cyan-400" />Evidence Copilot</h1><p className="text-sm text-zinc-500 mt-1">Read-only summary of authoritative Auto-SRE evidence. It does not invent diagnoses, approvals, or remediation.</p></div>
        <button onClick={() => void load()} className="px-3 py-2 rounded-lg border border-zinc-700 text-zinc-300 flex items-center gap-2"><RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />Refresh</button>
      </div>
      <div className="rounded-lg border border-cyan-900/50 bg-cyan-950/20 p-4 text-cyan-200 text-sm flex gap-3"><Shield className="w-5 h-5 shrink-0" /><span>RL is ADVISORY. Shadow/Sandbox verification does not authorize production execution. Missing evidence stays UNAVAILABLE.</span></div>
      {error && <div className="rounded-lg border border-amber-900/60 bg-amber-950/20 p-4 text-amber-300 flex gap-2"><AlertCircle className="w-5 h-5" />{error}</div>}
      <div className="grid md:grid-cols-4 gap-3">
        {[
          ['Incident', report?.incidentId], ['Correlation', report?.correlationId], ['Terminal', report?.terminalStatus], ['Outcome', report?.finalOutcome]
        ].map(([label, value]) => <div key={label as string} className="rounded-lg border border-zinc-800 bg-zinc-900 p-4"><div className="text-xs uppercase text-zinc-500">{label}</div><div className="mt-2 text-zinc-100 font-mono break-all">{show(value)}</div></div>)}
      </div>
      <div className="grid xl:grid-cols-2 gap-4">
        <EvidenceBlock title="Phase 2 diagnosis evidence" value={report?.phase2} />
        <EvidenceBlock title="Phase 3 debate / consensus" value={report?.phase3} />
        <EvidenceBlock title="RL Laptop 1 — ADVISORY" value={report?.rlLaptop1} />
        <EvidenceBlock title="RL Laptop 2 — ADVISORY" value={report?.rlLaptop2} />
        <EvidenceBlock title="Phase 4 / Shadow evidence" value={report?.phase4} />
        <EvidenceBlock title="Remediation evidence" value={report?.remediation} />
        <EvidenceBlock title="Recovery verification" value={report?.recovery} />
        <EvidenceBlock title="Current system snapshot source" value={snapshot ? { source: snapshot.source ?? null, generatedAt: snapshot.generatedAt ?? null, freshness: snapshot.freshness ?? null } : null} />
      </div>
    </div>
  );
}
