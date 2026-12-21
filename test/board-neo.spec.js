import { expect, test } from './board-fixture.js';

test('neo cards render and dispatch stripe actions', async ({ page }) => {
  await page.goto('/board.htm');

  const card = page.locator('#panl hdw-stripe[microid="/neo/bar"]');
  await expect(card).toHaveCount(1);
  await page.evaluate(() => {
    window.datahub.publish('neo.bar', {
      mode: 'rainbow',
      duration: '500',
      effectlength: '64'
    });
  });
  await expect(card.locator('[u-text="mode"]')).toHaveText('rainbow');
  await expect(card.locator('input[u-value="duration"]')).toHaveValue('500');
  await expect(card.locator('input[u-value="effectlength"]')).toHaveValue('64');

  const durationAction = page.waitForRequest(request =>
    request.url().includes('/api/state/neo/bar?duration=600ms'));
  await card.locator('input[u-value="duration"]').evaluate(input => {
    input.value = '600';
    input.dispatchEvent(new Event('change', { bubbles: true }));
  });
  await durationAction;

  const modeAction = page.waitForRequest(request =>
    request.url().includes('/api/state/neo/bar?mode=flow'));
  await card.locator('button[value="flow"]').click();
  await modeAction;
});
