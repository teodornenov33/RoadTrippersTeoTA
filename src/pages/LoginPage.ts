import { expect, type Locator, type Page } from '@playwright/test';

/** Login page for the Roadtrippers map planner. */
export class LoginPage {
  readonly usernameInput: Locator;
  readonly passwordInput: Locator;
  readonly loginButton: Locator;

  constructor(private readonly page: Page) {
    this.usernameInput = page.getByRole('textbox', {
      name: /username or email address/i,
    });
    this.passwordInput = page.getByLabel(/password/i);
    this.loginButton = page.getByRole('button', { name: /^log in$/i });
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
    await this.usernameInput.fill(username);
    await this.passwordInput.fill(password);
    await this.loginButton.click();

    // A successful login should leave the /login route. If authentication fails,
    // Playwright reports the timeout with the login page still available in the trace.
    await expect(this.page).not.toHaveURL(/\/login(?:[/?#]|$)/, { timeout: 20_000 });
  }
}
