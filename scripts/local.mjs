import { spawn } from "node:child_process";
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

const testing = process.argv[2] === "test";
async function run(command, ...args) {
  const child = spawn(command, args, {
    stdio: "inherit",
    shell: process.platform === "win32",
  });
  const stop = () => child.kill("SIGTERM");
  process.once("SIGTERM", stop);
  process.once("SIGINT", stop);
  const [code, signal] = await once(child, "exit");
  process.off("SIGTERM", stop);
  process.off("SIGINT", stop);
  if (code !== 0 && !signal)
    throw Error(command + " failed with exit code " + code);
}
// A checkout may be fresh or have node_modules from a previous revision.
function needsInstall() {
  const lock = JSON.parse(readFileSync("package-lock.json", "utf8"));
  const root = lock.packages[""];
  return Object.keys({ ...root.dependencies, ...root.devDependencies }).some(
    (name) => {
      const path = "node_modules/" + name;
      const manifest = path + "/package.json";
      return (
        !existsSync(manifest) ||
        JSON.parse(readFileSync(manifest, "utf8")).version !==
          lock.packages[path].version
      );
    },
  );
}
if (needsInstall()) {
  console.log("Preparing Seats dependencies from package-lock.json…");
  await run("npm", "ci", "--include=dev", "--no-audit", "--no-fund");
}
console.log("Starting private PostgreSQL…");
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
process.env.DATABASE_URL = `postgresql://postgres:${password}@127.0.0.1:${port}/postgres`;
if (!existsSync(resolve(databaseDir, "PG_VERSION"))) await pg.initialise();
await pg.start();
try {
  await run("prisma", "generate", "--no-hints");
  await run("prisma", "migrate", "deploy");
  if (testing) await run("vitest", "run");
  else {
    await run("tsx", "prisma/seed.ts");
    await run("next", "dev", "--webpack", "-H", "127.0.0.1");
  }
} finally {
  await pg.stop();
  if (testing && !existsSync(databaseDir)) rmdirSync(directory);
}
