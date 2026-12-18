import { expect, test, type Locator, type Page } from '@playwright/test';
import {
  dismissWelcomeDialogIfPresent,
  handleCommonOverlays,
} from '../utils/overlays';
import { mockTripDetailsApi } from '../utils/apiMocks';
import { escapeRegExp } from '../utils/regex';

/** Page object for the Roadtrippers interactive map and itinerary planner. */
export class TripPlannerPage {
  readonly addStopButton: Locator;
  readonly searchForStopButton: Locator;
  readonly searchForPlaceInput: Locator;

  constructor(private readonly page: Page) {
    this.addStopButton = page.getByRole('button', { name: /add a stop/i });
    this.searchForStopButton = page.locator(
      'button[data-test-id="itinerary__button--search-for-a-stop"]',
    );
    this.searchForPlaceInput = page.locator(
      'input[data-test-id="top-bar__input--global-search-field"]',
    );
  }

  /** Current URL of the planner tab, exposed for route assertions. */
  currentUrl(): string {
    return this.page.url();
  }

  /**
   * Completes the planner's post-Quick-Start onboarding:
   * 1. skips the optional trip-length calendar with Next;
   * 2. leaves the optional pre-launch stop list empty and selects Launch trip;
   * 3. mocks the trip-details GET, waits for the map and dismisses its first-use welcome dialog.
   */
  async finishQuickStartFlow(): Promise<void> {
    const plannerUrl = new URL(
      process.env.PLANNER_URL ?? 'https://maps.roadtrippers.com',
    );
    const plannerHost = plannerUrl.hostname;
    const plannerOrigin = plannerUrl.origin;

    await test.step('Open the trip-planning onboarding flow', async () => {
      await this.page.waitForURL((url) => url.hostname === plannerHost, {
        timeout: 30_000,
      });
    });

    await test.step('Handle cookie and promotional overlays on the planner tab', async () => {
      await handleCommonOverlays(this.page);
    });

    await test.step('Skip the trip-length calendar', async () => {
      const nextButton = this.page.getByRole('button', { name: /^next$/i }).first();
      await expect(
        nextButton,
        'The trip-length calendar should offer a Next button to skip this step',
      ).toBeVisible({ timeout: 15_000 });
      await nextButton.click();
    });

    await test.step('Launch the trip without adding optional pre-launch stops', async () => {
      const launchTripButton = this.page
        .getByRole('button', { name: /^launch trip$/i })
        .or(this.page.getByRole('link', { name: /^launch trip$/i }))
        .or(this.page.getByText(/^launch trip$/i))
        .last();

      await expect(
        launchTripButton,
        'The optional stops screen should offer a Launch trip action',
      ).toBeVisible({ timeout: 20_000 });

      // Handle a late-arriving banner or promotional modal before clicking the CTA.
      await handleCommonOverlays(this.page);

      // Register the context-level route before Launch trip. This also covers the
      // planner tab opened as a popup from HomePage.
      const mockDiagnostics = await mockTripDetailsApi(this.page);

      const tripDetailsResponsePromise = this.page.waitForResponse(
        (response) => {
          const responseUrl = new URL(response.url());
          return (
            response.request().method() === 'GET' &&
            responseUrl.origin === plannerOrigin &&
            /^\/api\/v2\/trips\/\d+\/?$/.test(responseUrl.pathname)
          );
        },
        { timeout: 20_000 },
      );

      await launchTripButton.click();

      let tripDetailsResponse;
      try {
        tripDetailsResponse = await tripDetailsResponsePromise;
      } catch (error) {
        const mockStatus = mockDiagnostics.wasIntercepted()
          ? `The mock handler intercepted ${mockDiagnostics.interceptedUrl()}.`
          : 'The mock handler was NOT invoked.';
        throw new Error(
          `[Trip API mock] Timed out waiting for GET /api/v2/trips/{id}. ${mockStatus} ` +
            'Check whether the request is being handled by a Service Worker or whether the app sent a different request.',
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
    });

    await test.step('Dismiss the first-use welcome dialog and verify the map is ready', async () => {
      await expect(
        this.addStopButton,
        'The interactive map should be available after the mocked trip details load',
      ).toBeVisible({ timeout: 30_000 });

      await dismissWelcomeDialogIfPresent(this.page);

      await expect(
        this.addStopButton,
        'The map should be ready for interaction after closing the welcome dialog',
      ).toBeVisible();
    });
  }

  async addStop(place: string): Promise<void> {
    await test.step('Open the Search for a stop control', async () => {
      await this.addStopButton.click();
      await expect(this.searchForStopButton).toBeVisible();
      await this.searchForStopButton.click();
      await expect(this.searchForPlaceInput).toBeVisible();
    });

    await test.step(`Search for ${place} and select its Places result`, async () => {
      const [city, state] = place.split(',').map((part) => part.trim());
      
      // Roadtrippers' global search autocomplete responds to per-character input events.
      await this.searchForPlaceInput.fill('');
      await this.searchForPlaceInput.pressSequentially(city, { delay: 75 });

      // Limit the search to Places so similarly named Quick Start, guide or map
      // suggestions cannot be selected accidentally. Match the result's name
      // exactly, then verify its address/state before using its own Add to trip button.
      const placesSection = this.page.locator(
        'section[data-test-id="search-autocomplete__section--places"]',
      );
      const matchingPlaceName = placesSection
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

      // Use the Add to trip button belonging to this exact result row.
      // The DOM exposes several similarly named places, each with its own plus button.
      const addThisPlaceButton = matchingPlaceRow.locator(
        'button[aria-label="Add to trip"]',
      );
      await expect(addThisPlaceButton).toBeVisible();
      await addThisPlaceButton.click();
    });

    await test.step(`Verify ${place} appears in the itinerary`, async () => {
      await expect(
        this.getPlaceLabel(place),
        `${place} should be visible after it is added`,
      ).toBeVisible();
    });
  }

  /** Removes one itinerary stop and adds its replacement as a single named step. */
  async replaceStop(currentStop: string, replacementStop: string): Promise<void> {
    await test.step(`Replace ${currentStop} with ${replacementStop}`, async () => {
      await this.removeStop(currentStop);
      await this.addStop(replacementStop);
    });
  }

  async removeStop(place: string): Promise<void> {
    await test.step(`Select ${place} in the itinerary`, async () => {
      await this.getPlaceLabel(place).click();
    });

    await test.step(`Remove ${place} from the itinerary`, async () => {
      const removeAction = this.page.getByText(/remove waypoint/i).last();
      await expect(
        removeAction,
        'The selected waypoint should offer a remove action',
      ).toBeVisible();

      const acceptDialog = async (dialog: import('@playwright/test').Dialog) => {
        await dialog.accept();
      };
      this.page.once('dialog', acceptDialog);
      try {
        await removeAction.click();
      } finally {
        this.page.off('dialog', acceptDialog);
      }

      const confirmButton = this.page
        .getByRole('button', { name: /^(remove|confirm|yes, remove)$/i })
        .last();
      if (await confirmButton.isVisible().catch(() => false)) {
        await confirmButton.click();
      }
    });

    await test.step(`Verify ${place} is no longer in the itinerary`, async () => {
      await expect(this.getPlaceLabel(place)).toBeHidden();
    });
  }

  getPlaceLabel(place: string): Locator {
    const mainName = place.split(',')[0];
    return this.page
      .getByText(new RegExp(`^${escapeRegExp(mainName)}(?:$|[,\\s])`, 'i'))
      .first();
  }
}

