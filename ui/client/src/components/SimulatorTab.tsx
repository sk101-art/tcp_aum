import React, { useEffect, useMemo, useState } from 'react';
import { AlertCircle, Beaker, CheckCircle2, RefreshCw, Shield } from 'lucide-react';

type Mode = 'incident' | 'manual';

type FormState = {
  incident_id: string;
  fault_type: string;
  severity: string;
  service_type: string;
  degraded_count: string;
  incident_start_utc: string;
  auto_sre_elapsed_minutes: string;
};

const emptyForm: FormState = {
  incident_id: 'manual-simulation',
  fault_type: '',
  severity: '',
  service_type: '',
  degraded_count: '',
  incident_start_utc: '',
  auto_sre_elapsed_minutes: '',
};

const show = (value: any) => value === undefined || value === null || value === '' ? 'UNAVAILABLE' : String(value);

export function SimulatorTab() {
  const [mode, setMode] = useState<Mode>('incident');
  const [incidents, setIncidents] = useState<any[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [detail, setDetail] = useState<any>(null);
  const [latest, setLatest] = useState<any>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void Promise.all([
      fetch('/api/incidents?limit=50', { cache: 'no-store' }).then(async (r) => r.ok ? r.json() : null),
      fetch('/api/pipeline/latest', { cache: 'no-store' }).then(async (r) => r.ok ? r.json() : null),
    ]).then(([list, pipeline]) => {
      const rows = list?.incidents ?? list?.items ?? [];
      setIncidents(Array.isArray(rows) ? rows : []);
      setLatest(pipeline);
      if (Array.isArray(rows) && rows[0]?.id) setSelectedId(rows[0].id);
    });
  }, []);

  useEffect(() => {
    if (!selectedId || mode !== 'incident') { setDetail(null); return; }
    void fetch(`/api/incidents/${encodeURIComponent(selectedId)}`, { cache: 'no-store' })
      .then(async (r) => r.ok ? r.json() : null)
      .then(setDetail)
      .catch(() => setDetail(null));
  }, [selectedId, mode]);

  const incidentPayload = useMemo(() => ({
    incident_id: selectedId || null,
    service_type: detail?.targetService ?? null,
    severity: detail?.severity ?? null,
    incident_start_utc: detail?.earliestTimestamp ?? null,
    fault_type: null,
    degraded_count: null,
    auto_sre_elapsed_minutes: null,
  }), [detail, selectedId]);

  const manualPayload = useMemo(() => ({
    incident_id: form.incident_id || 'manual-simulation',
    fault_type: form.fault_type || null,
    severity: form.severity || null,
    service_type: form.service_type || null,
    degraded_count: form.degraded_count === '' ? null : Number(form.degraded_count),
    incident_start_utc: form.incident_start_utc || null,
    auto_sre_elapsed_minutes: form.auto_sre_elapsed_minutes === '' ? null : Number(form.auto_sre_elapsed_minutes),
  }), [form]);

  const payload = mode === 'incident' ? incidentPayload : manualPayload;
  const missing = ['fault_type', 'severity', 'service_type', 'degraded_count', 'incident_start_utc'].filter((key) => (payload as any)[key] === null || (payload as any)[key] === '');

  const calculate = async () => {
    if (missing.length) return;
    setBusy(true); setError(null); setResult(null);
    try {
      const response = await fetch(`/api/incidents/${encodeURIComponent(String(payload.incident_id))}/calculate-impact`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
      });
      const body = await response.json().catch(() => null);
      if (!response.ok) throw new Error(body ? JSON.stringify(body) : `HTTP ${response.status}`);
      setResult(body);
    } catch (err) {
      setError(String(err));
    } finally { setBusy(false); }
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-zinc-800 pb-4">
        <h1 className="text-3xl font-bold text-zinc-100 flex items-center gap-3"><Beaker className="w-7 h-7 text-purple-400" />Simulator & Validation</h1>
        <p className="text-sm text-zinc-500 mt-1">Offline Business Impact test harness plus authoritative Shadow/Sandbox evidence. No production action is authorized here.</p>
      </div>

      <div className="rounded-lg border border-purple-900/50 bg-purple-950/20 p-4 text-sm text-purple-200 flex gap-3"><Shield className="w-5 h-5 shrink-0" /><span>Shadow validation does not authorize production execution. BI outputs are PROJECTED financial-model results. Manual mode fields are USER ASSUMPTIONS.</span></div>

      <div className="flex gap-2">
        <button onClick={() => { setMode('incident'); setResult(null); setError(null); }} className={`px-4 py-2 rounded-lg border ${mode === 'incident' ? 'border-cyan-600 bg-cyan-950/40 text-cyan-300' : 'border-zinc-800 text-zinc-400'}`}>Incident-backed</button>
        <button onClick={() => { setMode('manual'); setResult(null); setError(null); }} className={`px-4 py-2 rounded-lg border ${mode === 'manual' ? 'border-purple-600 bg-purple-950/40 text-purple-300' : 'border-zinc-800 text-zinc-400'}`}>Manual assumptions</button>
      </div>

      <div className="grid xl:grid-cols-2 gap-5">
        <div className="rounded-lg border border-zinc-800 bg-zinc-900 p-5 space-y-4">
          <h2 className="text-lg font-semibold text-zinc-100">Business Impact Input</h2>
          {mode === 'incident' ? <>
            <label className="block"><span className="text-xs text-zinc-500 uppercase">Incident</span><select value={selectedId} onChange={(e) => setSelectedId(e.target.value)} className="mt-1 w-full bg-zinc-950 border border-zinc-800 rounded p-2 text-zinc-100"><option value="">Select incident</option>{incidents.map((i) => <option key={i.id} value={i.id}>{i.id}</option>)}</select></label>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="p-3 border border-zinc-800 rounded"><div className="text-xs text-zinc-500">Service</div><div>{show(incidentPayload.service_type)}</div></div>
              <div className="p-3 border border-zinc-800 rounded"><div className="text-xs text-zinc-500">Severity</div><div>{show(incidentPayload.severity)}</div></div>
              <div className="p-3 border border-zinc-800 rounded"><div className="text-xs text-zinc-500">Incident start</div><div>{incidentPayload.incident_start_utc ? `${incidentPayload.incident_start_utc} (TELEMETRY-DERIVED)` : 'UNAVAILABLE'}</div></div>
              <div className="p-3 border border-zinc-800 rounded"><div className="text-xs text-zinc-500">Fault type</div><div>UNAVAILABLE</div></div>
              <div className="p-3 border border-zinc-800 rounded"><div className="text-xs text-zinc-500">Degraded containers</div><div>UNAVAILABLE</div></div>
            </div>
          </> : <div className="grid md:grid-cols-2 gap-3">
            {[
              ['incident_id', 'Incident ID', 'text'], ['fault_type', 'Fault type', 'text'], ['severity', 'Severity', 'text'], ['service_type', 'Service type', 'text'],
              ['degraded_count', 'Degraded container count', 'number'], ['incident_start_utc', 'Incident start UTC', 'datetime-local'], ['auto_sre_elapsed_minutes', 'Auto-SRE elapsed minutes', 'number'],
            ].map(([key, label, type]) => <label key={key} className="block"><span className="text-xs text-purple-300 uppercase">{label} · USER ASSUMPTION</span><input type={type} value={(form as any)[key]} onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))} className="mt-1 w-full rounded bg-zinc-950 border border-zinc-800 p-2 text-zinc-100" /></label>)}
          </div>}

          {missing.length > 0 && <div className="rounded border border-amber-900/60 bg-amber-950/20 p-3 text-sm text-amber-300 flex gap-2"><AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />Calculation disabled. Required authoritative fields unavailable: {missing.join(', ')}.</div>}
          <button disabled={busy || missing.length > 0} onClick={() => void calculate()} className="w-full rounded-lg bg-cyan-600 disabled:bg-zinc-800 disabled:text-zinc-500 px-4 py-2 font-semibold text-white">{busy ? 'Calculating…' : 'Calculate PROJECTED Impact'}</button>
          {error && <div className="rounded border border-red-900/60 bg-red-950/20 p-3 text-xs text-red-300 break-words">{error}</div>}
          {result && <div className="rounded border border-emerald-900/60 bg-emerald-950/20 p-4"><div className="flex items-center gap-2 text-emerald-300 font-semibold"><CheckCircle2 className="w-4 h-4" />PROJECTED Business Impact</div><pre className="mt-3 text-xs text-emerald-100 whitespace-pre-wrap break-words">{JSON.stringify(result, null, 2)}</pre></div>}
        </div>

        <div className="rounded-lg border border-zinc-800 bg-zinc-900 p-5 space-y-4">
          <div className="flex items-center justify-between"><h2 className="text-lg font-semibold text-zinc-100">Shadow / Sandbox Evidence</h2><button onClick={() => fetch('/api/pipeline/latest', { cache: 'no-store' }).then(async (r) => setLatest(r.ok ? await r.json() : null))} className="text-zinc-400"><RefreshCw className="w-4 h-4" /></button></div>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="p-3 border border-zinc-800 rounded"><div className="text-xs text-zinc-500">Terminal status</div><div className="mt-1">{show(latest?.terminalStatus)}</div></div>
            <div className="p-3 border border-zinc-800 rounded"><div className="text-xs text-zinc-500">Final outcome</div><div className="mt-1">{show(latest?.finalOutcome)}</div></div>
            <div className="p-3 border border-zinc-800 rounded"><div className="text-xs text-zinc-500">Logical target</div><div className="mt-1">{show(latest?.logicalTarget)}</div></div>
            <div className="p-3 border border-zinc-800 rounded"><div className="text-xs text-zinc-500">Physical target</div><div className="mt-1">{show(latest?.physicalTarget)}</div></div>
          </div>
          <div><div className="text-xs uppercase text-zinc-500 mb-2">Phase 4 evidence</div><pre className="rounded border border-zinc-800 bg-zinc-950 p-3 text-xs text-zinc-300 whitespace-pre-wrap break-words">{latest?.phase4 == null ? 'UNAVAILABLE' : JSON.stringify(latest.phase4, null, 2)}</pre></div>
          <div className="rounded border border-purple-900/50 bg-purple-950/20 p-3 text-sm text-purple-200">Sandbox validation completed only when authoritative Phase 4 evidence says so. No sandbox regression observed is not equivalent to production authorization.</div>
        </div>
      </div>
    </div>
  );
}
