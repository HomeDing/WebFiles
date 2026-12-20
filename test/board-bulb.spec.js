import { expect, test } from './board-fixture.js';

test('bulb board renders DataHub-backed cards and dispatches bulb actions', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/board.htm');

  const panel = page.locator('#panl');
  const color = panel.locator('hdw-color[microid="/color/0"]');
  const select = panel.locator('hdw-select[microid="/select/scenes"] select');
  const light = panel.locator('hdw-light[microid="/my9291/0"]');
  const scenes = panel.locator('hdw-scenes').first();

  await expect(color).toHaveCount(1);
  await expect(panel.locator('hdw-switch[microid="/switch/0"]')).toHaveCount(1);
  await expect(light).toHaveCount(1);
  await expect(scenes.locator('button[data-scene-id="scene/warm"]')).toHaveText('warm');
  await expect(select.locator('option')).toHaveCount(5);
  await expect(select.locator('option').nth(1)).toHaveText('TV');
  await expect(color.locator('[data-white-label]')).toBeVisible();
  await expect(color.locator('input[name="white"]')).toHaveValue('32');

  await page.evaluate(() => {
    window.datahub.publish('color.0', {
      value: 'x14010203',
      brightness: '60',
      duration: '3000'
    });
    window.datahub.publish('my9291.0', {
      value: 'x200a0b0c',
      brightness: '99'
    });
  });
  await expect(color.locator('[name="color"]')).toHaveValue('#010203');
  await expect(color.locator('input[name="white"]')).toHaveValue('20');
  await expect(color.locator('output[name="white"]')).toHaveText('20');
  await expect(color.locator('[name="brightness"]')).toHaveValue('60');
  await expect(color.locator('[name="duration"]')).toHaveValue('3000');
  await expect(light.locator('output').first()).toHaveText('x200a0b0c');
  await expect(light.locator('[u-color="value"]')).toHaveCSS('background-color', 'rgb(10, 11, 12)');

  const colorAction = page.waitForRequest(request =>
    request.url().includes('/api/state/color/0?value=x14112233'));
  await color.locator('[name="color"]').evaluate(input => {
    input.value = '#112233';
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await colorAction;

  const selectAction = page.waitForRequest(request =>
    request.url().includes('/api/state/select/scenes?index=1'));
  await select.selectOption('TV');
  await selectAction;

  const sceneAction = page.waitForRequest(request =>
    request.url().includes('/api/state/scene/warm?start=1'));
  await scenes.locator('button[data-scene-id="scene/warm"]').click();
  await sceneAction;

  await scenes.evaluate(element => {
    const parent = element.parentElement;
    element.remove();
    parent.append(element);
  });
  await page.evaluate(() => {
    window.datahub.publish('scene.warm', { title: 'warm-again' });
  });
  await expect(panel.locator('hdw-scenes button[data-scene-id="scene/warm"]')).toHaveText('warm-again');

  expect(errors).toEqual([]);
});

test('scene card retains the legacy hub fallback on ding.htm', async ({ page }) => {
  await page.goto('/ding.htm');

  const scene = page.locator('#panl hdw-scenes');
  await expect(scene.locator('button[data-scene-id="scene/warm"]')).toHaveText('warm');
  expect(await page.evaluate(() => window.datahub)).toBeFalsy();
});
