import React, { useEffect, useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, RefreshCw, Search, Shield } from 'lucide-react';

type AuditEntry = {
  id: string;
  timestamp: string | null;
  incidentId: string | null;
  correlationId: string | null;
  eventType: string | null;
  terminalStatus: string | null;
  finalOutcome: string | null;
  source: string;
};

export function AuditLog() {
  const [entries, setEntries] = useState<AuditEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/audit/recent?limit=50', { cache: 'no-store' });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      setEntries(Array.isArray(data.entries) ? data.entries : []);
    } catch (err) {
      setEntries([]);
      setError(`Authoritative audit data unavailable (${String(err)})`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void load(); }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return entries;
    return entries.filter((entry) => JSON.stringify(entry).toLowerCase().includes(q));
  }, [entries, search]);

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between border-b border-zinc-800 pb-4">
        <div>
          <h1 className="text-3xl font-bold text-zinc-100 tracking-tight">Audit Trail</h1>
          <p className="text-sm text-zinc-500 mt-1">Evidence-backed terminal pipeline history from Laptop 1 final reports.</p>
        </div>
        <button onClick={() => void load()} className="px-3 py-2 rounded-lg border border-zinc-700 text-zinc-300 hover:bg-zinc-800 flex items-center gap-2 text-sm">
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
        </button>
      </div>

      <div className="rounded-lg border border-cyan-900/50 bg-cyan-950/20 p-4 text-sm text-cyan-200 flex gap-3">
        <Shield className="w-5 h-5 shrink-0" />
        <span>This view does not infer approvals, remediation, recovery, or production authorization. Missing evidence remains UNAVAILABLE.</span>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search incident, correlation, event, outcome..." className="w-full rounded-lg border border-zinc-800 bg-zinc-900 py-2 pl-10 pr-3 text-zinc-100 outline-none focus:border-cyan-700" />
      </div>

      {error && <div className="rounded-lg border border-amber-900/60 bg-amber-950/20 p-4 text-amber-300 flex gap-2"><AlertCircle className="w-5 h-5" />{error}</div>}

      <div className="rounded-lg border border-zinc-800 bg-zinc-900 overflow-hidden">
        <div className="grid grid-cols-6 gap-3 px-4 py-3 text-xs uppercase tracking-wide text-zinc-500 border-b border-zinc-800">
          <span>Time</span><span>Incident</span><span>Correlation</span><span>Event</span><span>Terminal</span><span>Outcome</span>
        </div>
        {loading ? (
          <div className="p-8 text-center text-zinc-500">Loading authoritative audit records…</div>
        ) : filtered.length === 0 ? (
          <div className="p-8 text-center text-zinc-500">No authoritative terminal audit records available.</div>
        ) : filtered.map((entry) => (
          <div key={entry.id} className="grid grid-cols-6 gap-3 px-4 py-3 text-sm border-b border-zinc-800/70 last:border-0">
            <span className="text-zinc-400">{entry.timestamp ? new Date(entry.timestamp).toLocaleString() : 'UNAVAILABLE'}</span>
            <span className="font-mono text-cyan-300 break-all">{entry.incidentId ?? 'UNAVAILABLE'}</span>
            <span className="font-mono text-zinc-400 break-all">{entry.correlationId ?? 'UNAVAILABLE'}</span>
            <span className="text-zinc-300 break-all">{entry.eventType ?? 'UNAVAILABLE'}</span>
            <span className="flex items-center gap-1 text-zinc-200">{entry.terminalStatus === 'COMPLETED' ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : null}{entry.terminalStatus ?? 'UNAVAILABLE'}</span>
            <span className="text-zinc-200">{entry.finalOutcome ?? 'UNAVAILABLE'}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
