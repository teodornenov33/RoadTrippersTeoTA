import type { Route } from '@playwright/test';
import removeWaypointResponse from '../../test-data/responses/remove-waypoint.json';
import { cloneJson, nextLockVersion, readRequestBody, respondWithError } from './apiMocksHelpers';
import { syncWaypointOrder } from './tripState';
import type { MockLeg, TripMockState } from './apiMocksTypes';

export async function handleRemoveWaypoint(
  route: Route,
  tripId: number,
  waypointId: number,
  state: TripMockState,
): Promise<void> {
  const requestBody = readRequestBody(route);
  if (!requestBody) {
    await respondWithError(route, 400, 'Invalid request body for removing a waypoint');
    return;
  }

  state.waypoints = syncWaypointOrder(state.waypoints);
  const waypointIndex = state.waypoints.findIndex((waypoint) => waypoint.id === waypointId);
  if (waypointIndex <= 0 || waypointIndex >= state.waypoints.length - 1) {
    await respondWithError(route, 404, `Waypoint ${waypointId} is not a removable middle stop`);
    return;
  }

  const previousWaypoint = state.waypoints[waypointIndex - 1];
  const nextWaypoint = state.waypoints[waypointIndex + 1];
  const deletedLegs = state.legs
    .filter((leg) =>
      (leg.start_waypoint_id === previousWaypoint.id && leg.end_waypoint_id === waypointId) ||
      (leg.start_waypoint_id === waypointId && leg.end_waypoint_id === nextWaypoint.id),
    )
    .map((leg) => leg.id);

  previousWaypoint.next_order_waypoint_id = nextWaypoint.id;
  nextWaypoint.prev_order_waypoint_id = previousWaypoint.id;
  state.waypoints.splice(waypointIndex, 1);
  state.waypoints = syncWaypointOrder(state.waypoints);

  const remainingLegs = state.legs.filter((leg) => !deletedLegs.includes(leg.id));
  const directLegTemplate = removeWaypointResponse.changes.legs[0] as MockLeg;
  const replacementLeg: MockLeg = {
    ...cloneJson(directLegTemplate),
    id: state.nextLegId++,
    start_waypoint_id: previousWaypoint.id,
    end_waypoint_id: nextWaypoint.id,
  };
  const insertionPosition = remainingLegs.findIndex(
    (leg) => leg.start_waypoint_id === nextWaypoint.id,
  );
  if (insertionPosition >= 0) {
    remainingLegs.splice(insertionPosition, 0, replacementLeg);
  } else {
    remainingLegs.push(replacementLeg);
  }
  state.legs = remainingLegs;

  const responseBody = cloneJson(removeWaypointResponse) as any;
  responseBody.waypoint = null;
  const updatedLockVersion = nextLockVersion(requestBody, state.lockVersion);
  state.lockVersion = updatedLockVersion;
  responseBody.changes.trip.id = tripId;
  responseBody.changes.trip.lock_version = updatedLockVersion;
  responseBody.changes.trip.waypoints_count = state.waypoints.length;
  responseBody.changes.trip.first_waypoint_id = state.waypoints[0].id;
  responseBody.changes.trip.first_order_waypoint_id = state.waypoints[0].id;
  responseBody.changes.deleted_legs = deletedLegs;
  responseBody.changes.legs = [replacementLeg];
  responseBody.changes.waypoints = cloneJson(state.waypoints);

  console.info(
    `[Waypoint API mock] Removed middle waypoint ${waypointId} from the trip plan`,
  );

  await route.fulfill({
    status: 200,
    contentType: 'application/json; charset=utf-8',
    body: JSON.stringify(responseBody),
  });
}
