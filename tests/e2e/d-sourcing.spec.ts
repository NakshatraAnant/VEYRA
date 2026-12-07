import { expect, test } from "@playwright/test";
import { adminLogin, dismissCookies, fill, uid, go } from "./helpers";

test("Journey D — sourcing request → admin adds options and quotation", async ({ page, browser }) => {
  await go(page, "/sourcing");
  await dismissCookies(page);
  await fill(page, { gemstone: "Emerald", shape: "Emerald cut", caratMin: "2", caratMax: "3", budgetMin: "300000", budgetMax: "600000", notes: "Minor oil acceptable; independent report preferred.", name: "Sourcing Client", email: `src-${uid()}@example.test`, phone: "9876543210" });
  await page.getByTestId("sourcing-submit").click();
  await expect(page.getByTestId("enquiry-success")).toBeVisible({ timeout: 20000 });
  const ref = (await page.getByTestId("enquiry-ref").innerText()).trim();
  expect(ref).toMatch(/^SRC-/);

  const ctx = await browser.newContext(); const admin = await ctx.newPage();
  await adminLogin(admin);
  await go(admin, `/admin/enquiries?q=${ref}`);
  await admin.getByRole("link", { name: ref }).click();
  await admin.waitForURL(/\/admin\/enquiries\/sourcing\//,{ timeout: 30000 }); await admin.waitForLoadState("networkidle");
  const opt = admin.getByTestId("sourcing-option");
  await opt.locator('[name="description"]').fill("2.41 ct emerald-cut emerald, minor oil (seller disclosure)");
  await opt.locator('[name="costPrice"]').fill("280000");
  await opt.locator('[name="proposedPrice"]').fill("420000");
  await opt.locator('[name="markProposed"]').check();
  await admin.getByTestId("sourcing-option-submit").click();
  await expect(admin.getByRole("cell", { name: /2.41 ct emerald-cut/ })).toBeVisible({ timeout: 15000 });
  await admin.reload(); await admin.waitForLoadState("networkidle");
  await expect(admin.getByText("33%")).toBeVisible(); // margin column visible to Super Admin
  await expect(admin.getByText("Options Proposed").first()).toBeVisible();
  await ctx.close();
});
