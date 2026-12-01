import { test, expect, dismissBlockingOverlays } from './fixtures/auth';

/**
 * Opens wallet purchase UI without completing a charge.
 * Run against production:
 *   E2E_BASE_URL=https://www.nexlogs.site npm run test:e2e -- marketplace-purchase-ui --project=chromium
 */
test.describe('Marketplace purchase UI', () => {
  test('opens product modal with Buy control (no charge)', async ({ authedPage: page }) => {
    await page.goto('/featured');
    await dismissBlockingOverlays(page);
    await page.keyboard.press('Escape');

    await expect(page.getByRole('heading', { name: /featured products/i })).toBeVisible({
      timeout: 20_000,
    });

    const viewProducts = page.getByRole('button', { name: /view products/i }).first();
    await expect(viewProducts).toBeVisible({ timeout: 25_000 });
    await viewProducts.click();

    const dialog = page.getByRole('dialog').first();
    await expect(dialog).toBeVisible({ timeout: 20_000 });
    await expect(dialog.getByRole('button', { name: /^buy$/i }).first()).toBeVisible({
      timeout: 15_000,
    });

    // Close without buying — do not charge wallet
    await page.keyboard.press('Escape');
  });

  test('RDP purchase page shows plans and Purchase buttons', async ({ authedPage: page }) => {
    await page.goto('/purchase-rdp');
    await dismissBlockingOverlays(page);
    await page.keyboard.press('Escape');

    await expect(page.getByText(/rdp|server|plan/i).first()).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole('button', { name: /^purchase$/i }).first()).toBeVisible({
      timeout: 20_000,
    });
  });
});
