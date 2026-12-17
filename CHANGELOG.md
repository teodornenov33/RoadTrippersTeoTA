# Changelog

## 1.6.0

- Flattened the project structure by moving fixtures, page objects, and test data out of `src/` into clearly named top-level folders.
- Updated test imports, TypeScript includes, and README project structure.

## 1.5.0

- Added a dedicated Roadtrippers `LoginPage` page object.
- Added an `authenticatedPage` fixture that logs in before each test.
- Added per-environment username/password variables to `.env.example`.
- Removed the manual storage-state setup script and saved-auth-state dependency.
- Updated setup documentation and TypeScript module resolution to `NodeNext`.

## 1.4.0

- Refocused the project documentation and configuration on local test execution, the six trip-planning scenarios, and maintainable project structure.
- Simplified test reporting for local runs.

## 1.3.0

- Added test, stage, and production environment selection through `TEST_ENV`.
- Added separate homepage/planner URLs and authentication storage per environment.
- Added cross-platform npm scripts for environment-specific authentication and test runs.
- Removed the production-domain guard; production is now an explicit selectable environment.
- Documented that trip creation and edits may be automatically persisted by the application.

## 1.2.0

- Replaced broad homepage/help-center smoke tests with six tests focused on core trip planning.
- Added trip creation, waypoint add/remove/reorder, trip rename, and saved-trip reopening scenarios.
- Added manual authenticated-session setup using a dedicated test account.
- Made Chromium sequential the default to reduce write traffic; kept Firefox and WebKit as opt-in runs.
- Removed the unsupported assumption that the `/get-started/` page is a meaningful user-navigation path.
