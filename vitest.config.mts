import { defineConfig } from "vitest/config";
import path from "node:path";
import { fileURLToPath } from "node:url";
const __dirname = path.dirname(fileURLToPath(import.meta.url));
import { config as loadEnv } from "dotenv";

loadEnv({ quiet: true });
// Integration tests run against a separate database on the same server, never the development data.
const testDb = (process.env.DATABASE_URL ?? "").replace(/\/veyra(\?|$)/, "/veyra_test$1");

export default defineConfig({
  resolve: { alias: { "@": path.resolve(__dirname, "src"), "server-only": path.resolve(__dirname, "tests/stubs/server-only.ts") } },
  test: {
    include: ["tests/unit/**/*.test.ts", "tests/integration/**/*.test.ts"],
    environment: "node",
    testTimeout: 30000,
    hookTimeout: 120000,
    fileParallelism: false,
    globalSetup: ["tests/integration/global-setup.ts"],
    env: { DATABASE_URL: testDb, APP_ENV: "test", PAYMENT_MODE: "demo", RAZORPAY_WEBHOOK_SECRET: "test_webhook_secret_only_for_tests", EMAIL_PROVIDER: "console" },
  },
});
