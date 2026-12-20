import { expect, test } from './board-fixture.js';

test('RF senders show configured actions and send on and off values', async ({ page, request }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/board.htm');

  const panel = page.locator('#panl');
  const sender = panel.locator('hdw-rfsend[microid="/rfsend/i1"]');
  const offOnly = panel.locator('hdw-rfsend[microid="/rfsend/aa"]');
  await expect(panel.locator('hdw-rfsend')).toHaveCount(8);
  await expect(sender.locator('h3')).toHaveText('rfsend/i1');
  await expect(sender.locator('h4')).toHaveText('Stern.');
  await expect(sender.locator('button[value="1"]')).toBeVisible();
  await expect(sender.locator('button[value="0"]')).toBeVisible();
  await expect(offOnly.locator('button[value="1"]')).toBeHidden();
  await expect(offOnly.locator('button[value="0"]')).toBeVisible();

  const onAction = page.waitForResponse(response =>
    response.url().includes('/api/state/rfsend/i1?value=1'));
  await sender.locator('button[value="1"]').click();
  expect((await onAction).ok()).toBeTruthy();
  await expect.poll(async () => {
    const state = await (await request.get('/api/state')).json();
    return String(state['rfsend/i1'].value);
  }).toBe('1');

  const offAction = page.waitForResponse(response =>
    response.url().includes('/api/state/rfsend/i1?value=0'));
  await sender.locator('button[value="0"]').click();
  expect((await offAction).ok()).toBeTruthy();
  await expect.poll(async () => {
    const state = await (await request.get('/api/state')).json();
    return String(state['rfsend/i1'].value);
  }).toBe('0');

  const offOnlyAction = page.waitForResponse(response =>
    response.url().includes('/api/state/rfsend/aa?value=0'));
  await offOnly.locator('button[value="0"]').click();
  expect((await offOnlyAction).ok()).toBeTruthy();

  await page.evaluate(() => {
    window.datahub.publish('rfsend.empty', { title: 'No codes' });
    window.datahub.publish('rfsend.i1', { codeOn: '' });
  });
  const empty = panel.locator('hdw-rfsend[microid="/rfsend/empty"]');
  await expect(empty.locator('button[value="1"]')).toBeHidden();
  await expect(empty.locator('button[value="0"]')).toBeHidden();
  await expect(sender.locator('button[value="1"]')).toBeHidden();
  await page.evaluate(() => window.datahub.publish('rfsend.i1', { codeOn: 'test-on' }));
  await expect(sender.locator('button[value="1"]')).toBeVisible();
  expect(errors).toEqual([]);
});

test('RF send errors are reported', async ({ page }) => {
  await page.route('**/api/state/rfsend/i2?value=1', route =>
    route.fulfill({ status: 500, body: 'failure' }));
  await page.goto('/board.htm');
  await page.locator('hdw-rfsend[microid="/rfsend/i2"] button[value="1"]').click();
  await expect(page.locator('u-toast')).toContainText('Action');
});
