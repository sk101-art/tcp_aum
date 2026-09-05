import React from 'react';
import { juryStaticData as data } from '../data/juryStaticData';

const money = (value: number) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 }).format(value);

export default function JuryDemo() {
  return (
    <div className="min-h-screen bg-[#0b0f14] text-white px-4 py-6 sm:px-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <header className="rounded-3xl border border-cyan-400/30 bg-white/5 p-6 shadow-2xl">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <div className="text-xs font-mono uppercase tracking-[0.28em] text-cyan-300">Auto-SRE Jury Evidence Console</div>
              <h1 className="mt-2 text-3xl font-semibold sm:text-4xl">Detection → Diagnosis → Debate → Shadow → Business Impact</h1>
              <p className="mt-3 max-w-4xl text-sm text-white/65">{data.disclaimer}</p>
            </div>
            <div className="rounded-2xl border border-emerald-400/30 bg-emerald-400/10 px-4 py-3 text-right">
              <div className="text-xs uppercase tracking-widest text-emerald-300">Demo mode</div>
              <div className="mt-1 font-mono text-sm">{data.mode}</div>
            </div>
          </div>
        </header>

        <section className="grid gap-4 md:grid-cols-4">
          <Metric label="Incident" value={data.incident.incidentId} sub="ORDER / HIGH" />
          <Metric label="Diagnosis confidence" value={`${Math.round(data.diagnosis.confidence * 100)}%`} sub={data.diagnosis.targetResource} />
          <Metric label="Projected savings" value={money(data.businessImpact.projectedSavings)} sub="PROJECTED" />
          <Metric label="Impact confidence" value={`${Math.round(data.businessImpact.confidenceScore * 100)}%`} sub={data.businessImpact.confidenceLevel} />
        </section>

        <section className="rounded-3xl border border-white/10 bg-white/[0.04] p-5 sm:p-6">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-semibold">End-to-end pipeline evidence</h2>
              <p className="mt-1 text-sm text-white/55">Static aggregation of captured outputs and validated engine contracts.</p>
            </div>
            <div className="hidden font-mono text-xs text-cyan-300 sm:block">AUTOSRE / JetStream seq {data.incident.jetStreamSequence}</div>
          </div>
          <div className="grid gap-3 lg:grid-cols-2">
            {data.stages.map((stage, index) => (
              <div key={stage.id} className="rounded-2xl border border-white/10 bg-black/20 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex gap-3">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-cyan-400/30 bg-cyan-400/10 font-mono text-xs text-cyan-300">{index + 1}</div>
                    <div>
                      <h3 className="font-medium">{stage.title}</h3>
                      <div className="mt-1 text-xs text-white/45">{stage.owner}</div>
                    </div>
                  </div>
                  <span className="rounded-full border border-emerald-400/20 bg-emerald-400/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-emerald-300">{stage.status}</span>
                </div>
                <div className="mt-4 grid gap-2 text-sm">
                  <Row label="Input" value={stage.input} />
                  <Row label="Output" value={stage.output} />
                  <Row label="Evidence" value={stage.evidence} accent />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="grid gap-4 lg:grid-cols-2">
          <Panel title="Event lineage">
            <CodeLine label="Correlation" value={data.incident.correlationId} />
            <CodeLine label="Root event" value={data.incident.rootEventId} />
            <CodeLine label="Laptop1 handoff" value={data.incident.handoffEventId} />
            <CodeLine label="Laptop2 result" value={data.incident.resultEventId} />
          </Panel>

          <Panel title="Phase 3 decision">
            <Row label="Agents" value={data.debate.agents.join(' • ')} />
            <Row label="Decision" value={data.debate.orchestratorDecision} accent />
            <Row label="Intent" value={`${data.debate.selectedIntent} → ${data.debate.parameter}=${data.debate.proposedValue}`} />
            <Row label="Confidence" value={`${Math.round(data.debate.confidence * 100)}%`} />
            <Row label="Safety" value={data.debate.safetyStatus} />
          </Panel>

          <Panel title="Phase 4 shadow verification">
            <Row label="Logical target" value={data.shadow.logicalTarget} />
            <Row label="Physical target" value={data.shadow.physicalExecutionTarget} accent />
            <Row label="Attestation" value={`${data.shadow.attestationPolicy} / signature verified`} />
            <Row label="Verification" value={`${data.shadow.verificationStatus} / health ${data.shadow.healthCheck}`} />
            <Row label="Rollback" value={data.shadow.rollback} />
            <div className="mt-3 rounded-xl border border-amber-300/20 bg-amber-300/10 p-3 text-xs text-amber-200">{data.shadow.safetyInvariant}</div>
          </Panel>

          <Panel title="Business impact">
            <Row label="Burn rate / minute" value={money(data.businessImpact.burnRatePerMinute)} />
            <Row label="Manual loss" value={money(data.businessImpact.estimatedManualLoss)} />
            <Row label="Automated loss" value={money(data.businessImpact.projectedAutomatedLoss)} />
            <Row label="Projected savings" value={money(data.businessImpact.projectedSavings)} accent />
            <Row label="Calculation" value={data.businessImpact.calculationId} />
          </Panel>
        </section>

        <section className="rounded-3xl border border-white/10 bg-white/[0.04] p-5 sm:p-6">
          <h2 className="text-xl font-semibold">Repository evidence map</h2>
          <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            {data.repositories.map((repo) => (
              <div key={repo.name} className="rounded-2xl border border-white/10 bg-black/20 p-4">
                <div className="font-medium text-cyan-200">{repo.name}</div>
                <div className="mt-2 text-sm text-white/60">{repo.role}</div>
                <div className="mt-3 break-words font-mono text-[11px] text-white/40">{repo.evidence}</div>
              </div>
            ))}
          </div>
        </section>

        <footer className="pb-3 text-center text-xs text-white/35">
          Jury-safe wording: RL recommends; it never authorizes. Shadow verification is not production authorization. Business impact values are projected.
        </footer>
      </div>
    </div>
  );
}

function Metric({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
      <div className="text-xs uppercase tracking-wider text-white/40">{label}</div>
      <div className="mt-2 break-words text-2xl font-semibold text-cyan-200">{value}</div>
      <div className="mt-1 text-xs text-white/45">{sub}</div>
    </div>
  );
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-5 sm:p-6">
      <h2 className="mb-4 text-lg font-semibold">{title}</h2>
      <div className="space-y-3">{children}</div>
    </div>
  );
}

function Row({ label, value, accent = false }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
      <span className="shrink-0 text-white/40">{label}</span>
      <span className={`break-words text-left sm:text-right ${accent ? 'font-medium text-cyan-200' : 'text-white/75'}`}>{value}</span>
    </div>
  );
}

function CodeLine({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-xs uppercase tracking-wider text-white/35">{label}</div>
      <div className="mt-1 break-all rounded-xl border border-white/10 bg-black/25 px-3 py-2 font-mono text-xs text-cyan-200">{value}</div>
    </div>
  );
}
