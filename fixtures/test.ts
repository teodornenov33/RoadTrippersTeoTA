import { test as base, expect, type Page } from '@playwright/test';
import { HomePage } from '../pages/HomePage';
import { LoginPage } from '../pages/LoginPage';
import { TripPlannerPage } from '../pages/TripPlannerPage';

type RoadtrippersFixtures = {
  loginPage: LoginPage;
  authenticatedPage: Page;
  homePage: HomePage;
  tripPlannerPage: TripPlannerPage;
};

export const test = base.extend<RoadtrippersFixtures>({
  loginPage: async ({ page }, use) => {
    await use(new LoginPage(page));
  },
  authenticatedPage: async ({ page, loginPage }, use) => {
    const environment = (process.env.TEST_ENV ?? 'test').toUpperCase();
    const username = process.env[`ROADTRIPPERS_USERNAME_${environment}`]?.trim();
    const password = process.env[`ROADTRIPPERS_PASSWORD_${environment}`];

    if (!username || !password) {
      throw new Error(
        `Missing login credentials for TEST_ENV=${environment}. ` +
          `Set ROADTRIPPERS_USERNAME_${environment} and ROADTRIPPERS_PASSWORD_${environment} in your local .env file.`,
      );
    }

    await loginPage.goto();
    await loginPage.login(username, password);
    await use(page);
  },
  homePage: async ({ authenticatedPage }, use) => {
    await use(new HomePage(authenticatedPage));
  },
  tripPlannerPage: async ({ authenticatedPage }, use) => {
    await use(new TripPlannerPage(authenticatedPage));
  },
});

export { expect };
