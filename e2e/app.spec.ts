import { expect, test } from '@playwright/test';

test('loads, adjusts a slider, toggles nominal, and re-runs', async ({ page }) => {
  await page.goto('/');

  await expect(page.getByRole('heading', { name: 'Wealth forecast' })).toBeVisible();
  await expect(page.getByText('Median at 95')).toBeVisible();
  await expect(page.getByLabel('Net worth fan chart')).toBeVisible();

  // Range inputs can't be text-filled; drive the native value setter + event.
  await page
    .getByLabel('Volatility slider')
    .evaluate((el) => {
      const input = el as HTMLInputElement;
      const setter = Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        'value',
      )!.set!;
      setter.call(input, '20');
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new Event('change', { bubbles: true }));
    });
  await expect.poll(() => new URL(page.url()).searchParams.get('vol')).toBe('20');

  await page.getByRole('button', { name: 'Nominal $' }).click();
  await expect(page.getByRole('button', { name: 'Nominal $' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );

  const seedBefore = new URL(page.url()).searchParams.get('seed');
  await page.getByRole('button', { name: '↻ Re-run' }).click();
  await expect
    .poll(() => new URL(page.url()).searchParams.get('seed'))
    .not.toBe(seedBefore);
});