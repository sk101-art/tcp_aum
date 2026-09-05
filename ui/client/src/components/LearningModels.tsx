import React, { useEffect, useState } from 'react';
import { AlertCircle, Brain, RefreshCw, Shield } from 'lucide-react';

function Card({ title, value }: { title: string; value: any }) {
  return <div className="rounded-lg border border-zinc-800 bg-zinc-900 p-4"><div className="text-xs uppercase tracking-wide text-zinc-500 mb-2">{title}</div><pre className="text-xs text-zinc-300 whitespace-pre-wrap break-words">{value == null ? 'UNAVAILABLE' : JSON.stringify(value, null, 2)}</pre></div>;
}

export function LearningModels() {
  const [reports, setReports] = useState<any[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true); setError(null);
    try {
      const response = await fetch('/api/pipeline/recent?limit=20', { cache: 'no-store' });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      setReports(Array.isArray(data.reports) ? data.reports : []);
    } catch (err) {
      setReports([]); setError(`RL history unavailable (${String(err)})`);
    } finally { setLoading(false); }
  };

  useEffect(() => { void load(); }, []);
  const latest = reports[0] ?? null;

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between border-b border-zinc-800 pb-4">
        <div><h1 className="text-3xl font-bold text-zinc-100 flex items-center gap-3"><Brain className="w-7 h-7 text-purple-400" />RL Advisory & Learning</h1><p className="text-sm text-zinc-500 mt-1">Authoritative RL records from terminal reports. No synthetic accuracy, training, or reward statistics.</p></div>
        <button onClick={() => void load()} className="px-3 py-2 rounded-lg border border-zinc-700 text-zinc-300 flex gap-2 items-center"><RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />Refresh</button>
      </div>
      <div className="rounded-lg border border-purple-900/50 bg-purple-950/20 p-4 text-sm text-purple-200 flex gap-3"><Shield className="w-5 h-5 shrink-0" /><span>RL is SHADOW / ADVISORY only. It cannot change production policy, authorize execution, or bypass human approval.</span></div>
      {error && <div className="rounded-lg border border-amber-900/60 bg-amber-950/20 p-4 text-amber-300 flex gap-2"><AlertCircle className="w-5 h-5" />{error}</div>}
      <div className="grid xl:grid-cols-2 gap-4"><Card title="Latest RL Laptop 1 — ADVISORY" value={latest?.rlLaptop1} /><Card title="Latest RL Laptop 2 — ADVISORY" value={latest?.rlLaptop2} /></div>
      <div className="rounded-lg border border-zinc-800 bg-zinc-900 overflow-hidden">
        <div className="p-3 border-b border-zinc-800 text-xs uppercase text-zinc-500">Recent advisory lineage</div>
        {reports.length === 0 ? <div className="p-6 text-zinc-500">No authoritative RL history available.</div> : reports.map((r, i) => (
          <div key={`${r.correlationId ?? i}`} className="grid md:grid-cols-5 gap-3 p-3 border-b border-zinc-800 last:border-0 text-sm">
            <span className="font-mono text-cyan-300 break-all">{r.incidentId ?? 'UNAVAILABLE'}</span>
            <span className="font-mono text-zinc-500 break-all">{r.correlationId ?? 'UNAVAILABLE'}</span>
            <span className="text-purple-300">{r.rlLaptop1 ? 'ADVISORY RECORDED' : 'UNAVAILABLE'}</span>
            <span className="text-purple-300">{r.rlLaptop2 ? 'ADVISORY RECORDED' : 'UNAVAILABLE'}</span>
            <span className="text-zinc-400">{r.finalOutcome ?? 'UNAVAILABLE'}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
