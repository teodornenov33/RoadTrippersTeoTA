# Roadtrippers — Playwright + TypeScript

A focused, local Playwright + TypeScript automation sample for Roadtrippers. The project concentrates on its primary trip-planning workflows and currently exercises the public planner without signing in.

## Automated coverage

The project currently contains **2 Plan On Your Own tests**:

| Spec | Test | User journey |
|---|---|---|
| `PlanOnYourOwn.spec.ts` | Creates a trip with the selected starting point and destination | Starts a route and verifies both endpoints in the interactive map |
| `PlanOnYourOwn.spec.ts` | Adds an initial stop, replaces it with a different location and preserves the route endpoints | Verifies the initial stop is added, removed during replacement, and the replacement appears between the route endpoints |

`PlanWithAutopilot.spec.ts` is present as an example for test organization.

The Plan On Your Own scenarios stay within the Free plan's observed three-point route limit: one origin, one destination and one intermediate stop. The suite does not attempt waypoint reordering, trip renaming, saved-trip reopening or account-based persistence.

The tests do not sign in, purchase memberships, start trials, send invitations, book places, or delete trips. They create and edit routes in an anonymous browser session.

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

The project retains `test`, `stage` and `prod` environment selection. Replace the test and stage placeholder URLs with the actual URLs for environments you are using. The test environment is selected by default when `TEST_ENV` is omitted. 

*Note: The tests will work only with `prod`, since I don't have access to Test or Stage environments.*

`global-setup.ts` validates the selected environment and both target URLs once before the test workers start. It then exposes the resolved `BASE_URL` and `PLANNER_URL` values to the tests and shared utilities.

## Run tests

```powershell
# Uses TEST_ENV from .env (defaults to test)
# Run both browser engines in the selected environment
npm run test:crossBrowser

# Visible browser in the selected environment
npm run test:headed:testEnv
npm run test:headed:stageEnv
npm run test:headed:prodEnv

# Interactive runner / debugger
npm run test:ui
npm run test:debug

# Explicit environment selection
npm run test:testEnv
npm run test:stageEnv
npm run test:prodEnv

# TypeScript check and HTML report
npm run typecheck
npm run report
```

For the first run in any environment, use headed mode to confirm the public homepage flow, overlays, planner labels and selectors. All tests run sequentially by default with one worker. The main Plan On Your Own interactions use named Playwright `test.step()` sections, so the Playwright UI and HTML report show the journey as readable action groups.

## Project structure

```text
fixtures/
  test.ts                         Page-object fixtures; no authentication
pages/
  HomePage.ts                     Homepage trip launcher and autocomplete
  TripPlannerPage.ts              Planner locators and page-specific state
test-steps/
  tripPlannerSteps.ts              Named Playwright workflow and assertion steps
utils/
  tripPlannerUtils.ts              Reusable trip-planner interactions and assertions
  overlays.ts                      Shared cookie-banner and promotional-popup helpers
  apiMocks.ts                      Registers the API response mocks
  apiMocks/
    autocompleteApi.ts              Autocomplete response mock
    waypointApi.ts                  POST/DELETE waypoint route registration
    addWaypoint.ts                  Add-stop response and route updates
    removeWaypoint.ts               Remove-stop response and route updates
    tripState.ts                    In-memory ordered trip-plan state
    apiMocksHelpers.ts              Shared mock response helpers
    apiMocksTypes.ts                API mock types
  regex.ts                          Safe escaping for dynamic regular-expression matches
test-data/
  trips.ts                           Reusable sample route locations
  responses/                         Captured API response fixtures
    trip-details.json
    autocomplete.json
    add-waypoint.json
    remove-waypoint.json
tests/
  trip-planning/
    PlanOnYourOwn.spec.ts            Plan On Your Own scenarios (2 tests)
    PlanWithAutopilot.spec.ts        Autopilot scenarios (future coverage)
global-setup.ts                      Validates selected environment URLs once
playwright.config.ts                 Playwright test and browser configuration
TEST_STRATEGY.md                     Scope, scenarios, data and known limitations
README.md                            Setup and execution instructions
```

## Project design

- **Specs** are grouped by the trip-planning approach: Plan On Your Own and Plan With Autopilot.
- **Page objects** own page-specific selectors, locators and state. `TripPlannerPage.ts` is the single page object for the map planner.
- **Test steps** in `test-steps/tripPlannerSteps.ts` contain the named Playwright workflow steps shown in the UI and report.
- **Trip-planner utilities** in `utils/tripPlannerUtils.ts` contain reusable interactions and assertions called by one or more steps.
- **Shared utilities** handle cookie and promotional overlays, API response mocking and safe regular-expression matching.
- **Fixtures** create reusable page objects on Playwright's isolated page for each test. No login or account credentials are required.
- **Test data** centralizes public route locations and captured response fixtures.
- **Global setup** validates the selected environment URLs before the test run; individual tests and helpers consume the resolved values.
