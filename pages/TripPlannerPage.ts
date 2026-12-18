import type { Locator, Page } from '@playwright/test';

/** Stable selectors and locators for the Roadtrippers map planner. */
export const TRIP_PLANNER_SELECTORS = {
  searchForStopButton: 'button[data-test-id="itinerary__button--search-for-a-stop"]',
  searchForPlaceInput: 'input[data-test-id="top-bar__input--global-search-field"]',
  placesAutocompleteSection:
    'section[data-test-id="search-autocomplete__section--places"]',
  removeWaypointText: /remove waypoint/i,
  confirmRemoveButton: /^(remove|confirm|yes, remove)$/i,
} as const;

export interface TripPlanEndpointIds {
  startingWaypointId: number;
  destinationWaypointId: number;
}

/**
 * Page object for the Roadtrippers map planner.
 * It owns page-specific selectors, locators, and route context only.
 * Workflow steps live in test-steps/tripPlannerSteps.ts; reusable operations
 * live in utils/tripPlannerUtils.ts.
 */
export class TripPlannerPage {
  readonly page: Page;
  readonly addStopButton: Locator;
  readonly searchForStopButton: Locator;
  readonly searchForPlaceInput: Locator;
  readonly placesAutocompleteSection: Locator;
  readonly removeWaypointAction: Locator;
  readonly confirmRemoveButton: Locator;
  readonly nextButton: Locator;
  readonly launchTripButton: Locator;

  /** Endpoint IDs are populated from the initial mocked trip-details response. */
  tripPlanEndpointIds?: TripPlanEndpointIds;

  constructor(
    page: Page,
    readonly startingPointName: string,
    readonly destinationName: string,
  ) {
    this.page = page;
    this.addStopButton = page.getByRole('button', { name: /add a stop/i });
    this.searchForStopButton = page.locator(TRIP_PLANNER_SELECTORS.searchForStopButton);
    this.searchForPlaceInput = page.locator(TRIP_PLANNER_SELECTORS.searchForPlaceInput);
    this.placesAutocompleteSection = page.locator(
      TRIP_PLANNER_SELECTORS.placesAutocompleteSection,
    );
    this.removeWaypointAction = page.getByText(
      TRIP_PLANNER_SELECTORS.removeWaypointText,
    ).last();
    this.confirmRemoveButton = page
      .getByRole('button', { name: TRIP_PLANNER_SELECTORS.confirmRemoveButton })
      .last();
    this.nextButton = page.getByRole('button', { name: /^next$/i }).first();
    this.launchTripButton = page
      .getByRole('button', { name: /^launch trip$/i })
      .or(page.getByRole('link', { name: /^launch trip$/i }))
      .or(page.getByText(/^launch trip$/i))
      .last();
  }
}
