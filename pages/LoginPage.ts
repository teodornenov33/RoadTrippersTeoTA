import { expect, type Locator, type Page } from '@playwright/test';

/** Login page for the Roadtrippers map planner. */
export class LoginPage {
  readonly usernameInput: Locator;
  readonly passwordInput: Locator;
  readonly loginButton: Locator;
  readonly promotionalCloseButton: Locator;
  readonly cookieBanner: Locator;

  constructor(private readonly page: Page) {
    this.usernameInput = page.getByRole('textbox', {
      name: /username or email address/i,
    });
    this.passwordInput = page.locator('[data-test-id="login-form__input--password"]');
    this.loginButton = page.getByRole('button', { name: /^log in$/i });
    this.promotionalCloseButton = page.locator('button:has(img[src*="CIOpopup_White"])');
    this.cookieBanner = page.getByRole('alertdialog', {
      name: 'Privacy',
    });
  }

  async goto(): Promise<void> {
    const plannerURL = process.env.PLANNER_URL;
    if (!plannerURL) {
      throw new Error('PLANNER_URL is not configured. Check the selected environment in .env.');
    }

    // Roadtrippers hosts its browser login page on the map-planner application.
    await this.page.goto(new URL('/login', plannerURL).toString());
    await expect(this.usernameInput, 'The Roadtrippers username/email field should be visible').toBeVisible();
  }

  async login(username: string, password: string): Promise<void> {
    await this.page.waitForLoadState('networkidle');
    await this.dismissPromotionalPopupIfPresent();
    await this.acceptCookiesIfPresent();

    await this.usernameInput.fill(username);
    await this.passwordInput.fill(password);
    await this.loginButton.click();

    // A successful login should leave the /login route. If authentication fails,
    // Playwright reports the timeout with the login page still available in the trace.
    await expect(this.page).not.toHaveURL(/\/login(?:[/?#]|$)/, { timeout: 20_000 });
  }

  async acceptCookiesIfPresent(): Promise<void> {
    if (await this.cookieBanner.isVisible().catch(() => false)) {
      await this.cookieBanner.getByRole('button', {
        name: 'Accept All Cookies',
      }).click();

      await expect(this.cookieBanner).toBeHidden();
    }
  }

  async dismissPromotionalPopupIfPresent(): Promise<void> {
    const modalSelector =
      '.cio-message-visible[data-message-display-type="modal"]';

    const closeButtonSelector =
      'button[onclick*="message.dismiss"]';

    const timeout = 5000;
    const interval = 200;
    const startTime = Date.now();

    while (Date.now() - startTime < timeout) {
      for (const frame of this.page.frames()) {
        const modal = frame.locator(modalSelector).first();

        if (await modal.isVisible().catch(() => false)) {
          const closeButton = modal.locator(closeButtonSelector);

          await expect(closeButton).toBeVisible({
            timeout: 2000,
          });

          await closeButton.click();

          // await expect(modal).toBeHidden({
          //   timeout: 5000,
          // });

          console.log('[LoginPage] Promotional modal dismissed.');
          return;
        }
      }

      await this.page.waitForTimeout(interval);
    }

    console.log('[LoginPage] No promotional modal detected.');
  }
}
