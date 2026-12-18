import { expect, type Locator, type Page } from '@playwright/test';
import { handleCommonOverlays } from '../utils/overlays';

/** Page object for the Roadtrippers interactive map and itinerary planner. */
export class TripPlannerPage {
  readonly addStopButton: Locator;
  readonly searchForPlaceInput: Locator;

  constructor(private readonly page: Page) {
    this.addStopButton = page.getByRole('button', { name: /add a stop/i });
    this.searchForPlaceInput = page.getByRole('textbox', {
      name: /search for a place|search for a stop/i,
    });
  }

  /** Current URL of the planner tab, exposed for route assertions. */
  currentUrl(): string {
    return this.page.url();
  }

  /**
   * Completes the planner's post-Quick-Start onboarding:
   * 1. skips the optional trip-length calendar with Next;
   * 2. leaves the optional pre-launch stop list empty and selects Launch trip;
   * 3. waits until the interactive map itinerary is ready.
   */
  async finishQuickStartFlow(): Promise<void> {
    const plannerHost = new URL(
      process.env.PLANNER_URL ?? 'https://maps.roadtrippers.com',
    ).hostname;

    await this.page.waitForURL((url) => url.hostname === plannerHost, {
      timeout: 30_000,
    });

    // The planner tab can show its own copies of the cookie banner and promo modal.
    await handleCommonOverlays(this.page);

    const nextButton = this.page.getByRole('button', { name: /^next$/i }).first();
    await expect(
      nextButton,
      'The trip-length calendar should offer a Next button to skip this step',
    ).toBeVisible({ timeout: 15_000 });
    await nextButton.click();

    // Roadtrippers then shows an optional "Add stops" onboarding screen.
    // Leave it empty: waypoint addition is covered separately on the map.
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
    await launchTripButton.click();

    await expect(
      this.addStopButton,
      'The interactive map should be available after clicking Launch trip',
    ).toBeVisible({ timeout: 30_000 });
  }

  async addStop(place: string): Promise<void> {
    await this.addStopButton.click();
    await expect(this.searchForPlaceInput).toBeVisible();

    // Trigger planner autocomplete through real per-character keyboard events.
    await this.searchForPlaceInput.fill('');
    await this.searchForPlaceInput.pressSequentially(place, { delay: 75 });

    const suggestion = this.page
      .getByRole('option')
      .filter({ hasText: new RegExp(escapeRegExp(place.split(',')[0]), 'i') })
      .first();

    try {
      await expect(
        suggestion,
        `A search result for ${place} should appear`,
      ).toBeVisible({ timeout: 6_000 });
      await suggestion.click();
    } catch {
      // Some planner autocomplete versions expose suggestions only to keyboard navigation.
      await this.searchForPlaceInput.press('ArrowDown');
      await this.searchForPlaceInput.press('Enter');
    }

    const addToTripButton = this.page
      .getByRole('button', { name: /add to trip/i })
      .or(this.page.getByRole('link', { name: /add to trip/i }))
      .or(this.page.getByText(/^add to trip$/i))
      .last();

    await expect(
      addToTripButton,
      'The selected place should offer an Add to Trip action',
    ).toBeVisible();
    await addToTripButton.click();

    await expect(
      this.getPlaceLabel(place),
      `${place} should be visible after it is added`,
    ).toBeVisible();
  }

  async removeStop(place: string): Promise<void> {
    await this.getPlaceLabel(place).click();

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

    await expect(this.getPlaceLabel(place)).toBeHidden();
  }

  getPlaceLabel(place: string): Locator {
    const mainName = place.split(',')[0];
    return this.page
      .getByText(new RegExp(`^${escapeRegExp(mainName)}(?:$|[,\\s])`, 'i'))
      .first();
  }
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
