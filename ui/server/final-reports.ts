import { Router } from "express";
import {
  readFinalReportForIncident,
  readLatestFinalReport,
  readRecentFinalReports,
  type FinalReportRecord,
} from "./adapters/laptop1/files.js";

export const finalReportsRouter = Router();

function pick<T = any>(value: T | undefined): T | null {
  return value === undefined ? null : value;
}

function normalize(record: FinalReportRecord | null) {
  if (!record) return null;
  const r = record.report ?? {};
  return {
    incidentId: pick(r.incident_id),
    correlationId: pick(r.correlation_id),
    rootEventId: pick(r.root_event_id),
    resultEventId: pick(r.result_event_id ?? r.transport?.result_event_id),
    terminalStatus: pick(r.terminal_status),
    finalOutcome: pick(r.final_outcome),
    eventType: pick(r.event_type ?? r.transport?.event_type),
    logicalTarget: pick(r.phase_2?.target ?? r.phase_2?.logical_target ?? r.phase_4?.logical_target),
    physicalTarget: pick(r.phase_4?.physical_target ?? r.remediation?.physical_target),
    phase1: pick(r.phase_1),
    phase2: pick(r.phase_2),
    phase3: pick(r.phase_3),
    phase4: pick(r.phase_4),
    remediation: pick(r.remediation),
    recovery: pick(r.recovery ?? r.verification),
    rlLaptop1: pick(r.rl_laptop1),
    rlLaptop2: pick(r.rl_laptop2),
    transport: pick(r.transport),
    integrity: pick(r.integrity),
    latency: pick(r.latency),
    timestamps: pick(r.timestamps),
    source: "laptop1-final-report",
    generatedAt: record.modifiedAt,
  };
}

finalReportsRouter.get("/pipeline/latest", async (_req, res) => {
  try {
    const report = normalize(await readLatestFinalReport());
    if (!report) {
      res.status(404).json({ error: "No terminal final report available", source: "laptop1-final-report" });
      return;
    }
    res.json(report);
  } catch (error) {
    console.error("[final-reports] /pipeline/latest:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
});

finalReportsRouter.get("/pipeline/recent", async (req, res) => {
  try {
    const requested = Number(req.query.limit ?? 20);
    const limit = Number.isFinite(requested) ? Math.max(1, Math.min(100, Math.trunc(requested))) : 20;
    const reports = (await readRecentFinalReports(limit)).map((row) => normalize(row));
    res.json({ reports, count: reports.length, source: "laptop1-final-report" });
  } catch (error) {
    console.error("[final-reports] /pipeline/recent:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
});

finalReportsRouter.get("/incidents/:id/final-report", async (req, res) => {
  try {
    const report = normalize(await readFinalReportForIncident(req.params.id));
    if (!report) {
      res.status(404).json({ error: "No terminal final report for incident", incidentId: req.params.id });
      return;
    }
    res.json(report);
  } catch (error) {
    console.error("[final-reports] /incidents/:id/final-report:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
});

finalReportsRouter.get("/audit/recent", async (req, res) => {
  try {
    const requested = Number(req.query.limit ?? 50);
    const limit = Number.isFinite(requested) ? Math.max(1, Math.min(100, Math.trunc(requested))) : 50;
    const reports = await readRecentFinalReports(limit);
    const entries = reports.map((row) => {
      const r = normalize(row)!;
      return {
        id: r.resultEventId ?? r.rootEventId ?? r.correlationId ?? `${r.incidentId ?? "unknown"}-${r.generatedAt}`,
        timestamp: r.generatedAt,
        incidentId: r.incidentId,
        correlationId: r.correlationId,
        eventType: r.eventType,
        terminalStatus: r.terminalStatus,
        finalOutcome: r.finalOutcome,
        source: r.source,
      };
    });
    res.json({ entries, count: entries.length, source: "laptop1-final-report" });
  } catch (error) {
    console.error("[final-reports] /audit/recent:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
});
