import { expect, test } from './board-fixture.js';

test('PWM cards display simulator values with a meter on the right', async ({ page, request }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/board.htm');

  const card = page.locator('#panl hdw-pwmout[microid="/pwmout/led"]');
  const defaultCard = page.locator('#panl hdw-pwmout[microid="/pwmout/default"]');
  const meter = card.locator('u-vmeter');
  const svg = meter.locator('svg');
  const fill = meter.locator('#fill');
  await expect(page.locator('#panl hdw-pwmout')).toHaveCount(2);
  await expect(card.locator('h3')).toHaveText('LED');
  await expect(card.locator('[u-text="value"]')).toHaveText('42');
  await expect(card.locator('[u-text="range"]')).toHaveText('255');
  await expect(svg).toHaveAttribute('aria-valuemax', '255');
  await expect(svg).toHaveAttribute('aria-valuenow', '42');
  expect(Number(await fill.getAttribute('height'))).toBeCloseTo(200 * 42 / 255, 5);
  await expect(defaultCard.locator('u-vmeter svg')).toHaveAttribute('aria-valuemax', '255');
  await expect(defaultCard.locator('u-vmeter svg')).toHaveAttribute('aria-valuenow', '127');

  const valueBox = await card.locator('[u-text="range"]').boundingBox();
  const meterBox = await meter.boundingBox();
  expect(meterBox.x).toBeGreaterThan(valueBox.x + valueBox.width);

  try {
    expect((await request.get('/api/state/pwmout/led?value=128')).ok()).toBeTruthy();
    await page.evaluate(() => window.updateState());
    await expect(card.locator('[u-text="value"]')).toHaveText('128');
    await expect(svg).toHaveAttribute('aria-valuenow', '128');
    expect(Number(await fill.getAttribute('height'))).toBeCloseTo(200 * 128 / 255, 5);
    await expect(defaultCard.locator('u-vmeter svg')).toHaveAttribute('aria-valuenow', '127');

    await card.locator('.setconfig').click();
    await expect(page.locator('#configElement h2')).toHaveText('pwmout/led Configuration');
    expect(errors).toEqual([]);
  } finally {
    await request.get('/api/state/pwmout/led?value=42');
  }
});

test('PWM meter responds to range, value, missing data and reconnects', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/board.htm');
  const card = page.locator('#panl hdw-pwmout[microid="/pwmout/led"]');
  const svg = card.locator('u-vmeter svg');
  const fill = card.locator('u-vmeter #fill');
  await expect(svg).toHaveAttribute('aria-valuenow', '42');

  await page.evaluate(() => window.datahub.publish('pwmout.led', { range: '100', value: '150' }));
  await expect(card.locator('[u-text="value"]')).toHaveText('150');
  await expect(svg).toHaveAttribute('aria-valuemax', '100');
  await expect(svg).toHaveAttribute('aria-valuenow', '100');
  await expect(fill).toHaveAttribute('height', '200');

  await page.evaluate(() => window.datahub.publish('pwmout.led', { value: '0' }));
  await expect(svg).toHaveAttribute('aria-valuenow', '0');
  await expect(fill).toHaveAttribute('height', '0');
  await page.evaluate(() => window.datahub.publish('pwmout.led', { range: '0' }));
  await expect(svg).toHaveAttribute('aria-invalid', 'true');
  await page.evaluate(() => window.datahub.publish('pwmout.led', { range: '100', value: '50' }));
  await expect(svg).toHaveAttribute('aria-invalid', 'false');
  await expect(fill).toHaveAttribute('height', '100');

  await card.evaluate(element => {
    const parent = element.parentElement;
    element.remove();
    parent.append(element);
  });
  await expect(svg).toHaveAttribute('aria-valuemax', '100');
  await expect(svg).toHaveAttribute('aria-valuenow', '50');
  await page.evaluate(() => window.datahub.publish('pwmout.led.value', undefined));
  await expect(card.locator('[u-text="value"]')).toBeEmpty();
  await expect(svg).not.toHaveAttribute('aria-valuenow', /.+/);
  await expect(fill).toHaveAttribute('height', '0');
  await page.evaluate(() => window.datahub.publish('pwmout.led.range', undefined));
  await expect(svg).toHaveAttribute('aria-valuemax', '255');
  expect(errors).toEqual([]);
});
