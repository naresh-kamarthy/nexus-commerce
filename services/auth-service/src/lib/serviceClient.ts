import { env } from "../env.js";

/** Minimal internal service client — Phase 3 uses shared-secret header.
 *  Phase 8 upgrades to signed service JWTs. */
export async function callUserService(path: string, body: unknown): Promise<Response> {
  return fetch(`${env.userServiceUrl}${path}`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-internal-secret": env.internalSecret,
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(10_000),
  });
}
