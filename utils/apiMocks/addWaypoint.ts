import type { Route } from '@playwright/test';
import addWaypointResponse from '../../test-data/responses/add-waypoint.json';
import { cloneJson, nextLockVersion, readRequestBody, respondWithError } from './apiMocksHelpers';
import { createWaypoint, getAutocompleteCity, syncWaypointOrder } from './tripState';
import type { MockLeg, MockWaypoint, TripMockState } from './apiMocksTypes';

export async function handleAddWaypoint(
  route: Route,
  tripId: number,
  state: TripMockState,
): Promise<void> {
  const requestBody = readRequestBody(route);
  if (!requestBody) {
    await respondWithError(route, 400, 'Invalid request body for adding a waypoint');
    return;
  }

  const requestedWaypoint = requestBody.waypoint;
  if (!requestedWaypoint || requestedWaypoint.type !== 'geo') {
    await respondWithError(route, 400, 'Expected a geo waypoint in the request body');
    return;
  }

  state.waypoints = syncWaypointOrder(state.waypoints);
  const destinationIndex = state.waypoints.length - 1;
  if (destinationIndex < 1) {
    await respondWithError(route, 500, 'The mock trip plan is missing its destination');
    return;
  }

  // A null position in the captured Roadtrippers request places a new geo
  // waypoint between the existing route endpoints in this two-endpoint flow.
  const insertionIndex = destinationIndex;
  const previousWaypoint = state.waypoints[insertionIndex - 1];
  const nextWaypoint = state.waypoints[insertionIndex];
  const cityName = (requestedWaypoint.name ?? 'Unknown location').split(',')[0].trim();
  const city = getAutocompleteCity(cityName);
  const waypointId = state.nextWaypointId++;
  const waypoint = createWaypoint(
    requestedWaypoint,
    city,
    waypointId,
    previousWaypoint.id,
    nextWaypoint.id,
  );

  previousWaypoint.next_order_waypoint_id = waypoint.id;
  nextWaypoint.prev_order_waypoint_id = waypoint.id;
  state.waypoints.splice(insertionIndex, 0, waypoint);
  state.waypoints = syncWaypointOrder(state.waypoints);

  const replacedLegIndex = state.legs.findIndex(
    (leg) =>
      leg.start_waypoint_id === previousWaypoint.id &&
      leg.end_waypoint_id === nextWaypoint.id,
  );
  if (replacedLegIndex < 0) {
    await respondWithError(route, 500, 'The mock trip plan is missing the leg being split');
    return;
  }

  const deletedLegs = [state.legs[replacedLegIndex].id];
  const firstTemplate = addWaypointResponse.changes.legs[0] as MockLeg;
  const secondTemplate = addWaypointResponse.changes.legs[1] as MockLeg;
  const newLegs: MockLeg[] = [
    {
      ...cloneJson(firstTemplate),
      id: state.nextLegId++,
      start_waypoint_id: previousWaypoint.id,
      end_waypoint_id: waypoint.id,
    },
    {
      ...cloneJson(secondTemplate),
      id: state.nextLegId++,
      start_waypoint_id: waypoint.id,
      end_waypoint_id: nextWaypoint.id,
    },
  ];
  state.legs.splice(replacedLegIndex, 1, ...newLegs);

  const responseBody = cloneJson(addWaypointResponse) as any;
  responseBody.changes.deleted_legs = deletedLegs;
  responseBody.changes.legs = newLegs;
  const updatedLockVersion = nextLockVersion(requestBody, state.lockVersion);
  state.lockVersion = updatedLockVersion;
  responseBody.changes.trip.id = tripId;
  responseBody.changes.trip.lock_version = updatedLockVersion;
  responseBody.changes.trip.waypoints_count = state.waypoints.length;
  responseBody.changes.trip.first_waypoint_id = state.waypoints[0].id;
  responseBody.changes.trip.first_order_waypoint_id = state.waypoints[0].id;

  // Match the captured API contract: changes.waypoints contains the existing
  // records with updated links. The newly created waypoint is returned only
  // in the top-level `waypoint` property. Duplicating it in both places causes
  // the client to merge it as an appended item in the trip plan.
  responseBody.changes.waypoints = cloneJson(
    state.waypoints.filter((item: MockWaypoint) => item.id !== waypoint.id),
  );
  responseBody.waypoint = cloneJson(waypoint);

  console.info(
    `[Waypoint API mock] Added "${cityName}" between waypoint ${previousWaypoint.id} and ${nextWaypoint.id}`,
  );

  await route.fulfill({
    status: 200,
    contentType: 'application/json; charset=utf-8',
    body: JSON.stringify(responseBody),
  });
}
