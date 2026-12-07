import { expect, test } from "@playwright/test";
import { dismissCookies, go, registerCustomer, uid } from "./helpers";

test("quick view previews a product from the category grid", async ({ page }) => {
  await go(page, "/jewellery/rings");
  await dismissCookies(page);
  const card = page.getByTestId("product-card").first();
  const name = (await card.locator("h3").innerText()).trim();
  await card.hover();
  await card.getByTestId("quick-view").click();
  const dialog = page.getByTestId("quick-view-dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("heading", { name })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
});

test("account documents & service page explains eligibility before any purchase", async ({ page }) => {
  await registerCustomer(page, `docs-${uid()}@example.test`);
  await go(page, "/account/documents");
  await expect(page.getByRole("heading", { name: "Documents & service" })).toBeVisible();
  await expect(page.getByText("Service requests are available once a piece has been delivered.")).toBeVisible();
});

test("product feed is valid XML and excludes demonstration products by default", async ({ request }) => {
  const res = await request.get("/api/feeds/products");
  expect(res.status()).toBe(200);
  expect(res.headers()["content-type"]).toContain("application/xml");
  const xml = await res.text();
  expect(xml).toContain('<rss version="2.0"');
  expect(xml).not.toContain("[DEMO]");
  const demo = await (await request.get("/api/feeds/products?demo=1")).text();
  expect(demo).toContain("[DEMO]");
});

test("security headers are sent", async ({ request }) => {
  const res = await request.get("/");
  const h = res.headers();
  expect(h["content-security-policy"]).toContain("frame-ancestors 'self'");
  expect(h["content-security-policy"]).toContain("object-src 'none'");
  expect(h["x-content-type-options"]).toBe("nosniff");
});
