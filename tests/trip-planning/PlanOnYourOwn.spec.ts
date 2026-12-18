import { test } from '../../fixtures/test';
import type { HomePage } from '../../pages/HomePage';
import { TripPlannerPage } from '../../pages/TripPlannerPage';
import { mockTripDetailsApi } from '../../utils/apiMocks';
import {
  addStopToTripPlanStep,
  finishTripPlannerQuickStart,
  replaceStopInTripPlanStep,
  verifyPlannerUrlStep,
  verifyTripPlanEndpointsStep,
} from '../../test-steps/tripPlannerSteps';
import { sampleTrip } from '../../test-data/trips';

async function createQuickStartTrip(homePage: HomePage): Promise<TripPlannerPage> {
  // Register context-level API mocks before the planner popup is opened.
  // This avoids missing a trip-details GET sent during the popup's initial load.
  const mockDiagnostics = await mockTripDetailsApi(homePage.page);

  const plannerTab = await test.step(
    'Create a trip from the homepage and open the planner tab',
    async () =>
      homePage.startQuickStartTrip(sampleTrip.start, sampleTrip.destination),
  );

  const tripPlannerPage = new TripPlannerPage(
    plannerTab,
    sampleTrip.start,
    sampleTrip.destination,
  );
  await finishTripPlannerQuickStart(tripPlannerPage, mockDiagnostics);
  return tripPlannerPage;
}

test.describe('Unauthenticated user - plan on your own', () => {
  test('Unauthenticated user - plan on your own - creates a trip with the selected starting point and destination', async ({
    homePage,
  }) => {
    const tripPlannerPage = await createQuickStartTrip(homePage);

    await verifyPlannerUrlStep(tripPlannerPage);
    await verifyTripPlanEndpointsStep(tripPlannerPage);
  });

  test('Unauthenticated user - plan on your own - adds an initial stop and replaces it with a different location while preserving the route endpoints', async ({
    homePage,
  }) => {
    const tripPlannerPage = await createQuickStartTrip(homePage);

    await addStopToTripPlanStep(tripPlannerPage, sampleTrip.firstStop);
    await tripPlannerPage.page.waitForTimeout(5000);
    await replaceStopInTripPlanStep(
      tripPlannerPage,
      sampleTrip.firstStop,
      sampleTrip.replacementStop,
    );

    await test.step('Verify the trip plan endpoints remain visible after replacing the stop', async () => {
      await verifyTripPlanEndpointsStep(tripPlannerPage);
    });
  });
});
