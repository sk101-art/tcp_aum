import express from "express";
import { createServer } from "http";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
import laptop1Adapter, { domainRouter } from "./adapters/laptop1/index.js";
import { finalReportsRouter } from "./final-reports.js";
import {
  BusinessEngineHttpError,
  calculateIncidentImpact,
  getBusinessProfile,
} from "./adapters/laptop1/business-engine-client.js";

async function startServer() {
  const app = express();
  const server = createServer(app);

  app.use(express.json());

  app.use(["/api/engine", "/api/runs"], async (req, res) => {
    const targetUrl = `http://127.0.0.1:8100${req.originalUrl}`;
    try {
      const isStream = req.originalUrl.includes("/stream");
      const fetchOpts: RequestInit = {
        method: req.method,
        headers: { "Content-Type": req.headers["content-type"] || "application/json" },
      };
      if (["POST", "PUT", "PATCH"].includes(req.method) && req.body && Object.keys(req.body).length > 0) {
        fetchOpts.body = JSON.stringify(req.body);
      }
      const response = await fetch(targetUrl, fetchOpts);
      res.status(response.status);
      response.headers.forEach((val, key) => res.setHeader(key, val));
      if (isStream && response.body) {
        const reader = response.body.getReader();
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          res.write(Buffer.from(value));
        }
        res.end();
        return;
      }
      const data = await response.arrayBuffer();
      res.send(Buffer.from(data));
    } catch (err) {
      if (!res.headersSent) {
        res.status(502).json({ error: "Engine API server unreachable on port 8100", detail: String(err) });
      }
    }
  });

  app.use("/api/laptop1", laptop1Adapter);

  app.post("/api/incidents/:id/calculate-impact", async (req, res) => {
    const incident = req.body ?? {};
    const requiredFields = ["fault_type", "severity", "service_type", "degraded_count", "incident_start_utc"];
    const missingFields = requiredFields.filter((field) =>
      incident[field] === undefined || incident[field] === null || incident[field] === ""
    );
    if (missingFields.length) {
      res.status(400).json({ error: "Missing authoritative incident fields", missing_fields: missingFields });
      return;
    }

    const degradedCount = Number(incident.degraded_count);
    if (!Number.isInteger(degradedCount) || degradedCount < 0) {
      res.status(400).json({ error: "degraded_count must be a non-negative integer" });
      return;
    }

    const elapsedRaw = incident.auto_sre_elapsed_minutes;
    const elapsed = elapsedRaw === undefined || elapsedRaw === null ? null : Number(elapsedRaw);
    if (elapsed !== null && !Number.isInteger(elapsed)) {
      res.status(400).json({ error: "auto_sre_elapsed_minutes must be an integer or null" });
      return;
    }

    const profile = await getBusinessProfile();
    if (!profile) {
      res.status(409).json({ error: "Business profile not configured" });
      return;
    }

    try {
      const impact = await calculateIncidentImpact(
        incident.incident_id || req.params.id,
        String(incident.fault_type),
        String(incident.severity),
        String(incident.service_type),
        degradedCount,
        String(incident.incident_start_utc),
        elapsed,
        profile
      );
      if (!impact) {
        res.status(422).json({ error: "Business profile is incomplete or cannot be mapped without assumptions" });
        return;
      }
      res.json(impact);
    } catch (error) {
      if (error instanceof BusinessEngineHttpError) {
        res.status(error.status).json({
          error: "Business Engine validation/calculation failed",
          upstream_status: error.status,
          upstream: error.body,
        });
        return;
      }
      console.error("[business-impact] calculation error:", error);
      res.status(502).json({ error: "Business Engine calculation failed" });
    }
  });

  app.use("/api", domainRouter);
  app.use("/api", finalReportsRouter);

  const staticPath =
    process.env.NODE_ENV === "production"
      ? path.resolve(__dirname, "public")
      : path.resolve(__dirname, "..", "dist", "public");

  app.use(express.static(staticPath));
  app.get("/%VITE_ANALYTICS_ENDPOINT%/*", (_req, res) => res.status(204).end());
  app.get("*", (_req, res) => {
    res.sendFile(path.join(staticPath, "index.html"));
  });

  const port = process.env.PORT || 3000;
  server.listen(port, () => {
    console.log(`Server running on http://localhost:${port}/`);
  });
}

startServer().catch(console.error);
