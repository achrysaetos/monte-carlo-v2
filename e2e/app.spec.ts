import { expect, test } from '@playwright/test';

test('loads, adjusts a slider, toggles units, and re-runs', async ({ page }) => {
  await page.goto('/');

  await expect(page.getByRole('heading', { name: 'Wealth forecast' })).toBeVisible();
  await expect(page.getByText('Median at 60')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Net worth over time' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'At a glance' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Net worth by age' })).toBeVisible();
  await expect(page.getByText('Monte Carlo Portfolio Simulation')).toBeVisible();
  const chart = page.getByLabel('Net worth fan chart');
  await expect(chart).toBeVisible();
  expect((await chart.boundingBox())?.width ?? 0).toBeGreaterThan(250);
  await expect(page.locator('canvas')).toBeVisible();

  // Range inputs can't be text-filled; drive the native value setter + event.
  await page.getByRole('button', { name: 'Market' }).click();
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

  await page.getByRole('button', { name: 'Real $' }).click();
  await expect(page.getByRole('button', { name: 'Real $' })).toHaveAttribute('aria-pressed', 'true');

  await page.getByRole('button', { name: 'Benchmark' }).click();
  await expect
    .poll(() => new URL(page.url()).searchParams.get('overlay'))
    .toBe('bench');
  await expect(page.getByRole('button', { name: 'Benchmark' })).toHaveAttribute('aria-pressed', 'true');

  await page.getByRole('button', { name: 'Sample paths' }).click();
  await expect
    .poll(() => new URL(page.url()).searchParams.get('overlay'))
    .toBe('paths');

  await page.getByLabel('Scenario').selectOption('invest-1m-at-30');
  await expect
    .poll(() => new URL(page.url()).searchParams.get('bal'))
    .toBe('1000000');

  await page.getByLabel('Own a home').check();
  await expect
    .poll(() => new URL(page.url()).searchParams.get('home'))
    .toBe('true');
  await expect(page.getByRole('columnheader', { name: 'Home value' })).toBeVisible();

  const seedBefore = new URL(page.url()).searchParams.get('seed');
  await page.getByRole('button', { name: '↻ Re-run' }).click();
  await expect
    .poll(() => new URL(page.url()).searchParams.get('seed'))
    .not.toBe(seedBefore);
});

test('keeps controls and chart usable on a narrow viewport', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');

  await expect(page.getByRole('button', { name: 'Open controls' })).toBeVisible();
  const chart = page.getByLabel('Net worth fan chart');
  await expect(chart).toBeVisible();
  expect((await chart.boundingBox())?.width ?? 0).toBeGreaterThan(250);

  await page.getByRole('button', { name: 'Open controls' }).click();
  await expect(page.getByRole('button', { name: 'Close controls' }).first()).toHaveAttribute(
    'aria-expanded',
    'true',
  );
  await expect(page.getByRole('complementary', { name: 'Forecast controls' })).toBeVisible();
});

test('normalizes malformed numeric URL values before simulation', async ({ page }) => {
  await page.goto('/?age=30&horizon=31.5&sims=500.5');

  await expect
    .poll(() => new URL(page.url()).searchParams.get('horizon'))
    .toBe('32');
  await expect.poll(() => new URL(page.url()).searchParams.get('sims')).toBe('500');
  await expect(page.getByText('Median at 32')).toBeVisible();
});
