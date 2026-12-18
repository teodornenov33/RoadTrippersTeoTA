import type { Route } from '@playwright/test';
import autocompleteResponses from '../../test-data/responses/autocomplete.json';

/** Handles GET /api/v2/autocomplete from the shared planner API route. */
export async function handleAutocompleteApiRequest(route: Route): Promise<void> {
  const request = route.request();
  if (request.method() !== 'GET') {
    await route.continue();
    return;
  }

  const requestUrl = new URL(request.url());
  const requestedText = requestUrl.searchParams.get('query') ?? '';
  const cityName = requestedText.split(',')[0].trim().toLowerCase();
  const response = autocompleteResponses[cityName as keyof typeof autocompleteResponses];

  console.info(
    response
      ? `[Autocomplete API mock] Intercepted query "${requestedText}"`
      : `[Autocomplete API mock] No fixture for query "${requestedText}"; returning no results`,
  );

  await route.fulfill({
    status: 200,
    contentType: 'application/json; charset=utf-8',
    body: JSON.stringify(response ?? { items: [] }),
  });
}
