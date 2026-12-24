import { spawn } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { once } from "node:events";
import { startDatabase } from "./database.mjs";
const testing = process.argv[2] === "test";
const isolated = testing || process.argv[2] === "ui-test";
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

if (!isolated && existsSync(".env.local")) process.loadEnvFile(".env.local");
const mode = isolated ? "embedded" : (process.env.DATABASE_MODE ?? "embedded");
if (!["embedded", "external"].includes(mode))
  throw Error("Expected DATABASE_MODE=embedded or external.");
if (
  mode === "external" &&
  !/^postgres(ql)?:\/\//.test(process.env.DATABASE_URL ?? "")
)
  throw Error(
    "External mode requires a PostgreSQL DATABASE_URL in .env.local.",
  );
process.env.DATABASE_MODE = mode;
const local = mode === "embedded" ? await startDatabase(isolated) : null;
if (local) process.env.DATABASE_URL = local.url;
try {
  await run("prisma", "generate", "--no-hints");
  if (local) await run("prisma", "migrate", "deploy");
  if (testing) await run("vitest", "run", ...process.argv.slice(3));
  else {
    if (local) {
      await run("tsx", "prisma/seed.ts");
      console.log(
        "Seats · PostgreSQL 17 · Open /database to explore tables and relationships.",
      );
    }
    await run("next", "dev", "--webpack", "-H", "127.0.0.1");
  }
} finally {
  await local?.stop();
}
