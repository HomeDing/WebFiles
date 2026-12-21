import { expect, test } from './board-fixture.js';

test('TM1637 card renders value and brightness', async ({ page }) => {
  await page.goto('/board.htm');

  const card = page.locator('#panl hdw-tm1637[microid="/tm1637/0"]');
  await expect(card).toHaveCount(1);

  await page.evaluate(() => {
    window.datahub.publish('tm1637.0', { value: '12:34', brightness: '6' });
  });
  await expect(card.locator('[u-text="value"]')).toHaveText('12:34');
  await expect(card.locator('[u-text="brightness"]')).toHaveText('6');
});
