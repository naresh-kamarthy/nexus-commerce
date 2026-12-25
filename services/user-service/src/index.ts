import "./env.js";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import { httpLogger, createLogger } from "@nexus/logger";
import { env } from "./env.js";
import { connectDb, disconnectDb } from "./db.js";
import { usersRouter, internalRouter } from "./routes/users.js";

const SERVICE_NAME = "user-service";
const log = createLogger(SERVICE_NAME);

export function createApp(): express.Express {
  const app = express();
  app.use(helmet());
  app.use(cors());
  app.use(express.json({ limit: "256kb" }));
  app.use(httpLogger(SERVICE_NAME));

  app.get("/health/live", (_req, res) => res.json({ status: "ok", service: SERVICE_NAME }));
  app.get("/health/ready", (_req, res) => res.json({ status: "ready", service: SERVICE_NAME }));

  app.use("/v1/users", usersRouter);
  app.use("/v1/internal", internalRouter);

  app.use((_req, res) =>
    res.status(404).json({ success: false, error: { code: "NOT_FOUND", message: "Not found" } }),
  );
  app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    log.error({ err }, "unhandled error");
    res.status(500).json({ success: false, error: { code: "INTERNAL_ERROR", message: "Internal error" } });
  });
  return app;
}

const isMain =
  process.argv[1] && import.meta.url === new URL("file://" + process.argv[1]).href;

if (isMain) {
  connectDb()
    .then(() => {
      const server = createApp().listen(env.port, () =>
        log.info({ port: env.port }, "user-service listening"),
      );
      const shutdown = async () => {
        server.close();
        await disconnectDb();
        process.exit(0);
      };
      process.on("SIGTERM", shutdown);
      process.on("SIGINT", shutdown);
    })
    .catch((err) => {
      log.error({ err }, "failed to start");
      process.exit(1);
    });
}
