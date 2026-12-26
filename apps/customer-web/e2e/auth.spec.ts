import { expect, test } from "@playwright/test";

const API_BASE_URL =
  process.env.E2E_API_BASE_URL ?? process.env.VITE_API_BASE_URL ?? "http://localhost:4000";

test("protected routes redirect anonymous users to login", async ({ page }) => {
  await page.goto("/account");
  await expect(page).toHaveURL(/\/login/);
});

test("customer can register via API and sign in through the UI", async ({ page, request }) => {
  const email = `pw-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@test.dev`;
  const password = "PlaywrightPass123!";

  const register = await request.post(`${API_BASE_URL}/v1/auth/register`, {
    data: { email, password, role: "CUSTOMER", displayName: "Playwright User" },
  });
  expect(register.ok(), await register.text()).toBeTruthy();

  await page.goto("/login");
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.locator("form").getByRole("button", { name: /sign in/i }).click();

  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("button", { name: "Logout" })).toBeVisible();
});
