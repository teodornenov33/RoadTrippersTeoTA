export interface TripScenario {
  readonly start: string;
  readonly destination: string;
  readonly firstStop: string;
  readonly replacementStop: string;
}

/** Public, non-personal locations used as deterministic route data. */
export const sampleTrip: TripScenario = {
  start: 'Seattle, WA',
  destination: 'Portland, OR',
  firstStop: 'Olympia, WA',
  replacementStop: 'Tacoma, WA',
};
