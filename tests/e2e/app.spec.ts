import { expect, test, type Page } from '@playwright/test';

// Each test gets a fresh browser context, so storage starts empty every time.

async function openApp(page: Page) {
  await page.goto('/');
  await expect(page.getByTestId('sync-summary')).toBeVisible();
}

async function logVisit(page: Page, visit: { shop: string; outcome: string; note?: string }) {
  await page.getByRole('button', { name: /Log a visit/ }).click();
  await page.getByLabel('Shop name').fill(visit.shop);
  await page.getByRole('radio', { name: visit.outcome }).click();
  if (visit.note) await page.getByLabel('Note').fill(visit.note);
  await page.getByRole('button', { name: 'Save visit' }).click();
  // Saving returns to the list once the visit is stored.
  await expect(page.getByRole('button', { name: /Log a visit/ })).toBeVisible();
}

function card(page: Page, shop: string) {
  return page.getByTestId('visit-card').filter({ hasText: shop });
}

function summary(page: Page) {
  return page.getByTestId('sync-summary');
}

function noSignalSwitch(page: Page) {
  return page.getByRole('switch', { name: 'Simulate no signal' });
}

test.describe('logging visits', () => {
  test('starts empty and online', async ({ page }) => {
    await openApp(page);

    await expect(summary(page)).toHaveText('Online. Nothing waiting to send.');
    await expect(page.getByText('No visits logged today yet.')).toBeVisible();
  });

  test('logs a visit, shows it on today’s list and syncs it', async ({ page }) => {
    await openApp(page);

    await logVisit(page, { shop: 'Sharma General Store', outcome: 'Order placed', note: 'Wants 2 cases next week' });

    const visit = card(page, 'Sharma General Store');
    await expect(visit).toContainText('Order placed');
    await expect(visit).toContainText('Wants 2 cases next week');
    await expect(visit.getByTestId('sync-badge')).toHaveText('✓ Synced');
    await expect(summary(page)).toHaveText('All visits sent.');
    await expect(page.getByText('No visits logged today yet.')).toBeHidden();
  });

  test('will not save without a shop name and an outcome', async ({ page }) => {
    await openApp(page);
    await page.getByRole('button', { name: /Log a visit/ }).click();

    await page.getByRole('button', { name: 'Save visit' }).click();
    await expect(page.getByTestId('form-error')).toHaveText('Enter the shop name.');

    await page.getByLabel('Shop name').fill('Gupta Medicals');
    await page.getByRole('button', { name: 'Save visit' }).click();
    await expect(page.getByTestId('form-error')).toHaveText('Pick an outcome.');

    await page.getByRole('radio', { name: 'Shop closed' }).click();
    await page.getByRole('button', { name: 'Save visit' }).click();
    await expect(card(page, 'Gupta Medicals')).toContainText('Shop closed');
  });

  test('lists the newest visit first', async ({ page }) => {
    await openApp(page);

    await logVisit(page, { shop: 'First Shop', outcome: 'Not interested' });
    await logVisit(page, { shop: 'Second Shop', outcome: 'Follow-up needed' });

    const cards = page.getByTestId('visit-card');
    await expect(cards).toHaveCount(2);
    await expect(cards.nth(0)).toContainText('Second Shop');
    await expect(cards.nth(1)).toContainText('First Shop');
  });
});

test.describe('no signal', () => {
  test('keeps a visit logged with no signal, retries it, and sends it when signal returns', async ({ page }) => {
    await openApp(page);
    await noSignalSwitch(page).click();
    await expect(summary(page)).toContainText('No signal.');

    await logVisit(page, { shop: 'Verma Kirana', outcome: 'Order placed' });

    const badge = card(page, 'Verma Kirana').getByTestId('sync-badge');
    await expect(badge).toContainText('Not sent · retrying');
    await expect(badge).toContainText('No signal · 1 try so far · saved on phone');
    await expect(summary(page)).toHaveText('No signal. 1 visit saved on this phone will send when signal returns.');

    // The automatic retry (about 5s later) also fails while there's still no signal.
    await expect(badge).toContainText('2 tries so far', { timeout: 10_000 });

    // Signal returns: it sends straight away instead of waiting out the next delay.
    await noSignalSwitch(page).click();
    await expect(badge).toHaveText('✓ Synced');
    await expect(summary(page)).toHaveText('All visits sent.');
  });

  test('handles a real network drop the same way', async ({ page, context }) => {
    await openApp(page);
    await context.setOffline(true);
    await expect(summary(page)).toContainText('No signal.');

    await logVisit(page, { shop: 'Offline Traders', outcome: 'Follow-up needed' });
    const badge = card(page, 'Offline Traders').getByTestId('sync-badge');
    await expect(badge).toContainText('Not sent · retrying');

    await context.setOffline(false);
    await expect(badge).toHaveText('✓ Synced');
  });
});

test.describe('restart', () => {
  test('a visit still unsent when the app closes is there on reopening, and is sent on launch', async ({ page }) => {
    await openApp(page);
    await noSignalSwitch(page).click();
    await logVisit(page, { shop: 'Patel Stores', outcome: 'Order placed', note: 'Restart me' });
    await expect(card(page, 'Patel Stores').getByTestId('sync-badge')).toContainText('Not sent');

    await page.reload(); // the "no signal" switch is not saved, so the app relaunches online

    const visit = card(page, 'Patel Stores');
    await expect(visit).toContainText('Restart me');
    await expect(visit.getByTestId('sync-badge')).toHaveText('✓ Synced');
  });

  test('synced visits are still listed after a restart', async ({ page }) => {
    await openApp(page);
    await logVisit(page, { shop: 'Kumar Bakery', outcome: 'Not interested' });
    await expect(card(page, 'Kumar Bakery').getByTestId('sync-badge')).toHaveText('✓ Synced');

    await page.reload();

    await expect(card(page, 'Kumar Bakery').getByTestId('sync-badge')).toHaveText('✓ Synced');
    await expect(summary(page)).toHaveText('All visits sent.');
  });
});
