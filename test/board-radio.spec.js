import { expect, test } from './board-fixture.js';

test('radio and LCD cards render and dispatch radio actions', async ({ page, request }) => {
  await page.goto('/board.htm');

  const radio = page.locator('#panl hdw-radio[microid="/radio/r"]');
  const lcd = page.locator('#panl hdw-displaylcd[microid="/displaylcd/0"]');
  await expect(radio).toHaveCount(1);
  await expect(lcd).toHaveCount(1);
  await expect(radio.locator('[u-text="frequency"]')).toHaveText('8930');
  await page.evaluate(() => {
    window.datahub.publish('radio.r', {
      frequency: '8930',
      stationname: '        ',
      rssi: '63'
    });
  });
  await expect(radio.locator('[u-text="stationname"]')).toHaveText('        ');

  const frequencyAction = page.waitForResponse(response =>
    response.url().includes('/api/state/radio/r?frequency=9440'));
  await radio.locator('button[value="9440"]').click();
  expect((await frequencyAction).ok()).toBeTruthy();
  await expect.poll(async () => {
    const state = await (await request.get('/api/state')).json();
    return String(state['radio/r'].frequency);
  }).toBe('9440');
  await expect(radio.locator('[u-text="frequency"]')).toHaveText('9440');
});
