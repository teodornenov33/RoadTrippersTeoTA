# Roadtrippers — Playwright + TypeScript

A focused, local Playwright + TypeScript automation sample for Roadtrippers.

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

The tests do not purchase memberships, start trials, send invitations or book places.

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

```dotenv
TEST_ENV=test

BASE_URL_TEST=https://test-roadtrippers.com
PLANNER_URL_TEST=https://test-maps.roadtrippers.com

BASE_URL_STAGE=https://stage-roadtrippers.com
PLANNER_URL_STAGE=https://stage-maps.roadtrippers.com

BASE_URL_PROD=https://roadtrippers.com
PLANNER_URL_PROD=https://maps.roadtrippers.com
```

Select the target environment in `.env` with `TEST_ENV=test`, `TEST_ENV=stage`, or `TEST_ENV=prod` in `.env`. The test environment is the default when `TEST_ENV` is omitted.

## Sign in once per environment

Authentication state is stored separately so that a test account or cookies from one environment are not accidentally reused in another:

```powershell
npm run auth:setup:test
npm run auth:setup:stage
npm run auth:setup:prod
```

Each command opens a browser. Sign in with the dedicated account for that environment, confirm that both the website and map planner are authenticated, and press Enter in the terminal. The resulting session files are:

```text
playwright/.auth/test.json
playwright/.auth/stage.json
playwright/.auth/prod.json
```

Run the corresponding setup command again when that environment's session expires.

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

For the first run in any environment, use headed mode to verify the planner's actual labels, selectors, authentication state, and save behaviour. The current default test command runs Chromium sequentially with one worker. Cross-browser tests are opt-in and may create separate test trips in each browser session.

## Project structure

```text
src/
  fixtures/                 Shared Playwright fixtures
  pages/                    Homepage and trip-planner page objects
  test-data/                Reusable sample trip data
tests/
  trip-planning/            Six core trip-planning test cases
scripts/
  save-auth-state.mjs       Per-environment manual sign-in and storage-state setup
playwright/
  .auth/                    Environment-specific saved sessions (git-ignored)
playwright.config.ts        Environment and browser configuration
TEST_STRATEGY.md            Scope, scenarios, data and known limitations
README.md                   Setup and execution instructions
```

## Project design

- **Test cases** describe the user journeys and assertions.
- **Page objects** encapsulate interactions with the homepage launcher and trip planner.
- **Fixtures** provide reusable page objects to each test.
- **Test data** centralizes deterministic route locations and unique trip names.
- **Environment configuration** selects URLs and isolated authentication state without changing the test code.

## Locator calibration

Roadtrippers' planner is a separate interactive web application. The initial locators use accessible names and controls described in Roadtrippers' desktop trip-planning guide. The planner's live DOM still needs validation in a headed run using the dedicated account. Prefer accessible roles and labels; add a `data-testid` only when a reliable semantic locator is not available.

## Safety and data handling

- Use a dedicated test account and synthetic trip data in each environment.
- The suite does not run checkout, subscriptions, bookings, invitations, or trip deletion.
- Trip creation, waypoint changes, and renaming may be saved automatically by the application. Treat them as persistent account changes unless a manual run proves otherwise.
- Each test creates its own sample trip and does not clean it up automatically.
- Do not commit `.env`, credentials, cookies, or any file under `playwright/.auth/`.
- Treat traces, screenshots, videos, and HTML reports as potentially sensitive.
