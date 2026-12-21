import { expect, test } from './board-fixture.js';

test('BL0937 card renders measurements and switches modes', async ({ page, request }) => {
  await page.goto('/board.htm');

  const card = page.locator('#panl hdw-bl0937[microid="/bl0937/0"]');
  await expect(card).toHaveCount(1);
  await expect(card.locator('[u-text="power"]')).toBeVisible();
  await expect(card.locator('.voltage-cell')).toBeVisible();
  await expect(card.locator('.current-cell')).toBeHidden();

  await page.evaluate(() => {
    window.datahub.publish('bl0937.0', {
      mode: 'current',
      power: '118',
      current: '512',
      voltage: '230'
    });
  });
  await expect(card.locator('.current-cell')).toBeVisible();
  await expect(card.locator('.voltage-cell')).toBeHidden();
  await expect(card.locator('[u-text="power"]')).toHaveText('118');
  await expect(card.locator('[u-text="current"]')).toHaveText('512');

  const action = page.waitForRequest(request =>
    request.url().includes('/api/state/bl0937/0?mode=voltage'));
  await card.locator('button[value="voltage"]').click();
  await action;
  await expect.poll(async () => {
    const state = await (await request.get('/api/state')).json();
    return state['bl0937/0'].mode;
  }).toBe('voltage');
  await expect(card.locator('.voltage-cell')).toBeVisible();
  await expect(card.locator('.current-cell')).toBeHidden();
});
