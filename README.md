# Roadtrippers — Playwright + TypeScript

A focused, local Playwright + TypeScript automation sample for Roadtrippers. The project demonstrates a maintainable test structure and concentrates on the product's primary purpose: planning and managing a road trip.

## Automated coverage

The project contains **6 trip-planning tests**:

| Test | User journey |
|---|---|
| 1 | Start a Quick Start trip with an origin and destination |
| 2 | Search for and add a waypoint |
| 3 | Remove a waypoint while keeping the route endpoints |
| 4 | Reorder waypoints in the itinerary |
| 5 | Rename the trip |
| 6 | Reopen a trip and verify its itinerary |

The tests do not purchase memberships, start trials, send invitations, book places, or delete trips.

**Important side-effect note:** the current scenarios create trips and edit trip data while signed in. Roadtrippers may automatically synchronize those changes to the account; the project cannot guarantee that planner actions remain local or unsaved. Each test can leave a sample trip in the selected account. Use a dedicated test account and inspect the first headed run before deciding whether to run against production.

## Requirements

- Node.js 22 or newer
- npm
- VS Code (recommended)
- A dedicated account for each environment where authentication is required

## Setup

```powershell
npm install
npx playwright install
```

Copy `.env.example` to `.env`, then configure the target URLs and credentials. `.env` is ignored by Git and must remain local.

```dotenv
TEST_ENV=test

BASE_URL_TEST=https://your-test-website.example
PLANNER_URL_TEST=https://your-test-planner.example
ROADTRIPPERS_USERNAME_TEST=your-test-username-or-email
ROADTRIPPERS_PASSWORD_TEST=your-test-password

BASE_URL_STAGE=https://your-stage-website.example
PLANNER_URL_STAGE=https://your-stage-planner.example
ROADTRIPPERS_USERNAME_STAGE=your-stage-username-or-email
ROADTRIPPERS_PASSWORD_STAGE=your-stage-password

BASE_URL_PROD=https://roadtrippers.com
PLANNER_URL_PROD=https://maps.roadtrippers.com
ROADTRIPPERS_USERNAME_PROD=your-production-test-username-or-email
ROADTRIPPERS_PASSWORD_PROD=your-production-test-password
```

Replace the test and stage placeholder URLs with your actual environments. Select the target with `TEST_ENV=test`, `TEST_ENV=stage`, or `TEST_ENV=prod` in `.env`. The test environment is the default when `TEST_ENV` is omitted.

### Where credentials are stored

Store only local credentials in `.env` using the environment-specific variable names above. Do not put credentials in TypeScript files, test data, `package.json`, or source control. The `.gitignore` already excludes `.env` and `.env.*`, while keeping `.env.example` available as a template. Never paste the real password into a commit or project issue.

If you use the same test account across environments, you can reuse the same values for the corresponding environment variables in your local `.env`. Prefer separate accounts where the environments are genuinely separate.

## Login fixture

The shared fixture in `fixtures/test.ts` exposes `authenticatedPage`. Before each test, it:

1. Reads the username and password for the selected `TEST_ENV` from environment variables.
2. Opens the Roadtrippers planner login page (`/login` under the selected `PLANNER_URL`).
3. Enters the credentials and submits the login form through the UI.
4. Confirms the browser has left the login route.
5. Provides the authenticated `Page` to the homepage and trip-planner page objects.

Tests don't need to repeat the login steps. They import the shared `test` object from `fixtures/test.ts`; the page-object fixtures depend on `authenticatedPage`, so login happens before test actions begin. A fresh browser context is used per test, which means the UI login is performed for each test.

The login page object uses accessible roles and labels based on the Roadtrippers login screen. If the site changes its login form or an additional verification step is presented, update `pages/LoginPage.ts` after inspecting the headed browser run.

## Run tests

```powershell
# Uses TEST_ENV from .env (defaults to test)
npm test

# Explicit environment selection
npm run test:test
npm run test:stage
npm run test:prod

# Visible browser in the selected environment
npm run test:headed
npm run test:headed:stage
npm run test:headed:prod

# Interactive runner / debugger use TEST_ENV from .env
npm run test:ui
npm run test:debug

# Run all three browser engines in the selected environment
npm run test:cross-browser

# TypeScript check and HTML report
npm run typecheck
npm run report
```

For the first run in any environment, use headed mode to verify the login flow, planner's actual labels, selectors, authentication state, and save behaviour. The current default test command runs Chromium sequentially with one worker. Cross-browser tests are opt-in and may create separate test trips in each browser session.

## Project structure

```text
fixtures/
  test.ts                 Shared authenticated and page-object fixtures
pages/
  HomePage.ts             Homepage trip-launcher page object
  LoginPage.ts            Login page object
  TripPlannerPage.ts      Map and itinerary page object
test-data/
  trips.ts                Reusable sample trip data
tests/
  trip-planning/
    trip-planning.spec.ts  Six core trip-planning test cases
playwright.config.ts      Environment and browser configuration
TEST_STRATEGY.md          Scope, scenarios, data and known limitations
README.md                 Setup and execution instructions
```

## Project design

The project keeps Playwright fixtures, page objects, and test data in clearly named top-level folders. There is no extra `src/` wrapper, so the main automation files are easy to find from the repository root.

- **Test cases** describe the user journeys and assertions.
- **Page objects** encapsulate login, homepage launcher and map planner interactions.
- **Fixtures** authenticate the browser and provide reusable page objects to tests.
- **Test data** centralizes deterministic route locations and unique trip names.
- **Environment configuration** selects URLs and isolated credentials without changing test code.

## Locator calibration

Roadtrippers' planner is a separate interactive web application. The initial locators use accessible names and controls described in Roadtrippers' desktop trip-planning guide. The planner's live DOM still needs confirmation in a headed run using the dedicated account. Prefer accessible roles and labels; add a `data-testid` only when a reliable semantic locator is not available.

## Safety and data handling

- Use a dedicated test account and synthetic trip data in each environment.
- The suite does not run checkout, subscriptions, bookings, invitations, or trip deletion.
- Trip creation, waypoint changes, and renaming may be saved automatically by the application. Treat them as persistent account changes unless a manual run proves otherwise.
- Never commit `.env`, credentials, cookies, or any authentication state.
- Treat traces, screenshots, videos, and HTML reports as potentially sensitive.
