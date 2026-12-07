// Local development PostgreSQL (real PostgreSQL binaries via the embedded-postgres package).
// Production should use a managed PostgreSQL (e.g. Supabase) via DATABASE_URL.
import EmbeddedPostgres from "embedded-postgres";
import { existsSync } from "node:fs";
import path from "node:path";

const dataDir = path.resolve(".data/pg");
const port = Number(process.env.LOCAL_PG_PORT || 5433);
const pg = new EmbeddedPostgres({
  databaseDir: dataDir,
  user: "veyra",
  password: "veyra_local_dev",
  port,
  persistent: true,
  initdbFlags: ["--encoding=UTF8", "--locale=C"],
});

const fresh = !existsSync(path.join(dataDir, "PG_VERSION"));
if (fresh) await pg.initialise();
await pg.start();
if (fresh) {
  try { await pg.createDatabase("veyra"); } catch (e) { console.warn(String(e)); }
}
console.log(`[veyra-db] PostgreSQL running on 127.0.0.1:${port} (data: ${dataDir})`);
const stop = async () => { await pg.stop(); process.exit(0); };
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
setInterval(() => {}, 1 << 30);
