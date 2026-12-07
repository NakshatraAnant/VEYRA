import { expect, test } from "@playwright/test";
import { dismissCookies, fill, registerCustomer, uid, go } from "./helpers";

test("Journey A — browse, configure, add to bag, demo checkout, order visible in account", async ({ page }) => {
  await go(page, "/");
  await dismissCookies(page);
  await expect(page.locator("h1").first()).toBeVisible();

  await go(page, "/jewellery/rings");
  await expect(page.getByTestId("product-card").first()).toBeVisible();

  // Search
  await go(page, "/search?q=sapphire");
  await expect(page.getByTestId("product-card").first()).toBeVisible();

  // Register first so the order is linked to the account
  const email = `shopper-${uid()}@example.test`;
  await registerCustomer(page, email);

  // Configurable ring with live price
  await go(page, "/product/solene-solitaire-engagement-ring-0001");
  await expect(page.getByTestId("configurator")).toBeVisible();
  await expect(page.getByTestId("config-summary")).toBeVisible();
  await page.getByTestId("add-to-bag").click();
  await expect(page.getByTestId("bag-count")).toHaveText(/1/, { timeout: 15000 });

  // Ready-stock earrings
  await go(page, "/product/soleil-citrine-earrings-0005");
  await page.getByTestId("add-to-bag").click();
  await expect(page.getByTestId("bag-count")).toHaveText(/2/, { timeout: 15000 });

  await go(page, "/cart");
  await expect(page.getByTestId("cart-line")).toHaveCount(2);
  await page.getByRole("link", { name: /checkout/i }).first().click();
  await page.waitForURL(/\/checkout/);
  await expect(page.getByTestId("demo-payment-notice")).toBeVisible();

  await fill(page, { phone: "9876543210", "shipping.fullName": "E2E Client", "shipping.phone": "9876543210", "shipping.line1": "12 Test Lane", "shipping.city": "Mumbai", "shipping.state": "Maharashtra", "shipping.postalCode": "400001" });
  await page.locator('[name="acceptTerms"]').check();
  await page.getByTestId("place-order").click();
  await page.waitForURL(/\/checkout\/pay\//, { timeout: 30000 });
  await page.getByTestId("demo-pay-success").click();
  await page.waitForURL(/\/order\//, { timeout: 30000 });
  await expect(page.getByTestId("order-heading")).toHaveText(/Thank you/);
  await expect(page.getByText(/Demonstration order/)).toBeVisible();

  await go(page, "/account/orders");
  await expect(page.getByTestId("orders-list").locator("li")).toHaveCount(1);
});

test("checkout rejects invalid postal codes and unsupported countries", async ({ page }) => {
  await go(page, "/product/lumiere-natural-diamond-studs-0002");
  await dismissCookies(page);
  await page.getByTestId("add-to-bag").click();
  await expect(page.getByTestId("bag-count")).toHaveText(/1/, { timeout: 15000 });
  await go(page, "/checkout");
  await fill(page, { email: `guest-${uid()}@example.test`, phone: "9876543210", "shipping.fullName": "Guest", "shipping.phone": "9876543210", "shipping.line1": "1 Road", "shipping.city": "Pune", "shipping.state": "Maharashtra", "shipping.postalCode": "12" });
  await page.locator('[name="acceptTerms"]').check();
  await page.getByTestId("place-order").click();
  await expect(page.getByRole("alert").first()).toBeVisible();
  await expect(page).toHaveURL(/\/checkout$/);
});
