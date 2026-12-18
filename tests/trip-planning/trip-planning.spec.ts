import { test, expect } from '../../fixtures/test';
import type { HomePage } from '../../pages/HomePage';
import { TripPlannerPage } from '../../pages/TripPlannerPage';
import { sampleTrip } from '../../test-data/trips';

async function createQuickStartTrip(homePage: HomePage): Promise<TripPlannerPage> {
  const plannerTab = await homePage.startQuickStartTrip(
    sampleTrip.start,
    sampleTrip.destination,
  );
  const tripPlannerPage = new TripPlannerPage(plannerTab);
  await tripPlannerPage.finishQuickStartFlow();
  await expect(tripPlannerPage.addStopButton).toBeVisible();
  return tripPlannerPage;
}

async function expectRouteEndpoints(tripPlannerPage: TripPlannerPage): Promise<void> {
  await expect(tripPlannerPage.getPlaceLabel(sampleTrip.start)).toBeVisible();
  await expect(tripPlannerPage.getPlaceLabel(sampleTrip.destination)).toBeVisible();
}

test.describe('Anonymous trip-planning journeys', () => {
  test('creates a trip from a starting point and destination', async ({ homePage }) => {
    const tripPlannerPage = await createQuickStartTrip(homePage);

    const plannerURL = process.env.PLANNER_URL;
    expect(plannerURL, 'PLANNER_URL should be configured').toBeTruthy();
    expect(new URL(tripPlannerPage.currentUrl()).origin).toBe(new URL(plannerURL!).origin);
    await expectRouteEndpoints(tripPlannerPage);
  });

  test('adds one searched place as a waypoint', async ({ homePage }) => {
    const tripPlannerPage = await createQuickStartTrip(homePage);
    await tripPlannerPage.addStop(sampleTrip.firstStop);

    await expectRouteEndpoints(tripPlannerPage);
    await expect(tripPlannerPage.getPlaceLabel(sampleTrip.firstStop)).toBeVisible();
  });

  test('removes a waypoint while keeping the route endpoints', async ({ homePage }) => {
    const tripPlannerPage = await createQuickStartTrip(homePage);
    await tripPlannerPage.addStop(sampleTrip.firstStop);
    await tripPlannerPage.removeStop(sampleTrip.firstStop);

    await expectRouteEndpoints(tripPlannerPage);
    await expect(tripPlannerPage.getPlaceLabel(sampleTrip.firstStop)).toBeHidden();
  });

  test('replaces the existing waypoint with a different place', async ({ homePage }) => {
    const tripPlannerPage = await createQuickStartTrip(homePage);
    await tripPlannerPage.addStop(sampleTrip.firstStop);
    await tripPlannerPage.removeStop(sampleTrip.firstStop);
    await tripPlannerPage.addStop(sampleTrip.replacementStop);

    await expectRouteEndpoints(tripPlannerPage);
    await expect(tripPlannerPage.getPlaceLabel(sampleTrip.firstStop)).toBeHidden();
    await expect(tripPlannerPage.getPlaceLabel(sampleTrip.replacementStop)).toBeVisible();
  });
});
