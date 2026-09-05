import React, { useMemo, useState } from 'react';
import { Search, ShieldCheck, Database, Bot, Activity, FileText, DollarSign, Link2 } from 'lucide-react';
import { historicalIncidents } from '../data/historicalEvidence';

export function HistoricalIncidentCenter() {
  const [selectedId, setSelectedId] = useState(historicalIncidents[0]?.id ?? '');
  const [search, setSearch] = useState('');
  const [severity, setSeverity] = useState('ALL');

  const filtered = useMemo(() => historicalIncidents.filter((i) => {
    const q = search.trim().toLowerCase();
    const matchesSearch = !q || i.id.toLowerCase().includes(q) || i.service.toLowerCase().includes(q) || i.debate.rootCause.toLowerCase().includes(q);
    const matchesSeverity = severity === 'ALL' || i.severity === severity;
    return matchesSearch && matchesSeverity;
  }), [search, severity]);

  const selected = historicalIncidents.find((i) => i.id === selectedId) ?? filtered[0] ?? historicalIncidents[0];

  return (
    <div className="space-y-4 max-w-7xl">
      <div className="border-b border-zinc-800 pb-4 flex items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-zinc-100 tracking-tight">Incident Center</h1>
          <p className="text-sm text-zinc-500 mt-1 font-mono">Historical repository evidence browser • deterministic static demo</p>
        </div>
        <div className="text-[10px] font-mono uppercase border border-cyan-500/40 text-cyan-300 px-3 py-1.5 rounded-lg bg-cyan-500/5">STATIC_REPOSITORY_EVIDENCE</div>
      </div>

      <div className="bg-zinc-900 border border-zinc-800 p-4 rounded-xl flex flex-col md:flex-row gap-3">
        <div className="flex-1 relative">
          <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search incidents by ID, service, root cause..." className="w-full pl-10 pr-4 py-2.5 bg-zinc-950 border border-cyan-500/50 rounded-xl text-zinc-100 outline-none focus:border-cyan-400" />
        </div>
        <select value={severity} onChange={(e) => setSeverity(e.target.value)} className="bg-zinc-950 border border-cyan-500/50 rounded-xl px-4 py-2 text-zinc-100 font-mono text-sm">
          <option value="ALL">All Severities</option><option value="CRITICAL">CRITICAL</option><option value="HIGH">HIGH</option>
        </select>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden min-h-[650px]">
          <div className="p-4 border-b border-zinc-800 bg-zinc-800/40 flex justify-between items-center">
            <h2 className="font-semibold text-zinc-100 font-mono">Recorded Incidents ({filtered.length})</h2>
            <span className="text-[10px] font-mono text-zinc-500">REPO SNAPSHOT</span>
          </div>
          <div className="divide-y divide-zinc-800 max-h-[650px] overflow-y-auto">
            {filtered.map((i) => (
              <button key={i.id} onClick={() => setSelectedId(i.id)} className={`w-full text-left p-4 hover:bg-zinc-800/60 transition ${selected?.id === i.id ? 'bg-zinc-800/80 border-l-2 border-cyan-400' : ''}`}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0"><p className="font-mono text-sm text-zinc-100 truncate">{i.id}</p><p className="text-xs text-zinc-500 mt-1">{i.service}</p></div>
                  <span className={`text-[10px] px-2 py-1 rounded border font-mono ${i.severity === 'CRITICAL' ? 'text-red-300 border-red-500/30 bg-red-500/10' : 'text-orange-300 border-orange-500/30 bg-orange-500/10'}`}>{i.severity}</span>
                </div>
                <p className="text-xs text-zinc-400 mt-3 line-clamp-2">{i.debate.rootCause}</p>
                <div className="mt-3 text-[10px] font-mono text-cyan-400">{i.debate.confidence}% debate confidence</div>
              </button>
            ))}
          </div>
        </div>

        {selected ? <div className="lg:col-span-2 space-y-4">
          <section className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div><h2 className="text-xl font-bold text-zinc-100 font-mono">{selected.id}</h2><p className="text-sm text-zinc-500 mt-1">{selected.service} • {selected.timestamp}</p></div>
              <span className="text-xs font-mono px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-300">{selected.status}</span>
            </div>
            <div className="mt-4 grid md:grid-cols-2 gap-3 text-sm">
              <div className="rounded-lg border border-zinc-800 bg-zinc-950 p-3"><div className="text-[10px] uppercase font-mono text-zinc-500">Source repository</div><div className="text-zinc-200 mt-1">{selected.sourceRepo}</div><div className="text-xs text-cyan-400 font-mono mt-1 break-all">{selected.sourcePath}</div></div>
              <div className="rounded-lg border border-zinc-800 bg-zinc-950 p-3"><div className="text-[10px] uppercase font-mono text-zinc-500">Captured mutation/context</div><div className="text-zinc-300 mt-1">{selected.mutation}</div></div>
            </div>
          </section>

          <section className="grid md:grid-cols-3 gap-3">
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4"><Activity className="w-4 h-4 text-cyan-400"/><div className="text-[10px] uppercase font-mono text-zinc-500 mt-2">Consensus</div><div className="text-2xl font-bold text-zinc-100 mt-1">{Math.round(selected.debate.consensusScore * 100)}%</div></div>
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4"><Bot className="w-4 h-4 text-cyan-400"/><div className="text-[10px] uppercase font-mono text-zinc-500 mt-2">Decision confidence</div><div className="text-2xl font-bold text-zinc-100 mt-1">{selected.debate.confidence}%</div></div>
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4"><FileText className="w-4 h-4 text-cyan-400"/><div className="text-[10px] uppercase font-mono text-zinc-500 mt-2">Pipeline time</div><div className="text-2xl font-bold text-zinc-100 mt-1">{selected.debate.pipelineSeconds}s</div></div>
          </section>

          <section className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
            <h3 className="font-semibold text-zinc-100 flex items-center gap-2"><Database className="w-4 h-4 text-cyan-400"/>Telemetry Evidence</h3>
            <div className="mt-3 space-y-2">{selected.telemetry.map((e, idx)=><div key={idx} className="p-3 rounded-lg bg-zinc-950 border border-zinc-800 text-sm font-mono text-zinc-300">{e}</div>)}</div>
            <div className="mt-3 grid sm:grid-cols-2 gap-2">{Object.entries(selected.metrics).map(([k,v])=><div key={k} className="flex justify-between gap-3 text-xs font-mono bg-zinc-950 border border-zinc-800 rounded-lg p-2"><span className="text-zinc-500">{k}</span><span className="text-cyan-300">{String(v)}</span></div>)}</div>
          </section>

          <section className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
            <h3 className="font-semibold text-zinc-100 flex items-center gap-2"><Bot className="w-4 h-4 text-cyan-400"/>Multi-Agent Debate</h3>
            <div className="mt-4 grid md:grid-cols-3 gap-3">{selected.debate.agents.map((a)=><div key={a.name} className="rounded-xl border border-zinc-800 bg-zinc-950 p-4"><div className="text-cyan-300 font-mono text-sm font-bold">{a.name}</div><div className="text-xs text-zinc-500 mt-3 uppercase font-mono">Logic</div><p className="text-sm text-zinc-300 mt-1">{a.logic}</p><div className="text-xs text-zinc-500 mt-3 uppercase font-mono">Triage</div><p className="text-sm text-zinc-300 mt-1">{a.triage}</p><div className="text-xs text-zinc-500 mt-3 uppercase font-mono">RCA</div><p className="text-sm text-zinc-300 mt-1">{a.rca}</p></div>)}</div>
            <div className="mt-4 rounded-xl border border-cyan-500/30 bg-cyan-500/5 p-4"><div className="text-[10px] uppercase font-mono text-cyan-300">Orchestrator decision</div><div className="text-lg font-semibold text-zinc-100 mt-1">{selected.debate.rootCause}</div><p className="text-sm text-zinc-300 mt-2"><strong>Triage:</strong> {selected.debate.triage}</p><p className="text-sm text-zinc-300 mt-1"><strong>Stabilization:</strong> {selected.debate.stabilization}</p></div>
          </section>

          {(selected.rl || selected.shadow) && <section className="grid md:grid-cols-2 gap-4">
            {selected.rl && <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5"><h3 className="font-semibold text-zinc-100 flex items-center gap-2"><ShieldCheck className="w-4 h-4 text-cyan-400"/>RL Advisory</h3><div className="mt-3 text-2xl font-bold text-cyan-300">{selected.rl.advisory}</div><div className="mt-2 text-xs font-mono text-zinc-400">mode={selected.rl.mode} • confidence={selected.rl.confidence ?? 'UNKNOWN'}</div><p className="mt-3 text-xs text-amber-300">Advisory only. It does not authorize remediation.</p></div>}
            {selected.shadow && <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5"><h3 className="font-semibold text-zinc-100 flex items-center gap-2"><Database className="w-4 h-4 text-cyan-400"/>Shadow / Sandbox</h3><div className="mt-3 text-sm space-y-2 text-zinc-300"><div>Logical: <span className="font-mono text-zinc-100">{selected.shadow.logicalTarget}</span></div><div>Physical: <span className="font-mono text-cyan-300">{selected.shadow.physicalTarget}</span></div><div>Attestation: {selected.shadow.attestation}</div><div>Execution: {selected.shadow.execution}</div><div>Verification: {selected.shadow.verification}</div><div className="font-bold text-emerald-300">{selected.shadow.finalOutcome}</div></div></div>}
          </section>}

          {selected.businessImpact && <section className="bg-zinc-900 border border-zinc-800 rounded-xl p-5"><h3 className="font-semibold text-zinc-100 flex items-center gap-2"><DollarSign className="w-4 h-4 text-cyan-400"/>Business Impact</h3><div className="mt-4 grid sm:grid-cols-2 lg:grid-cols-4 gap-3">{[
            ['Burn / min', `$${selected.businessImpact.burnRatePerMinute.toLocaleString(undefined,{maximumFractionDigits:2})}`], ['Manual loss', `$${selected.businessImpact.manualLoss.toLocaleString()}`], ['Projected automated loss', `$${selected.businessImpact.projectedAutomatedLoss.toLocaleString()}`], ['Projected savings', `$${selected.businessImpact.projectedSavings.toLocaleString()}`]
          ].map(([k,v])=><div key={k} className="rounded-lg border border-zinc-800 bg-zinc-950 p-3"><div className="text-[10px] uppercase font-mono text-zinc-500">{k}</div><div className="text-xl font-bold text-zinc-100 mt-1">{v}</div></div>)}</div><div className="mt-3 text-xs font-mono text-zinc-400">{selected.businessImpact.estimateKind} • confidence {selected.businessImpact.confidence} {selected.businessImpact.confidenceLevel}</div></section>}

          {selected.lineage && <section className="bg-zinc-900 border border-zinc-800 rounded-xl p-5"><h3 className="font-semibold text-zinc-100 flex items-center gap-2"><Link2 className="w-4 h-4 text-cyan-400"/>Cross-Laptop Lineage</h3><div className="mt-3 space-y-2 text-xs font-mono">{Object.entries(selected.lineage).map(([k,v])=><div key={k} className="flex flex-col sm:flex-row sm:justify-between gap-1 border-b border-zinc-800 pb-2"><span className="text-zinc-500">{k}</span><span className="text-cyan-300 break-all">{String(v ?? 'UNKNOWN')}</span></div>)}</div></section>}
        </div> : null}
      </div>
    </div>
  );
}
