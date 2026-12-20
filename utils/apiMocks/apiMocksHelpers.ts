import type { Route } from '@playwright/test';
import type { WaypointRequestBody } from './apiMocksTypes';

export function cloneJson<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

export function readRequestBody(route: Route): WaypointRequestBody | undefined {
  try {
    return route.request().postDataJSON() as WaypointRequestBody;
  } catch {
    return undefined;
  }
}

export async function respondWithError(
  route: Route,
  status: number,
  message: string,
): Promise<void> {
  await route.fulfill({
    status,
    contentType: 'application/json; charset=utf-8',
    body: JSON.stringify({ errors: [message] }),
  });
}

export function nextLockVersion(
  requestBody: WaypointRequestBody,
  currentVersion: number,
): number {
  return Math.max(requestBody.trip_lock_version ?? currentVersion, currentVersion) + 1;
}
