export interface TripScenario {
  readonly startingPoint: string;
  readonly destination: string;
  readonly firstStop: string | undefined;
  readonly replacementFirstStop: string | undefined;
}

/** Public, non-personal locations used as deterministic route data. */
export const seattlePortlandTrip: TripScenario = {
  startingPoint: 'Seattle, WA',
  destination: 'Portland, OR',
  firstStop: 'Olympia, WA',
  replacementFirstStop: 'Tacoma, WA',
};
