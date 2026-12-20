import type { Page, Request, Response, Route } from '@playwright/test';
import capturedTripDetails from '../test-data/responses/trip-details.json';
import { handleAutocompleteApiRequest } from './apiMocks/autocompleteApi';
import { handleWaypointApiRequest } from './apiMocks/waypointApi';
import { cloneJson } from './apiMocks/apiMocksHelpers';
import { createInitialTripState, syncWaypointOrder } from './apiMocks/tripState';

const TRIP_DETAILS_PATH = /^\/api\/v2\/trips\/(\d+)\/?$/;
const WAYPOINTS_PATH = /^\/api\/v2\/trips\/\d+\/waypoints(?:\/\d+)?\/?$/;
const AUTOCOMPLETE_PATH = /^\/api\/v2\/autocomplete\/?$/;

export interface TripDetailsMockDiagnostics {
  /** Resolves on the first trip-details response, even if it arrives before the test waits. */
  waitForTripDetailsResponse(timeoutMs?: number): Promise<Response>;
  wasIntercepted(): boolean;
  interceptedUrl(): string | undefined;
  observedApiRequests(): string[];
}

/**
 * Registers a single context-level API router before the planner popup is opened.
 * The route applies to new pages in this BrowserContext, including the planner tab.
 */
export async function mockTripPlannerApis(page: Page): Promise<TripDetailsMockDiagnostics> {
  const context = page.context();
  const plannerOrigin = new URL(process.env.PLANNER_URL!).origin;
  const state = createInitialTripState();
  const observedRequests: string[] = [];
  let interceptedRequestUrl: string | undefined;
  let resolveTripDetailsResponse!: (response: Response) => void;

  const tripDetailsResponsePromise = new Promise<Response>((resolve) => {
    resolveTripDetailsResponse = resolve;
  });

  // Observe API traffic at the context level as well. This gives diagnostics
  // even when a request uses a different host or does not reach our route matcher.
  const observedApiOrigins = new Set([
    plannerOrigin,
    'https://api2.roadtrippers.com',
  ]);

  const requestListener = (request: Request): void => {
    const requestUrl = new URL(request.url());

    if (
      !observedApiOrigins.has(requestUrl.origin) ||
      !requestUrl.pathname.startsWith('/api/v2/')
    ) {
      return;
    }

    observedRequests.push(
      `Observed Roadtrippers API requests: ${observedRequests.join('; ') || '(none)'
      }`,
    );
  };
  context.on('request', requestListener);

  // Attach before the popup exists to avoid missing an early trip-details response.
  const responseListener = (response: Response): void => {
    const responseUrl = new URL(response.url());
    if (
      responseUrl.origin === plannerOrigin &&
      TRIP_DETAILS_PATH.test(responseUrl.pathname) &&
      response.request().method() === 'GET'
    ) {
      resolveTripDetailsResponse(response);
      context.off('response', responseListener);
    }
  };
  context.on('response', responseListener);

  // One route handler avoids overlapping BrowserContext.route registrations and
  // makes it clear which API request was seen when a mock fails to match.
  await context.route(
    (url) => url.origin === plannerOrigin && url.pathname.startsWith('/api/v2/'),
    async (route: Route) => {
      const request = route.request();
      const requestUrl = new URL(request.url());

      if (request.method() === 'GET' && AUTOCOMPLETE_PATH.test(requestUrl.pathname)) {
        await handleAutocompleteApiRequest(route);
        return;
      }

      if (WAYPOINTS_PATH.test(requestUrl.pathname)) {
        await handleWaypointApiRequest(route, state);
        return;
      }

      const tripMatch = requestUrl.pathname.match(TRIP_DETAILS_PATH);
      if (request.method() === 'GET' && tripMatch) {
        interceptedRequestUrl = request.url();
        const tripId = Number(tripMatch[1]);
        console.info(`[Trip API mock] Intercepted GET ${interceptedRequestUrl}`);

        const responseBody = cloneJson(capturedTripDetails) as any;
        const orderedWaypoints = syncWaypointOrder(state.waypoints);
        const startingWaypointId = orderedWaypoints[0]?.id ?? null;

        responseBody.trip.id = tripId;
        responseBody.trip.path = `/?a5=t!${tripId}`;
        responseBody.trip.lock_version = state.lockVersion;
        responseBody.trip.waypoints_count = orderedWaypoints.length;
        responseBody.trip.first_waypoint_id = startingWaypointId;
        responseBody.trip.first_order_waypoint_id = startingWaypointId;
        responseBody.trip.waypoints = cloneJson(orderedWaypoints);
        responseBody.trip.legs = cloneJson(state.legs);

        await route.fulfill({
          status: 200,
          contentType: 'application/json; charset=utf-8',
          body: JSON.stringify(responseBody),
        });
        return;
      }

      await route.continue();
    },
  );

  return {
    waitForTripDetailsResponse: (timeoutMs = 20_000) =>
      new Promise<Response>((resolve, reject) => {
        const timeout = setTimeout(() => {
          reject(
            new Error(
              `Timed out waiting for the trip-details response. ` +
              `Observed planner API requests: ${observedRequests.join('; ') || '(none)'}`,
            ),
          );
        }, timeoutMs);

        tripDetailsResponsePromise.then((response) => {
          clearTimeout(timeout);
          resolve(response);
        });
      }),
    wasIntercepted: () => interceptedRequestUrl !== undefined,
    interceptedUrl: () => interceptedRequestUrl,
    observedApiRequests: () => [...observedRequests],
  };
}
