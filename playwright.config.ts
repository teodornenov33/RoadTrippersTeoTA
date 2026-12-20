import dotenv from 'dotenv';
import { defineConfig, devices } from '@playwright/test';

// Load the local .env file first. Shell variables take precedence over .env.
dotenv.config();

const environment = (process.env.TEST_ENV ?? 'test').toLowerCase();
const environmentSuffix = environment.toUpperCase();
const baseURL = process.env[`BASE_URL_${environmentSuffix}`];

export default defineConfig({
  testDir: './tests/trip-planning',
  testMatch: '**/*.spec.ts',
  globalSetup: './global-setup.ts',
  fullyParallel: false,
  forbidOnly: true,
  retries: 1,
  workers: 1,
  timeout: 90_000,
  expect: {
    timeout: 10_000,
  },
  reporter: [['list'], ['html', { open: 'never' }]],
  outputDir: `./test-results/${environment}`,
  metadata: {
    environment,
  },
  use: {
    baseURL,
    testIdAttribute: 'data-test-id',
    actionTimeout: 10_000,
    navigationTimeout: 15_000,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    ignoreHTTPSErrors: false,
    // Keep Service Workers enabled: the existing context-level API mocks work
    // with them allowed, and the test should exercise the normal browser setup.
    serviceWorkers: 'allow',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
  ],
});
