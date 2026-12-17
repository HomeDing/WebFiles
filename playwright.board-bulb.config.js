import { defineConfig } from '@playwright/test';

const port = process.env.BOARD_TEST_PORT || '3123';
const baseURL = `http://localhost:${port}`;

export default defineConfig({
  testDir: './test',
  testMatch: 'board-bulb.spec.js',
  workers: 1,
  use: {
    baseURL,
    browserName: 'chromium',
    channel: 'msedge',
    trace: 'retain-on-failure',
  },
  webServer: {
    command: `node.exe .\\app.js --case=bulb --port=${port}`,
    url: `${baseURL}/api/state`,
    reuseExistingServer: false,
    timeout: 30000,
  },
});
