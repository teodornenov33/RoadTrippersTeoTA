import dotenv from 'dotenv';
import { defineConfig, devices } from '@playwright/test';

// Load the local .env file first. Shell variables take precedence over .env.
dotenv.config();

const supportedEnvironments = ['test', 'stage', 'prod'] as const;
type TestEnvironment = (typeof supportedEnvironments)[number];

const environmentName = (process.env.TEST_ENV ?? 'test').toLowerCase();
if (!supportedEnvironments.includes(environmentName as TestEnvironment)) {
  throw new Error(
    `Unsupported TEST_ENV="${environmentName}". Choose one of: ${supportedEnvironments.join(', ')}.`,
  );
}

const environment = environmentName as TestEnvironment;
const suffix = environment.toUpperCase();
const baseURL = process.env[`BASE_URL_${suffix}`];
const plannerURL = process.env[`PLANNER_URL_${suffix}`];

function validateTarget(name: string, value: string | undefined): string {
  if (!value) {
    throw new Error(
      `${name}_${suffix} is required. Copy .env.example to .env and configure the ${environment} environment URLs.`,
    );
  }

  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    throw new Error(`${name}_${suffix} is not a valid URL: ${value}`);
  }

  if (!['http:', 'https:'].includes(parsed.protocol)) {
    throw new Error(`${name}_${suffix} must use http or https: ${value}`);
  }

  return parsed.origin;
}

const validatedBaseOrigin = validateTarget('BASE_URL', baseURL);
const validatedPlannerOrigin = validateTarget('PLANNER_URL', plannerURL);

// Keep the selected values available to existing page objects and test steps.
process.env.BASE_URL = baseURL;
process.env.PLANNER_URL = plannerURL;

console.log(`[Playwright] Environment: ${environment}`);
console.log(`[Playwright] Website: ${validatedBaseOrigin}`);
console.log(`[Playwright] Planner: ${validatedPlannerOrigin}`);

export default defineConfig({
  testDir: './tests/trip-planning',
  testMatch: '**/*.spec.ts',
  fullyParallel: false,
  forbidOnly: true,
  retries: 0,
  workers: 1,
  timeout: 45_000,
  expect: {
    timeout: 10_000,
  },
  reporter: [['list'], ['html', { open: 'never' }]],
  outputDir: `./test-results/${environment}`,
  metadata: {
    environment,
    baseURL: validatedBaseOrigin,
    plannerURL: validatedPlannerOrigin,
  },
  use: {
    baseURL,
    testIdAttribute: 'data-test-id',
    actionTimeout: 10_000,
    navigationTimeout: 30_000,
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
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
  ],
});
