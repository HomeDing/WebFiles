import { expect, test } from './board-fixture.js';

test('time cards render system state and DSTime sends browser time', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.clock.setFixedTime(new Date('2031-02-03T04:05:06Z'));
  await page.goto('/board.htm');
  await expect(page.locator('#panl hdw-dstime, #panl hdw-ntptime')).toHaveCount(0);

  await page.goto('/board.htm#sys=true');
  const rtc = page.locator('#panl hdw-dstime[microid="/dstime/rtc"]');
  const ntp = page.locator('#panl hdw-ntptime[microid="/ntptime/network"]');
  await expect(rtc).toHaveCount(1);
  await expect(ntp).toHaveCount(1);
  await expect(rtc.locator('[u-text="now"]')).toHaveText(/^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d$/);
  await expect(ntp.locator('[u-text="now"]')).toHaveText(/^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d$/);
  await expect(rtc.locator('[u-value="readtime"]')).toHaveValue('2h');
  await expect(rtc.locator('.now')).toHaveText('2031-02-03 04:05:06');
  await expect(ntp.locator('[u-text="ntpserver"]')).toHaveText('pool.ntp.org');
  await expect(ntp.locator('[u-text="zone"]')).toHaveText('UTC0');
  await expect(ntp.locator('[u-text="readtime"]')).toHaveText('2m');

  await page.evaluate(() => {
    window.datahub.publish('dstime.rtc', { now: '2026-01-02 03:04:05' });
    window.datahub.publish('ntptime.network', { now: '2026-06-07 08:09:10', zone: 'CET-1' });
  });
  await expect(rtc.locator('[u-text="now"]')).toHaveText('2026-01-02 03:04:05');
  await expect(ntp.locator('[u-text="now"]')).toHaveText('2026-06-07 08:09:10');
  await expect(ntp.locator('[u-text="zone"]')).toHaveText('CET-1');

  const action = page.waitForRequest(request => {
    const url = new URL(request.url());
    return url.pathname === '/api/state/dstime/rtc' && url.searchParams.has('time');
  });
  await rtc.locator('button.setnow').click();
  const request = await action;
  expect(new URL(request.url()).searchParams.get('time')).toBe('2031-02-03 04:05:06');
  expect((await request.response()).ok()).toBeTruthy();

  const readtimeAction = page.waitForRequest(request => {
    const url = new URL(request.url());
    return url.pathname === '/api/state/dstime/rtc' && url.searchParams.get('readtime') === '4h';
  });
  await rtc.locator('[u-value="readtime"]').fill('4h');
  await rtc.locator('[u-value="readtime"]').dispatchEvent('change');
  await readtimeAction;

  await ntp.locator('.setconfig').click();
  await expect(page.locator('#configElement')).toBeVisible();
  await expect(page.locator('#configElement h2')).toHaveText('ntptime/network Configuration');
  expect(errors).toEqual([]);
});

test('timer card renders configuration and sends timer actions', async ({ page }) => {
  await page.goto('/board.htm');
  const timer = page.locator('#panl hdw-timer[microid="/timer/main"]');
  await expect(timer).toHaveCount(1);
  await expect(timer.locator('input[value="timer"]')).toBeChecked();

  await timer.evaluate(element => {
    const bar = element.querySelector('.u-bar');
    bar.style.width = '400px';
  });
  await page.evaluate(() => {
    window.datahub.publish('timer.main', {
      waittime: '10',
      pulsetime: '20',
      cycletime: '40',
      time: '15',
      mode: 'timer',
      value: 1
    });
  });
  await expect(timer.locator('.pulse')).toHaveCSS('left', '100px');
  await expect(timer.locator('.pulse')).toHaveCSS('width', '200px');
  await expect(timer.locator('.current')).toHaveCSS('width', '150px');

  const modeAction = page.waitForRequest(request => {
    const url = new URL(request.url());
    return url.pathname === '/api/state/timer/main' && url.searchParams.get('mode') === 'on';
  });
  await timer.locator('input[value="on"]').check();
  await modeAction;

  const startAction = page.waitForRequest(request => {
    const url = new URL(request.url());
    return url.pathname === '/api/state/timer/main' && url.searchParams.get('start') === '1';
  });
  await timer.locator('button[u-action="start"]').click();
  await startAction;
});

test('DSTime clears its clock timer on disconnect and restarts it on reconnect', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2031-02-03T04:05:06Z'));
  await page.goto('/board.htm#sys=true');
  const rtc = page.locator('#panl hdw-dstime[microid="/dstime/rtc"]');
  await expect(rtc.locator('.now')).toHaveText('2031-02-03 04:05:06');
  await page.evaluate(() => {
    const clear = window.clearInterval;
    window.clearedIntervals = [];
    window.clearInterval = id => {
      window.clearedIntervals.push(id);
      clear(id);
    };
  });
  const result = await rtc.evaluate(element => {
    const parent = element.parentElement;
    const timer = element._clockTimer;
    element.remove();
    const cleared = window.clearedIntervals.includes(timer);
    parent.append(element);
    return { cleared, timer, reconnectedTimer: element._clockTimer };
  });
  expect(result.cleared).toBe(true);
  expect(result.reconnectedTimer).not.toBe(result.timer);

  await page.clock.setFixedTime(new Date('2031-02-03T04:05:07Z'));
  await expect(rtc.locator('.now')).toHaveText('2031-02-03 04:05:07');
  await page.evaluate(() => window.datahub.publish('dstime.rtc', { now: '2031-02-03 04:05:08' }));
  await expect(rtc.locator('[u-text="now"]')).toHaveText('2031-02-03 04:05:08');
});

test.describe('browser local time', () => {
  test.use({ timezoneId: 'America/New_York' });

  test('DSTime sends local time rather than UTC', async ({ page }) => {
    await page.clock.setFixedTime(new Date('2031-02-03T04:05:06Z'));
    await page.goto('/board.htm#sys=true');
    const rtc = page.locator('#panl hdw-dstime[microid="/dstime/rtc"]');
    await expect(rtc.locator('.now')).toHaveText('2031-02-02 23:05:06');
    const action = page.waitForRequest(request => {
      const url = new URL(request.url());
      return url.pathname === '/api/state/dstime/rtc' && url.searchParams.has('time');
    });
    await rtc.locator('button.setnow').click();
    expect(new URL((await action).url()).searchParams.get('time')).toBe('2031-02-02 23:05:06');
  });
});
