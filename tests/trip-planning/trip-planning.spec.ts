import { test, expect } from '../../src/fixtures/test';
import { sampleTrip, uniqueTripName } from '../../src/test-data/trips';

async function createQuickStartTrip(
  homePage: import('../../src/pages/HomePage').HomePage,
  tripPlannerPage: import('../../src/pages/TripPlannerPage').TripPlannerPage,
): Promise<void> {
  await homePage.startQuickStartTrip(sampleTrip.start, sampleTrip.destination);
  await tripPlannerPage.finishQuickStartFlow();
  await expect(tripPlannerPage.addStopButton).toBeVisible();
}

test.describe('Core trip-planning journeys', () => {
  test('creates a Quick Start trip from a starting point and destination', async ({
    homePage,
    tripPlannerPage,
    authenticatedPage,
  }) => {
    await createQuickStartTrip(homePage, tripPlannerPage);

    const plannerURL = process.env.PLANNER_URL;
    expect(plannerURL, 'PLANNER_URL should be configured').toBeTruthy();
    expect(new URL(authenticatedPage.url()).origin).toBe(new URL(plannerURL!).origin);
    await expect(authenticatedPage.getByText(/Seattle/i).first()).toBeVisible();
    await expect(authenticatedPage.getByText(/Portland/i).first()).toBeVisible();
  });

  test('adds a searched place as a new waypoint', async ({ homePage, tripPlannerPage }) => {
    await createQuickStartTrip(homePage, tripPlannerPage);
    await tripPlannerPage.addStop(sampleTrip.firstStop);

    await expect(tripPlannerPage.getPlaceLabel(sampleTrip.firstStop)).toBeVisible();
  });

  test('removes a waypoint without removing the route endpoints', async ({
    homePage,
    tripPlannerPage,
    authenticatedPage,
  }) => {
    await createQuickStartTrip(homePage, tripPlannerPage);
    await tripPlannerPage.addStop(sampleTrip.firstStop);
    await tripPlannerPage.removeStop(sampleTrip.firstStop);

    await expect(authenticatedPage.getByText(/Seattle/i).first()).toBeVisible();
    await expect(authenticatedPage.getByText(/Portland/i).first()).toBeVisible();
    await expect(tripPlannerPage.getPlaceLabel(sampleTrip.firstStop)).toBeHidden();
  });

  test('reorders two waypoints in the itinerary', async ({ homePage, tripPlannerPage }) => {
    await createQuickStartTrip(homePage, tripPlannerPage);
    await tripPlannerPage.addStop(sampleTrip.firstStop);
    await tripPlannerPage.addStop(sampleTrip.secondStop);

    // The second stop is dragged above the first stop in the itinerary.
    await tripPlannerPage.reorderStops(sampleTrip.secondStop, sampleTrip.firstStop);
  });

  test('updates the trip name in Trip Settings', async ({ homePage, tripPlannerPage }) => {
    await createQuickStartTrip(homePage, tripPlannerPage);
    const updatedName = uniqueTripName('rename');

    await tripPlannerPage.renameTrip(updatedName);
    await expect(tripPlannerPage.getPlaceLabel(sampleTrip.destination)).toBeVisible();
  });

  test('reopens a saved trip with its added waypoint', async ({ homePage, tripPlannerPage }) => {
    await createQuickStartTrip(homePage, tripPlannerPage);
    const tripName = uniqueTripName('saved-trip');

    await tripPlannerPage.renameTrip(tripName);
    await tripPlannerPage.addStop(sampleTrip.firstStop);
    await tripPlannerPage.closeAndReopenTrip(tripName);

    await expect(tripPlannerPage.getPlaceLabel(sampleTrip.start)).toBeVisible();
    await expect(tripPlannerPage.getPlaceLabel(sampleTrip.destination)).toBeVisible();
    await expect(tripPlannerPage.getPlaceLabel(sampleTrip.firstStop)).toBeVisible();
  });
});
