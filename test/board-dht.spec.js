import { expect, test } from './board-fixture.js';

test('renders DHT cards and synchronizes data hub updates', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/board.htm');

  const panel = page.locator('#panl');
  await expect(panel.locator('hdw-air[microid="/dht/on"]')).toHaveCount(1);
  await expect(panel.locator('hdw-log')).toHaveCount(2);
  await expect(panel.locator('hdw-log').nth(0).locator('u-linechart .chartline')).toHaveCount(1);
  await expect(panel.locator('hdw-log').nth(1).locator('u-linechart .chartline')).toHaveCount(1);
  await expect(panel.locator('hdw-reference[microid="/reference/temp"]')).toHaveCount(1);
  await expect(panel.locator('hdw-digitalvalue[microid="/digitalout/heater"]')).toHaveCount(1);
  const card = panel.locator('hdw-value[microid="/value/target"]');
  await expect(card).toHaveCount(1);
  await expect(card.locator('input')).toHaveAttribute('min', '12');
  await expect(card.locator('input')).toHaveAttribute('max', '40');
  await expect(panel.locator('hdw-air [u-display="temperature"]')).toBeVisible();
  await expect(panel.locator('hdw-air [u-display="humidity"]')).toBeVisible();

  await page.evaluate(() => {
    window.datahub.publish('dht.on', { temperature: '23.50', humidity: '47.50' });
    window.datahub.publish('value.target', { min: '10', max: '30', step: '2', value: '22' });
  });
  await expect(panel.locator('hdw-air [u-display="temperature"]')).toContainText('23.50');
  await expect(card.locator('input')).toHaveValue('22');
  await expect(card.locator('input')).toHaveAttribute('step', '2');
  expect(await page.evaluate(() => window.hub.read('/value/target/value'))).toBe('22');

  await card.evaluate(element => {
    const parent = element.parentElement;
    element.remove();
    parent.append(element);
  });
  await expect(card.locator('input')).toHaveValue('22');
  await expect(card.locator('input')).toHaveAttribute('min', '10');
  await expect(card.locator('input')).toHaveAttribute('max', '30');
  await page.evaluate(async () => {
    const { micro } = await import('/micro.js');
    const legacy = document.createElement('div');
    legacy.setAttribute('u-is', 'generic');
    legacy.setAttribute('microID', '/value/target');
    legacy.innerHTML = '<span u-text="value"></span>';
    document.body.append(legacy);
    micro.attach(legacy);
    window.datahub.publish('value.target', { value: '24' });
  });
  await expect(page.locator('body > [u-is="generic"] span')).toHaveText('24');
  await expect(card.locator('input')).toHaveValue('24');
  await page.evaluate(() => {
    window.datahub.publish('value.second', { value: '150', max: '200', min: '100', step: '10' });
  });
  const second = panel.locator('hdw-value[microid="/value/second"]');
  await expect(second.locator('input')).toHaveValue('150');
  await expect(second.locator('input')).toHaveAttribute('min', '100');
  await expect(card.locator('input')).toHaveValue('24');
  expect(errors).toEqual([]);
});

test('value changes reach the simulated device and configuration opens', async ({ page, request }) => {
  const originalState = await (await request.get('/api/state')).json();
  const originalValue = originalState['value/target'].value;
  try {
    await page.goto('/board.htm');
    const card = page.locator('#panl hdw-value[microid="/value/target"]');
    const input = card.locator('input');
    await expect(input).toHaveAttribute('min', '12');

    const action = page.waitForRequest(request =>
      request.url().includes('/api/state/value/target?value=24'));
    await input.evaluate(element => {
      element.value = '24';
      element.dispatchEvent(new Event('change', { bubbles: true }));
    });
    await action;
    await expect.poll(async () => {
      const state = await (await request.get('/api/state')).json();
      return String(state['value/target'].value);
    }).toBe('24');
    await expect(card.locator('output')).toHaveText('24');

    await card.locator('.setconfig').click();
    const dialog = page.locator('#configElement');
    await expect(dialog).toBeVisible();
    await expect(dialog.locator('h2')).toHaveText('value/target Configuration');
    await expect(dialog.locator('input[name="min"]')).toHaveValue('12');
  } finally {
    await request.get('/api/state/value/target', { params: { value: String(originalValue) } });
  }
});

test('system elements use the SFC generic fallback', async ({ page }) => {
  await page.goto('/board.htm#sys=true');
  const panel = page.locator('#panl');
  await expect(panel.locator('hdw-generic[microid="/device/0"]')).toHaveCount(1);
  await expect(panel.locator('hdw-generic[microid="/ota/0"]')).toHaveCount(1);
  await expect(panel.locator('hdw-value[microid="/value/target"]')).toHaveCount(1);
});

