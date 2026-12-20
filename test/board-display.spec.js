import { expect, test } from './board-fixture.js';

test('display card renders and updates its display surface', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/board.htm');

  const card = page.locator('#panl hdw-display[microid="/displayssd1306/0"]');
  await expect(card).toBeVisible();
  await expect(card.locator('.display')).toHaveCSS('width', '128px');
  await expect(card.locator('.display')).toHaveCSS('height', '64px');

  await page.evaluate(() => {
    window.datahub.publish('displayssd1306.0', {
      width: '128',
      height: '64',
      rotation: '0',
      background: 'x102030'
    });
  });
  await expect(card.locator('.display')).toHaveCSS('width', '128px');
  await expect(card.locator('.display')).toHaveCSS('height', '64px');
  await expect(card.locator('.display')).toHaveCSS('zoom', '2');
  await expect(card.locator('.display')).toHaveCSS('background-color', 'rgb(16, 32, 48)');
  expect(errors).toEqual([]);
});

test('display items render text dot line and button in the display', async ({ page, request }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/board.htm');

  await expect(page.locator('#panl hdw-displaytext[microid="/displaytext/time"]')).toHaveCount(1);
  await expect(page.locator('#panl hdw-displaydot[microid="/displaydot/d"]')).toHaveCount(1);
  await expect(page.locator('#panl hdw-displayline[microid="/displayline/h1"]')).toHaveCount(1);

  await page.evaluate(() => {
    window.datahub.publish('displaytext.time', {
      value: '12:34',
      prefix: 'T:',
      postfix: ' h',
      fontsize: '12',
      x: '10',
      y: '20'
    });
    window.datahub.publish('displaydot.d', { value: '1', x: '42', y: '2' });
    window.datahub.publish('displayline.h1', {
      x: '1',
      y: '38',
      x1: '127',
      y1: '38',
      stroke: '2',
      color: 'xff0000'
    });
  });

  const surface = page.locator('#panl hdw-display .display');
  const text = surface.locator('span.text').filter({ hasText: 'T:12:34' });
  await expect(text).toHaveText('T:12:34\u00a0h');
  await expect(text).toHaveCSS('font-size', '12px');
  await expect(surface.locator('span.dot')).toHaveClass(/active/);
  await expect(surface.locator('line')).toHaveAttribute('x1', '1');
  await expect(surface.locator('line')).toHaveAttribute('x2', '127');
  await expect(surface.locator('line')).toHaveAttribute('stroke-width', '2');

  await page.evaluate(() => window.datahub.publish('displaybutton.test', {
    text: 'OK',
    x: '5',
    y: '5',
    w: '30',
    h: '12'
  }));
  const buttonCard = page.locator('#panl hdw-displaybutton[microid="/displaybutton/test"]');
  await expect(buttonCard).toHaveCount(1);
  await expect(surface.locator('button.but')).toHaveText('OK');
  const action = page.waitForRequest(req =>
    req.url().includes('/api/state/displaybutton/test?action=click'));
  await surface.locator('button.but').click();
  await action;

  expect(errors).toEqual([]);
});

test('display page switches hide and show item pages', async ({ page, request }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/board.htm');

  const card = page.locator('#panl hdw-display[microid="/displayssd1306/0"]');
  await expect(card).toBeVisible();
  await page.evaluate(() => window.datahub.publish('displayssd1306.0', { page: '1' }));
  await expect(card.locator('.display span.text').filter({ hasText: '#1' })).toBeVisible();
  await expect(card.locator('.display span.text').filter({ hasText: '#0' })).toBeHidden();
  await expect(card.locator('.display span.dot')).toBeHidden();
  await expect(card.locator('.display line')).toBeHidden();

  await page.evaluate(() => window.datahub.publish('displayssd1306.0', { page: '2' }));
  await expect(card.locator('.display span.text').filter({ hasText: '#1' })).toBeHidden();
  await expect(card.locator('.display span.dot')).toBeVisible();
  await expect(card.locator('.display line')).toBeVisible();

  const plusAction = page.waitForRequest(request =>
    request.url().includes('/api/state/displayssd1306/0?addpage=1'));
  await card.locator('svg.icon[u-action="addpage"][value="1"]').click();
  await plusAction;
  await expect.poll(async () => {
    const response = await request.get('/api/state/displayssd1306/0');
    return response.ok() ? String((await response.json()).page) : '';
  }).toBe('2');
  await expect.poll(async () => {
    return page.evaluate(() => window.datahub.get('displayssd1306.0')?.page);
  }).toBe('2');

  const minusAction = page.waitForRequest(request =>
    request.url().includes('/api/state/displayssd1306/0?addpage=-1'));
  await card.locator('svg.icon[u-action="addpage"][value="-1"]').click();
  await minusAction;
  await expect.poll(async () => {
    const response = await request.get('/api/state/displayssd1306/0');
    return response.ok() ? String((await response.json()).page) : '';
  }).toBe('1');
  await expect.poll(async () => {
    return page.evaluate(() => window.datahub.get('displayssd1306.0')?.page);
  }).toBe('1');

  expect(errors).toEqual([]);
});
