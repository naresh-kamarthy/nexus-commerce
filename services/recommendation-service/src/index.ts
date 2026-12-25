import express from "express";
import cors from "cors";
import helmet from "helmet";
import { httpLogger, createLogger } from "@nexus/logger";

const SERVICE_NAME = "recommendation-service";
const PORT = Number(process.env.PORT ?? 4112);
const log = createLogger(SERVICE_NAME);

export function createApp(): express.Express {
  const app = express();
  app.use(helmet());
  app.use(cors());
  app.use(express.json({ limit: "1mb" }));
  app.use(httpLogger(SERVICE_NAME));

  app.get("/health/live", (_req, res) => res.json({ status: "ok", service: SERVICE_NAME }));
  app.get("/health/ready", (_req, res) => res.json({ status: "ready", service: SERVICE_NAME }));
  app.get("/v1/ping", (_req, res) => res.json({ service: SERVICE_NAME, ts: new Date().toISOString() }));

  // TODO(phase): mount domain routers here.

  app.use((_req, res) => res.status(404).json({ success: false, error: { code: "NOT_FOUND", message: "Not found" } }));
  app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    log.error({ err }, "unhandled error");
    res.status(500).json({ success: false, error: { code: "INTERNAL_ERROR", message: "Internal error" } });
  });
  return app;
}

const isMain = process.argv[1] && import.meta.url === new URL("file://" + process.argv[1]).href;
if (isMain) {
  createApp().listen(PORT, () => log.info({ port: PORT }, "recommendation-service listening"));
}
