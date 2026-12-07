import { expect, test } from "@playwright/test";
import { adminLogin, dismissCookies, fill, uid, go } from "./helpers";

test("Journey C — bespoke request → admin workflow with approval gate → quotation", async ({ page, browser }) => {
  await go(page, "/bespoke");
  await dismissCookies(page);
  const email = `bespoke-${uid()}@example.test`;
  await fill(page, { category: "Engagement ring", metal: "Platinum", gemstone: "Oval sapphire", budgetMin: "200000", budgetMax: "400000", inspiration: "An oval blue sapphire with a slim platinum band and hidden halo.", name: "Bespoke Client", email, phone: "9876543210" });
  await page.getByTestId("bespoke-submit").click();
  await expect(page.getByTestId("enquiry-success")).toBeVisible({ timeout: 20000 });
  const ref = (await page.getByTestId("enquiry-ref").innerText()).trim();
  expect(ref).toMatch(/^BSP-/);

  const ctx = await browser.newContext(); const admin = await ctx.newPage();
  await adminLogin(admin);
  await go(admin, `/admin/enquiries?q=${ref}`);
  await admin.getByRole("link", { name: ref }).click();
  await admin.waitForURL(/\/admin\/enquiries\/bespoke\//,{ timeout: 30000 }); await admin.waitForLoadState("networkidle");
  await expect(admin.getByRole("heading", { name: ref })).toBeVisible({ timeout: 15000 });

  // Move to design — allowed before approval
  await admin.getByTestId("enquiry-update").locator('[name="status"]').selectOption("DESIGN_IN_PROGRESS");
  await admin.getByTestId("enquiry-update-submit").click();
  await expect(admin.getByRole("status").filter({ hasText: "Updated" })).toBeVisible();
  // Approval-gated statuses are not even offered yet
  await expect(admin.getByTestId("enquiry-update").locator('option[value="MANUFACTURING"]')).toHaveCount(0);

  // Quotation sent to customer
  await admin.getByTestId("quotation-form").locator('[name="title"]').fill("Platinum oval sapphire ring");
  await admin.getByTestId("quotation-form").locator('[name="amount"]').fill("325000");
  await admin.getByTestId("quotation-form").locator('[name="send"]').check();
  await admin.getByTestId("quotation-form-submit").click();
  await expect(admin.getByRole("status").filter({ hasText: /Quotation QUO-.* sent/ })).toBeVisible();

  // Record approval → approval-gated status becomes available
  await admin.getByTestId("record-approval").locator('[name="approvalNote"]').fill("Quotation accepted by email (E2E)");
  await admin.getByTestId("record-approval-submit").click();
  await expect(admin.getByText(/Recorded .* Quotation accepted by email/)).toBeVisible({ timeout: 15000 });
  await admin.reload(); await admin.waitForLoadState("networkidle");
  await admin.getByTestId("enquiry-update").locator('[name="status"]').selectOption("AWAITING_APPROVAL");
  await admin.getByTestId("enquiry-update-submit").click();
  await expect(admin.getByRole("status").filter({ hasText: "Updated" })).toBeVisible();
  await admin.reload(); await admin.waitForLoadState("networkidle");
  await expect(admin.getByTestId("enquiry-update").locator('option[value="APPROVED"]')).toHaveCount(1);
  await ctx.close();
});
