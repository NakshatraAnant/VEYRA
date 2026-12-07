import { defineConfig, devices } from "@playwright/test";
import { config as loadEnv } from "dotenv";
loadEnv({ quiet: true });
// Optional: reuse an already-installed Chromium instead of downloading the bundled build.
const executablePath = process.env.PW_CHROMIUM_PATH || undefined;
export default defineConfig({
  testDir: "tests/e2e",
  timeout: 90_000,
  workers: 1,
  retries: 0,
  use: { baseURL: process.env.E2E_BASE_URL || "http://localhost:3000", trace: "retain-on-failure", launchOptions: { executablePath } },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], launchOptions: { executablePath } }, testIgnore: /responsive\.spec\.ts/ },
    { name: "mobile", use: { ...devices["Pixel 7"], launchOptions: { executablePath } }, testMatch: /responsive\.spec\.ts/ },
    { name: "tablet", use: { ...devices["Desktop Chrome"], viewport: { width: 768, height: 1024 }, isMobile: true, hasTouch: true, launchOptions: { executablePath } }, testMatch: /responsive\.spec\.ts/ },
  ],
});
