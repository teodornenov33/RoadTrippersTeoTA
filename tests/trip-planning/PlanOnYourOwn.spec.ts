import { test, expect } from '../../fixtures/test';
import type { HomePage } from '../../pages/HomePage';
import { TripPlannerPage } from '../../pages/TripPlannerPage';
import { sampleTrip } from '../../test-data/trips';

async function createQuickStartTrip(homePage: HomePage): Promise<TripPlannerPage> {
  const plannerTab = await test.step(
    'Create a trip from the homepage and open the planner tab',
    async () =>
      homePage.startQuickStartTrip(sampleTrip.start, sampleTrip.destination),
  );

  const tripPlannerPage = new TripPlannerPage(plannerTab);
  await tripPlannerPage.finishQuickStartFlow();
  return tripPlannerPage;
}

async function expectTripStartAndEndPoints(tripPlannerPage: TripPlannerPage): Promise<void> {
  await test.step('Verify the starting point and destination are present', async () => {
    await expect(tripPlannerPage.getPlaceLabel(sampleTrip.start)).toBeVisible();
    await expect(tripPlannerPage.getPlaceLabel(sampleTrip.destination)).toBeVisible();
  });
}

test.describe('Unauthenticated user - plan on your own', () => {
  test('Unauthenticated user - plan on your own - creates a trip with the selected starting point and destination', async ({
    homePage,
  }) => {
    const tripPlannerPage = await createQuickStartTrip(homePage);

    await test.step('Verify the planner opened on the map application', async () => {
      const plannerURL = process.env.PLANNER_URL;
      expect(plannerURL, 'PLANNER_URL should be configured').toBeTruthy(); //Add this to a global setup, this doesn't belong in a test
      expect(new URL(tripPlannerPage.currentUrl()).origin).toBe(
        new URL(plannerURL!).origin,
      );
    });

    await expectTripStartAndEndPoints(tripPlannerPage);
  });

  test('Unauthenticated user - plan on your own - adds an initial stop and replaces it with a different location while preserving the route endpoints', async ({
    homePage,
  }) => {
    const tripPlannerPage = await createQuickStartTrip(homePage);

    await test.step(`Add ${sampleTrip.firstStop} as the initial stop`, async () => {
      await tripPlannerPage.addStop(sampleTrip.firstStop);
    });

    await tripPlannerPage.replaceStop(
      sampleTrip.firstStop,
      sampleTrip.replacementStop,
    );

    await test.step('Verify the trip contains only the replacement stop, along with the starting point and destination', async () => {
      await expectTripStartAndEndPoints(tripPlannerPage);
      await expect(tripPlannerPage.getPlaceLabel(sampleTrip.firstStop)).toBeHidden();
      await expect(
        tripPlannerPage.getPlaceLabel(sampleTrip.replacementStop),
      ).toBeVisible();
    });
  });
});
