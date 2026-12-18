# Roadtrippers trip-planning test strategy

## Objective

Demonstrate maintainable Playwright + TypeScript automation against Roadtrippers' central workflow: creating a road-trip route and managing its trip plan. Tests are grouped by the trip-planning approach and currently exercise the public planner without signing in.

## Spec organization

| Spec | Scope | Status |
|---|---|---|
| `PlanOnYourOwn.spec.ts` | Create a trip; replace an intermediate waypoint while preserving the endpoints | Implemented — 2 tests |
| `PlanWithAutopilot.spec.ts` | Autopilot trip-planning journeys | Placeholder — scenarios not yet implemented |

## Implemented Plan On Your Own tests

| # | Scenario | Main assertion |
|---:|---|---|
| 1 | Create a trip | The planner opens with the selected origin and destination |
| 2 | Add an initial waypoint, then replace it | The original stop is gone, the replacement appears, and origin/destination remain |

The second test first adds its initial waypoint as a separate named Playwright step. It then calls the reusable `replaceStopInTripPlanStep(currentStop, replacementStop)` function from `test-steps/tripPlannerSteps.ts`, which removes the selected stop and adds its replacement under one parent step with detailed nested actions. A separate add-only test is not needed for this focused replacement journey.

Each add action now validates the mocked POST response immediately: the new waypoint ID must differ from both route endpoints, and its previous/next links must point to the existing start and final destination. It also checks that the new waypoint appears between those endpoint labels in the rendered trip plan.

## Free-plan scope

Manual exploration confirmed a three-point route limit in the unauthenticated flow: one starting point, one destination and one intermediate stop. The tests therefore stay within that limit. They do not attempt a fourth point or assert the wording/behaviour of an upgrade prompt because that UI has not been calibrated for automation.

## Environments

The project supports three targets selected by `TEST_ENV`:

- `test` — isolated test environment.
- `stage` — staging/pre-production environment.
- `prod` — live Roadtrippers website and map planner.

Each environment uses `BASE_URL_*` and `PLANNER_URL_*` settings. No account credentials or authentication state are required. The production URL is configured explicitly; no production-domain blocking guard is applied. Test and stage URLs must be filled with the actual environment URLs before use.

## Test data and side effects

- Origin: Seattle, Washington.
- Destination: Portland, Oregon.
- First waypoint: Olympia, Washington.
- Replacement waypoint: Tacoma, Washington.
- Each test creates a fresh route in an unauthenticated browser context.
- The suite does not assert that anonymous routes persist after the browser context closes.
- Tests intentionally do not purchase memberships, start trials, book places, send invitations or delete trips.
- Chromium runs sequentially by default. Cross-browser execution is available explicitly.

## Not in scope

Authentication, saved-trip reopening, trip renaming, waypoint reordering, membership purchase, free-trial activation, checkout, bookings, invitations, account deletion, trip deletion, load/stress testing and unrelated account settings.

## Automation approach

- Use Page Object Model for the homepage launcher and map planner.
- Keep planner selectors, locators and page-specific context in the single `TripPlannerPage.ts` file.
- Put named Playwright workflow steps in `test-steps/tripPlannerSteps.ts`; the spec calls these steps to describe user journeys.
- Put reusable planner interactions and assertions used by those steps in `utils/tripPlannerUtils.ts`.
- Add named Playwright `test.step()` sections around user-visible actions so the Playwright UI and HTML report show a readable, nested journey.
- Use Playwright's default isolated page/context per test; do not create or reuse authenticated storage state.
- Prefer accessible roles and labels over brittle CSS/XPath selectors; use the planner's supplied `data-test-id` attributes for the stop-search controls and exact Places autocomplete result.
- Handle the Customer.io promotional modal, OneTrust cookie banner and planner welcome dialog through shared utilities.
- Use route mocking for the trip-details GET, autocomplete GET and waypoint POST/DELETE calls to avoid Cloudflare challenge responses.
- Match the captured add-waypoint API response contract: existing waypoint records with updated links stay in `changes.waypoints`; the newly created waypoint is returned separately as `waypoint`.
- Assert trip-plan endpoint links and displayed order rather than map tiles or pixel positions.
- Keep traces, screenshots and videos on failure for diagnostics.
- Keep tests sequential by default to limit write traffic against the live service.

## Known validation gap

The planner's trip-plan UI structure can change. The new displayed-order assertion compares the DOM order of the visible start, stop and destination labels; confirm this in a headed run if Roadtrippers changes the layout. The route mocks validate frontend handling against captured response shapes and do not validate live backend routing calculations.

## Reference material

- Homepage: https://roadtrippers.com/
- Interactive map planner: https://maps.roadtrippers.com/
- Desktop trip-planning guide: https://support.roadtrippers.com/hc/en-us/articles/200632079-Planning-a-Trip-on-Our-Website
