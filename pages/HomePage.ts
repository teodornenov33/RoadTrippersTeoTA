import { expect, test, type Locator, type Page } from '@playwright/test';
import { handleCommonOverlays } from '../utils/overlays';
import { escapeRegExp } from '../utils/regex';

/** Homepage trip launcher. The public homepage is the supported entry point. */
export class HomePage {
  readonly page: Page;
  readonly startingPointInput: Locator;
  readonly destinationInput: Locator;
  readonly planOnYourOwnOption: Locator;
  readonly goButton: Locator;

  constructor(page: Page) {
    this.page = page;
    this.startingPointInput = page.getByRole('textbox', {
      name: /starting point|start location|from/i,
    });
    this.destinationInput = page.getByRole('textbox', {
      name: /destination|end location|to/i,
    });
    this.planOnYourOwnOption = page.getByText(/plan on your own/i).first();
    this.goButton = page.getByRole('button', { name: /^go$/i });
  }

  async goto(): Promise<void> {
    await test.step('Open the Roadtrippers homepage', async () => {
      await this.page.goto('/');
    });

    await test.step('Handle homepage cookie and promotional overlays', async () => {
      await handleCommonOverlays(this.page);
    });
  }

  /**
   * Starts a trip from the homepage and returns the newly opened planner tab.
   * Roadtrippers opens maps.roadtrippers.com in a separate tab after Go.
   */
  async startQuickStartTrip(start: string, destination: string): Promise<Page> {
    await this.goto();

    await test.step('Choose Plan on your own', async () => {
      await this.planOnYourOwnOption.click();
    });

    await this.selectLocation(this.startingPointInput, start, 'starting point');
    await this.selectLocation(this.destinationInput, destination, 'destination');

    return test.step('Open the trip planner in a new tab', async () => {
      // Register the popup listener before clicking Go so the new tab cannot be missed.
      const plannerTabPromise = this.page.waitForEvent('popup', { timeout: 30_000 });
      await this.goButton.click();
      const plannerTab = await plannerTabPromise;

      const plannerHost = new URL(
        process.env.PLANNER_URL ?? 'https://maps.roadtrippers.com',
      ).hostname;

      await plannerTab.waitForURL((url) => url.hostname === plannerHost, {
        timeout: 30_000,
      });
      await plannerTab.waitForLoadState('domcontentloaded');

      return plannerTab;
    });
  }

  /** Select a real autocomplete result; typing a location alone is not sufficient. */
  private async selectLocation(
    input: Locator,
    location: string,
    fieldName: 'starting point' | 'destination',
  ): Promise<void> {
    await test.step(`Enter and select the ${fieldName}: ${location}`, async () => {
      // Roadtrippers' homepage autocomplete responds to per-character keyboard events.
      await input.fill('');
      await input.pressSequentially(location, { delay: 75 });

      const suggestion = this.page
        .locator('li.autocomplete_item')
        .filter({
          hasText: new RegExp(
            `^${escapeRegExp(location.split(',')[0].trim())}(?:,|$)`,
            'i',
          ),
        })
        .first();

      await expect(
        suggestion,
        `Roadtrippers should show an autocomplete suggestion for ${location}`,
      ).toBeVisible({ timeout: 8_000 });
      await expect(suggestion).toHaveAttribute('data-value', location);
      await suggestion.click();
      await expect(
        input,
        `${location} should be selected from the autocomplete list`,
      ).toHaveValue(location);
    });
  }
}
