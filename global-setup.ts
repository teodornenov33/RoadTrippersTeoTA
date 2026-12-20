const supportedEnvironments = ['test', 'stage', 'prod'] as const;
type TestEnvironment = (typeof supportedEnvironments)[number];

function validateTarget(
  name: 'BASE_URL' | 'PLANNER_URL',
  value: string | undefined,
  environment: TestEnvironment,
): URL {
  const suffix = environment.toUpperCase();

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

  return parsed;
}

/**
 * Validates the selected environment once before the test workers start.
 * The resolved URLs are exposed to test workers through process.env.
 */
export default async function globalSetup(): Promise<void> {
  const environmentName = (process.env.TEST_ENV ?? 'test').toLowerCase();

  if (!supportedEnvironments.includes(environmentName as TestEnvironment)) {
    throw new Error(
      `Unsupported TEST_ENV="${environmentName}". Choose one of: ${supportedEnvironments.join(', ')}.`,
    );
  }

  const environment = environmentName as TestEnvironment;
  const suffix = environment.toUpperCase();

  const baseURL = validateTarget(
    'BASE_URL',
    process.env[`BASE_URL_${suffix}`],
    environment,
  );
  const plannerURL = validateTarget(
    'PLANNER_URL',
    process.env[`PLANNER_URL_${suffix}`],
    environment,
  );

  process.env.BASE_URL = baseURL.toString();
  process.env.PLANNER_URL = plannerURL.toString();

  console.log(`[Playwright] Environment: ${environment}`);
  console.log(`[Playwright] Website: ${baseURL.origin}`);
  console.log(`[Playwright] Planner: ${plannerURL.origin}`);
}
