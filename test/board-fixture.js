import { spawn } from 'node:child_process';
import path from 'node:path';
import { expect, test as base } from '@playwright/test';

async function waitForServer(baseURL, timeoutMs) {
  const deadline = Date.now() + timeoutMs;

  while (Date.now() < deadline) {
    try {
      const response = await fetch(`${baseURL}/api/state`);
      if (response.ok) {
        return;
      }
    } catch {
      // Server is still starting.
    }
    await new Promise(resolve => setTimeout(resolve, 100));
  }

  throw new Error(`Board server at ${baseURL} did not start within ${timeoutMs} ms`);
}

export const test = base.extend({
  boardServer: [async ({ baseURL }, use, testInfo) => {
    const match = path.basename(testInfo.file).match(/^board-(.+)\.spec\.js$/);
    if (!match) {
      throw new Error(`Cannot determine board case from test file: ${testInfo.file}`);
    }

    const port = process.env.BOARD_TEST_PORT || '3123';
    const server = spawn(
      'node.exe',
      ['.\\app.js', `--case=${match[1]}`, `--port=${port}`],
      { cwd: path.resolve(process.cwd()), stdio: 'pipe', windowsHide: true });

    try {
      await waitForServer(baseURL, 30000);
      await use();
    } finally {
      if (server.exitCode === null) {
        const exited = new Promise(resolve => server.once('exit', resolve));
        server.kill();
        await Promise.race([
          exited,
          new Promise(resolve => setTimeout(resolve, 5000)),
        ]);
      }
    }
  }, { auto: true }],
});

export { expect };
