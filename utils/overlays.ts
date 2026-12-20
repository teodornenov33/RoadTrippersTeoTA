import { expect, type Locator, type Page } from '@playwright/test';

const COOKIE_BANNER_NAME = 'Privacy';
const COOKIE_ACCEPT_BUTTON = '#onetrust-accept-btn-handler';
const PROMOTIONAL_MODAL = '.cio-message-visible[data-message-display-type="modal"]';
const PROMOTIONAL_CLOSE_BUTTON = 'button[onclick*="message.dismiss"]';
const WELCOME_MODAL_SECTION = '#onboard-modal-view';
const WELCOME_MODAL_CLOSE_BUTTON = 'button[data-test-id="modal__button--close"]';

async function waitForOptionalVisibility(
  locator: Locator,
  timeout = 5_000,
): Promise<boolean> {
  try {
    await locator.waitFor({ state: 'visible', timeout });
    return true;
  } catch (error) {
    if (error instanceof Error && error.name === 'TimeoutError') {
      return false;
    }

    throw error;
  }
}

/**
 * Accepts the OneTrust cookie banner when it is displayed.
 * A missing banner is treated as an already-consented or non-displayed state.
 */
export async function acceptCookiesIfPresent(page: Page): Promise<void> {
  const cookieBanner = page.getByRole('alertdialog', {
    name: COOKIE_BANNER_NAME,
  });

  if (!(await waitForOptionalVisibility(cookieBanner))) {
    return;
  }

  await cookieBanner.locator(COOKIE_ACCEPT_BUTTON).click();

  await expect(
    cookieBanner,
    'The cookie banner should close after accepting cookies',
  ).toBeHidden();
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

      try {
        if (await closeButton.isVisible()) {
          await closeButton.click();
          return;
        }
      } catch (error) {
        // The third-party frame can disappear between checking and clicking.
        if (error instanceof Error && /frame was detached/i.test(error.message)) {
          continue;
        }

        throw error;
      }
    }
  }

  await page.waitForTimeout(pollIntervalMs);
}


/**
 * Closes the first-use map onboarding dialog after the trip details have loaded.
 * The supplied DOM identifies this dialog by #onboard-modal-view and its explicit
 * Close button by data-test-id="modal__button--close".
 */
export async function dismissWelcomeDialogIfPresent(page: Page): Promise<void> {
  const welcomeSection = page.locator(WELCOME_MODAL_SECTION);

  if (!(await waitForOptionalVisibility(welcomeSection))) {
    return;
  }

  const welcomeModal = welcomeSection.locator('xpath=..');
  const closeButton = welcomeModal.locator(WELCOME_MODAL_CLOSE_BUTTON);

  await expect(closeButton, 'The welcome dialog should provide a Close button').toBeVisible();
  await closeButton.click();
  await expect(
    welcomeSection,
    'The welcome dialog should close before map interaction',
  ).toBeHidden();
}

/** Runs the common cookie and marketing-overlay handlers in the expected order. */
export async function handleCommonOverlays(page: Page): Promise<void> {
  await dismissPromotionalPopupIfPresent(page);
  await acceptCookiesIfPresent(page);
}
