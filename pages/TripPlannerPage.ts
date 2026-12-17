import { expect, type Locator, type Page } from '@playwright/test';

/** Page object for the Roadtrippers interactive map and itinerary planner. */
export class TripPlannerPage {
  readonly addStopButton: Locator;
  readonly searchForPlaceInput: Locator;
  readonly tripSettingsControl: Locator;
  readonly closeTripControl: Locator;
  readonly myTripsControl: Locator;

  constructor(private readonly page: Page) {
    this.addStopButton = page.getByRole('button', { name: /add a stop/i });
    this.searchForPlaceInput = page.getByRole('textbox', {
      name: /search for a place|search for a stop/i,
    });
    this.tripSettingsControl = page.getByText(/trip settings/i).first();
    this.closeTripControl = page.getByText(/^close trip$/i).first();
    this.myTripsControl = page.getByText(/^my trips$/i).first();
  }

  /** Complete the optional Quick Start questions and open the map itinerary. */
  async finishQuickStartFlow(): Promise<void> {
    const plannerHost = process.env.PLANNER_URL
      ? new URL(process.env.PLANNER_URL).hostname
      : 'maps.roadtrippers.com';

    await this.page.waitForURL((url) => url.hostname === plannerHost, {
      timeout: 30_000,
    });

    const quickStartChoice = this.page
      .getByRole('button', { name: /quick start|plan on your own/i })
      .first();
    const quickStartTextChoice = this.page
      .getByText(/quick start|plan on your own/i)
      .first();

    if (await quickStartChoice.isVisible().catch(() => false)) {
      await quickStartChoice.click();
    } else if (await quickStartTextChoice.isVisible().catch(() => false)) {
      await quickStartTextChoice.click();
    }

    for (let step = 0; step < 6; step += 1) {
      if (await this.addStopButton.isVisible().catch(() => false)) {
        return;
      }

      const launchButton = this.page
        .getByRole('button', { name: /^launch( trip)?$/i })
        .first();
      if (await launchButton.isVisible().catch(() => false)) {
        await launchButton.click();
        continue;
      }

      const nextButton = this.page.getByRole('button', { name: /^next$/i }).first();
      if (await nextButton.isVisible().catch(() => false)) {
        await nextButton.click();
        continue;
      }

      const skipButton = this.page.getByRole('button', { name: /^skip$/i }).first();
      if (await skipButton.isVisible().catch(() => false)) {
        await skipButton.click();
        continue;
      }

      throw new Error(
        'Quick Start stopped on an unexpected screen. Inspect the trace and update the page-object locator for this wizard step.',
      );
    }

    await expect(this.addStopButton, 'The map itinerary should open after Quick Start').toBeVisible();
  }

  async addStop(place: string): Promise<void> {
    await this.addStopButton.click();
    await expect(this.searchForPlaceInput).toBeVisible();
    await this.searchForPlaceInput.fill(place);

    const suggestion = this.page
      .getByRole('option')
      .filter({ hasText: new RegExp(escapeRegExp(place.split(',')[0]), 'i') })
      .first();

    try {
      await expect(suggestion, `A search result for ${place} should appear`).toBeVisible({
        timeout: 6_000,
      });
      await suggestion.click();
    } catch {
      // Keyboard fallback for planner autocomplete widgets without option roles.
      await this.searchForPlaceInput.press('ArrowDown');
      await this.searchForPlaceInput.press('Enter');
    }

    const addToTripButton = this.page
      .getByRole('button', { name: /add to trip/i })
      .or(this.page.getByRole('link', { name: /add to trip/i }))
      .or(this.page.getByText(/^add to trip$/i))
      .last();

    await expect(addToTripButton, 'The selected place should offer an Add to Trip action').toBeVisible();
    await addToTripButton.click();

    await expect(this.getPlaceLabel(place), `${place} should be visible after it is added`).toBeVisible();
  }

  async removeStop(place: string): Promise<void> {
    await this.getPlaceLabel(place).click();

    const removeAction = this.page
      .getByText(/remove waypoint/i)
      .last();

    await expect(removeAction, 'The selected waypoint should offer a remove action').toBeVisible();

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

  async reorderStops(draggedPlace: string, targetPlace: string): Promise<void> {
    const dragged = this.getPlaceLabel(draggedPlace);
    const target = this.getPlaceLabel(targetPlace);

    await expect(dragged).toBeVisible();
    await expect(target).toBeVisible();
    await dragged.dragTo(target);

    const draggedBox = await dragged.boundingBox();
    const targetBox = await target.boundingBox();
    expect(draggedBox, `${draggedPlace} should remain visible after reordering`).not.toBeNull();
    expect(targetBox, `${targetPlace} should remain visible after reordering`).not.toBeNull();
    expect(draggedBox!.y, `${draggedPlace} should now appear before ${targetPlace}`).toBeLessThan(
      targetBox!.y,
    );
  }

  async renameTrip(name: string): Promise<void> {
    await this.tripSettingsControl.click();
    const nameInput = this.page.getByRole('textbox', { name: /trip name|name/i }).first();
    await expect(nameInput).toBeVisible();
    await nameInput.fill(name);

    const saveButton = this.page.getByRole('button', { name: /^save$/i }).last();
    await saveButton.click();
    await expect(this.page.getByText(name, { exact: true }).first()).toBeVisible();
  }

  async closeAndReopenTrip(name: string): Promise<void> {
    await this.closeTripControl.click();
    await this.myTripsControl.click();
    await this.page.getByText(name, { exact: true }).last().click();
    await expect(this.addStopButton).toBeVisible();
  }

  getPlaceLabel(place: string): Locator {
    const mainName = place.split(',')[0];
    return this.page.getByText(new RegExp(`^${escapeRegExp(mainName)}(?:$|[,\\s])`, 'i')).first();
  }
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
