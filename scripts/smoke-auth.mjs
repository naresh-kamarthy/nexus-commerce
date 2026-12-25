// E2E auth smoke: register -> login -> refresh -> rotate -> reuse-detect -> me -> logout
const BASE = process.env.BASE_URL ?? "http://localhost:4100";
const EMAIL = `smoke-${Date.now()}@test.dev`;
const PASSWORD = "SmokeTest123!";

async function call(path, { method = "GET", body, token } = {}) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, json: await res.json().catch(() => null) };
}

const results = [];
const check = (name, ok, extra = "") => {
  results.push([name, ok]);
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${extra ? ` — ${extra}` : ""}`);
};

// 1. register
const reg = await call("/v1/auth/register", {
  method: "POST",
  body: { email: EMAIL, password: PASSWORD, role: "CUSTOMER", displayName: "Smoke" },
});
check("register", reg.status === 201 && reg.json?.success === true, `status=${reg.status}`);
const regRefresh = reg.json?.data?.refreshToken;
const regAccess = reg.json?.data?.accessToken;

// 2. duplicate register -> 409
const dup = await call("/v1/auth/register", {
  method: "POST",
  body: { email: EMAIL, password: PASSWORD, role: "CUSTOMER", displayName: "Smoke" },
});
check("duplicate register rejected", dup.status === 409, `status=${dup.status}`);

// 3. login
const login = await call("/v1/auth/login", {
  method: "POST",
  body: { email: EMAIL, password: PASSWORD },
});
check("login", login.status === 200 && login.json?.success === true, `status=${login.status}`);
const { accessToken, refreshToken } = login.json.data;

// 4. bad password -> 401 uniform error
const bad = await call("/v1/auth/login", {
  method: "POST",
  body: { email: EMAIL, password: "wrong-password" },
});
check("bad login rejected", bad.status === 401, `status=${bad.status}`);

// 5. refresh rotation
const ref1 = await call("/v1/auth/refresh", { method: "POST", body: { refreshToken } });
check("refresh rotates", ref1.status === 200 && ref1.json?.success === true, `status=${ref1.status}`);
const newAccess = ref1.json?.data?.accessToken;
const newRefresh = ref1.json?.data?.refreshToken;

// 6. reuse of old refresh token -> family revoked
const reuse = await call("/v1/auth/refresh", { method: "POST", body: { refreshToken } });
check("refresh reuse detected & family revoked", reuse.status === 401, `status=${reuse.status}`);
const newTokenDead = await call("/v1/auth/refresh", { method: "POST", body: { refreshToken: newRefresh } });
check("new token also revoked after reuse", newTokenDead.status === 401, `status=${newTokenDead.status}`);

// 7. /me with access token
const me = await call("/v1/auth/me", { token: accessToken });
check("GET /me", me.status === 200 && me.json?.data?.email === EMAIL, `status=${me.status}`);

// 8. /me without token -> 401
const meAnon = await call("/v1/auth/me");
check("GET /me unauthenticated rejected", meAnon.status === 401, `status=${meAnon.status}`);

// 9. logout
const out = await call("/v1/auth/logout", { method: "POST", body: { refreshToken: regRefresh }, token: regAccess });
check("logout", out.status === 200 && out.json?.success === true, `status=${out.status}`);
const afterLogout = await call("/v1/auth/refresh", { method: "POST", body: { refreshToken: regRefresh } });
check("refresh after logout rejected", afterLogout.status === 401, `status=${afterLogout.status}`);

const failed = results.filter(([, ok]) => !ok);
console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
process.exit(failed.length ? 1 : 0);