test('prefers SFC mappings and preserves legacy template fallback', async ({ page }) => {
  await page.route('**/elements.json', async route => {
    const response = await route.fetch();
    const definitions = await response.json();
    definitions.sample = { sfc: 'hdw-value', ui: 'dallas' };
    definitions.legacyalias = { ui: 'dallas' };
    definitions.legacytype = { ui: 'dallas' };
    definitions.unknownalias = { ui: 'missing-template' };
    await route.fulfill({ response, json: definitions });
  });
  await page.route('**/board-templates.htm', async route => {
    const response = await route.fetch();
    const body = await response.text();
    await route.fulfill({
      response,
      body: body +
        '<div u-control="sample" microID="${id}">Wrong template</div>' +
        '<div class="card" u-control="legacytype" microID="${id}">Type template</div>',
    });
  });
  await page.goto('/board.htm');
  await expect(page.locator('#panl hdw-value[microid="/value/target"]')).toHaveCount(1);
  await page.evaluate(() => {
    window.datahub.publish('sample.first', { title: 'Mapped', value: '12' });
    window.datahub.publish('legacyalias.first', { temperature: '21' });
    window.datahub.publish('legacytype.first', { value: '1' });
    window.datahub.publish('unknownalias.first', { value: '7' });
    window.datahub.publish('sample.first', { value: '13' });
  });

  const mapped = page.locator('#panl hdw-value[microid="/sample/first"]');
  await expect(mapped).toHaveCount(1);
  await expect(mapped).toHaveClass('card');
  await expect(mapped).toHaveId('/sample/first');
  await expect(mapped).not.toHaveAttribute('u-control');
  await expect(mapped.locator('input')).toHaveValue('13');
  await expect(page.locator('#panl [u-control="dallas"][microid="/legacyalias/first"] [u-text="temperature"]')).toHaveText('21');
  await expect(page.locator('#panl [u-control="legacytype"][microid="/legacytype/first"]')).toHaveText('Type template');
  await expect(page.locator('#panl hdw-generic[microid="/unknownalias/first"] output')).toHaveText('7');
});

test('reports an unregistered SFC instead of using a legacy template', async ({ page }) => {
  await page.route('**/elements.json', async route => {
    const response = await route.fetch();
    const definitions = await response.json();
    definitions.dht.sfc = 'hdw-not-registered';
    await route.fulfill({ response, json: definitions });
  });
  await page.route('**/board-templates.htm', async route => {
    const response = await route.fetch();
    const body = await response.text();
    await route.fulfill({
      response,
      body: body + '<div u-control="dht" microID="${id}">Wrong template</div>',
    });
  });
  await page.goto('/board.htm');
  await expect(page.locator('u-toast')).toContainText('Board component "hdw-not-registered" for /dht/on is not registered.');
  await expect(page.locator('#panl [microid="/dht/on"]')).toHaveCount(0);
  await expect(page.locator('#panl hdw-value[microid="/value/target"]')).toHaveCount(1);
});

test('reports a rejected action', async ({ page }) => {
  await page.route('**/api/state/value/target?value=26', route =>
    route.fulfill({ status: 500, body: 'failure' }));
  await page.goto('/board.htm');
  const input = page.locator('#panl hdw-value input');
  await expect(input).toHaveAttribute('min', '12');
  await input.evaluate(element => {
    element.value = '26';
    element.dispatchEvent(new Event('change', { bubbles: true }));
  });
  await expect(page.locator('u-toast')).toContainText('Action');
});

