import { expect, type Page } from '@playwright/test';

const COOKIE_BANNER_NAME = 'Privacy';
const COOKIE_ACCEPT_BUTTON = '#onetrust-accept-btn-handler';
const PROMOTIONAL_MODAL = '.cio-message-visible[data-message-display-type="modal"]';
const PROMOTIONAL_CLOSE_BUTTON = 'button[onclick*="message.dismiss"]';

/**
 * Accepts the OneTrust cookie banner when it is displayed.
 * A missing banner is treated as an already-consented or non-displayed state.
 */
export async function acceptCookiesIfPresent(page: Page): Promise<void> {
  const cookieBanner = page.getByRole('alertdialog', { name: COOKIE_BANNER_NAME });

  try {
    await cookieBanner.waitFor({ state: 'visible', timeout: 1_500 });
  } catch {
    return;
  }

  await cookieBanner.locator(COOKIE_ACCEPT_BUTTON).click();
  await expect(cookieBanner, 'The cookie banner should close after accepting cookies').toBeHidden({
    timeout: 5_000,
  });
}

/**
 * Dismisses the Customer.io promotional modal if it appears in the page or a frame.
 * The modal is optional, so the helper continues when no modal is detected.
 */
export async function dismissPromotionalPopupIfPresent(page: Page): Promise<void> {
  const timeoutMs = 3_000;
  const pollIntervalMs = 200;
  const deadline = Date.now() + timeoutMs;

  while (Date.now() < deadline) {
    for (const frame of page.frames()) {
      const closeButton = frame
        .locator(`${PROMOTIONAL_MODAL} ${PROMOTIONAL_CLOSE_BUTTON}`)
        .first();

      if (await closeButton.isVisible().catch(() => false)) {
        await closeButton.click();
        return;
      }
    }

    await page.waitForTimeout(pollIntervalMs);
  }
}

/** Runs the common cookie and marketing-overlay handlers in the expected order. */
export async function handleCommonOverlays(page: Page): Promise<void> {
  await dismissPromotionalPopupIfPresent(page);
  await acceptCookiesIfPresent(page);
}
