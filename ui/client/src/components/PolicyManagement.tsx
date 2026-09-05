import React, { useEffect, useState } from 'react';
import { AlertCircle, Lock, RefreshCw, Shield } from 'lucide-react';

const show = (value: any) => value === undefined || value === null || value === '' ? 'UNAVAILABLE' : String(value);

export function PolicyManagement() {
  const [latest, setLatest] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true); setError(null);
    try {
      const response = await fetch('/api/pipeline/latest', { cache: 'no-store' });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      setLatest(await response.json());
    } catch (err) {
      setLatest(null); setError(`Authoritative policy/terminal evidence unavailable (${String(err)})`);
    } finally { setLoading(false); }
  };
  useEffect(() => { void load(); }, []);

  const phase4 = latest?.phase4 ?? null;
  const approval = phase4?.requires_human_approval ?? latest?.remediation?.requires_human_approval ?? null;
  const risk = phase4?.risk ?? phase4?.risk_level ?? latest?.remediation?.risk ?? null;
  const attestation = phase4?.attestation ?? phase4?.attestation_status ?? null;

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between border-b border-zinc-800 pb-4">
        <div><h1 className="text-3xl font-bold text-zinc-100 flex gap-3 items-center"><Shield className="w-7 h-7 text-emerald-400" />Policy & Safety Boundary</h1><p className="text-sm text-zinc-500 mt-1">Read-only view of policy-related evidence. No fabricated thresholds or approvals.</p></div>
        <button onClick={() => void load()} className="px-3 py-2 rounded-lg border border-zinc-700 text-zinc-300 flex items-center gap-2"><RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />Refresh</button>
      </div>
      <div className="grid md:grid-cols-3 gap-4">
        <div className="rounded-lg border border-zinc-800 bg-zinc-900 p-4"><div className="text-xs uppercase text-zinc-500">Human approval requirement</div><div className="mt-2 text-zinc-100 font-mono">{show(approval)}</div></div>
        <div className="rounded-lg border border-zinc-800 bg-zinc-900 p-4"><div className="text-xs uppercase text-zinc-500">Risk evidence</div><div className="mt-2 text-zinc-100 font-mono">{show(risk)}</div></div>
        <div className="rounded-lg border border-zinc-800 bg-zinc-900 p-4"><div className="text-xs uppercase text-zinc-500">Attestation evidence</div><div className="mt-2 text-zinc-100 font-mono">{attestation == null ? 'UNAVAILABLE' : typeof attestation === 'string' ? attestation : JSON.stringify(attestation)}</div></div>
      </div>
      <div className="rounded-lg border border-emerald-900/50 bg-emerald-950/20 p-5 space-y-3 text-sm text-emerald-100">
        <div className="flex gap-2 items-center font-semibold"><Lock className="w-4 h-4" />Fail-closed invariants</div>
        <div>• RL is advisory and cannot authorize or bypass policy.</div>
        <div>• Shadow/Sandbox PASS does not authorize production execution.</div>
        <div>• Human approval requirements remain authoritative.</div>
        <div>• Missing policy evidence is shown as UNAVAILABLE, not inferred.</div>
      </div>
      {error && <div className="rounded-lg border border-amber-900/60 bg-amber-950/20 p-4 text-amber-300 flex gap-2"><AlertCircle className="w-5 h-5" />{error}</div>}
      <div><div className="text-xs uppercase tracking-wide text-zinc-500 mb-2">Phase 4 policy / sandbox record</div><pre className="rounded-lg border border-zinc-800 bg-zinc-950 p-4 text-xs text-zinc-300 whitespace-pre-wrap break-words">{phase4 == null ? 'UNAVAILABLE' : JSON.stringify(phase4, null, 2)}</pre></div>
    </div>
  );
}
