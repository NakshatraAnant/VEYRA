import { expect, test } from "@playwright/test";
import { adminLogin, dismissCookies, fill, registerCustomer, uid, go } from "./helpers";

test("Journey E — trade application → approval → trade pricing for the customer", async ({ page, browser }) => {
  const email = `trade-${uid()}@example.test`;
  await registerCustomer(page, email, "Trade Buyer");
  await go(page, "/trade");
  await dismissCookies(page);
  await fill(page, { companyName: `Atelier ${uid()}`, businessType: "Jewellery designer", contactName: "Trade Buyer", email, phone: "9876543210", gstin: "27AAPFU0939F1ZV", requirements: "Matched sapphire pairs for a capsule collection." });
  await page.getByTestId("trade-submit").click();
  await expect(page.getByTestId("enquiry-success")).toBeVisible({ timeout: 20000 });

  const ctx = await browser.newContext(); const admin = await ctx.newPage();
  await adminLogin(admin);
  await go(admin, "/admin/trade");
  const app = admin.getByTestId("trade-application").filter({ hasText: email });
  await app.locator('[name="discountPercent"]').fill("12");
  await app.locator('[name="verifiedBusiness"]').check();
  await app.getByTestId("trade-decision-submit").click();
  // The decision form is removed once decided; the application now shows as Approved.
  await expect(admin.getByTestId("trade-application").filter({ hasText: email }).getByText("Approved", { exact: true })).toBeVisible({ timeout: 15000 });
  await ctx.close();

  await go(page, "/account/trade");
  await expect(page.getByTestId("trade-dashboard")).toContainText("12%");
  await go(page, "/product/fine-cable-chain-45-cm-0002");
  await page.getByTestId("add-to-bag").click();
  await go(page, "/cart");
  await expect(page.getByText(/Trade pricing \(12%/)).toBeVisible();
});
