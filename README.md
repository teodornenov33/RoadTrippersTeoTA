# Roadtrippers — Playwright + TypeScript

A focused, local Playwright + TypeScript automation sample for Roadtrippers. The project concentrates on its primary trip-planning workflows and currently exercises the public planner without signing in.

## Automated coverage

The project currently contains **2 Plan On Your Own tests**:

| Spec | Test | User journey |
|---|---|---|
| `PlanOnYourOwn.spec.ts` | Creates a trip with the selected starting point and destination | Starts a route and verifies both endpoints in the interactive map |
| `PlanOnYourOwn.spec.ts` | Adds an initial stop, replaces it with a different location and preserves the route endpoints | Adds the first stop as its own step, then calls the reusable replacement action and verifies the final trip plan |

`PlanWithAutopilot.spec.ts` is present as a separate place for future Autopilot scenarios; no Autopilot tests have been implemented yet.

The Plan On Your Own scenarios stay within the Free plan's observed three-point route limit: one origin, one destination and one intermediate stop. The suite does not attempt waypoint reordering, trip renaming, saved-trip reopening or account-based persistence.

The tests do not sign in, purchase memberships, start trials, send invitations, book places, or delete trips. They create and edit routes in an anonymous browser session; persistence beyond that session is not part of the assertions.

## Requirements

- Node.js 22 or newer
- npm
- VS Code (recommended)

## Setup

```powershell
npm install
npx playwright install
```

Copy `.env.example` to `.env`, then configure the target URLs. `.env` is ignored by Git and must remain local.

```dotenv
TEST_ENV=prod
BASE_URL_PROD=https://roadtrippers.com
PLANNER_URL_PROD=https://maps.roadtrippers.com
```

The project retains `test`, `stage` and `prod` environment selection. Replace the test and stage placeholder URLs with the actual URLs for environments you are authorized to use. The test environment is selected by default when `TEST_ENV` is omitted.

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

# Interactive runner / debugger
npm run test:ui
npm run test:debug

# Run all three browser engines in the selected environment
npm run test:cross-browser

# TypeScript check and HTML report
npm run typecheck
npm run report
```

For the first run in any environment, use headed mode to confirm the public homepage flow, overlays, planner labels and selectors. Chromium runs sequentially by default with one worker. Cross-browser tests are opt-in. The main Plan On Your Own interactions use named Playwright `test.step()` sections, so the Playwright UI and HTML report show the journey as readable action groups.

## Project structure

```text
fixtures/
  test.ts                         Page-object fixtures; no authentication
pages/
  HomePage.ts                     Homepage trip launcher and autocomplete
  TripPlannerPage.ts              Planner locators, selectors and page-specific state
test-steps/
  tripPlannerSteps.ts              Named Playwright workflow and assertion steps
utils/
  tripPlannerUtils.ts              Reusable trip-planner interactions and assertions
  overlays.ts                     Shared cookie-banner and promotional-popup helpers
  apiMocks.ts                     Registers the API response mocks
  apiMocks/
    autocompleteApi.ts             Autocomplete response mock
    waypointApi.ts                 POST/DELETE waypoint route registration
    addWaypoint.ts                 Add-stop response and route updates
    removeWaypoint.ts              Remove-stop response and route updates
    tripState.ts                   In-memory ordered trip-plan state
    helpers.ts                     Shared mock response helpers
    types.ts                       API mock types
  regex.ts                         Safe escaping for dynamic regular-expression matches
test-data/
  trips.ts                         Reusable sample route locations
  responses/                       Captured API response fixtures
    trip-details.json
    autocomplete.json
    add-waypoint.json
    remove-waypoint.json
tests/
  trip-planning/
    PlanOnYourOwn.spec.ts           Plan On Your Own scenarios (2 tests)
    PlanWithAutopilot.spec.ts       Autopilot scenarios (future coverage)
playwright.config.ts               Environment and browser configuration
TEST_STRATEGY.md                   Scope, scenarios, data and known limitations
README.md                          Setup and execution instructions
```

## Project design

- **Specs** are grouped by the trip-planning approach: Plan On Your Own and Plan With Autopilot.
- **Page objects** own page-specific selectors, locators and state. `TripPlannerPage.ts` is the single page object for the map planner.
- **Test steps** in `test-steps/tripPlannerSteps.ts` contain the named Playwright workflow steps shown in the UI and report.
- **Trip-planner utilities** in `utils/tripPlannerUtils.ts` contain reusable interactions and assertions called by one or more steps.
- **Shared utilities** handle cookie and promotional overlays, API response mocking and safe regular-expression matching.
- **Fixtures** create reusable page objects on Playwright's isolated page for each test. No login or account credentials are required.
- **Test data** centralizes public route locations and captured response fixtures.
- **Environment configuration** selects the homepage and planner URLs without changing test code.

## Locator calibration

Roadtrippers' planner is a separate interactive web application. The page-object locators reflect the public flow and controls identified during manual exploration, but the live DOM should still be confirmed in a headed run. Prefer accessible roles and labels; use a specific `data-testid` only when a reliable semantic locator is unavailable.

## Safety and data handling

- Use synthetic route locations and only environments where you are authorized to run automated tests.
- The suite does not run checkout, subscriptions, bookings, invitations, trip deletion or account settings.
- Anonymous trip state may be handled differently by the application; the tests do not assert persistence after the browser context closes.
- Never commit `.env`, credentials, cookies or authentication state.
- Treat traces, screenshots, videos and HTML reports as potentially sensitive.
