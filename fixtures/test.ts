import { test as base, expect } from '@playwright/test';
import { HomePage } from '../pages/HomePage';

type RoadtrippersFixtures = {
  homePage: HomePage;
};

/** The homepage fixture starts unauthenticated; the trip planner opens as a popup tab. */
export const test = base.extend<RoadtrippersFixtures>({
  homePage: async ({ page }, use) => {
    await use(new HomePage(page));
  },
});

export { expect };
