export interface WaypointRequestBody {
  trip_lock_version?: number;
  position?: number | null;
  waypoint?: {
    location?: number[];
    name?: string;
    region_id?: number | null;
    routed?: boolean;
    type?: string;
  };
}

export interface AutocompleteCity {
  name: string;
  loc?: number[];
  region_id?: number | null;
  path?: string | null;
  region_slug?: string | null;
  state?: { abbreviation?: string; name?: string };
  country?: { abbreviation?: string; name?: string };
}

export interface MockWaypoint {
  [key: string]: any;
  id: number;
  name: string;
  prev_order_waypoint_id: number | null;
  next_order_waypoint_id: number | null;
}

export interface MockLeg {
  [key: string]: any;
  id: number;
  start_waypoint_id: number;
  end_waypoint_id: number;
}

export interface TripMockState {
  waypoints: MockWaypoint[];
  legs: MockLeg[];
  nextWaypointId: number;
  nextLegId: number;
  lockVersion: number;
}
