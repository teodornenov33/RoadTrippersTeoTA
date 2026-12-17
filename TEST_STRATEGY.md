# Roadtrippers trip-planning test strategy

## Objective

Demonstrate maintainable Playwright + TypeScript automation against Roadtrippers' central workflow: creating a road-trip route and managing its itinerary. Keep the automated scope deliberately small and high-value.

## Implemented tests

| # | Scenario | Main assertion |
|---:|---|---|
| 1 | Create a Quick Start trip | The planner opens with the selected start and destination |
| 2 | Add a waypoint | The searched place appears in the itinerary |
| 3 | Remove a waypoint | The removed place disappears while the route endpoints remain |
| 4 | Reorder waypoints | The dragged stop appears before the target stop in the itinerary |
| 5 | Rename a trip | The updated name appears in Trip Settings / trip header |
| 6 | Reopen a trip | The route and added waypoint are still present |

## Environments

The project supports three targets selected by `TEST_ENV`:

- `test` — isolated test environment.
- `stage` — staging/pre-production environment.
- `prod` — live Roadtrippers website and map planner.

Each environment has its own `BASE_URL_*`, `PLANNER_URL_*`, `ROADTRIPPERS_USERNAME_*`, and `ROADTRIPPERS_PASSWORD_*` settings. The production URL is configured explicitly; no production-domain blocking guard is applied. Test and stage URLs must be filled with the actual environment URLs before use.

## Test data and side effects

- Origin: Seattle, Washington.
- Destination: Portland, Oregon.
- Additional stops: Olympia and Tacoma, Washington.
- Each test creates its own trip in the authenticated account.
- Waypoint changes and trip renaming may be automatically synchronized by the application. The test framework cannot promise those interactions are local-only or unsaved.
- Tests intentionally do not delete trips. This avoids destructive cleanup and leaves evidence to inspect manually. Use a disposable account and manually clean its test data only when appropriate.
- Chromium runs sequentially by default. Cross-browser execution is available explicitly and may create separate test data in each browser session.

## Not in scope

Membership purchase, free-trial activation, checkout, bookings, invitations, account deletion, trip deletion, load/stress testing, and unrelated account settings.

## Automation approach

- Use Page Object Model for the homepage launcher and map planner.
- Prefer accessible roles and labels over brittle CSS/XPath selectors.
- Use the `authenticatedPage` fixture to log in through the UI before each test. Read environment-specific credentials from the local `.env` file; never store credentials in the repository. The fixture obtains the login form through `LoginPage` and then makes the authenticated browser page available to the page objects.
- Assert itinerary content and order rather than map tiles or pixel positions.
- Keep traces, screenshots, and videos on failure for diagnostics.
- Keep tests sequential by default to limit write traffic against a single account.

## Known validation gap

Roadtrippers documents the high-level desktop workflow: choose an origin and destination, choose Quick Start / Plan on your own, advance through optional trip questions, launch the map itinerary, add stops, remove or drag waypoints, edit trip details, and reopen trips from My Trips. The exact accessible names and DOM structure of the interactive planner still need confirmation in a headed run for each environment. Update Page Object locators if the live UI labels differ; do not hide locator failures with broad selectors or arbitrary sleeps.

## Reference material

- Homepage: https://roadtrippers.com/
- Interactive map planner: https://maps.roadtrippers.com/
- Desktop trip-planning guide: https://support.roadtrippers.com/hc/en-us/articles/200632079-Planning-a-Trip-on-Our-Website
