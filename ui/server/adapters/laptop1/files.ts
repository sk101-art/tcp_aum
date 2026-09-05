import fs from "fs/promises";
import { existsSync } from "fs";
import path from "path";
import { fileURLToPath } from "url";
import * as yaml from "js-yaml";
import { CanonicalTopology } from "./schemas";

function findRepoRoot(): string {
  if (
    process.env.REPO_ROOT &&
    existsSync(path.join(process.env.REPO_ROOT, "laptop1", "frontend_data"))
  ) {
    return process.env.REPO_ROOT;
  }
  const cwd = process.cwd();
  if (existsSync(path.join(cwd, "laptop1", "frontend_data"))) return cwd;
  const parentCwd = path.resolve(cwd, "..");
  if (existsSync(path.join(parentCwd, "laptop1", "frontend_data"))) return parentCwd;
  try {
    const currentFile = fileURLToPath(import.meta.url);
    const candidate = path.resolve(path.dirname(currentFile), "../../../..");
    if (existsSync(path.join(candidate, "laptop1", "frontend_data"))) return candidate;
  } catch {}
  return parentCwd;
}

export const REPO_ROOT = findRepoRoot();
export const FRONTEND_DATA_DIR = path.join(REPO_ROOT, "laptop1", "frontend_data");
export const LAPTOP1_DIR = path.join(REPO_ROOT, "laptop1");
export const STATUS_BAR_DIR = path.join(REPO_ROOT, "runtime", "status_bar");
export const FINAL_REPORTS_DIR = path.join(REPO_ROOT, "runtime", "final_reports");

const WHITELISTED_FILES = [
  "status.json",
  "raw_telemetry.json",
  "time_series.json",
  "analytics.json",
  "processed_incidents.json",
  "events_and_incidents.json",
  "chaos_history.json",
  "causality.json",
  "cost_and_roi.json",
  "context.json",
  "unified_master_dataset.json",
];

let topologyCache: { mtimeMs: number; topology: CanonicalTopology | null } | null = null;

export async function readFrontendDataFile(filename: string): Promise<string | null> {
  if (!WHITELISTED_FILES.includes(filename)) {
    throw new Error(`File ${filename} is not whitelisted for frontend access.`);
  }
  const normalizedFilename = path.basename(filename);
  const filePath = path.join(FRONTEND_DATA_DIR, normalizedFilename);
  try {
    return await fs.readFile(filePath, "utf-8");
  } catch (error: any) {
    if (error.code === "ENOENT") return null;
    throw error;
  }
}

export async function readCanonicalTopology(): Promise<CanonicalTopology | null> {
  const filePath = path.join(LAPTOP1_DIR, "docker-compose.yml");
  try {
    const stat = await fs.stat(filePath);
    if (topologyCache && topologyCache.mtimeMs === stat.mtimeMs) return topologyCache.topology;
    const content = await fs.readFile(filePath, "utf-8");
    const parsed = yaml.load(content) as CanonicalTopology;
    topologyCache = { mtimeMs: stat.mtimeMs, topology: parsed };
    return parsed;
  } catch (error: any) {
    if (error.code === "ENOENT") return null;
    console.error("Failed to read canonical topology:", error);
    return null;
  }
}

export async function readStatusBarPipeline(): Promise<string | null> {
  const filePath = path.join(STATUS_BAR_DIR, "pipeline", "current.json");
  try {
    return await fs.readFile(filePath, "utf-8");
  } catch {
    return null;
  }
}

export interface FinalReportRecord {
  report: Record<string, any>;
  filename: string;
  modifiedAt: string;
}

function normalizeJsonFilename(name: string): string | null {
  const base = path.basename(name);
  return base.toLowerCase().endsWith(".json") ? base : null;
}

export async function readLatestFinalReport(): Promise<FinalReportRecord | null> {
  const latestPath = path.join(FINAL_REPORTS_DIR, "latest.json");
  try {
    const [content, stat] = await Promise.all([
      fs.readFile(latestPath, "utf-8"),
      fs.stat(latestPath),
    ]);
    return {
      report: JSON.parse(content),
      filename: "latest.json",
      modifiedAt: stat.mtime.toISOString(),
    };
  } catch (error: any) {
    if (error.code !== "ENOENT") console.warn("[final-reports] Could not read latest.json:", error);
  }

  const recent = await readRecentFinalReports(1);
  return recent[0] ?? null;
}

export async function readRecentFinalReports(limit = 20): Promise<FinalReportRecord[]> {
  const safeLimit = Math.max(1, Math.min(100, Math.trunc(limit)));
  try {
    const names = await fs.readdir(FINAL_REPORTS_DIR);
    const candidates = names
      .map(normalizeJsonFilename)
      .filter((name): name is string => Boolean(name) && name !== "latest.json");

    const rows = await Promise.all(
      candidates.map(async (filename) => {
        const filePath = path.join(FINAL_REPORTS_DIR, filename);
        try {
          const [content, stat] = await Promise.all([
            fs.readFile(filePath, "utf-8"),
            fs.stat(filePath),
          ]);
          const report = JSON.parse(content);
          return { report, filename, modifiedAt: stat.mtime.toISOString() } as FinalReportRecord;
        } catch {
          return null;
        }
      })
    );

    return rows
      .filter((row): row is FinalReportRecord => row !== null)
      .sort((a, b) => Date.parse(b.modifiedAt) - Date.parse(a.modifiedAt))
      .slice(0, safeLimit);
  } catch (error: any) {
    if (error.code !== "ENOENT") console.warn("[final-reports] Could not list reports:", error);
    return [];
  }
}

export async function readFinalReportForIncident(incidentId: string): Promise<FinalReportRecord | null> {
  if (!incidentId) return null;
  const reports = await readRecentFinalReports(100);
  const normalized = String(incidentId);
  return reports.find((row) => String(row.report?.incident_id ?? "") === normalized) ?? null;
}
