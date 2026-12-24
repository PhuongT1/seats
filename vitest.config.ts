import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";
export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: {
    include: ["tests/*/{unit,integration}/**/*.test.ts"],
    restoreMocks: true,
    // Integration files share one temporary database. Contention tests run concurrent writes explicitly.
    fileParallelism: false,
  },
});
