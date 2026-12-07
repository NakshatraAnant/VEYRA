import { expect, test } from "@playwright/test";
import { adminLogin, dismissCookies, go } from "./helpers";

const PAGES = ["/", "/jewellery/rings", "/product/solene-solitaire-engagement-ring-0001", "/gemstones/explorer", "/bespoke", "/cart", "/journal"];

for (const url of PAGES) {
  test(`mobile layout has no horizontal overflow: ${url}`, async ({ page }) => {
    await go(page, url);
    await dismissCookies(page);
    await expect(page.locator("main, h1").first()).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(1);
  });
}

test("mobile filters open as a bottom sheet and the sticky add-to-bag shows", async ({ page }) => {
  await go(page, "/jewellery/rings");
  await dismissCookies(page);
  await page.getByTestId("open-filters").click();
  await expect(page.getByRole("dialog").filter({ visible: true }).first()).toBeVisible();
  await go(page, "/product/soleil-citrine-earrings-0005");
  await page.mouse.wheel(0, 1500);
  await expect(page.getByRole("button", { name: /Add to Bag/ }).last()).toBeVisible();
});

test("admin dashboard fits small screens (tables scroll inside their containers)", async ({ page }) => {
  await adminLogin(page);
  for (const url of ["/admin", "/admin/orders", "/admin/inventory"]) {
    await go(page, url);
    await expect(page.locator("main h1").first()).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, url).toBeLessThanOrEqual(1);
  }
});

test("checkout form is usable on touch screens", async ({ page }) => {
  await go(page, "/product/fine-cable-chain-45-cm-0002");
  await dismissCookies(page);
  await page.getByTestId("add-to-bag").first().click();
  await expect(page.getByTestId("bag-count").first()).toBeVisible({ timeout: 15000 });
  await go(page, "/checkout");
  await expect(page.locator('[name="email"]')).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(1);
});
