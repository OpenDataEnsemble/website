import { expect, test } from '@playwright/test';
import { DOWNLOADS, GITHUB_ISSUES } from '../src/site';

for (const width of [390, 1440]) {
  test(`closed testing round is usable at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/community/');
    const entry = page.getByRole('link', { name: /Find a testing round/ });
    await entry.focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/community\/testing\/$/);
    await expect(
      page.getByRole('heading', { name: 'Community testing' }),
    ).toBeVisible();
    await expect(
      page.getByText('No testing round is open for public sign-ups.'),
    ).toBeVisible();
    await expect(
      page.getByRole('link', { name: /Join testing for/ }),
    ).toHaveCount(0);
    await expect(
      page.getByRole('link', { name: 'Download stable releases' }),
    ).toHaveAttribute('href', DOWNLOADS);
    const record = page.getByRole('link', { name: 'current testing record' });
    await expect(record).toHaveAttribute('href', `${GITHUB_ISSUES}/1147`);
    await record.focus();
    await page.keyboard.press('Tab');
    await expect(
      page.getByRole('link', { name: 'TestFlight guide for iPhone and Mac' }),
    ).toBeFocused();
    await expect(
      page.getByRole('link', { name: 'shared beta feedback process' }),
    ).toHaveAttribute('href', `${GITHUB_ISSUES}/1156`);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
  });
}
