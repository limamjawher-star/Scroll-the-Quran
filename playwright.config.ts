import { defineConfig } from '@playwright/test';
import { resolveNextDistDir } from './lib/build/next-dist-dir.mjs';

function resolvePort(raw: string | undefined): number {
  if (!raw) return 3000;
  const parsed = Number(raw);
  if (!Number.isInteger(parsed) || parsed < 1024 || parsed > 65535) {
    throw new Error(`Invalid AYATI_E2E_PORT: ${raw}`);
  }
  return parsed;
}

function resolveBaseUrl(raw: string | undefined, fallbackPort: number): string {
  if (!raw) return `http://127.0.0.1:${fallbackPort}`;
  const url = new URL(raw);
  if (
    url.protocol !== 'http:' ||
    (url.hostname !== '127.0.0.1' && url.hostname !== 'localhost')
  ) {
    throw new Error(`AYATI_E2E_BASE_URL must target local 127.0.0.1 or localhost: ${raw}`);
  }
  return url.origin;
}

const port = resolvePort(process.env.AYATI_E2E_PORT);
const baseURL = resolveBaseUrl(process.env.AYATI_E2E_BASE_URL, port);
const useExternalServer = process.env.AYATI_E2E_EXTERNAL === 'true';
const executablePath = process.env.AYATI_E2E_EXECUTABLE_PATH;
const distDir = resolveNextDistDir(process.env.AYATI_NEXT_DIST_DIR);
const startCommand =
  distDir !== '.next'
    ? `npm run start:isolated -- --hostname 127.0.0.1 --port ${port}`
    : `npm run start -- --hostname 127.0.0.1 --port ${port}`;

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 45000,
  expect: { timeout: 15000 },
  workers: 1,
  use: {
    baseURL,
    browserName: 'chromium',
    trace: 'retain-on-failure',
    ...(executablePath ? { launchOptions: { executablePath } } : {}),
  },
  ...(useExternalServer
    ? {}
    : {
        webServer: {
          command: startCommand,
          url: baseURL,
          reuseExistingServer: false,
          timeout: 90000,
        },
      }),
});
