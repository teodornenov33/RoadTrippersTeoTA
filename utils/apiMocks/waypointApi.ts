import type { Route } from '@playwright/test';
import { handleAddWaypoint } from './addWaypoint';
import { handleRemoveWaypoint } from './removeWaypoint';
import type { TripMockState } from './apiMocksTypes';

/** Dispatches waypoint POST/DELETE requests from the shared planner API route. */
export async function handleWaypointApiRequest(
  route: Route,
  state: TripMockState,
): Promise<void> {
  const request = route.request();
  const requestUrl = new URL(request.url());
  const addMatch = requestUrl.pathname.match(/^\/api\/v2\/trips\/(\d+)\/waypoints\/?$/);
  const removeMatch = requestUrl.pathname.match(
    /^\/api\/v2\/trips\/(\d+)\/waypoints\/(\d+)\/?$/,
  );

  if (request.method() === 'POST' && addMatch) {
    await handleAddWaypoint(route, Number(addMatch[1]), state);
    return;
  }

  if (request.method() === 'DELETE' && removeMatch) {
    await handleRemoveWaypoint(
      route,
      Number(removeMatch[1]),
      Number(removeMatch[2]),
      state,
    );
    return;
  }

  await route.continue();
}
