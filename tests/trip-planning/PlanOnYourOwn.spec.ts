import { test } from '../../fixtures/test';
import type { HomePage } from '../../pages/HomePage';
import { TripPlannerPage } from '../../pages/TripPlannerPage';
import { mockTripDetailsApi } from '../../utils/apiMocks';
import {
  addStopToTripPlanStep,
  finishTripPlannerQuickStart,
  replaceStopInTripPlanStep,
  verifyTripPlanEndpointsStep,
} from '../../test-steps/tripPlannerSteps';
import { TripScenario, seattlePortlandTrip } from '../../test-data/trips';

async function createQuickStartTrip(homePage: HomePage, trip: TripScenario): Promise<TripPlannerPage> {
  // Register context-level API mocks before the planner popup is opened.
  // This avoids missing a trip-details GET sent during the popup's initial load.
  const mockDiagnostics = await mockTripDetailsApi(homePage.page);

  const plannerTab = await test.step(
    'Create a trip from the homepage and open the planner tab',
    async () =>
      homePage.startQuickStartTrip(trip.startingPoint, trip.destination),
  );

  const tripPlannerPage = new TripPlannerPage(
    plannerTab,
    trip.startingPoint,
    trip.destination,
  );
  await finishTripPlannerQuickStart(tripPlannerPage, mockDiagnostics);
  return tripPlannerPage;
}

test.describe('Unauthenticated user - plan on your own', () => {
  test('Unauthenticated user - plan on your own - creates a trip with the selected starting point and destination', async ({
    homePage,
  }) => {
    const tripPlannerPage = await createQuickStartTrip(homePage, seattlePortlandTrip);

    await verifyTripPlanEndpointsStep(tripPlannerPage);
  });

  test('Unauthenticated user - plan on your own - add an initial stop and replace it with a different location while preserving the starting point and destination', async ({
    homePage,
  }) => {
    const tripPlannerPage = await createQuickStartTrip(homePage, seattlePortlandTrip);

    await addStopToTripPlanStep(tripPlannerPage, seattlePortlandTrip.firstStop!);
    await replaceStopInTripPlanStep(
      tripPlannerPage,
      seattlePortlandTrip.firstStop!,
      seattlePortlandTrip.replacementFirstStop!,
    );
  });
});
