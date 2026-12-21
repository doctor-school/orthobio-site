import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

import { expectNoColumnOverlap, expectNoHeadingSpill } from './_layout';
import { serverTime } from './_submission-clock';
import { measureOverflow, OVERFLOW_WIDTHS } from './_overflow';

const lastSecond = new Date('2027-01-10T23:59:59+03:00');
const cutoff = new Date('2027-01-11T00:00:00+03:00');
const guide = '/participants/zapolnit-zayavku';
const paths = ['/', '/participants', guide, '/faq', '/registration'];

async function checkClosed(page: Page, path: string) {
  await expect(page.locator('html')).toHaveAttribute('data-intake', 'closed');
  if (path === '/faq') await page.getByText(/Каковы сроки подачи/).click();
  const main = page.locator('main');
  const text = (await main.innerText()).replace(/\s+/g, ' ');
  expect(text).toMatch(/завершён/i);
  expect(text).toContain('10 января 2027');
  expect(text).not.toMatch(/продлён|Начать заявку|Новая заявка|Как заполнить заявку|Кто может подать/);
  if (path === '/participants') {
    await expect(main.getByRole('link', { name: /^Войти в кабинет/ })).toBeVisible();
    await expect(main.getByRole('link', { name: /Статусы и доработка/ })).toHaveAttribute('href', guide);
    await expect(page.locator('#accommodation')).toHaveCount(1);
  }
  if (path === guide) {
    await expect(page).toHaveTitle(/Статусы\s+и\s+доработка\s+заявок/);
    await expect(main.locator('img')).toHaveCount(0);
    await expect(main.getByRole('link', { name: /войдите в кабинет/ })).toHaveAttribute('href', '/participants#podat-materialy');
    expect(text).toContain('Отправить снова');
    expect(text).toContain('На доработке');
  }
  if (path === '/registration') {
    await expect(page.locator('[data-signup-state="open"]')).toBeVisible();
    expect(text).toContain('22 апреля 2027');
  }
}

for (const width of OVERFLOW_WIDTHS) {
  for (const path of paths) {
    test(`closed submissions at Moscow midnight: ${path} at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.clock.setFixedTime(cutoff);
      await serverTime(page, cutoff);
      await page.goto(path);
      await checkClosed(page, path);
      expect(await measureOverflow(page)).toBeLessThanOrEqual(0);
      await expectNoHeadingSpill(page, path);
      await expectNoColumnOverlap(page, path);
      const results = await new AxeBuilder({ page }).analyze();
      expect(results.violations.filter((v) => ['critical', 'serious'].includes(v.impact ?? ''))).toEqual([]);
    });
  }
}

test('a long-lived tab closes at midnight even offline, with no reload', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-01T00:00:00+03:00') });
  await page.clock.pauseAt(new Date('2026-12-02T00:00:00+03:00'));
  await serverTime(page, null);
  await page.goto(guide);
  await page.clock.fastForward(2_147_483_647);
  await page.clock.fastForward(lastSecond.getTime() - await page.evaluate(() => Date.now()));
  await expect(page.locator('#zapolnit-zayavku-1')).toContainText('Новая заявка');
  await page.clock.fastForward(999);
  await expect(page.locator('html')).toHaveAttribute('data-intake', 'open');
  await page.clock.fastForward(1);
  await checkClosed(page, guide);
});

test('server time corrects both fast and slow clocks on page restore', async ({ page }) => {
  await page.clock.setFixedTime(cutoff);
  await serverTime(page, new Date('2027-01-08T09:00:00+03:00'));
  await page.goto('/participants#podat-materialy');
  await expect(page.locator('html')).toHaveAttribute('data-intake', 'open');
  await expect(page.locator('#podat-materialy-1')).toContainText('Кто может подать материалы');
  await serverTime(page, cutoff);
  await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })));
  await checkClosed(page, '/participants');
});
