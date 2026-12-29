import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./tests",
  testMatch: "**/*.e2e.js",
  workers: 1,
  timeout: 15000,
  use: {
    baseURL: "http://127.0.0.1:3276",
    browserName: "chromium",
    launchOptions: { executablePath: process.env.CHROMIUM_PATH },
  },
  webServer: {
    command: "node index.js",
    env: { PORT: "3276" },
    url: "http://127.0.0.1:3276/health",
    timeout: 10000,
  },
});
