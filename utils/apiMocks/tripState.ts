import capturedTripDetails from '../../test-data/responses/trip-details.json';
import addWaypointResponse from '../../test-data/responses/add-waypoint.json';
import autocompleteResponses from '../../test-data/responses/autocomplete.json';
import { cloneJson } from './apiMocksHelpers';
import type {
  AutocompleteCity,
  MockLeg,
  MockWaypoint,
  TripMockState,
  WaypointRequestBody,
} from './apiMocksTypes';

interface CapturedTripDetails {
  trip?: {
    waypoints?: MockWaypoint[];
    legs?: MockLeg[];
    lock_version?: number;
  };
}

/**
 * Creates the mock state from the exact GET response served to the planner.
 * The waypoint IDs here must match the IDs returned by the first trip-details GET.
 */
export function createInitialTripState(): TripMockState {
  const captured = capturedTripDetails as unknown as CapturedTripDetails;
  const sourceWaypoints = captured.trip?.waypoints;
  const sourceLegs = captured.trip?.legs;

  if (!sourceWaypoints || sourceWaypoints.length < 2 || !sourceLegs?.length) {
    throw new Error(
      'The trip-details fixture must contain at least two trip.waypoints and one trip.legs entry.',
    );
  }

  const waypoints = syncWaypointOrder(cloneJson(sourceWaypoints));
  const legs = cloneJson(sourceLegs) as MockLeg[];
  const firstLeg = legs[0];
  firstLeg.start_waypoint_id = waypoints[0].id;
  firstLeg.end_waypoint_id = waypoints[waypoints.length - 1].id;

  return {
    waypoints,
    legs: [firstLeg],
    lockVersion: captured.trip?.lock_version ?? 0,
    nextWaypointId: Math.max(...waypoints.map((waypoint) => waypoint.id)) + 1,
    nextLegId: Math.max(...legs.map((leg) => leg.id)) + 1,
  };
}

/** Returns waypoint records in their linked order and repairs their pointers. */
export function syncWaypointOrder(waypoints: MockWaypoint[]): MockWaypoint[] {
  if (waypoints.length < 2) {
    return waypoints;
  }

  const waypointById = new Map(waypoints.map((waypoint) => [waypoint.id, waypoint]));
  const firstWaypoint = waypoints.find(
    (waypoint) => waypoint.prev_order_waypoint_id === null,
  ) ?? waypoints[0];
  const ordered: MockWaypoint[] = [];
  const visited = new Set<number>();
  let current: MockWaypoint | undefined = firstWaypoint;

  while (current && !visited.has(current.id)) {
    ordered.push(current);
    visited.add(current.id);
    const nextId: number | null = current.next_order_waypoint_id;
    current = nextId === null ? undefined : waypointById.get(nextId);
  }

  // Do not silently drop malformed or unlinked fixture records.
  for (const waypoint of waypoints) {
    if (!visited.has(waypoint.id)) {
      ordered.push(waypoint);
    }
  }

  ordered.forEach((waypoint, index) => {
    waypoint.prev_order_waypoint_id = ordered[index - 1]?.id ?? null;
    waypoint.next_order_waypoint_id = ordered[index + 1]?.id ?? null;
  });

  return ordered;
}

export function createWaypoint(
  requestWaypoint: NonNullable<WaypointRequestBody['waypoint']>,
  city: AutocompleteCity | undefined,
  id: number,
  previousWaypointId: number,
  nextWaypointId: number,
): MockWaypoint {
  const name = city?.name ?? (requestWaypoint.name ?? 'Unknown location').split(',')[0].trim();
  const stateName = city?.state?.name ?? requestWaypoint.name?.split(',')[1]?.trim() ?? '';
  const countryName = city?.country?.name ?? 'United States';
  const regionId = requestWaypoint.region_id ?? city?.region_id ?? null;
  const regionSlug = city?.region_slug ?? city?.path?.split('/').pop() ?? null;
  const location = requestWaypoint.location ?? city?.loc;
  if (!location?.length) {
    throw new Error(
      `Missing location coordinates for "${name}". Check the autocomplete fixture.`,
    );
  }
  const pagePath = city?.path ?? (regionSlug ? `/regions/${regionSlug}` : null);
  const waypoint = cloneJson(addWaypointResponse.waypoint) as MockWaypoint;

  waypoint.address = {
    ...waypoint.address,
    address1: name === 'Olympia' ? waypoint.address.address1 : null,
    city: name,
    country: countryName,
    state: stateName,
    postal_code: name === 'Olympia' ? waypoint.address.postal_code : null,
  };
  waypoint.end_location = location;
  waypoint.id = id;
  waypoint.name = name;
  waypoint.next_order_waypoint_id = nextWaypointId;
  waypoint.page_path = pagePath;
  waypoint.prev_order_waypoint_id = previousWaypointId;
  waypoint.region_id = regionId;
  waypoint.region_slug = regionSlug;
  waypoint.start_location = location;
  waypoint.routed = requestWaypoint.routed ?? true;
  waypoint.type = requestWaypoint.type ?? 'geo';
  waypoint.geo_type_name = 'city';

  return waypoint;
}

export function getAutocompleteCity(name: string): AutocompleteCity | undefined {
  const query = name.trim().toLowerCase();
  const responses = Object.values(autocompleteResponses) as Array<{
    items: Array<{ type: string; data: AutocompleteCity }>;
  }>;
  const match = responses
    .flatMap((response) => response.items)
    .find((item) => item.type === 'city' && item.data.name.toLowerCase() === query);

  return match?.data;
}
