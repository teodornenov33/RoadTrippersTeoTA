# Roadtrippers trip-planning test strategy

## Objective

Demonstrate maintainable Playwright + TypeScript automation against Roadtrippers' central workflow: creating a road-trip route and managing its itinerary. Tests are grouped by the trip-planning approach and currently exercise the public planner without signing in.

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

The second test first adds its initial waypoint as a separate named Playwright step. It then calls the reusable `replaceStop(currentStop, replacementStop)` page-object method, which removes the selected stop and adds the replacement under one parent step with detailed nested actions. A separate add-only test is not needed for this focused replacement journey.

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
- Keep the remove-and-add sequence in a reusable `replaceStop(currentStop, replacementStop)` method so the spec describes the journey while the page object owns the interaction details.
- Add named Playwright `test.step()` sections around user-visible actions so the Playwright UI and HTML report show a readable, nested journey.
- Use Playwright's default isolated page/context per test; do not create or reuse authenticated storage state.
- Prefer accessible roles and labels over brittle CSS/XPath selectors; use the planner's supplied `data-test-id` attributes for the stop-search controls and exact Places autocomplete result.
- Handle the Customer.io promotional modal, OneTrust cookie banner and planner welcome dialog through shared utilities.
- Use route mocking for the trip-details GET where required by the test environment; this validates frontend behaviour against a captured response, not the live backend operation.
- Assert itinerary content rather than map tiles or pixel positions.
- Keep traces, screenshots and videos on failure for diagnostics.
- Keep tests sequential by default to limit write traffic against the live service.

## Known validation gap

The high-level public flow was manually verified, including the three-point limit. Some planner API calls may be intercepted with captured responses due to Cloudflare challenges. The exact accessible names and DOM structure of the interactive planner still need confirmation in a headed run. Update Page Object locators if the live UI labels differ; do not hide locator failures with broad selectors or arbitrary sleeps.

## Reference material

- Homepage: https://roadtrippers.com/
- Interactive map planner: https://maps.roadtrippers.com/
- Desktop trip-planning guide: https://support.roadtrippers.com/hc/en-us/articles/200632079-Planning-a-Trip-on-Our-Website
