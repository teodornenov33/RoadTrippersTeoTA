import { expect, type Locator, type Page } from '@playwright/test';

/** Homepage trip launcher. The public homepage is the supported entry point. */
export class HomePage {
  readonly startingPointInput: Locator;
  readonly destinationInput: Locator;
  readonly planOnYourOwnOption: Locator;
  readonly goButton: Locator;

  constructor(private readonly page: Page) {
    this.startingPointInput = page.getByRole('textbox', {
      name: /starting point|start location|from/i,
    });
    this.destinationInput = page.getByRole('textbox', {
      name: /destination|end location|to/i,
    });
    this.planOnYourOwnOption = page.getByText(/plan on your own/i).first();
    this.goButton = page.getByRole('button', { name: /^go$/i });
  }

  async goto() {
    return this.page.goto('/');
  }

  async startQuickStartTrip(start: string, destination: string): Promise<void> {
    await this.goto();
    await this.planOnYourOwnOption.click();
    await this.selectLocation(this.startingPointInput, start);
    await this.selectLocation(this.destinationInput, destination);
    await this.goButton.click();
  }

  private async selectLocation(input: Locator, location: string): Promise<void> {
    await input.fill(location);
    const suggestion = this.page
      .getByRole('option')
      .filter({ hasText: new RegExp(escapeRegExp(location.split(',')[0]), 'i') })
      .first();

    try {
      await expect(suggestion).toBeVisible({ timeout: 6_000 });
      await suggestion.click();
    } catch {
      // Fallback for an autocomplete widget that supports keyboard selection
      // but does not expose accessible option roles.
      await input.press('ArrowDown');
      await input.press('Enter');
    }
  }
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
