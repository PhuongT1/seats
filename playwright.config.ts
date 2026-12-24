import { defineConfig } from "@playwright/test";
const port = 39625;
const baseURL = "http://127.0.0.1:" + port;
export default defineConfig({
  testDir: "./tests",
  testMatch: "**/ui/**/*.spec.ts",
  timeout: 45000,
  workers: 1,
  expect: { timeout: 8000 },
  reporter: "list",
  use: {
    baseURL,
    channel: process.env.SEATS_BROWSER,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    timezoneId: "Asia/Ho_Chi_Minh",
  },
  projects: [
    { name: "desktop", use: { viewport: { width: 1440, height: 950 } } },
    { name: "mobile", use: { viewport: { width: 375, height: 812 } } },
  ],
  webServer: {
    command: "node scripts/local.mjs ui-test",
    url: baseURL,
    env: { PORT: String(port) },
    reuseExistingServer: false,
    timeout: 120000,
    gracefulShutdown: { signal: "SIGTERM", timeout: 10000 },
  },
});