test('preserves placeholders on reconnect and rebinds when microid changes', async ({ page }) => {
  await page.goto('/board.htm');
  const air = page.locator('#panl hdw-air[microid="/dht/on"]');
  await expect(air).toHaveCount(1);
  await air.evaluate(element => {
    element.dataset.testid = 'rebound-air';
    window.datahub.publish('dht.on', { temperature: '23.50', humidity: '47.50' });
    const parent = element.parentElement;
    element.remove();
    parent.append(element);
    window.datahub.publish('dht.on', { temperature: '24.50' });
  });
  const rebound = page.getByTestId('rebound-air');
  await expect(rebound.locator('[u-display="temperature"]')).toContainText('24.50');

  await page.evaluate(() => {
    window.datahub.publish('dht.other', { temperature: '25.50' });
    document.querySelector('[data-testid="rebound-air"]').setAttribute('microid', '/dht/other');
    window.datahub.publish('dht.on', { temperature: '26.50' });
  });
  await expect(rebound.locator('[u-display="temperature"]')).toContainText('25.50');
  await expect(rebound.locator('[u-display="humidity"]')).toBeHidden();

  await page.evaluate(() => window.datahub.publish('dht.other', { temperature: undefined }));
  await expect(rebound.locator('[u-display="temperature"]')).toBeHidden();
  await expect(rebound.locator('[u-display="temperature"] span')).toHaveText('');
  await page.evaluate(() => {
    window.datahub.publish('dht.other', { temperature: '27.50' });
    window.datahub.publish('dht.other.temperature', undefined);
  });
  await expect(rebound.locator('[u-display="temperature"]')).toBeHidden();
  await expect(rebound.locator('[u-display="temperature"] span')).toHaveText('');
});

test('button cards resubscribe after reconnecting', async ({ page }) => {
  await page.goto('/board.htm');
  await expect(page.locator('#panl hdw-value')).toHaveCount(1);
  await page.evaluate(() => window.datahub.publish('button.manual', { title: 'Before' }));
  const button = page.locator('#panl hdw-button[microid="/button/manual"]');
  await expect(button.locator('button')).toHaveText('Before');
  await button.evaluate(element => {
    const parent = element.parentElement;
    element.remove();
    parent.append(element);
    window.datahub.publish('button.manual', { title: 'After' });
  });
  await expect(button.locator('button')).toHaveText('After');
});

test('generic cards rebind with the legacy hub', async ({ page }) => {
  await page.goto('/ding.htm');
  await page.waitForFunction(() => window.hub && customElements.get('hdw-generic'));
  await page.evaluate(async () => {
    const { micro } = await import('/micro.js');
    document.querySelector('#u-templates').insertAdjacentHTML(
      'beforeend', '<hdw-generic u-control="test-card" microid="${id}"></hdw-generic>');
    micro.insertTemplate(document.querySelector('#panl'), 'test-card', { id: '/test/first' });
    window.hub.publishValue('/test/first', 'value', 'before');
  });
  const card = page.locator('#panl hdw-generic[u-control="test-card"]');
  await expect(card.locator('output')).toHaveText('before');
  await card.evaluate(element => {
    element.setAttribute('microid', '/test/second');
    window.hub.publishValue('/test/second', 'value', 'after');
    window.hub.publishValue('/test/first', 'value', 'stale');
  });
  await expect(card.locator('output')).toHaveText('after');
  await card.evaluate(element => {
    const parent = element.parentElement;
    element.remove();
    parent.append(element);
    window.hub.publishValue('/test/second', 'value', 'reconnected');
  });
  await expect(card.locator('output')).toHaveText('reconnected');
});

test('dispatches action lists in order with encoded values and continues after errors', async ({ page }) => {
  await page.goto('/board.htm');
  const card = page.locator('#panl hdw-value[microid="/value/target"]');
  await expect(card).toHaveCount(1);
  await card.evaluate(element => {
    const originalFetch = window.fetch;
    window.actionTest = { urls: [], active: 0, maxActive: 0, refreshes: 0 };
    window.updateState = () => window.actionTest.refreshes++;
    window.fetch = async (url, ...args) => {
      if (typeof url !== 'string' || !url.startsWith('/api/state/value/target?')) {
        return originalFetch(url, ...args);
      }
      const state = window.actionTest;
      state.urls.push(url);
      state.active++;
      state.maxActive = Math.max(state.maxActive, state.active);
      await new Promise(resolve => setTimeout(resolve, 60));
      state.active--;
      return new Response('', { status: url.includes('first=') ? 500 : 200 });
    };
    element.dispatchAction('value', 'A & B=50%');
    element.dispatchAction('value/target?first=${v},value/target?second=${v}', 'x, y=&%');
    setTimeout(() => element.dispatchAction('action=click', '1'), 40);
  });
  await expect.poll(() => page.evaluate(() => window.actionTest.refreshes)).toBe(1);
  const result = await page.evaluate(() => window.actionTest);
  expect(result.maxActive).toBe(1);
  expect(result.urls.map(url => new URL(url, 'http://localhost').search)).toEqual([
    '?value=A%20%26%20B%3D50%25',
    '?first=x%2C%20y%3D%26%25',
    '?second=x%2C%20y%3D%26%25',
    '?action=click',
  ]);
  await expect(page.locator('u-toast')).toContainText('Action');
});
