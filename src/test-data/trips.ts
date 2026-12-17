export interface TripScenario {
  readonly start: string;
  readonly destination: string;
  readonly firstStop: string;
  readonly secondStop: string;
}

/** Public, non-personal locations used as deterministic route data. */
export const sampleTrip: TripScenario = {
  start: 'Seattle, WA',
  destination: 'Portland, OR',
  firstStop: 'Olympia, WA',
  secondStop: 'Tacoma, WA',
};

export function uniqueTripName(label: string): string {
  return `PW Test - ${label} - ${Date.now()}`;
}
