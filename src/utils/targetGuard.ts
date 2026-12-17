/**
 * Prevent accidental automated access to Roadtrippers production services.
 * Set ALLOW_PRODUCTION_AUTOMATION=true only when Roadpass has explicitly
 * authorized the test activity.
 */
export function assertAuthorizedTarget(target: string): URL {
  let parsed: URL;

  try {
    parsed = new URL(target);
  } catch {
    throw new Error(`Invalid test target URL: ${target}`);
  }

  if (!['http:', 'https:'].includes(parsed.protocol)) {
    throw new Error(`Unsupported test target protocol: ${parsed.protocol}`);
  }

  const hostname = parsed.hostname.toLowerCase();
  const isRoadtrippersProduction =
    hostname === 'roadtrippers.com' || hostname.endsWith('.roadtrippers.com');

  if (
    isRoadtrippersProduction &&
    process.env.ALLOW_PRODUCTION_AUTOMATION !== 'true'
  ) {
    throw new Error(
      [
        `Refusing to automate the Roadtrippers production domain (${hostname}).`,
        'Use an approved staging/test environment, or set',
        'ALLOW_PRODUCTION_AUTOMATION=true only if you have explicit authorization.',
      ].join(' '),
    );
  }

  return parsed;
}
