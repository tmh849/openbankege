import { defineConfig } from "@playwright/test";
const baseURL = "http://127.0.0.1:3100";
export default defineConfig({
  testDir: "./tests/e2e",
  webServer: {
    command: "npm run start -- -H 127.0.0.1 -p 3100",
    env: { APP_URL: baseURL },
    url: baseURL + "/api/health",
  },
  use: {
    baseURL, viewport: { width: 375, height: 812 },
    launchOptions: { executablePath: process.env.CHROMIUM_PATH },
  },
});
