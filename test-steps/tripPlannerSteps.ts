import { expect, test, type Response } from '@playwright/test';
import {
  dismissWelcomeDialogIfPresent,
  handleCommonOverlays,
} from '../utils/overlays';
import type { TripDetailsMockDiagnostics } from '../utils/apiMocks';
import {
  assertStopDisplayedBetweenEndpoints,
  assertTripPlanEndpointsVisible,
  getTripPlannerUrl,
  openStopSearch,
  removeSelectedWaypoint,
  selectWaypointInTripPlan,
  searchAndSelectPlace,
} from '../utils/tripPlannerUtils';
import type { TripPlannerPage } from '../pages/TripPlannerPage';

interface TripDetailsWaypoint {
  id: number;
  prev_order_waypoint_id: number | null;
  next_order_waypoint_id: number | null;
}

interface TripDetailsResponse {
  trip: {
    waypoints: TripDetailsWaypoint[];
  };
}

/** Runs the planner onboarding and waits for the mocked trip plan to load. */
export async function finishTripPlannerQuickStart(
  tripPlannerPage: TripPlannerPage,
  mockDiagnostics: TripDetailsMockDiagnostics,
): Promise<void> {
  const plannerUrl = new URL(
    process.env.PLANNER_URL ?? 'https://maps.roadtrippers.com',
  );

  await test.step('Open the trip-planning onboarding flow', async () => {
    await tripPlannerPage.page.waitForURL(
      (url) => url.hostname === plannerUrl.hostname,
      { timeout: 30_000 },
    );
  });

  await test.step('Handle cookie and promotional overlays on the planner tab', async () => {
    await handleCommonOverlays(tripPlannerPage.page);
  });

  await test.step('Skip the trip-length calendar', async () => {
    await expect(
      tripPlannerPage.nextButton,
      'The trip-length calendar should offer a Next button to skip this step',
    ).toBeVisible({ timeout: 15_000 });
    await tripPlannerPage.nextButton.click();
  });

  await test.step('Launch the trip without adding optional pre-launch stops', async () => {
    await expect(
      tripPlannerPage.launchTripButton,
      'The optional stops screen should offer a Launch trip action',
    ).toBeVisible({ timeout: 20_000 });
    await handleCommonOverlays(tripPlannerPage.page);

    // The context-level mocks were registered before the homepage opened the
    // planner popup. This response promise is already listening, so an early GET
    // cannot be missed while the onboarding screens are being completed.
    await tripPlannerPage.launchTripButton.click();

    let tripDetailsResponse: Response;
    try {
      tripDetailsResponse = await mockDiagnostics.waitForTripDetailsResponse(20_000);
    } catch (error) {
      const mockStatus = mockDiagnostics.wasIntercepted()
        ? `The mock handler intercepted ${mockDiagnostics.interceptedUrl()}.`
        : 'The trip-details route handler did not intercept a GET request.';
      throw new Error(
        `[Trip API mock] Failed waiting for GET /api/v2/trips/{id}. ${mockStatus} ` +
          `Observed planner API requests: ${mockDiagnostics.observedApiRequests().join('; ') || '(none)'}`,
        { cause: error },
      );
    }

    const wasMocked = mockDiagnostics.wasIntercepted();
    const cameFromServiceWorker = tripDetailsResponse.fromServiceWorker();
    console.info(
      `[Trip API diagnostic] status=${tripDetailsResponse.status()}, ` +
        `mockIntercepted=${wasMocked}, fromServiceWorker=${cameFromServiceWorker}, ` +
        `url=${tripDetailsResponse.url()}`,
    );
    expect(
      wasMocked,
      'The Playwright route handler should intercept the trip-details GET. ' +
        (cameFromServiceWorker
          ? 'The response came from a Service Worker, which bypasses Playwright routing.'
          : 'The route matcher did not run; check the request URL and route registration timing.'),
    ).toBe(true);
    expect(
      tripDetailsResponse.status(),
      'The mocked trip-details GET should return HTTP 200',
    ).toBe(200);

    const tripDetails = await tripDetailsResponse.json() as TripDetailsResponse;
    const tripPlanWaypoints = tripDetails.trip.waypoints;
    const startingPoint = tripPlanWaypoints.find(
      (waypoint) => waypoint.prev_order_waypoint_id === null,
    );
    const destination = tripPlanWaypoints.find(
      (waypoint) => waypoint.next_order_waypoint_id === null,
    );
    expect(startingPoint, 'The initial trip plan should have a starting point').toBeDefined();
    expect(destination, 'The initial trip plan should have a final destination').toBeDefined();
    expect(startingPoint?.id).not.toBe(destination?.id);

    tripPlannerPage.tripPlanEndpointIds = {
      startingWaypointId: startingPoint!.id,
      destinationWaypointId: destination!.id,
    };
  });

  await test.step('Dismiss the first-use welcome dialog and verify the map is ready', async () => {
    await expect(
      tripPlannerPage.addStopButton,
      'The interactive map should be available after the mocked trip details load',
    ).toBeVisible({ timeout: 30_000 });
    await dismissWelcomeDialogIfPresent(tripPlannerPage.page);
    await expect(
      tripPlannerPage.addStopButton,
      'The map should be ready for interaction after closing the welcome dialog',
    ).toBeVisible();
  });
}

