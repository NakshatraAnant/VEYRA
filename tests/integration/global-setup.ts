import { execSync } from "node:child_process";
import { config as loadEnv } from "dotenv";

export default function setup() {
  loadEnv({ quiet: true });
  const url = (process.env.DATABASE_URL ?? "").replace(/\/veyra(\?|$)/, "/veyra_test$1");
  if (!url.includes("veyra_test")) throw new Error("Refusing to run integration tests without a dedicated veyra_test database");
  // Creates the database if needed and applies all migrations.
  execSync("npx prisma migrate deploy", { env: { ...process.env, DATABASE_URL: url }, stdio: "pipe" });
}
