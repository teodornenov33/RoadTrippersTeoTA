import { expect, type Locator } from '@playwright/test';
import { escapeRegExp } from './regex';
import type { TripPlannerPage } from '../pages/TripPlannerPage';

/** Returns the currently loaded URL for the planner page. */
export function getTripPlannerUrl(tripPlannerPage: TripPlannerPage): string {
  return tripPlannerPage.page.url();
}

/** Returns the primary place labels rendered in the itinerary waypoint list. */
function getTripPlanWaypointLabels(
  tripPlannerPage: TripPlannerPage,
): Locator {
  return tripPlannerPage.page
    .locator('.itinerary .waypoint-list')
    .getByTestId('itinerary-waypoint')
    .getByTestId('itinerary-waypoint__label--primary');
}

/** Matches a place by its main name, allowing the full address after it. */
function getPlacePattern(place: string): RegExp {
  const mainName = place.split(',')[0].trim();

  return new RegExp(
    `^${escapeRegExp(mainName)}(?:$|[,\\s])`,
    'i',
  );
}

/** Creates a visible place-name locator for a waypoint in the trip plan. */
export function getPlaceLabel(
  tripPlannerPage: TripPlannerPage,
  place: string,
): Locator {
  return getTripPlanWaypointLabels(tripPlannerPage).filter({
    hasText: getPlacePattern(place),
  });
}

/** Opens the stop search panel from the map planner. */
export async function openStopSearch(
  tripPlannerPage: TripPlannerPage,
): Promise<void> {
  await tripPlannerPage.addStopButton.click();
  await expect(tripPlannerPage.searchForStopButton).toBeVisible();

  // Avoid pointer interception from discover cards.
  await tripPlannerPage.searchForStopButton.press('Enter');

  await expect(tripPlannerPage.searchForPlaceInput).toBeFocused();
}
// export async function openStopSearch(tripPlannerPage: TripPlannerPage): Promise<void> {
//   await tripPlannerPage.addStopButton.click();
//   await expect(tripPlannerPage.searchForStopButton).toBeVisible();
//   await tripPlannerPage.searchForStopButton.click();
//   await expect(tripPlannerPage.searchForPlaceInput).toBeVisible();
// }

/** Searches for an exact city/state result and clicks its own Add to trip button. */
export async function searchAndSelectPlace(
  tripPlannerPage: TripPlannerPage,
  place: string,
): Promise<void> {
  const [city, state] = place.split(',').map((part) => part.trim());
  await tripPlannerPage.searchForPlaceInput.fill('');
  await tripPlannerPage.searchForPlaceInput.pressSequentially(city, { delay: 75 });

  const matchingPlaceName = tripPlannerPage.placesAutocompleteSection
    .locator('.rt-autocomplete-list-item-name')
    .getByText(city, { exact: true });

  await expect(
    matchingPlaceName,
    `The Places results should contain an exact result for ${city}`,
  ).toBeVisible({ timeout: 10_000 });

  const matchingPlaceRow = matchingPlaceName.locator(
    'xpath=ancestor::div[contains(@class, "rt-autocomplete-list-item-container")]'
  );
  if (state) {
    await expect(
      matchingPlaceRow.locator('.rt-autocomplete-list-item-address'),
      `The ${city} result should be in ${state}`,
    ).toContainText(state);
  }

  const addThisPlaceButton = matchingPlaceRow.locator(
    'button[aria-label="Add to trip"]',
  );
  await expect(addThisPlaceButton).toBeVisible();
  await addThisPlaceButton.click();

  // Clear remaining search results before locating trip-plan labels. Otherwise the
  // same city can be matched in the autocomplete panel instead of the rendered plan.
  if (await tripPlannerPage.searchForPlaceInput.isVisible().catch(() => false)) {
    await tripPlannerPage.searchForPlaceInput.fill('');
  }
  await tripPlannerPage.page.keyboard.press('Escape');
  await expect(matchingPlaceName).toBeHidden({ timeout: 5_000 });
}

/** Checks that a stop is visibly positioned between the trip plan endpoints. */
export async function assertStopDisplayedBetweenEndpoints(
  tripPlannerPage: TripPlannerPage,
  stop: string,
): Promise<void> {
  const startingPoint = getPlaceLabel(
    tripPlannerPage,
    tripPlannerPage.startingPointName,
  );
  const stopLabel = getPlaceLabel(tripPlannerPage, stop);
  const destination = getPlaceLabel(
    tripPlannerPage,
    tripPlannerPage.destinationName,
  );

  await expect(startingPoint).toBeVisible();
  await expect(stopLabel, `${stop} should be visible in the trip plan`).toBeVisible();
  await expect(destination).toBeVisible();

  const [startingPointBox, stopBox, destinationBox] = await Promise.all([
    startingPoint.boundingBox(),
    stopLabel.boundingBox(),
    destination.boundingBox(),
  ]);

  expect(startingPointBox).not.toBeNull();
  expect(stopBox).not.toBeNull();
  expect(destinationBox).not.toBeNull();

  expect(
    startingPointBox!.y < stopBox!.y && stopBox!.y < destinationBox!.y,
    `${stop} should be rendered between the starting point and final destination.`,
  ).toBe(true);
}

/** Selects the requested waypoint in the displayed trip plan. */
export async function selectWaypointInTripPlan(
  tripPlannerPage: TripPlannerPage,
  place: string,
): Promise<void> {
  await getPlaceLabel(tripPlannerPage, place).click();
}

/** Removes the currently selected waypoint, accepting either dialog style. */
export async function removeSelectedWaypoint(
  tripPlannerPage: TripPlannerPage,
): Promise<void> {
  await expect(
    tripPlannerPage.removeWaypointAction,
    'The selected waypoint should offer a remove action',
  ).toBeVisible();

  const acceptDialog = async (dialog: import('@playwright/test').Dialog) => {
    await dialog.accept();
  };
  tripPlannerPage.page.once('dialog', acceptDialog);
  try {
    await tripPlannerPage.removeWaypointAction.click();
  } finally {
    tripPlannerPage.page.off('dialog', acceptDialog);
  }

  if (await tripPlannerPage.confirmRemoveButton.isVisible().catch(() => false)) {
    await tripPlannerPage.confirmRemoveButton.click();
  }
}

/** Asserts that both trip plan endpoints are visible in the itinerary. */
export async function assertTripPlanEndpointsVisible(
  tripPlannerPage: TripPlannerPage,
): Promise<void> {
  await expect(
    getPlaceLabel(tripPlannerPage, tripPlannerPage.startingPointName),
  ).toBeVisible();
  await expect(
    getPlaceLabel(tripPlannerPage, tripPlannerPage.destinationName),
  ).toBeVisible();
}
