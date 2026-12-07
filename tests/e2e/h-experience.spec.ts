import { expect, test, type Page } from "@playwright/test";
import { LESSONS } from "../../prisma/data/experience";
import { adminLogin, dismissCookies, go, STAFF_PASSWORD, uid } from "./helpers";

test("A · cinematic intro is skippable and sound is off by default", async ({ page }) => {
  await go(page, "/");
  const intro = page.getByTestId("cinematic-intro");
  if (await intro.isVisible().catch(() => false)) {
    await page.keyboard.press("Escape");
    await expect(intro).toBeHidden();
  }
  await expect(page.getByTestId("sound-toggle")).toHaveAttribute("aria-pressed", "false");
});

test.describe.serial("signed-in journeys", () => {
let page: Page;
// Uses the seeded demo customer: registration is rate limited per IP and the other suites already use that allowance.
test.beforeAll(async ({ browser }) => {
  if (!STAFF_PASSWORD) throw new Error("Set SEED_STAFF_PASSWORD in .env to run signed-in experience tests");
  page = await browser.newPage();
  await go(page, "/account/login");
  await dismissCookies(page);
  await page.locator('[name="email"]').fill("customer@veyra.local");
  await page.locator('[name="password"]').fill(STAFF_PASSWORD);
  await page.getByTestId("login-submit").click();
  await page.waitForURL((u) => u.pathname === "/account");
});
test.afterAll(async () => { await page.close(); });

test("B · universe discovery and an Academy lesson are recorded in VEYRA Life", async () => {
  await go(page, "/gemstones/universe?gem=emerald");
  await expect(page.getByTestId("universe-gem-name")).toHaveText(/Emerald/);
  await page.getByRole("button", { name: /Ruby/ }).first().click();
  await expect(page.getByTestId("universe-gem-name")).toHaveText(/Ruby/);

  const lesson = LESSONS[0];
  await go(page, `/academy/${lesson.slug}`);
  const quiz = page.getByTestId("lesson-quiz");
  for (const [i, q] of lesson.questions.entries()) await quiz.locator(`input[name="q${i}"]`).nth(q.answer).check();
  await quiz.getByRole("button", { name: "Check my answers" }).click();
  await expect(page.getByTestId("quiz-result")).toContainText("lesson complete");

  await go(page, "/account/life");
  await expect(page.getByTestId("life-tier")).toContainText(/Discover|Privé|Maison/);
  await expect(page.getByTestId("life-xp")).not.toHaveText(/^0\b/);
});

test("C · atelier offers only manufacturable designs and saves a version for quotation", async () => {
  await go(page, "/atelier");
  await page.getByTestId("opt-stone-opal").click();
  await expect(page.getByTestId("atelier-notice")).toBeVisible();
  await expect(page.getByTestId("atelier-summary")).toContainText(/cabochon opal/i);
  // Round is not offered as-is for opal: choosing it would also change the stone.
  await expect(page.getByTestId("opt-shape-ROUND")).toHaveAttribute("title", /Also adjusts other choices/);
  await page.getByTestId("atelier-save").click();
  await expect(page.getByTestId("atelier-saved")).toContainText(/version \d+/);
  await go(page, "/account/designs");
  const before = await page.getByText(/Quotation BSP-/).count();
  await page.getByTestId("design-quote").first().click();
  await expect(page.getByRole("status").filter({ hasText: /Reference BSP-\d{4}-\d{5}/ })).toBeVisible();
  await page.reload();
  await expect(page.getByText(/Quotation BSP-/)).toHaveCount(before + 1);
});

test("D · compare two catalogue pieces side by side", async ({ page }) => {
  await go(page, "/jewellery/rings");
  await dismissCookies(page);
  const hrefs = await page.getByTestId("product-card").locator("a[href^='/product/']").evaluateAll((as) => [...new Set(as.map((a) => a.getAttribute("href")!))].slice(0, 2));
  for (const h of hrefs) {
    await go(page, h);
    await page.getByTestId("compare-toggle").click();
    await expect(page.getByTestId("compare-toggle")).toHaveAttribute("aria-pressed", "true");
  }
  await go(page, "/compare");
  await expect(page.getByTestId("compare-table").locator("thead th")).toHaveCount(3);
});

test("E · discovery is labelled honestly and returns catalogue pieces", async ({ page }) => {
  await go(page, "/discover");
  await dismissCookies(page);
  const mode = await page.getByTestId("ai-mode").innerText();
  if (!process.env.ANTHROPIC_API_KEY) expect(mode).toMatch(/local/i);
  await page.getByTestId("discover-input").fill("emerald earrings under 5 lakh");
  await page.getByTestId("discover-submit").click();
  const results = page.getByTestId("discover-results");
  await expect(results).toBeVisible();
  await expect(results.getByTestId("product-card").first()).toBeVisible();
  await expect(page.getByTestId("tryon-status")).toContainText(/not available/i);
});

test("F · style board can be shared publicly and the event register flow works", async () => {
  await go(page, "/account/boards");
  const name = `Ideas ${uid()}`;
  await page.getByTestId("board-name").fill(name);
  await page.getByTestId("board-create").click();
  const board = page.getByTestId("board").filter({ hasText: name });
  await expect(board).toBeVisible();
  await board.getByRole("button", { name: "Share publicly" }).click();
  const link = board.getByTestId("board-share");
  await expect(link).toBeVisible();
  await go(page, (await link.getAttribute("href"))!);
  await expect(page.getByTestId("public-board-title")).toHaveText(name);

  await go(page, "/events");
  const open = page.getByTestId("event-row").filter({ hasText: /masterclass/i }).first();
  const reg = open.getByTestId("event-register");
  if (await reg.isVisible()) await reg.click();
  await expect(open.getByRole("button", { name: "Cancel registration" })).toBeVisible();
});

});

test("G · admin consoles for the experience platform load with live data", async ({ page }) => {
  await adminLogin(page);
  await go(page, "/admin/experience");
  await expect(page.getByTestId("admin-lessons").locator("details")).toHaveCount(LESSONS.length + 1);
  await expect(page.getByTestId("admin-atelier-count")).toContainText("combinations can be made");
  await go(page, "/admin/members");
  await expect(page.getByRole("heading", { name: "Members & invitations" })).toBeVisible();
  await go(page, "/admin/events");
  await expect(page.getByRole("heading", { name: "Events", exact: true })).toBeVisible();
  await go(page, "/admin/exhibitions");
  await expect(page.getByText(/\[DEMO\]/).first()).toBeVisible();
  await go(page, "/admin/media");
  await expect(page.getByTestId("media-table").locator("tbody tr").first()).toBeVisible();
  await go(page, "/admin/insights");
  await expect(page.getByTestId("ai-status")).toBeVisible();

  // Stories cannot be published without recorded consent.
  await go(page, "/admin/exhibitions");
  await page.getByText("New story").click();
  const form = page.getByTestId("story-new");
  await form.locator('[name="title"]').fill("Test story");
  await form.locator('[name="customerName"]').fill("A. Client");
  await form.locator('[name="body"]').fill("Draft text");
  await form.locator('[name="published"]').check();
  await form.getByTestId("story-new-submit").click();
  await expect(form.getByText(/written consent/)).toBeVisible();
});
