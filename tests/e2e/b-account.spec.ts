import { expect, test } from "@playwright/test";
import { dismissCookies, registerCustomer, uid, go } from "./helpers";

test("Journey B — register, wishlist, address, sign out, protected routes", async ({ page }) => {
  const email = `client-${uid()}@example.test`;
  await registerCustomer(page, email);

  await go(page, "/product/mer-aquamarine-drop-earrings-0003");
  await page.getByRole("button", { name: /wishlist/i }).first().click();
  await go(page, "/wishlist");
  await expect(page.getByTestId("wishlist-grid").getByTestId("product-card")).toHaveCount(1);

  await go(page, "/account/addresses");
  await page.locator('[name="fullName"]').fill("E2E Client");
  await page.locator('[name="phone"]').fill("9876543210");
  await page.locator('[name="line1"]').fill("44 Gem Street");
  await page.locator('[name="city"]').fill("Jaipur");
  await page.locator('[name="state"]').fill("Rajasthan");
  await page.locator('[name="postalCode"]').fill("302001");
  await page.getByRole("button", { name: "Save address" }).click();
  await expect(page.getByText("44 Gem Street")).toBeVisible();

  await go(page, "/account");
  await page.getByTestId("logout").click();
  await go(page, "/account/orders");
  await expect(page).toHaveURL(/\/account\/login/);
  await go(page, "/admin");
  await expect(page).toHaveURL(/\/admin\/login/);
});

test("customers cannot sign in to admin", async ({ page }) => {
  const email = `nostaff-${uid()}@example.test`;
  await registerCustomer(page, email);
  await go(page, "/admin");
  await expect(page).toHaveURL(/\/admin\/login/);
  await dismissCookies(page);
});
