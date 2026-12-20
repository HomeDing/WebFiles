import { defineConfig } from '@playwright/test';

const port = process.env.BOARD_TEST_PORT || '3123';
const baseURL = `http://localhost:${port}`;

export default defineConfig({
  testDir: './test',
  testMatch: 'board-display.spec.js',
  workers: 1,
  use: {
    baseURL,
    browserName: 'chromium',
    channel: 'msedge',
    trace: 'retain-on-failure',
  },
});
