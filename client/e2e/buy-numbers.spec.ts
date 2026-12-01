import { test, expect } from './fixtures/auth';

/**
 * SMS checkout is intentionally offline while providers are updated
 * (SMS_VERIFICATION_TEMPORARILY_UNAVAILABLE = true on BuyNumbersPage).
 * These tests assert the live maintenance notice until that flag is flipped.
 */
test.describe('Buy Numbers', () => {
  test('shows SMS updating notice with support links', async ({ authedPage: page }) => {
    await page.goto('/buy-numbers');
    await expect(page.getByRole('heading', { name: /sms verification is being updated/i })).toBeVisible({
      timeout: 20_000,
    });
    await expect(page.getByText(/working on sms verification/i)).toBeVisible();
    await expect(page.getByRole('link', { name: /contact on telegram/i })).toBeVisible();
    await expect(page.getByRole('link', { name: /message on whatsapp/i })).toBeVisible();
    await expect(page.getByRole('link', { name: /open support page/i })).toBeVisible();
  });

  test('service routes also show the updating notice', async ({ authedPage: page }) => {
    await page.goto('/buy-numbers/service-1');
    await expect(page.getByRole('heading', { name: /sms verification is being updated/i })).toBeVisible({
      timeout: 20_000,
    });

    await page.goto('/buy-numbers/service-2');
    await expect(page.getByRole('heading', { name: /sms verification is being updated/i })).toBeVisible({
      timeout: 20_000,
    });
  });
});
