import pino from "pino";
import type { LoggerOptions } from "pino";
import { pinoHttp } from "pino-http";
import { randomUUID } from "node:crypto";

/**
 * Centralized structured logging (§15, §18).
 * - JSON output, correlation-id propagation
 * - PII/secret redaction — never log tokens, passwords, PAN, full emails
 */

const REDACT_PATHS = [
  "req.headers.authorization",
  "req.headers.cookie",
  "*.password",
  "*.token",
  "*.refreshToken",
  "*.accessToken",
  "*.cardNumber",
  "*.cvv",
  "*.email", // partial masking handled by serializers below
];

export function createLogger(service: string, options: LoggerOptions = {}) {
  return pino(
    {
      name: service,
      level: process.env.LOG_LEVEL ?? "info",
      base: { service },
      redact: { paths: REDACT_PATHS, censor: "[redacted]" },
      serializers: {
        err: pino.stdSerializers.err,
        req: (req) => ({
          id: req.id,
          method: req.method,
          url: req.url,
          correlationId: req.headers?.["x-correlation-id"],
        }),
        res: pino.stdSerializers.res,
      },
      ...options,
    },
    pino.destination({ sync: false }),
  );
}

export type Logger = ReturnType<typeof createLogger>;

/** Express middleware: assigns/propagates x-correlation-id and logs requests. */
export function httpLogger(service: string) {
  return pinoHttp({
    logger: createLogger(service),
    genReqId: (req, res) => {
      const incoming = req.headers["x-correlation-id"];
      const id = typeof incoming === "string" && incoming ? incoming : randomUUID();
      res.setHeader("x-correlation-id", id);
      return id;
    },
    customLogLevel: (_req, res, err) => {
      if (err || res.statusCode >= 500) return "error";
      if (res.statusCode >= 400) return "warn";
      return "info";
    },
    serializers: {
      req: (req) => ({
        id: req.id,
        method: req.method,
        url: req.url,
      }),
      res: (res) => ({ statusCode: res.statusCode }),
    },
  });
}
