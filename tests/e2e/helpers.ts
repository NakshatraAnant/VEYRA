import { expect, type Page } from "@playwright/test";

export const ADMIN = { email: process.env.SEED_ADMIN_EMAIL || "admin@veyra.local", password: process.env.SEED_ADMIN_PASSWORD || "" };
export const STAFF_PASSWORD = process.env.SEED_STAFF_PASSWORD || "";
/** Navigate and wait until the page has hydrated (network idle), so client handlers are attached. */
export async function go(page: Page, url: string) {
  await page.goto(url);
  await page.waitForLoadState("networkidle").catch(() => {});
}

export const uid = () => `${Date.now().toString(36)}${Math.floor(Math.random() * 1e4)}`;

export async function dismissCookies(page: Page) {
  const banner = page.getByTestId("cookie-consent");
  if (await banner.isVisible().catch(() => false)) await banner.getByRole("button", { name: "Essential only" }).click();
}

export async function adminLogin(page: Page, email = ADMIN.email, password = ADMIN.password) {
  if (!password) throw new Error("Set SEED_ADMIN_PASSWORD in .env to run admin e2e tests");
  await go(page, "/admin/login");
  await page.locator('[name="email"]').fill(email);
  await page.locator('[name="password"]').fill(password);
  await page.getByTestId("login-submit").click();
  await page.waitForURL(/\/admin(\?|$)/);
}

export async function registerCustomer(page: Page, email: string, name = "E2E Client") {
  await go(page, "/account/register");
  await dismissCookies(page);
  await page.locator('[name="name"]').fill(name);
  await page.locator('[name="email"]').fill(email);
  await page.locator('[name="password"]').fill(`Pw-${uid()}-Secure!`);
  await page.getByTestId("register-submit").click();
  await page.waitForURL(/\/account(\?|$|\/)/);
  await expect(page.getByRole("heading", { name: /Welcome/ })).toBeVisible();
}

export async function fill(page: Page, values: Record<string, string>) {
  for (const [name, value] of Object.entries(values)) {
    const el = page.locator(`[name="${name}"]`).first();
    const tag = await el.evaluate((e) => e.tagName);
    if (tag === "SELECT") await el.selectOption(value); else await el.fill(value);
  }
}
