import type { Page } from '@playwright/test';

export async function serverTime(page: Page, instant: Date | null) {
  await page.route('**/robots.txt', (route) =>
    instant
      ? route.fulfill({ headers: { Date: instant.toUTCString() }, body: '' })
      : route.abort(),
  );
}

export async function duringIntake(page: Page) {
  const now = new Date('2027-01-05T12:00:00+03:00');
  await page.clock.setFixedTime(now);
  await serverTime(page, now);
}
