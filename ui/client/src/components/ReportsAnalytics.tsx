import React, { useEffect, useState } from 'react';
import { AlertCircle, FileText, RefreshCw } from 'lucide-react';

type Report = Record<string, any>;
const show = (value: any) => value === undefined || value === null || value === '' ? 'UNAVAILABLE' : String(value);

export function ReportsAnalytics() {
  const [reports, setReports] = useState<Report[]>([]);
  const [selected, setSelected] = useState<Report | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true); setError(null);
    try {
      const response = await fetch('/api/pipeline/recent?limit=30', { cache: 'no-store' });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      const rows = Array.isArray(data.reports) ? data.reports : [];
      setReports(rows); setSelected((current) => current ?? rows[0] ?? null);
    } catch (err) {
      setReports([]); setSelected(null); setError(`Final reports unavailable (${String(err)})`);
    } finally { setLoading(false); }
  };

  useEffect(() => { void load(); }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between border-b border-zinc-800 pb-4">
        <div><h1 className="text-3xl font-bold text-zinc-100">Pipeline Reports</h1><p className="text-sm text-zinc-500 mt-1">Terminal Auto-SRE reports. COMPLETED, SANDBOX_VERIFIED, recovery, and production authorization are separate states.</p></div>
        <button onClick={() => void load()} className="px-3 py-2 rounded-lg border border-zinc-700 text-zinc-300 flex items-center gap-2"><RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />Refresh</button>
      </div>
      {error && <div className="p-4 border border-amber-900/60 bg-amber-950/20 text-amber-300 rounded-lg flex gap-2"><AlertCircle className="w-5 h-5" />{error}</div>}
      <div className="grid grid-cols-1 xl:grid-cols-[360px_1fr] gap-5">
        <div className="rounded-lg border border-zinc-800 bg-zinc-900 overflow-hidden">
          <div className="p-3 border-b border-zinc-800 text-xs uppercase text-zinc-500">Recent terminal reports</div>
          {reports.length === 0 ? <div className="p-6 text-zinc-500">No reports available.</div> : reports.map((r, i) => (
            <button key={`${r.correlationId ?? r.incidentId}-${i}`} onClick={() => setSelected(r)} className={`w-full text-left p-4 border-b border-zinc-800 last:border-0 hover:bg-zinc-800/60 ${selected === r ? 'bg-zinc-800/60' : ''}`}>
              <div className="flex items-center gap-2 text-zinc-100"><FileText className="w-4 h-4 text-cyan-400" /><span className="font-mono text-sm">{show(r.incidentId)}</span></div>
              <div className="text-xs text-zinc-500 mt-2">{show(r.terminalStatus)} · {show(r.finalOutcome)}</div>
              <div className="text-xs text-zinc-600 mt-1">{r.generatedAt ? new Date(r.generatedAt).toLocaleString() : 'UNAVAILABLE'}</div>
            </button>
          ))}
        </div>

        <div className="rounded-lg border border-zinc-800 bg-zinc-900 p-5">
          {!selected ? <div className="text-zinc-500">Select a final report.</div> : <div className="space-y-5">
            <div className="grid md:grid-cols-3 gap-3">
              {[
                ['Incident', selected.incidentId], ['Correlation', selected.correlationId], ['Terminal status', selected.terminalStatus],
                ['Final outcome', selected.finalOutcome], ['Logical target', selected.logicalTarget], ['Physical target', selected.physicalTarget],
              ].map(([label, value]) => <div key={label as string} className="p-3 rounded border border-zinc-800 bg-zinc-950"><div className="text-xs text-zinc-500 uppercase">{label}</div><div className="mt-1 text-sm text-zinc-100 font-mono break-all">{show(value)}</div></div>)}
            </div>
            <div className="p-4 border border-purple-900/50 bg-purple-950/20 rounded-lg text-sm text-purple-200">RL Laptop 1 and Laptop 2 are advisory only. Shadow/Sandbox verification does not authorize production execution.</div>
            {[
              ['Phase 1', selected.phase1], ['Phase 2', selected.phase2], ['Phase 3', selected.phase3], ['Phase 4 / Shadow', selected.phase4],
              ['RL Laptop 1 (ADVISORY)', selected.rlLaptop1], ['RL Laptop 2 (ADVISORY)', selected.rlLaptop2], ['Remediation', selected.remediation], ['Recovery verification', selected.recovery],
              ['Transport', selected.transport], ['Integrity', selected.integrity], ['Latency', selected.latency],
            ].map(([label, value]) => <div key={label as string}><div className="text-xs uppercase tracking-wide text-zinc-500 mb-1">{label}</div><pre className="whitespace-pre-wrap break-words rounded border border-zinc-800 bg-zinc-950 p-3 text-xs text-zinc-300">{value == null ? 'UNAVAILABLE' : JSON.stringify(value, null, 2)}</pre></div>)}
          </div>}
        </div>
      </div>
    </div>
  );
}
