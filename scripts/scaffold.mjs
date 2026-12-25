#!/usr/bin/env node
/**
 * scaffold.mjs — generates the §19 monorepo skeleton:
 *   services/*  — Express+TS service skeletons (health endpoints, env config)
 *   apps/*      — Vite+React+TS app shells
 * Idempotent: skips files that already exist unless --force.
 * Usage: node scripts/scaffold.mjs [--force]
 */
import { mkdirSync, writeFileSync, existsSync, readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const force = process.argv.includes("--force");

const SERVICES = [
  ["api-gateway", 4000],
  ["auth-service", 4101],
  ["user-service", 4102],
  ["seller-service", 4103],
  ["product-service", 4104],
  ["cart-service", 4105],
  ["inventory-service", 4106],
  ["order-service", 4107],
  ["payment-service", 4108],
  ["shipping-service", 4109],
  ["notification-service", 4110],
  ["search-service", 4111],
  ["recommendation-service", 4112],
  ["analytics-service", 4113],
  ["ai-assistant-service", 4114],
];

const APPS = [
  ["customer-web", 5173],
  ["seller-dashboard", 5174],
  ["admin-dashboard", 5175],
];

let created = 0;
let skipped = 0;

function emit(rel, content) {
  const p = join(root, rel);
  if (existsSync(p) && !force) {
    skipped++;
    return;
  }
  mkdirSync(dirname(p), { recursive: true });
  writeFileSync(p, content);
  created++;
}

const serviceTsconfig = `{
  "extends": "../../tsconfig.base.json",
  "compilerOptions": { "outDir": "dist", "rootDir": "src", "types": ["node"] },
  "include": ["src"]
}
`;

const serviceIndex = (name, port) => `import express from "express";
import cors from "cors";
import helmet from "helmet";
import { httpLogger, createLogger } from "@nexus/logger";

const SERVICE_NAME = "${name}";
const PORT = Number(process.env.PORT ?? ${port});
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
  createApp().listen(PORT, () => log.info({ port: PORT }, "${name} listening"));
}
`;

const servicePkg = (name) => `{
  "name": "@nexus/${name}",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "tsx watch src/index.ts",
    "build": "tsc -p tsconfig.json",
    "start": "node dist/index.js",
    "lint": "eslint src",
    "typecheck": "tsc -p tsconfig.json --noEmit",
    "test": "vitest run --passWithNoTests",
    "test:int": "vitest run --config vitest.int.config.ts --passWithNoTests",
    "docker:build": "docker build -f ../../infrastructure/docker/Dockerfile.service -t nexus/${name}:dev ../.."
  },
  "dependencies": {
    "@nexus/event-contracts": "workspace:*",
    "@nexus/logger": "workspace:*",
    "@nexus/shared-types": "workspace:*",
    "@nexus/validation": "workspace:*",
    "amqplib": "^0.10.4",
    "cors": "^2.8.5",
    "express": "^4.21.2",
    "helmet": "^8.0.0",
    "ioredis": "^5.4.1",
    "jsonwebtoken": "^9.0.2",
    "mongoose": "^8.9.0",
    "zod": "^3.23.8"
  },
  "devDependencies": {
    "@types/cors": "^2.8.17",
    "@types/express": "^4.17.21",
    "@types/jsonwebtoken": "^9.0.7",
    "@types/node": "^22.9.0",
    "tsx": "^4.19.2",
    "typescript": "^5.6.3",
    "vitest": "^2.1.8"
  }
}
`;

for (const [name, port] of SERVICES) {
  if (name === "api-gateway") continue; // written by hand below
  emit(`services/${name}/package.json`, servicePkg(name));
  emit(`services/${name}/tsconfig.json`, serviceTsconfig);
  emit(`services/${name}/src/index.ts`, serviceIndex(name, port));
  emit(`services/${name}/.env.example`, `PORT=${port}\nSERVICE_NAME=${name}\n`);
}

const appTsconfig = `{
  "extends": "../../tsconfig.base.json",
  "compilerOptions": {
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "jsx": "react-jsx",
    "noEmit": true,
    "types": ["vite/client"]
  },
  "include": ["src", "vite.config.ts"]
}
`;

const appPkg = (name) => `{
  "name": "@nexus/${name}",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc -p tsconfig.json && vite build",
    "preview": "vite preview",
    "lint": "eslint src",
    "typecheck": "tsc -p tsconfig.json",
    "test": "vitest run --passWithNoTests"
  },
  "dependencies": {
    "@nexus/shared-types": "workspace:*",
    "@tanstack/react-query": "^5.62.8",
    "react": "^19.0.0",
    "react-dom": "^19.0.0",
    "react-router-dom": "^7.1.1"
  },
  "devDependencies": {
    "@types/react": "^19.0.2",
    "@types/react-dom": "^19.0.2",
    "@vitejs/plugin-react": "^4.3.4",
    "typescript": "^5.6.3",
    "vite": "^6.0.5",
    "vitest": "^2.1.8"
  }
}
`;

const appVite = (port) => `import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: { port: ${port}, strictPort: true },
});
`;

const appIndexHtml = (name) => `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${name}</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
`;

const appMain = `import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import App from "./App";

const queryClient = new QueryClient();

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </QueryClientProvider>
  </React.StrictMode>,
);
`;

const appTsx = (name) => `export default function App() {
  return (
    <main style={{ fontFamily: "system-ui", padding: "2rem" }}>
      <h1>${name}</h1>
      <p>NexusCommerce — Phase 2 scaffold. Feature work begins in Phase 3.</p>
    </main>
  );
}
`;

for (const [name, port] of APPS) {
  emit(`apps/${name}/package.json`, appPkg(name));
  emit(`apps/${name}/tsconfig.json`, appTsconfig);
  emit(`apps/${name}/vite.config.ts`, appVite(port));
  emit(`apps/${name}/index.html`, appIndexHtml(name));
  emit(`apps/${name}/src/main.tsx`, appMain);
  emit(`apps/${name}/src/App.tsx`, appTsx(name));
}

console.log(`scaffold: ${created} files written, ${skipped} skipped (--force to overwrite)`);
