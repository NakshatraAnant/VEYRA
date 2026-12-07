import path from "node:path";
import { expect, test } from "@playwright/test";
import { adminLogin, uid, go } from "./helpers";

test("Journey F — admin creates a product, uploads an image, publishes, and it appears on the site", async ({ page }) => {
  await adminLogin(page);
  await go(page, "/admin/products/new");
  const id = uid().toUpperCase();
  const form = page.getByTestId("product-form");
  await form.locator('[name="name"]').fill(`E2E Ring ${id}`);
  await form.locator('[name="sku"]').fill(`VEY-E2E-${id}`);
  await form.locator('[name="slug"]').fill(`e2e-ring-${id.toLowerCase()}`);
  await form.locator('[name="categoryId"]').selectOption({ label: "Rings (jewellery)" });
  await form.locator('[name="shortDescription"]').fill("A test ring created by the end-to-end suite.");
  await form.locator('[name="price"]').fill("45000");
  await form.locator('[name="isDemo"]').check();
  await page.getByTestId("product-form-submit").click();
  await page.waitForURL(/\/admin\/products\/[a-z0-9]+\?created=1/);

  // Publishing without an image is blocked
  await page.getByTestId("publish-submit").click();
  await expect(page.getByText(/at least one image/)).toBeVisible();

  await page.getByTestId("media-upload").locator('[name="file"]').setInputFiles(path.join(__dirname, "fixtures", "ring.png"));
  await page.getByTestId("media-upload").locator('[name="alt"]').fill("E2E ring image");
  await page.getByTestId("media-upload-submit").click();
  await expect(page.getByText("Image uploaded")).toBeVisible();
  await page.reload(); await page.waitForLoadState("networkidle");
  await page.getByTestId("publish-submit").click();
  await expect(page.getByText(/Product published/)).toBeVisible();

  await go(page, `/product/e2e-ring-${id.toLowerCase()}`);
  await expect(page.getByTestId("product-title")).toHaveText(`E2E Ring ${id}`);
  await go(page, `/search?q=${id}`);
  await expect(page.getByTestId("product-card").first()).toBeVisible();
});

test("role boundaries — content manager cannot open orders", async ({ page }) => {
  await adminLogin(page, "content.manager@veyra.local", process.env.SEED_STAFF_PASSWORD || "");
  await go(page, "/admin/orders");
  await expect(page).toHaveURL(/denied=orders\.view/);
  await expect(page.getByText(/Access denied/)).toContainText("orders.view");
});