/** Adds a place and checks its displayed position in the trip plan. */
export async function addStopToTripPlanStep(
  tripPlannerPage: TripPlannerPage,
  place: string,
): Promise<void> {
  await test.step(`Add ${place} as a middle stop`, async () => {
    await test.step('Open the Search for a stops control', async () => {
      await openStopSearch(tripPlannerPage);
    });

    await test.step(`Search for ${place} and select its Places result`, async () => {
      await searchAndSelectPlace(tripPlannerPage, place);
    });

    await test.step(`Verify ${place} appears between the starting point and destination`, async () => {
      await assertStopDisplayedBetweenEndpoints(tripPlannerPage, place);
    });
  });
}

/** Removes a selected stop from the trip plan. */
export async function removeStopFromTripPlanStep(
  tripPlannerPage: TripPlannerPage,
  place: string,
): Promise<void> {
  await test.step(`Remove ${place} from the trip plan`, async () => {
    await test.step(`Select ${place} in the trip plan`, async () => {
      await selectWaypointInTripPlan(tripPlannerPage, place);
    });
    await test.step(`Confirm removal of ${place}`, async () => {
      await removeSelectedWaypoint(tripPlannerPage);
    });
  });
}

/** Reusable step that replaces one stop with another while retaining both endpoints. */
export async function replaceStopInTripPlanStep(
  tripPlannerPage: TripPlannerPage,
  currentStop: string,
  replacementStop: string,
): Promise<void> {
  await test.step(`Replace ${currentStop} with ${replacementStop}`, async () => {
    await removeStopFromTripPlanStep(tripPlannerPage, currentStop);
    await addStopToTripPlanStep(tripPlannerPage, replacementStop);
  });
}

/** Named assertion step for the trip plan endpoints. */
export async function verifyTripPlanEndpointsStep(
  tripPlannerPage: TripPlannerPage,
): Promise<void> {
  await test.step('Verify the starting point and destination are present', async () => {
    await assertTripPlanEndpointsVisible(tripPlannerPage);
  });
}

/** Named assertion step for the current planner URL. */
export async function verifyPlannerUrlStep(
  tripPlannerPage: TripPlannerPage,
): Promise<void> {
  await test.step('Verify the planner opened on the map application', async () => {
    const plannerUrl = process.env.PLANNER_URL;
    expect(plannerUrl, 'PLANNER_URL should be configured').toBeTruthy();
    expect(new URL(getTripPlannerUrl(tripPlannerPage)).origin).toBe(
      new URL(plannerUrl!).origin,
    );
  });
}
