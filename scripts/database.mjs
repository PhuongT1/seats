import { randomBytes } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
  mkdtempSync,
  rmdirSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { createServer } from "node:net";
import { once } from "node:events";

export async function startDatabase(testing) {
  const { default: Postgres } = await import("embedded-postgres");
  const directory = testing
    ? mkdtempSync(resolve(tmpdir(), "seats-"))
    : resolve("data", "local");
  mkdirSync(directory, { recursive: true });
  const databaseDir = resolve(directory, "pg17");
  const secret = resolve(directory, "key");
  if (!testing && !existsSync(secret))
    writeFileSync(secret, randomBytes(24).toString("hex"), { mode: 0o600 });
  const password = testing
    ? randomBytes(24).toString("hex")
    : readFileSync(secret, "utf8");
  const probe = createServer().listen(0, "127.0.0.1");
  await once(probe, "listening");
  const { port } = probe.address();
  probe.close();
  const pg = new Postgres({
    databaseDir,
    port,
    user: "postgres",
    password,
    persistent: !testing,
    postgresFlags: ["-h", "127.0.0.1"],
    onLog: () => {},
  });
  if (!existsSync(resolve(databaseDir, "PG_VERSION"))) await pg.initialise();
  await pg.start();
  return {
    url: `postgresql://postgres:${password}@127.0.0.1:${port}/postgres`,
    async stop() {
      await pg.stop();
      if (testing && !existsSync(databaseDir)) rmdirSync(directory);
    },
  };
}
