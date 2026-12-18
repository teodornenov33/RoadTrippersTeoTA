import type { Page } from '@playwright/test';
import capturedTripDetails from '../test-data/responses/trip-details.json';

export interface TripDetailsMockDiagnostics {
  wasIntercepted(): boolean;
  interceptedUrl(): string | undefined;
}

/**
 * Mocks only GET /api/v2/trips/{tripId} using the successful response captured
 * from a manual Roadtrippers session. BrowserContext routing also covers the
 * planner popup opened from the homepage. All other requests continue normally.
 */
export async function mockTripDetailsApi(page: Page): Promise<TripDetailsMockDiagnostics> {
  const plannerOrigin = new URL(
    process.env.PLANNER_URL ?? page.url(),
  ).origin;

  let interceptedRequestUrl: string | undefined;

  await page.context().route((url) => {
    return (
      url.origin === plannerOrigin &&
      /^\/api\/v2\/trips\/\d+\/?$/.test(url.pathname)
    );
  }, async (route) => {
    const request = route.request();
    if (request.method() !== 'GET') {
      await route.continue();
      return;
    }

    const tripId = new URL(request.url()).pathname.match(
      /^\/api\/v2\/trips\/(\d+)\/?$/,
    )?.[1];

    if (!tripId) {
      await route.continue();
      return;
    }

    interceptedRequestUrl = request.url();
    console.info(`[Trip API mock] Intercepted GET ${interceptedRequestUrl}`);

    // Clone the captured response so each request gets an independent body.
    const responseBody = JSON.parse(
      JSON.stringify(capturedTripDetails),
    ) as typeof capturedTripDetails;

    // The planner creates a fresh trip ID, so adapt the trip-level references.
    responseBody.trip.id = Number(tripId);
    responseBody.trip.path = `/?a5=t!${tripId}`;

    await route.fulfill({
      status: 200,
      contentType: 'application/json; charset=utf-8',
      body: JSON.stringify(responseBody),
    });
  });

  return {
    wasIntercepted: () => interceptedRequestUrl !== undefined,
    interceptedUrl: () => interceptedRequestUrl,
  };
}
